package app.bobmontag.editor;

import android.app.Activity;
import android.content.Intent;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.provider.OpenableColumns;
import android.content.pm.PackageInfo;
import androidx.core.content.FileProvider;
import java.net.HttpURLConnection;
import java.net.URL;
import android.util.Base64;

import androidx.activity.result.ActivityResult;
import androidx.media3.common.Effect;
import androidx.media3.common.MediaItem;
import androidx.media3.common.MimeTypes;
import androidx.media3.common.audio.AudioProcessor;
import androidx.media3.common.audio.SonicAudioProcessor;
import androidx.media3.effect.BitmapOverlay;
import androidx.media3.effect.OverlayEffect;
import androidx.media3.effect.SpeedChangeEffect;
import androidx.media3.transformer.Composition;
import androidx.media3.transformer.EditedMediaItem;
import androidx.media3.transformer.Effects;
import androidx.media3.transformer.ExportException;
import androidx.media3.transformer.ExportResult;
import androidx.media3.transformer.ProgressHolder;
import androidx.media3.transformer.Transformer;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.common.collect.ImmutableList;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;

/**
 * Native side of Bob Montag: file picking, copy to app storage, and hardware
 * accelerated export with Media3 Transformer. The web layer renders text/map
 * overlays to PNG frames (so Arabic shaping matches the preview) and this class
 * composites them while encoding H.264/AAC.
 */
@CapacitorPlugin(name = "NativeEditor", permissions = { @com.getcapacitor.annotation.Permission(alias = "storage", strings = { android.Manifest.permission.WRITE_EXTERNAL_STORAGE }) })
public class NativeEditorPlugin extends Plugin {
  private Transformer transformer;
  private final Handler main = new Handler(Looper.getMainLooper());

  private File mediaDir() {
    File d = new File(getContext().getFilesDir(), "media");
    d.mkdirs();
    return d;
  }

  @PluginMethod
  public void pickVideo(PluginCall call) {
    Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
    i.addCategory(Intent.CATEGORY_OPENABLE);
    i.setType("video/*");
    startActivityForResult(call, i, "pickResult");
  }

  @PluginMethod
  public void pickAudio(PluginCall call) {
    Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
    i.addCategory(Intent.CATEGORY_OPENABLE);
    i.setType("audio/*");
    startActivityForResult(call, i, "pickResult");
  }

  @ActivityCallback
  private void pickResult(PluginCall call, ActivityResult result) {
    if (call == null) return;
    if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null || result.getData().getData() == null) {
      call.reject("cancelled");
      return;
    }
    final Uri uri = result.getData().getData();
    new Thread(() -> {
      try {
        String name = "video";
        try (Cursor c = getContext().getContentResolver().query(uri, null, null, null, null)) {
          if (c != null && c.moveToFirst()) {
            int ix = c.getColumnIndex(OpenableColumns.DISPLAY_NAME);
            if (ix >= 0) name = c.getString(ix);
          }
        }
        File out = new File(mediaDir(), System.currentTimeMillis() + "_" + name.replaceAll("[^A-Za-z0-9._-]", "_"));
        try (InputStream in = getContext().getContentResolver().openInputStream(uri);
             OutputStream os = new FileOutputStream(out)) {
          byte[] buf = new byte[1 << 16];
          int n;
          while ((n = in.read(buf)) > 0) os.write(buf, 0, n);
        }
        JSObject r = new JSObject();
        r.put("path", out.getAbsolutePath());
        r.put("name", name);
        call.resolve(r);
      } catch (Exception e) {
        call.reject("copy failed: " + e.getMessage());
      }
    }).start();
  }

  /** Web layer sends one overlay frame (PNG, base64) at a time. */
  @PluginMethod
  public void writeFrame(PluginCall call) {
    try {
      String dir = call.getString("dir", "frames");
      int idx = call.getInt("index", 0);
      File d = new File(getContext().getCacheDir(), dir);
      d.mkdirs();
      byte[] data = Base64.decode(call.getString("data", ""), Base64.DEFAULT);
      try (FileOutputStream os = new FileOutputStream(new File(d, idx + ".png"))) { os.write(data); }
      call.resolve();
    } catch (Exception e) {
      call.reject(e.getMessage());
    }
  }

  @PluginMethod
  public void clearFrames(PluginCall call) {
    File d = new File(getContext().getCacheDir(), call.getString("dir", "frames"));
    File[] fs = d.listFiles();
    if (fs != null) for (File f : fs) f.delete();
    call.resolve();
  }

  /** Overlay whose bitmap is picked from a frame sequence by presentation time. */
  private static class FrameOverlay extends BitmapOverlay {
    private final File dir; private final int fps; private final int count;
    private int lastIdx = -1; private Bitmap last;
    FrameOverlay(File dir, int fps, int count) { this.dir = dir; this.fps = fps; this.count = count; }
    @Override public Bitmap getBitmap(long presentationTimeUs) {
      int idx = (int) Math.min(count - 1, Math.max(0, presentationTimeUs * fps / 1_000_000L));
      if (idx != lastIdx) {
        Bitmap b = BitmapFactory.decodeFile(new File(dir, idx + ".png").getAbsolutePath());
        if (b != null) { last = b; lastIdx = idx; }
      }
      return last;
    }
  }

  @PluginMethod
  public void exportVideo(PluginCall call) {
    final String input = call.getString("input");
    final long startMs = call.getInt("startMs", 0);
    final long endMs = call.getInt("endMs", 0);
    final float speed = call.getFloat("speed", 1f);
    final String frameDir = call.getString("frameDir");
    final int fps = call.getInt("fps", 15);
    final int frames = call.getInt("frames", 0);
    final boolean mute = call.getBoolean("mute", false);
    final float volume = call.getFloat("volume", 1f);
    final float studio = call.getFloat("studio", 0f);
    if (input == null) { call.reject("no input"); return; }
    main.post(() -> {
      try {
        // Segments to keep: [[startMs,endMs],...]; falls back to startMs/endMs.
        List<double[]> segs = new ArrayList<>();
        try {
          org.json.JSONArray sa = call.getArray("segments");
          if (sa != null) for (int i = 0; i < sa.length(); i++) {
            org.json.JSONArray p = sa.getJSONArray(i);
            long s0 = p.getLong(0), e0 = p.getLong(1);
            double sp0 = p.length() > 2 ? p.getDouble(2) : speed; if (e0 > s0) segs.add(new double[]{s0, e0, sp0});
          }
        } catch (Exception ignored) {}
        if (segs.isEmpty()) segs.add(new double[]{startMs, endMs, speed});
        List<EditedMediaItem> items = new ArrayList<>();
        org.json.JSONObject splitEarly = call.getObject("split");
        final boolean splitOn = splitEarly != null && splitEarly.optString("path", "").length() > 0;
        final boolean splitTb = splitOn && !"lr".equals(splitEarly.optString("layout", "tb"));
        final float splitAspect = splitTb ? 720f / 640f : 640f / 720f;
        for (double[] sg : segs) {
          final float segSpeed = (float) sg[2];
          MediaItem.Builder mi = new MediaItem.Builder().setUri(Uri.fromFile(new File(input)));
          if (sg[1] > sg[0] || sg[0] > 0) {
            MediaItem.ClippingConfiguration.Builder cc = new MediaItem.ClippingConfiguration.Builder().setStartPositionMs((long) sg[0]);
            if (sg[1] > sg[0]) cc.setEndPositionMs((long) sg[1]);
            mi.setClippingConfiguration(cc.build());
          }
          List<AudioProcessor> ap = new ArrayList<>();
          List<Effect> vf = new ArrayList<>();
          if (studio > 0f) ap.add(new StudioSoundProcessor(studio));
          if (volume != 1f) {
            androidx.media3.common.audio.ChannelMixingAudioProcessor cm = new androidx.media3.common.audio.ChannelMixingAudioProcessor();
            cm.putChannelMixingMatrix(androidx.media3.common.audio.ChannelMixingMatrix.create(1, 1).scaleBy(volume));
            cm.putChannelMixingMatrix(androidx.media3.common.audio.ChannelMixingMatrix.create(2, 2).scaleBy(volume));
            ap.add(cm);
          }
          if (segSpeed != 1f) {
            SonicAudioProcessor sonic = new SonicAudioProcessor();
            sonic.setSpeed(segSpeed); sonic.setPitch(1f);
            ap.add(sonic);
            vf.add(new SpeedChangeEffect(segSpeed));
          }
          if (splitOn) vf.add(androidx.media3.effect.Presentation.createForAspectRatio(splitAspect, androidx.media3.effect.Presentation.LAYOUT_SCALE_TO_FIT_WITH_CROP));
          items.add(new EditedMediaItem.Builder(mi.build()).setRemoveAudio(mute).setEffects(new Effects(ap, vf)).build());
        }
        List<Effect> cvf = new ArrayList<>();
        try {
          org.json.JSONArray fx = call.getArray("effects");
          if (fx != null) for (int i = 0; i < fx.length() && i < 8; i++) {
            org.json.JSONObject o = fx.getJSONObject(i);
            cvf.add(new ShaderEffect(o.getString("src"), (float) o.getDouble("a"), (float) o.getDouble("b"), (float) o.optDouble("p", 0.7)));
          }
        } catch (Exception ignored) {}
        try {
          org.json.JSONArray cr = call.getArray("crop");
          if (cr != null && cr.length() == 4)
            cvf.add(new androidx.media3.effect.Crop((float) cr.getDouble(0), (float) cr.getDouble(1), (float) cr.getDouble(2), (float) cr.getDouble(3)));
        } catch (Exception ignored) {}
        if (frameDir != null && frames > 0) {
          File d = new File(getContext().getCacheDir(), frameDir);
          cvf.add(new OverlayEffect(ImmutableList.of(new FrameOverlay(d, fps, frames))));
        }
        List<androidx.media3.transformer.EditedMediaItemSequence> seqs = new ArrayList<>();
        androidx.media3.effect.VideoCompositorSettings compSettings = null;
        org.json.JSONObject split = call.getObject("split");
        if (split != null && split.optString("path", "").length() > 0) {
          final boolean tb = !"lr".equals(split.optString("layout", "tb"));
          final int ow = tb ? 720 : 1280, oh = tb ? 1280 : 720;
          final float halfAspect = splitAspect;
          List<Effect> vb = new ArrayList<>();
          vb.add(androidx.media3.effect.Presentation.createForAspectRatio(halfAspect, androidx.media3.effect.Presentation.LAYOUT_SCALE_TO_FIT_WITH_CROP));
          EditedMediaItem itemB = new EditedMediaItem.Builder(new MediaItem.Builder().setUri(Uri.fromFile(new File(split.getString("path")))).build())
              .setRemoveAudio(true).setEffects(new Effects(new ArrayList<AudioProcessor>(), vb)).build();
          seqs.add(new androidx.media3.transformer.EditedMediaItemSequence(items));
          seqs.add(new androidx.media3.transformer.EditedMediaItemSequence(ImmutableList.of(itemB), true));
          compSettings = new androidx.media3.effect.VideoCompositorSettings() {
            @Override public androidx.media3.common.util.Size getOutputSize(List<androidx.media3.common.util.Size> inputSizes) {
              return new androidx.media3.common.util.Size(ow, oh);
            }
            @Override public androidx.media3.effect.OverlaySettings getOverlaySettings(int inputId, long presentationTimeUs) {
              float pos = (inputId == 0) ? 0.5f : -0.5f;
              androidx.media3.effect.OverlaySettings.Builder b = new androidx.media3.effect.OverlaySettings.Builder();
              if (tb) b.setScale(1f, 0.5f).setBackgroundFrameAnchor(0f, pos);
              else b.setScale(0.5f, 1f).setBackgroundFrameAnchor(-pos, 0f);
              return b.build();
            }
          };
        } else {
          seqs.add(new androidx.media3.transformer.EditedMediaItemSequence(items));
        }
        try {
          org.json.JSONArray snd = call.getArray("sounds");
          long totalMs = 0;
          for (double[] sg : segs) totalMs += (long) ((sg[1] - sg[0]) / sg[2]);
          if (snd != null && snd.length() > 0 && totalMs > 0) {
            File mixed = new File(getContext().getCacheDir(), "mix.wav");
            AudioMixer.mix(getContext(), snd, totalMs, mixed);
            EditedMediaItem mi2 = new EditedMediaItem.Builder(new MediaItem.Builder().setUri(Uri.fromFile(mixed)).build()).build();
            seqs.add(new androidx.media3.transformer.EditedMediaItemSequence(ImmutableList.of(mi2)));
          }
        } catch (Exception e) { call.reject("sound mix failed: " + e.getMessage()); return; }
        Composition.Builder cb = new Composition.Builder(seqs);
        if (compSettings != null) cb.setVideoCompositorSettings(compSettings);
        Composition composition = cb
            .setEffects(new Effects(new ArrayList<AudioProcessor>(), cvf)).build();
        File outDir = getContext().getExternalFilesDir(android.os.Environment.DIRECTORY_MOVIES);
        if (outDir == null) outDir = getContext().getFilesDir();
        outDir.mkdirs();
        final File out = new File(outDir, "BobMontag_" + System.currentTimeMillis() + ".mp4");
        transformer = new Transformer.Builder(getContext())
            .setVideoMimeType(MimeTypes.VIDEO_H264)
            .setAudioMimeType(MimeTypes.AUDIO_AAC)
            .addListener(new Transformer.Listener() {
              @Override public void onCompleted(Composition c, ExportResult r) {
                stopProgress();
                JSObject o = new JSObject();
                o.put("path", out.getAbsolutePath());
                o.put("bytes", out.length());
                call.resolve(o);
              }
              @Override public void onError(Composition c, ExportResult r, ExportException e) {
                stopProgress();
                call.reject("export failed: " + e.getErrorCodeName() + " " + e.getMessage());
              }
            }).build();
        transformer.start(composition, out.getAbsolutePath());
        startProgress();
      } catch (Exception e) {
        call.reject("export setup failed: " + e.getMessage());
      }
    });
  }

  private Runnable poll;
  private void startProgress() {
    final ProgressHolder ph = new ProgressHolder();
    poll = new Runnable() {
      @Override public void run() {
        if (transformer == null) return;
        int s = transformer.getProgress(ph);
        if (s != Transformer.PROGRESS_STATE_NOT_STARTED) {
          JSObject o = new JSObject(); o.put("percent", ph.progress); notifyListeners("exportProgress", o);
        }
        main.postDelayed(this, 300);
      }
    };
    main.post(poll);
  }
  private void stopProgress() { if (poll != null) main.removeCallbacks(poll); transformer = null; }

  @PluginMethod
  public void saveToGallery(PluginCall call) {
    if (android.os.Build.VERSION.SDK_INT < 29 && getPermissionState("storage") != com.getcapacitor.PermissionState.GRANTED) {
      requestPermissionForAlias("storage", call, "storagePerm");
      return;
    }
    doSave(call);
  }

  @com.getcapacitor.annotation.PermissionCallback
  private void storagePerm(PluginCall call) {
    if (getPermissionState("storage") == com.getcapacitor.PermissionState.GRANTED) doSave(call);
    else call.reject("storage permission denied");
  }

  private void doSave(PluginCall call) {
    final String path = call.getString("path", "");
    new Thread(() -> {
      try {
        File src = new File(path);
        if (!src.exists()) { call.reject("missing file"); return; }
        String name = src.getName();
        if (android.os.Build.VERSION.SDK_INT >= 29) {
          android.content.ContentValues cv = new android.content.ContentValues();
          cv.put(android.provider.MediaStore.Video.Media.DISPLAY_NAME, name);
          cv.put(android.provider.MediaStore.Video.Media.MIME_TYPE, "video/mp4");
          cv.put(android.provider.MediaStore.Video.Media.RELATIVE_PATH, "Movies/BobMontag");
          cv.put(android.provider.MediaStore.Video.Media.IS_PENDING, 1);
          android.content.ContentResolver cr = getContext().getContentResolver();
          Uri u = cr.insert(android.provider.MediaStore.Video.Media.EXTERNAL_CONTENT_URI, cv);
          if (u == null) { call.reject("insert failed"); return; }
          try (java.io.FileInputStream in = new java.io.FileInputStream(src); OutputStream os = cr.openOutputStream(u)) {
            byte[] b = new byte[1 << 16]; int n;
            while ((n = in.read(b)) > 0) os.write(b, 0, n);
          }
          cv.clear(); cv.put(android.provider.MediaStore.Video.Media.IS_PENDING, 0);
          cr.update(u, cv, null, null);
          JSObject o = new JSObject(); o.put("uri", u.toString()); o.put("where", "Movies/BobMontag"); call.resolve(o);
        } else {
          File d = new File(android.os.Environment.getExternalStoragePublicDirectory(android.os.Environment.DIRECTORY_MOVIES), "BobMontag");
          d.mkdirs();
          File out = new File(d, name);
          try (java.io.FileInputStream in = new java.io.FileInputStream(src); OutputStream os = new FileOutputStream(out)) {
            byte[] b = new byte[1 << 16]; int n;
            while ((n = in.read(b)) > 0) os.write(b, 0, n);
          }
          android.media.MediaScannerConnection.scanFile(getContext(), new String[]{out.getAbsolutePath()}, new String[]{"video/mp4"}, null);
          JSObject o = new JSObject(); o.put("uri", out.getAbsolutePath()); o.put("where", "Movies/BobMontag"); call.resolve(o);
        }
      } catch (Exception e) { call.reject("save failed: " + e.getMessage()); }
    }).start();
  }

  private long wctx = 0; private String wmodel = "";

  /** Offline captions: decode audio, run whisper.cpp on device, return segments [{a,b,t}] in seconds. */
  @PluginMethod
  public void transcribe(PluginCall call) {
    final String path = call.getString("path", "");
    final String model = "base".equals(call.getString("model", "tiny")) ? "base" : "tiny";
    final String lang = call.getString("lang", "auto");
    final int maxLen = call.getInt("maxLen", 32);
    new Thread(() -> {
      try {
        File mf = new File(getContext().getFilesDir(), "models/ggml-" + model + "-q5_1.bin");
        if (!mf.exists()) {
          mf.getParentFile().mkdirs();
          try (InputStream in = getContext().getAssets().open("models/ggml-" + model + "-q5_1.bin");
               OutputStream os = new FileOutputStream(mf)) {
            byte[] b = new byte[1 << 16]; int n;
            while ((n = in.read(b)) > 0) os.write(b, 0, n);
          }
        }
        JSObject st = new JSObject(); st.put("stage", "audio"); notifyListeners("captionProgress", st);
        float[] pcm = AudioDecoder.decode16kMono(path);
        st = new JSObject(); st.put("stage", "model"); notifyListeners("captionProgress", st);
        synchronized (this) {
          if (wctx == 0 || !wmodel.equals(model)) {
            if (wctx != 0) Whisper.free(wctx);
            wctx = Whisper.init(mf.getAbsolutePath()); wmodel = model;
          }
          if (wctx == 0) { call.reject("model load failed"); return; }
          st = new JSObject(); st.put("stage", "run"); notifyListeners("captionProgress", st);
          int th = Math.max(2, Math.min(4, Runtime.getRuntime().availableProcessors()));
          String res = Whisper.run(wctx, pcm, lang, th, maxLen);
          if (res.startsWith("ERR")) { call.reject("whisper " + res); return; }
          org.json.JSONArray arr = new org.json.JSONArray();
          for (String line : res.split("\n")) {
            String[] p = line.split("\\|", 3);
            if (p.length < 3 || p[2].trim().isEmpty()) continue;
            org.json.JSONObject o = new org.json.JSONObject();
            o.put("a", Long.parseLong(p[0]) / 1000.0); o.put("b", Long.parseLong(p[1]) / 1000.0); o.put("t", p[2].trim());
            arr.put(o);
          }
          JSObject r = new JSObject(); r.put("segments", arr); call.resolve(r);
        }
      } catch (Throwable e) { call.reject("captions failed: " + e.getMessage()); }
    }).start();
  }

  /** Loudness per 20 ms window (RMS, 0..1) so the web layer can find silences. */
  @PluginMethod
  public void audioEnvelope(PluginCall call) {
    final String path = call.getString("path", "");
    new Thread(() -> {
      try {
        float[] pcm = AudioDecoder.decode16kMono(path);
        int w = 320; int n = pcm.length / w;
        org.json.JSONArray arr = new org.json.JSONArray();
        for (int i = 0; i < n; i++) {
          double sum = 0;
          for (int j = 0; j < w; j++) { float x = pcm[i * w + j]; sum += x * x; }
          arr.put(Math.round(Math.sqrt(sum / w) * 10000) / 10000.0);
        }
        JSObject r = new JSObject(); r.put("env", arr); r.put("stepMs", 20); call.resolve(r);
      } catch (Throwable e) { call.reject("analysis failed: " + e.getMessage()); }
    }).start();
  }

  @PluginMethod
  public void cancelExport(PluginCall call) {
    main.post(() -> { if (transformer != null) transformer.cancel(); stopProgress(); call.resolve(); });
  }

  @PluginMethod
  public void getAppInfo(PluginCall call) {
    try {
      PackageInfo pi = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);
      JSObject o = new JSObject();
      o.put("version", pi.versionName);
      o.put("build", Build_code(pi));
      call.resolve(o);
    } catch (Exception e) { call.reject(e.getMessage()); }
  }
  @SuppressWarnings("deprecation")
  private long Build_code(PackageInfo pi) {
    return android.os.Build.VERSION.SDK_INT >= 28 ? pi.getLongVersionCode() : pi.versionCode;
  }

  /** Downloads the release APK into app cache, reporting progress, then resolves with its path. */
  @PluginMethod
  public void downloadApk(PluginCall call) {
    final String url = call.getString("url");
    if (url == null || !url.startsWith("https://github.com/Abanoub-Nassif/bob-montag/")) { call.reject("bad url"); return; }
    new Thread(() -> {
      try {
        File dir = new File(getContext().getCacheDir(), "updates"); dir.mkdirs();
        File out = new File(dir, "update.apk");
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setInstanceFollowRedirects(true); c.setConnectTimeout(15000); c.setReadTimeout(30000);
        long total = c.getContentLengthLong();
        long got = 0; long lastNote = 0;
        try (InputStream in = c.getInputStream(); OutputStream os = new FileOutputStream(out)) {
          byte[] buf = new byte[1 << 16]; int n;
          while ((n = in.read(buf)) > 0) {
            os.write(buf, 0, n); got += n;
            long now = System.currentTimeMillis();
            if (now - lastNote > 250) {
              lastNote = now;
              JSObject o = new JSObject(); o.put("got", got); o.put("total", total); notifyListeners("updateProgress", o);
            }
          }
        }
        JSObject r = new JSObject(); r.put("path", out.getAbsolutePath()); r.put("bytes", out.length()); call.resolve(r);
      } catch (Exception e) { call.reject("download failed: " + e.getMessage()); }
    }).start();
  }

  @PluginMethod
  public void installApk(PluginCall call) {
    try {
      File f = new File(call.getString("path", ""));
      if (!f.exists()) { call.reject("missing file"); return; }
      if (android.os.Build.VERSION.SDK_INT >= 26 && !getContext().getPackageManager().canRequestPackageInstalls()) {
        Intent s = new Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName()));
        s.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(s);
        JSObject o = new JSObject(); o.put("needsPermission", true); call.resolve(o); return;
      }
      Uri u = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
      Intent i = new Intent(Intent.ACTION_VIEW);
      i.setDataAndType(u, "application/vnd.android.package-archive");
      i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
      getContext().startActivity(i);
      JSObject o = new JSObject(); o.put("started", true); call.resolve(o);
    } catch (Exception e) { call.reject(e.getMessage()); }
  }

  @PluginMethod
  public void fileExists(PluginCall call) {
    File f = new File(call.getString("path", ""));
    JSObject o = new JSObject(); o.put("exists", f.exists()); o.put("bytes", f.exists() ? f.length() : 0); call.resolve(o);
  }
}
