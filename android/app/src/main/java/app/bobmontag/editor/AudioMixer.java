package app.bobmontag.editor;

import android.content.Context;
import java.io.*;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;

/** Mixes sound effects and music into one 44.1 kHz mono 16-bit WAV that is as long as the export. */
public class AudioMixer {
  static final int RATE = 44100;

  static float[] readWavAsset(Context c, String asset) throws Exception {
    byte[] b;
    try (InputStream in = c.getAssets().open("public/" + asset); ByteArrayOutputStream bo = new ByteArrayOutputStream()) {
      byte[] buf = new byte[1 << 14]; int n;
      while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
      b = bo.toByteArray();
    }
    ByteBuffer bb = ByteBuffer.wrap(b).order(ByteOrder.LITTLE_ENDIAN);
    int pos = 12, rate = 22050, ch = 1;
    while (pos + 8 <= b.length) {
      String id = new String(b, pos, 4, "US-ASCII");
      int len = bb.getInt(pos + 4);
      if (id.equals("fmt ")) { ch = bb.getShort(pos + 10); rate = bb.getInt(pos + 12); }
      if (id.equals("data")) {
        int frames = Math.min(len, b.length - pos - 8) / 2 / ch;
        float[] src = new float[frames];
        for (int i = 0; i < frames; i++) { float s = 0; for (int k = 0; k < ch; k++) s += bb.getShort(pos + 8 + (i * ch + k) * 2) / 32768f; src[i] = s / ch; }
        return resample(src, rate);
      }
      pos += 8 + len + (len & 1);
    }
    throw new Exception("bad wav " + asset);
  }

  static float[] resample(float[] src, int rate) {
    if (rate == RATE || src.length == 0) return src;
    return AudioDecoder.resample(src, src.length, rate, RATE);
  }

  static final long MAX_MS = 30L * 60 * 1000;

  /** sounds: [{asset|path, atMs, vol, loop, fadeMs}]. Streams the WAV out in chunks. */
  public static void mix(Context c, org.json.JSONArray sounds, long totalMs, File out) throws Exception {
    totalMs = Math.max(0, Math.min(totalMs, MAX_MS));
    final int n = (int) (totalMs * RATE / 1000);
    int cnt = sounds.length();
    float[][] pcms = new float[cnt][]; float[] vols = new float[cnt]; int[] ats = new int[cnt], fades = new int[cnt]; boolean[] loops = new boolean[cnt];
    for (int i = 0; i < cnt; i++) {
      org.json.JSONObject o = sounds.getJSONObject(i);
      long at = Math.max(0, o.optLong("atMs", 0));
      ats[i] = (int) Math.min(n, at * RATE / 1000);
      long need = Math.max(0, totalMs - at);
      pcms[i] = o.has("asset") ? readWavAsset(c, o.getString("asset")) : AudioDecoder.decodeMono(o.getString("path"), RATE, need, false);
      vols[i] = (float) o.optDouble("vol", 1);
      loops[i] = o.optBoolean("loop", false);
      fades[i] = (int) (Math.max(0, o.optLong("fadeMs", 0)) * RATE / 1000);
    }
    try (DataOutputStream d = new DataOutputStream(new BufferedOutputStream(new FileOutputStream(out)))) {
      long bytes = (long) n * 2;
      ByteBuffer h = ByteBuffer.allocate(44).order(ByteOrder.LITTLE_ENDIAN);
      h.put("RIFF".getBytes()).putInt((int) (36 + bytes)).put("WAVEfmt ".getBytes()).putInt(16).putShort((short) 1).putShort((short) 1)
       .putInt(RATE).putInt(RATE * 2).putShort((short) 2).putShort((short) 16).put("data".getBytes()).putInt((int) bytes);
      d.write(h.array());
      final int CH = 1 << 16;
      float[] mix = new float[CH];
      ByteBuffer ob = ByteBuffer.allocate(CH * 2).order(ByteOrder.LITTLE_ENDIAN);
      for (int base = 0; base < n; base += CH) {
        int len = Math.min(CH, n - base);
        java.util.Arrays.fill(mix, 0, len, 0f);
        for (int i = 0; i < cnt; i++) {
          float[] pcm = pcms[i];
          if (pcm.length == 0) continue;
          int from = Math.max(base, ats[i]);
          for (int j = from; j < base + len; j++) {
            int k = j - ats[i];
            if (k >= pcm.length) { if (!loops[i]) break; k %= pcm.length; }
            float g = vols[i];
            int f = fades[i];
            if (f > 0) { int left = n - j; if (left < f) g *= left / (float) f; if (j - ats[i] < f) g *= (j - ats[i]) / (float) f; }
            mix[j - base] += pcm[k] * g;
          }
        }
        ob.clear();
        for (int i = 0; i < len; i++) { float v = Math.max(-1f, Math.min(1f, mix[i])); ob.putShort((short) (v * 32767)); }
        d.write(ob.array(), 0, len * 2);
      }
    }
  }
}
