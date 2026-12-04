#!/usr/bin/env python3
"""Wire Nova Motion's screen-orientation setting to the Android activity (Java + JNI)."""
import re
import sys
from pathlib import Path

android_dir, app = Path(sys.argv[1]), sys.argv[2]
if app != "effectcraft":
    sys.exit(0)

java_methods = """    public int getNovaOrientation() {
        return getSharedPreferences("artcraft_prefs", MODE_PRIVATE).getInt("nova_orientation", 0);
    }

    public void setNovaOrientation(final int mode) {
        getSharedPreferences("artcraft_prefs", MODE_PRIVATE).edit().putInt("nova_orientation", mode).apply();
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                int o = android.content.pm.ActivityInfo.SCREEN_ORIENTATION_FULL_SENSOR;
                if (mode == 1) {
                    o = android.content.pm.ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE;
                } else if (mode == 2) {
                    o = android.content.pm.ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT;
                }
                setRequestedOrientation(o);
            }
        });
    }

"""
done = False
for j in android_dir.rglob("*.java"):
    t = j.read_text(encoding="utf-8")
    if "public void setImmersiveFullscreen" in t and "setNovaOrientation" not in t:
        t = t.replace("    public void setImmersiveFullscreen", java_methods + "    public void setImmersiveFullscreen", 1)
        j.write_text(t, encoding="utf-8")
        done = True
    elif "setNovaOrientation" in t:
        done = True
if not done:
    sys.exit("Nova Motion: no activity Java file with setImmersiveFullscreen found")

lib_rs = android_dir / "src" / "lib.rs"
text = lib_rs.read_text(encoding="utf-8")
if "init_nova_orientation" not in text:
    ui = "effectcraft_ui_egui"
    helper = f"""
fn init_nova_orientation(app: &android_activity::AndroidApp) {{
    use jni::{{jni_sig, jni_str, JavaVM, objects::{{JObject, JValue}}}};
    let jvm = unsafe {{ JavaVM::from_raw(app.vm_as_ptr() as *mut _) }};
    let activity_raw = app.activity_as_ptr() as jni::sys::jobject;
    let saved = jvm
        .attach_current_thread(|env| -> jni::errors::Result<i32> {{
            let activity = unsafe {{ env.as_cast_raw::<JObject>(&activity_raw)? }};
            env.call_method(&*activity, jni_str!("getNovaOrientation"), jni_sig!("()I"), &[])?.i()
        }})
        .unwrap_or(0);
    let app_for_cb = app.clone();
    {ui}::mobile::set_orientation_handler(move |mode| {{
        let jvm = unsafe {{ JavaVM::from_raw(app_for_cb.vm_as_ptr() as *mut _) }};
        let activity_raw = app_for_cb.activity_as_ptr() as jni::sys::jobject;
        let _ = jvm.attach_current_thread(|env| -> jni::errors::Result<()> {{
            let activity = unsafe {{ env.as_cast_raw::<JObject>(&activity_raw)? }};
            env.call_method(&*activity, jni_str!("setNovaOrientation"), jni_sig!("(I)V"), &[JValue::Int(mode as i32)])?;
            Ok(())
        }});
    }});
    {ui}::mobile::set_orientation_choice(saved.clamp(0, 2) as u8);
}}
"""
    text = text + "\n" + helper
    m = re.search(r"(?:pub\s+)?fn android_main\s*\(\s*([a-zA-Z0-9_]+)\s*:\s*(?:android_activity::)?AndroidApp\s*\)\s*\{", text)
    if not m:
        sys.exit("Nova Motion: android_main not found")
    text = text[: m.end()] + f"\n    init_nova_orientation(&{m.group(1)});" + text[m.end():]
    lib_rs.write_text(text, encoding="utf-8")
print("Nova Motion: orientation wired")
