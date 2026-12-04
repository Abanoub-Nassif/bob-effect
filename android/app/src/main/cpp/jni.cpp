#include <jni.h>
#include <string>
#include <vector>
#include "whisper.h"

extern "C" {
JNIEXPORT jlong JNICALL Java_app_bobmontag_editor_Whisper_init(JNIEnv *env, jclass, jstring path) {
  const char *p = env->GetStringUTFChars(path, nullptr);
  if (!p) return 0;
  whisper_context_params cp = whisper_context_default_params();
  cp.use_gpu = false;
  whisper_context *ctx = whisper_init_from_file_with_params(p, cp);
  env->ReleaseStringUTFChars(path, p);
  return (jlong) ctx;
}
JNIEXPORT void JNICALL Java_app_bobmontag_editor_Whisper_free(JNIEnv *, jclass, jlong ctx) {
  if (ctx) whisper_free((whisper_context *) ctx);
}
// Returns lines "startMs|endMs|text\n"
JNIEXPORT jbyteArray JNICALL Java_app_bobmontag_editor_Whisper_run(JNIEnv *env, jclass, jlong ctxp, jfloatArray pcm, jstring lang, jint threads, jint maxLen) {
  whisper_context *ctx = (whisper_context *) ctxp;
  jsize n = env->GetArrayLength(pcm);
  jfloat *d = env->GetFloatArrayElements(pcm, nullptr);
  if (!d) return nullptr;
  const char *l = env->GetStringUTFChars(lang, nullptr);
  if (!l) { env->ReleaseFloatArrayElements(pcm, d, JNI_ABORT); return nullptr; }
  whisper_full_params wp = whisper_full_default_params(WHISPER_SAMPLING_GREEDY);
  wp.print_realtime = false; wp.print_progress = false; wp.print_timestamps = false; wp.print_special = false;
  wp.translate = false; wp.single_segment = false; wp.no_context = true;
  wp.n_threads = threads; wp.language = l;
  wp.token_timestamps = true; wp.max_len = maxLen; wp.split_on_word = true;
  wp.greedy.best_of = 1;
  int rc = whisper_full(ctx, wp, d, n);
  std::string out;
  if (rc == 0) {
    int ns = whisper_full_n_segments(ctx);
    for (int i = 0; i < ns; i++) {
      out += std::to_string(whisper_full_get_segment_t0(ctx, i) * 10) + "|" + std::to_string(whisper_full_get_segment_t1(ctx, i) * 10) + "|" + whisper_full_get_segment_text(ctx, i) + "\n";
    }
  } else out = "ERR" + std::to_string(rc);
  env->ReleaseStringUTFChars(lang, l);
  env->ReleaseFloatArrayElements(pcm, d, JNI_ABORT);
  // Raw bytes: whisper can cut a multi-byte UTF-8 character; Java decodes them safely.
  jbyteArray arr = env->NewByteArray((jsize) out.size());
  if (arr) env->SetByteArrayRegion(arr, 0, (jsize) out.size(), (const jbyte *) out.data());
  return arr;
}
}
