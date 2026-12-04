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
  private volatile boolean exporting = false, cancelReq = false;
  private PluginCall exportCall; private File exportOut, mixFile;
  private static final long MAX_ANALYSIS_MS = 15L * 60 * 1000;
  private static final java.util.regex.Pattern DIRNAME = java.util.regex.Pattern.compile("[A-Za-z0-9_-]{1,32}");

  /** Canonical-path check: returns the file only if it is inside one of the roots, else null. */
  static File safe(String path, File... roots) {
    if (path == null || path.isEmpty() || path.indexOf('\0') >= 0) return null;
    try {
      File f = new File(path).getCanonicalFile();
      for (File r : roots) {
        String rp = r.getCanonicalPath();
        if (f.getPath().startsWith(rp + File.separator)) return f;
      }
    } catch (Exception e) { }
    return null;
  }
  private File exportDir() {
    File d = getContext().getExternalFilesDir(android.os.Environment.DIRECTORY_MOVIES);
    if (d == null) d = getContext().getFilesDir();
    d.mkdirs();
    return d;
  }
  private File updatesDir() { File d = new File(getContext().getCacheDir(), "updates"); d.mkdirs(); return d; }
  private File framesDir(String dir) {
    if (dir == null || !DIRNAME.matcher(dir).matches()) return null;
    return new File(getContext().getCacheDir(), dir);
  }
  private void endExport() {
    exporting = false;
    if (mixFile != null) { mixFile.delete(); mixFile = null; }
    exportCall = null;
    stopProgress();
  }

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
            if (ix >= 0) { String dn = c.getString(ix); if (dn != null && !dn.trim().isEmpty()) name = dn; }
          }
        }
        name = name.replaceAll("[\\p{Cntrl}<>&\"'`\\\\/]", "_").trim();
        if (name.isEmpty()) name = "video";
        if (name.length() > 80) name = name.substring(0, 80);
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
      } catch (Throwable e) {
        call.reject("copy failed: " + e.getMessage());
      }
    }).start();
  }

  /** Web layer sends one overlay frame (PNG, base64) at a time. */
  @PluginMethod
  public void writeFrame(PluginCall call) {
    try {
      File d = framesDir(call.getString("dir", "frames"));
      if (d == null) { call.reject("bad dir"); return; }
      int idx = call.getInt("index", 0);
      if (idx < 0 || idx > 200000) { call.reject("bad index"); return; }
      d.mkdirs();
      File target = new File(d, idx + ".png");
      if (call.getBoolean("same", false)) {
        // Unchanged frame: copy the previous file instead of resending it from JS.
        File prev = new File(d, (idx - 1) + ".png");
        if (!prev.exists()) { call.reject("no previous frame"); return; }
        try (java.io.FileInputStream in = new java.io.FileInputStream(prev); FileOutputStream os = new FileOutputStream(target)) {
          byte[] b = new byte[1 << 16]; int n;
          while ((n = in.read(b)) > 0) os.write(b, 0, n);
        }
      } else {
        byte[] data = Base64.decode(call.getString("data", ""), Base64.DEFAULT);
        if (data.length > 16 * 1024 * 1024) { call.reject("frame too large"); return; }
        try (FileOutputStream os = new FileOutputStream(target)) { os.write(data); }
      }
      call.resolve();
    } catch (Throwable e) {
      call.reject(e.getMessage());
    }
  }

  @PluginMethod
  public void clearFrames(PluginCall call) {
    File d = framesDir(call.getString("dir", "frames"));
    if (d == null) { call.reject("bad dir"); return; }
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
    final File mediaRoot = mediaDir();
    final File inputF = safe(input, mediaRoot);
    if (inputF == null || !inputF.exists()) { call.reject("bad input"); return; }
    if (exporting) { call.reject("busy"); return; }
    exporting = true; cancelReq = false; exportCall = call; exportOut = null;
    final Runnable build = () -> {
      if (cancelReq) { endExport(); return; }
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
          MediaItem.Builder mi = new MediaItem.Builder().setUri(Uri.fromFile(inputF));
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
            for (int chn = 1; chn <= 8; chn++) {
              float[] id = new float[chn * chn];
              for (int q = 0; q < chn; q++) id[q * chn + q] = volume;
              cm.putChannelMixingMatrix(new androidx.media3.common.audio.ChannelMixingMatrix(chn, chn, id));
            }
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
            String src = o.getString("src");
            if (src.length() > 8000 || src.contains("#extension")) throw new IllegalArgumentException("bad shader");
            cvf.add(new ShaderEffect(src, (float) o.getDouble("a"), (float) o.getDouble("b"), (float) o.optDouble("p", 0.7)));
          }
        } catch (IllegalArgumentException e) { endExport(); call.reject("bad effect"); return;
        } catch (Exception ignored) {}
        try {
          org.json.JSONArray cr = call.getArray("crop");
          if (cr != null && cr.length() == 4)
            cvf.add(new androidx.media3.effect.Crop((float) cr.getDouble(0), (float) cr.getDouble(1), (float) cr.getDouble(2), (float) cr.getDouble(3)));
        } catch (Exception ignored) {}
        if (frameDir != null && frames > 0) {
          File d = framesDir(frameDir);
          if (d == null) { endExport(); call.reject("bad frame dir"); return; }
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
          EditedMediaItem itemB = new EditedMediaItem.Builder(new MediaItem.Builder().setUri(Uri.fromFile(safe(split.getString("path"), mediaRoot))).build())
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
        if (mixFile != null) {
          EditedMediaItem mi2 = new EditedMediaItem.Builder(new MediaItem.Builder().setUri(Uri.fromFile(mixFile)).build()).build();
          seqs.add(new androidx.media3.transformer.EditedMediaItemSequence(ImmutableList.of(mi2)));
        }
        Composition.Builder cb = new Composition.Builder(seqs);
        if (compSettings != null) cb.setVideoCompositorSettings(compSettings);
        Composition composition = cb
            .setEffects(new Effects(new ArrayList<AudioProcessor>(), cvf)).build();
        final File out = new File(exportDir(), "BobMontag_" + System.currentTimeMillis() + ".mp4");
        exportOut = out;
        transformer = new Transformer.Builder(getContext())
            .setVideoMimeType(MimeTypes.VIDEO_H264)
            .setAudioMimeType(MimeTypes.AUDIO_AAC)
            .addListener(new Transformer.Listener() {
              @Override public void onCompleted(Composition c, ExportResult r) {
                JSObject o = new JSObject();
                o.put("path", out.getAbsolutePath());
                o.put("bytes", out.length());
                PluginCall ec = exportCall;
                endExport();
                if (ec != null) ec.resolve(o);
              }
              @Override public void onError(Composition c, ExportResult r, ExportException e) {
                PluginCall ec = exportCall;
                endExport();
                out.delete();
                if (ec != null) ec.reject("export failed: " + e.getErrorCodeName() + " " + e.getMessage());
              }
            }).build();
        transformer.start(composition, out.getAbsolutePath());
        startProgress();
      } catch (Throwable e) {
        PluginCall ec = exportCall;
        endExport();
        if (ec != null) ec.reject("export setup failed: " + e);
      }
    };
    // Heavy audio mixing runs here, off the UI thread; only the Transformer setup/start is posted to main.
    new Thread(() -> {
      try {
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
        long totalMs = 0;
        for (double[] sg : segs) totalMs += (long) ((sg[1] - sg[0]) / Math.max(0.05, sg[2]));
        org.json.JSONArray snd = call.getArray("sounds");
        if (snd != null && snd.length() > 0 && totalMs > 0) {
          for (int i = 0; i < snd.length(); i++) {
            org.json.JSONObject so = snd.getJSONObject(i);
            if (so.has("asset")) {
              if (!so.getString("asset").matches("[A-Za-z0-9_./-]{1,64}") || so.getString("asset").contains("..")) throw new IllegalArgumentException("bad sound");
            } else {
              File sf = safe(so.optString("path", ""), mediaRoot);
              if (sf == null) throw new IllegalArgumentException("bad sound path");
              so.put("path", sf.getAbsolutePath());
            }
          }
          File mixed = new File(getContext().getCacheDir(), "mix_" + System.currentTimeMillis() + ".wav");
          mixFile = mixed;
          AudioMixer.mix(getContext(), snd, totalMs, mixed);
        }
        main.post(build);
      } catch (Throwable e) {
        PluginCall ec = exportCall;
        endExport();
        if (ec != null) ec.reject("sound mix failed: " + e);
      }
    }).start();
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
    final File src = safe(call.getString("path", ""), exportDir());
    new Thread(() -> {
      try {
        if (src == null || !src.exists()) { call.reject("missing file"); return; }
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
          src.delete();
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
          src.delete();
          JSObject o = new JSObject(); o.put("uri", out.getAbsolutePath()); o.put("where", "Movies/BobMontag"); call.resolve(o);
        }
      } catch (Throwable e) { call.reject("save failed: " + e.getMessage()); }
    }).start();
  }

  private long wctx = 0; private String wmodel = "";

  /** Offline captions: decode audio, run whisper.cpp on device, return segments [{a,b,t}] in seconds. */
  @PluginMethod
  public void transcribe(PluginCall call) {
    final File inF = safe(call.getString("path", ""), mediaDir());
    final String model = "base".equals(call.getString("model", "tiny")) ? "base" : "tiny";
    final String lang = call.getString("lang", "auto");
    final int maxLen = call.getInt("maxLen", 32);
    new Thread(() -> {
      try {
        if (inF == null || !inF.exists()) { call.reject("bad path"); return; }
        final String asset = "models/ggml-" + model + "-q5_1.bin";
        File mf = new File(getContext().getFilesDir(), asset);
        long want;
        try (android.content.res.AssetFileDescriptor afd = getContext().getAssets().openFd(asset)) { want = afd.getLength(); }
        if (!mf.exists() || mf.length() != want) {
          mf.getParentFile().mkdirs();
          File tmp = new File(mf.getPath() + ".tmp");
          try (InputStream in = getContext().getAssets().open(asset); OutputStream os = new FileOutputStream(tmp)) {
            byte[] b = new byte[1 << 16]; int n;
            while ((n = in.read(b)) > 0) os.write(b, 0, n);
          } catch (Throwable t) { tmp.delete(); throw t; }
          if (tmp.length() != want) { tmp.delete(); call.reject("model copy incomplete"); return; }
          mf.delete();
          if (!tmp.renameTo(mf)) { tmp.delete(); call.reject("model copy failed"); return; }
        }
        JSObject st = new JSObject(); st.put("stage", "audio"); notifyListeners("captionProgress", st);
        float[] pcm = AudioDecoder.decode16kMono(inF.getAbsolutePath(), MAX_ANALYSIS_MS);
        st = new JSObject(); st.put("stage", "model"); notifyListeners("captionProgress", st);
        synchronized (this) {
          if (wctx == 0 || !wmodel.equals(model)) {
            if (wctx != 0) Whisper.free(wctx);
            wctx = Whisper.init(mf.getAbsolutePath()); wmodel = model;
          }
          if (wctx == 0) { call.reject("model load failed"); return; }
          st = new JSObject(); st.put("stage", "run"); notifyListeners("captionProgress", st);
          int th = Math.max(2, Math.min(4, Runtime.getRuntime().availableProcessors()));
          byte[] rb = Whisper.run(wctx, pcm, lang, th, maxLen);
          String res = rb == null ? "ERR-1" : new String(rb, java.nio.charset.StandardCharsets.UTF_8);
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
      } catch (AudioDecoder.TooLong e) { call.reject(e.getMessage());
      } catch (OutOfMemoryError e) { call.reject("الذاكرة مش كفاية للملف ده");
      } catch (Throwable e) { call.reject("captions failed: " + e.getMessage()); }
    }).start();
  }

  /** Loudness per 20 ms window (RMS, 0..1) so the web layer can find silences. */
  @PluginMethod
  public void audioEnvelope(PluginCall call) {
    final File inF = safe(call.getString("path", ""), mediaDir());
    new Thread(() -> {
      try {
        if (inF == null || !inF.exists()) { call.reject("bad path"); return; }
        float[] pcm = AudioDecoder.decode16kMono(inF.getAbsolutePath(), MAX_ANALYSIS_MS);
        int w = 320; int n = pcm.length / w;
        org.json.JSONArray arr = new org.json.JSONArray();
        for (int i = 0; i < n; i++) {
          double sum = 0;
          for (int j = 0; j < w; j++) { float x = pcm[i * w + j]; sum += x * x; }
          arr.put(Math.round(Math.sqrt(sum / w) * 10000) / 10000.0);
        }
        JSObject r = new JSObject(); r.put("env", arr); r.put("stepMs", 20); call.resolve(r);
      } catch (AudioDecoder.TooLong e) { call.reject(e.getMessage());
      } catch (OutOfMemoryError e) { call.reject("الذاكرة مش كفاية للملف ده");
      } catch (Throwable e) { call.reject("analysis failed: " + e.getMessage()); }
    }).start();
  }

  @PluginMethod
  public void cancelExport(PluginCall call) {
    main.post(() -> {
      cancelReq = true;
      if (transformer != null) { try { transformer.cancel(); } catch (Throwable ignored) {} }
      PluginCall ec = exportCall; File o = exportOut;
      endExport();
      if (o != null) o.delete();
      if (ec != null) ec.reject("cancelled");
      call.resolve();
    });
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

  private static final java.util.Set<String> REDIRECT_HOSTS = new java.util.HashSet<>(java.util.Arrays.asList(
      "github.com", "objects.githubusercontent.com", "release-assets.githubusercontent.com"));
  private static final String ASSET_PREFIX = "/Abanoub-Nassif/bob-montag/releases/download/";
  private static final long MAX_APK = 200L * 1024 * 1024;

  private static boolean validStart(String url) {
    try {
      if (url == null || url.contains("@") || url.contains("..")) return false;
      java.net.URI u = new java.net.URI(url).normalize();
      return "https".equals(u.getScheme()) && "github.com".equals(u.getHost()) && u.getPort() == -1 && u.getUserInfo() == null
          && u.getPath() != null && u.getPath().startsWith(ASSET_PREFIX) && !u.getPath().contains("..");
    } catch (Exception e) { return false; }
  }

  /** Opens url, following redirects by hand and only to GitHub hosts over https. Caller disconnects. */
  private static HttpURLConnection openGithub(String url) throws Exception {
    String cur = url;
    for (int hop = 0; hop < 5; hop++) {
      java.net.URI u = new java.net.URI(cur);
      if (!"https".equals(u.getScheme()) || u.getHost() == null || !REDIRECT_HOSTS.contains(u.getHost().toLowerCase(java.util.Locale.ROOT)) || u.getUserInfo() != null)
        throw new Exception("redirect not allowed");
      HttpURLConnection c = (HttpURLConnection) u.toURL().openConnection();
      c.setInstanceFollowRedirects(false); c.setConnectTimeout(15000); c.setReadTimeout(30000);
      int code = c.getResponseCode();
      if (code >= 300 && code < 400) {
        String loc = c.getHeaderField("Location"); c.disconnect();
        if (loc == null) throw new Exception("bad redirect");
        cur = u.resolve(loc).toString();
        continue;
      }
      if (code != 200) { c.disconnect(); throw new Exception("http " + code); }
      return c;
    }
    throw new Exception("too many redirects");
  }

  private static String hex(byte[] b) { StringBuilder sb = new StringBuilder(); for (byte x : b) sb.append(String.format("%02x", x)); return sb.toString(); }

  /** Downloads the release APK into app cache after checking it against the published SHA-256. */
  @PluginMethod
  public void downloadApk(PluginCall call) {
    final String url = call.getString("url");
    final String shaUrl = call.getString("shaUrl");
    if (!validStart(url) || !validStart(shaUrl)) { call.reject("bad url"); return; }
    new Thread(() -> {
      File out = new File(updatesDir(), "update.apk");
      File tmp = new File(updatesDir(), "update.apk.part");
      HttpURLConnection c = null;
      try {
        String want;
        HttpURLConnection sc = openGithub(shaUrl);
        try (InputStream in = sc.getInputStream()) {
          byte[] b = new byte[200]; int n = 0, r;
          while (n < b.length && (r = in.read(b, n, b.length - n)) > 0) n += r;
          want = new String(b, 0, n, "US-ASCII").trim().split("\\s+")[0].toLowerCase(java.util.Locale.ROOT);
        } finally { sc.disconnect(); }
        if (!want.matches("[0-9a-f]{64}")) throw new Exception("bad checksum file");
        c = openGithub(url);
        long total = c.getContentLengthLong();
        if (total > MAX_APK) throw new Exception("file too large");
        java.security.MessageDigest md = java.security.MessageDigest.getInstance("SHA-256");
        long got = 0, lastNote = 0;
        try (InputStream in = c.getInputStream(); OutputStream os = new FileOutputStream(tmp)) {
          byte[] buf = new byte[1 << 16]; int n;
          while ((n = in.read(buf)) > 0) {
            got += n;
            if (got > MAX_APK) throw new Exception("file too large");
            os.write(buf, 0, n); md.update(buf, 0, n);
            long now = System.currentTimeMillis();
            if (now - lastNote > 250) {
              lastNote = now;
              JSObject o = new JSObject(); o.put("got", got); o.put("total", total); notifyListeners("updateProgress", o);
            }
          }
        }
        if (!hex(md.digest()).equals(want)) throw new Exception("checksum mismatch");
        out.delete();
        if (!tmp.renameTo(out)) throw new Exception("rename failed");
        JSObject r = new JSObject(); r.put("path", out.getAbsolutePath()); r.put("bytes", out.length()); call.resolve(r);
      } catch (Throwable e) {
        tmp.delete();
        call.reject("download failed: " + e.getMessage());
      } finally { if (c != null) c.disconnect(); }
    }).start();
  }

  @SuppressWarnings("deprecation")
  private static android.content.pm.Signature[] signersOf(PackageInfo pi) {
    if (android.os.Build.VERSION.SDK_INT >= 28) {
      return pi.signingInfo == null ? null : pi.signingInfo.getApkContentsSigners();
    }
    return pi.signatures;
  }

  @SuppressWarnings("deprecation")
  @PluginMethod
  public void installApk(PluginCall call) {
    try {
      File f = new File(updatesDir(), "update.apk"); // fixed path: the JS-supplied path is ignored
      if (!f.exists()) { call.reject("missing file"); return; }
      android.content.pm.PackageManager pm = getContext().getPackageManager();
      int flags = android.os.Build.VERSION.SDK_INT >= 28 ? android.content.pm.PackageManager.GET_SIGNING_CERTIFICATES : android.content.pm.PackageManager.GET_SIGNATURES;
      PackageInfo np = pm.getPackageArchiveInfo(f.getAbsolutePath(), flags);
      PackageInfo cp = pm.getPackageInfo(getContext().getPackageName(), flags);
      if (np == null || !getContext().getPackageName().equals(np.packageName)) { f.delete(); call.reject("wrong package"); return; }
      if (Build_code(np) <= Build_code(cp)) { f.delete(); call.reject("not newer"); return; }
      android.content.pm.Signature[] a = signersOf(np), b = signersOf(cp);
      boolean same = a != null && b != null && a.length > 0 && a.length == b.length;
      if (same) for (int i = 0; i < a.length; i++) if (!a[i].equals(b[i])) same = false;
      if (!same) { f.delete(); call.reject("signature mismatch"); return; }
      if (android.os.Build.VERSION.SDK_INT >= 26 && !pm.canRequestPackageInstalls()) {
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
    } catch (Throwable e) { call.reject(e.getMessage()); }
  }

  @PluginMethod
  public void fileExists(PluginCall call) {
    File f = safe(call.getString("path", ""), mediaDir(), updatesDir(), exportDir());
    boolean ex = f != null && f.exists();
    JSObject o = new JSObject(); o.put("exists", ex); o.put("bytes", ex ? f.length() : 0); call.resolve(o);
  }

  /** Deletes a copied media file (project delete). Only files inside the media folder. */
  @PluginMethod
  public void deleteMedia(PluginCall call) {
    File f = safe(call.getString("path", ""), mediaDir());
    if (f != null) f.delete();
    call.resolve();
  }
}
