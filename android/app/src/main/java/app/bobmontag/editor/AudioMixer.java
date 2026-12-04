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
    int m = (int) ((long) src.length * RATE / rate);
    float[] o = new float[m]; double st = rate / (double) RATE;
    for (int i = 0; i < m; i++) { double p = i * st; int a = (int) p, b2 = Math.min(src.length - 1, a + 1); double f = p - a; o[i] = (float) (src[a] * (1 - f) + src[b2] * f); }
    return o;
  }

  /** sounds: [{asset|path, atMs, vol, loop, fadeMs}] */
  public static void mix(Context c, org.json.JSONArray sounds, long totalMs, File out) throws Exception {
    int n = (int) (totalMs * RATE / 1000);
    float[] mix = new float[n];
    for (int i = 0; i < sounds.length(); i++) {
      org.json.JSONObject o = sounds.getJSONObject(i);
      float[] pcm = o.has("asset") ? readWavAsset(c, o.getString("asset")) : AudioDecoder.decodeMono(o.getString("path"), RATE);
      float vol = (float) o.optDouble("vol", 1);
      int at = (int) (o.optLong("atMs", 0) * RATE / 1000);
      boolean loop = o.optBoolean("loop", false);
      int fade = (int) (o.optLong("fadeMs", 0) * RATE / 1000);
      if (pcm.length == 0) continue;
      for (int j = at, k = 0; j < n && j >= 0; j++, k++) {
        if (k >= pcm.length) { if (!loop) break; k = 0; }
        float g = vol;
        if (fade > 0) { int left = n - j; if (left < fade) g *= left / (float) fade; if (j - at < fade) g *= (j - at) / (float) fade; }
        mix[j] += pcm[k] * g;
      }
    }
    try (DataOutputStream d = new DataOutputStream(new BufferedOutputStream(new FileOutputStream(out)))) {
      int bytes = n * 2;
      ByteBuffer h = ByteBuffer.allocate(44).order(ByteOrder.LITTLE_ENDIAN);
      h.put("RIFF".getBytes()).putInt(36 + bytes).put("WAVEfmt ".getBytes()).putInt(16).putShort((short) 1).putShort((short) 1)
       .putInt(RATE).putInt(RATE * 2).putShort((short) 2).putShort((short) 16).put("data".getBytes()).putInt(bytes);
      d.write(h.array());
      ByteBuffer ob = ByteBuffer.allocate(bytes).order(ByteOrder.LITTLE_ENDIAN);
      for (int i = 0; i < n; i++) { float v = Math.max(-1f, Math.min(1f, mix[i])); ob.putShort((short) (v * 32767)); }
      d.write(ob.array());
    }
  }
}
