package app.bobmontag.editor;

import android.media.MediaCodec;
import android.media.MediaExtractor;
import android.media.MediaFormat;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;

/** Decodes the first audio track of a media file to 16 kHz mono float PCM for whisper. */
public class AudioDecoder {
  public static float[] decode16kMono(String path) throws Exception { return decodeMono(path, 16000); }
  public static float[] decodeMono(String path, int rate) throws Exception {
    MediaExtractor ex = new MediaExtractor();
    ex.setDataSource(path);
    int track = -1; MediaFormat fmt = null;
    for (int i = 0; i < ex.getTrackCount(); i++) {
      MediaFormat f = ex.getTrackFormat(i);
      String m = f.getString(MediaFormat.KEY_MIME);
      if (m != null && m.startsWith("audio/")) { track = i; fmt = f; break; }
    }
    if (track < 0) { ex.release(); throw new Exception("no audio track"); }
    ex.selectTrack(track);
    MediaCodec codec = MediaCodec.createDecoderByType(fmt.getString(MediaFormat.KEY_MIME));
    codec.configure(fmt, null, null, 0);
    codec.start();
    int srcRate = fmt.getInteger(MediaFormat.KEY_SAMPLE_RATE);
    int ch = fmt.getInteger(MediaFormat.KEY_CHANNEL_COUNT);
    float[] buf = new float[1 << 20]; int n = 0;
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
          int frames = bi.size / 2 / ch;
          for (int f = 0; f < frames; f++) {
            float s = 0;
            for (int c = 0; c < ch; c++) s += ob.getShort() / 32768f;
            if (n == buf.length) buf = java.util.Arrays.copyOf(buf, n * 2);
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
    codec.stop(); codec.release(); ex.release();
    if (srcRate == rate) return java.util.Arrays.copyOf(buf, n);
    int m = (int) ((long) n * rate / srcRate);
    float[] out = new float[m];
    double step = srcRate / (double) rate;
    for (int i = 0; i < m; i++) {
      double p = i * step; int a = (int) p; int b = Math.min(n - 1, a + 1); double fr = p - a;
      out[i] = (float) (buf[a] * (1 - fr) + buf[b] * fr);
    }
    return out;
  }
}
