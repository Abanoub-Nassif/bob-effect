package app.bobmontag.editor;

/** JNI bridge to whisper.cpp (MIT, ggml authors). Model runs fully on device. */
public class Whisper {
  static { System.loadLibrary("bobwhisper"); }
  public static native long init(String modelPath);
  public static native void free(long ctx);
  public static native byte[] run(long ctx, float[] pcm, String lang, int threads, int maxLen);
}
