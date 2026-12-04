package app.bobmontag.editor;

import android.media.MediaCodec;
import android.media.MediaExtractor;
import android.media.MediaFormat;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;

/** Decodes the first audio track of a media file to mono float PCM. */
public class AudioDecoder {
  /** Thrown when the file is longer than the caller allows. */
  public static class TooLong extends Exception { public TooLong(String m) { super(m); } }

  public static float[] decode16kMono(String path, long maxMs) throws Exception { return decodeMono(path, 16000, maxMs, true); }

  /** Decodes at most maxMs of audio. If failOnLonger, throws TooLong instead of truncating. */
  public static float[] decodeMono(String path, int rate, long maxMs, boolean failOnLonger) throws Exception {
    MediaExtractor ex = new MediaExtractor();
    MediaCodec codec = null;
    try {
      ex.setDataSource(path);
      int track = -1; MediaFormat fmt = null;
      for (int i = 0; i < ex.getTrackCount(); i++) {
        MediaFormat f = ex.getTrackFormat(i);
        String m = f.getString(MediaFormat.KEY_MIME);
        if (m != null && m.startsWith("audio/")) { track = i; fmt = f; break; }
      }
      if (track < 0) throw new Exception("no audio track");
      if (failOnLonger && fmt.containsKey(MediaFormat.KEY_DURATION) && fmt.getLong(MediaFormat.KEY_DURATION) > maxMs * 1000L)
        throw new TooLong("الملف أطول من " + (maxMs / 60000) + " دقيقة");
      ex.selectTrack(track);
      codec = MediaCodec.createDecoderByType(fmt.getString(MediaFormat.KEY_MIME));
      codec.configure(fmt, null, null, 0);
      codec.start();
      int srcRate = fmt.getInteger(MediaFormat.KEY_SAMPLE_RATE);
      int ch = fmt.getInteger(MediaFormat.KEY_CHANNEL_COUNT);
      float[] buf = new float[1 << 18]; int n = 0;
      MediaCodec.BufferInfo bi = new MediaCodec.BufferInfo();
      boolean inDone = false, outDone = false;
      while (!outDone) {
        if (!inDone) {
          int ii = codec.dequeueInputBuffer(10000);
          if (ii >= 0) {
            ByteBuffer ib = codec.getInputBuffer(ii);
            int sz = ex.readSampleData(ib, 0);
            if (sz < 0) { codec.queueInputBuffer(ii, 0, 0, 0, MediaCodec.BUFFER_FLAG_END_OF_STREAM); inDone = true; }
            else { codec.queueInputBuffer(ii, 0, sz, ex.getSampleTime(), 0); ex.advance(); }
          }
        }
        int oi = codec.dequeueOutputBuffer(bi, 10000);
        if (oi >= 0) {
          if (bi.size > 0) {
            ByteBuffer ob = codec.getOutputBuffer(oi);
            ob.order(ByteOrder.LITTLE_ENDIAN).position(bi.offset);
            int frames = bi.size / 2 / Math.max(1, ch);
            long cap = (long) srcRate * maxMs / 1000;
            for (int f = 0; f < frames; f++) {
              float s = 0;
              for (int c = 0; c < ch; c++) s += ob.getShort() / 32768f;
              if (n >= cap) {
                if (failOnLonger) throw new TooLong("الملف أطول من " + (maxMs / 60000) + " دقيقة");
                outDone = true; break;
              }
              if (n == buf.length) buf = java.util.Arrays.copyOf(buf, (int) Math.min(cap + 1, (long) n * 2));
              buf[n++] = s / ch;
            }
          }
          codec.releaseOutputBuffer(oi, false);
          if ((bi.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0) outDone = true;
        } else if (oi == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
          MediaFormat of = codec.getOutputFormat();
          if (of.containsKey(MediaFormat.KEY_SAMPLE_RATE)) srcRate = of.getInteger(MediaFormat.KEY_SAMPLE_RATE);
          if (of.containsKey(MediaFormat.KEY_CHANNEL_COUNT)) ch = of.getInteger(MediaFormat.KEY_CHANNEL_COUNT);
        }
      }
      return resample(buf, n, srcRate, rate);
    } finally {
      if (codec != null) { try { codec.stop(); } catch (Throwable t) {} try { codec.release(); } catch (Throwable t) {} }
      ex.release();
    }
  }

  /** Box-filter average when going down (cheap low-pass against aliasing), linear when going up. */
  static float[] resample(float[] buf, int n, int srcRate, int rate) {
    if (srcRate == rate) return java.util.Arrays.copyOf(buf, n);
    int m = (int) ((long) n * rate / srcRate);
    float[] out = new float[m];
    double step = srcRate / (double) rate;
    for (int i = 0; i < m; i++) {
      double p = i * step;
      if (step > 1) {
        int a = (int) p, e = Math.min(n, (int) Math.ceil(p + step));
        float s = 0; int c = 0;
        for (int k = a; k < e; k++) { s += buf[k]; c++; }
        out[i] = c > 0 ? s / c : 0;
      } else {
        int a = (int) p, b = Math.min(n - 1, a + 1); double fr = p - a;
        out[i] = (float) (buf[a] * (1 - fr) + buf[b] * fr);
      }
    }
    return out;
  }
}
