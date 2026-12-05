//! Runtime bridge for the app's export folder and for publishing a finished render.
//!
//! Zero dependencies beyond `std`, so it compiles in the shared desktop/Android `ui-egui` crate.
//! On Android the shell registers the handlers (they talk to the Activity over JNI: the render
//! folder is the app's own external storage, and a finished file is copied into the shared media
//! collection through MediaStore on a background thread). On the desktop, and in a checkout
//! without the builder, nothing is registered and the export page falls back to a temporary folder.

use std::sync::Mutex;

type DirHandler = Box<dyn Fn() -> Option<String> + Send>;
/// Start publishing one file. Returns "queued", "denied" (the platform wants a permission first)
/// or an empty string when there is nothing to publish.
type PublishHandler = Box<dyn Fn(&str, &str, &str) -> Option<String> + Send>;
/// Read back a finished publish: "OK:<folder>/<name>", "ERR:<message>", or nothing yet.
type PollHandler = Box<dyn Fn() -> Option<String> + Send>;

static DIR: Mutex<Option<DirHandler>> = Mutex::new(None);
static PUBLISH: Mutex<Option<PublishHandler>> = Mutex::new(None);
static POLL: Mutex<Option<PollHandler>> = Mutex::new(None);

/// Register the Android handlers. Called once by the shell, before the UI is built.
pub fn set_handlers(dir: DirHandler, publish: PublishHandler, poll: PollHandler) {
    if let Ok(mut guard) = DIR.lock() {
        *guard = Some(dir);
    }
    if let Ok(mut guard) = PUBLISH.lock() {
        *guard = Some(publish);
    }
    if let Ok(mut guard) = POLL.lock() {
        *guard = Some(poll);
    }
}

/// The folder renders are written to, when the platform provides one.
pub fn export_dir() -> Option<String> {
    let guard = DIR.lock().ok()?;
    let handler = guard.as_ref()?;
    handler()
}

/// Start publishing a finished render. The copy happens off the frame loop; poll for the answer.
pub fn publish(path: &str, name: &str, mime: &str) -> Option<String> {
    let guard = PUBLISH.lock().ok()?;
    let handler = guard.as_ref()?;
    handler(path, name, mime)
}

/// The answer to a publish that has finished, if one has.
pub fn poll() -> Option<String> {
    let guard = POLL.lock().ok()?;
    let handler = guard.as_ref()?;
    handler()
}
