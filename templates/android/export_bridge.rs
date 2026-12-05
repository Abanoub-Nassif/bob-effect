//! Runtime bridge for the app's export folder and for publishing a finished render.
//!
//! Zero dependencies beyond `std`, so it compiles in the shared desktop/Android `ui-egui` crate.
//! On Android the shell registers the handlers (they talk to the Activity over JNI: the render
//! folder is the app's own external storage, and a finished file is inserted into the shared
//! Movies/Bob Effect collection through MediaStore). On the desktop, and in a checkout without the
//! builder, nothing is registered and the export page falls back to a temporary folder.

use std::sync::Mutex;

type DirHandler = Box<dyn Fn() -> Option<String> + Send>;
type PublishHandler = Box<dyn Fn(&str, &str, &str) -> Option<String> + Send>;

static DIR: Mutex<Option<DirHandler>> = Mutex::new(None);
static PUBLISH: Mutex<Option<PublishHandler>> = Mutex::new(None);

/// Register the Android handlers. Called once by the shell, before the UI is built.
pub fn set_handlers(dir: DirHandler, publish: PublishHandler) {
    if let Ok(mut guard) = DIR.lock() {
        *guard = Some(dir);
    }
    if let Ok(mut guard) = PUBLISH.lock() {
        *guard = Some(publish);
    }
}

/// The folder renders are written to, when the platform provides one.
pub fn export_dir() -> Option<String> {
    let guard = DIR.lock().ok()?;
    let handler = guard.as_ref()?;
    handler()
}

/// Publish a finished render into the device's shared Movies collection. Returns where it landed.
pub fn publish(path: &str, name: &str, mime: &str) -> Option<String> {
    let guard = PUBLISH.lock().ok()?;
    let handler = guard.as_ref()?;
    handler(path, name, mime)
}
