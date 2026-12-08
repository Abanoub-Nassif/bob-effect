#!/usr/bin/env bash
# Default export locations — the app's own external folder.
#
# Desktop apps resolve their Pictures/Movies/Documents folders through the XDG user
# directories. Android has no such variables, so an app that falls back to its own
# sandbox (or to Download) exports where the user may not look. Point the variables at
# folders the app can always write — /storage/emulated/0/Android/media/<pkg>/... — and an
# app that honours them exports there. The shared Pictures/Movies folders are NOT used:
# without "All files access" (which this app does not ask for) a write there fails on
# Android 10+, so pointing the variables at them only produced failed exports. Finished
# renders are published into Movies/Bob Effect through MediaStore by the export page.
#
# The edit is guarded and idempotent, and runs on the staged Android shell, so it
# covers both the generated launchers and the per-app adapters.
#
# Usage: export_paths.sh <android-dir>
set -euo pipefail

ANDROID_DIR="${1:?android dir}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

python3 - "$ROOT" "$ANDROID_DIR" <<'PY'
from pathlib import Path
import re
import sys
import tomllib

root, android_dir = Path(sys.argv[1]), Path(sys.argv[2])
shell = android_dir / "src" / "lib.rs"
if not shell.is_file():
    sys.exit(0)

try:
    meta = tomllib.loads((android_dir / "Cargo.toml").read_text())
    package = meta["package"]["metadata"]["android"]["package"]
except Exception:
    package = ""
if not package:
    print("  No package name in the launcher manifest; skipping the default export folders.")
    sys.exit(0)

text = shell.read_text()
if "XDG_PICTURES_DIR" in text:
    print("  Default export folders already set.")
    sys.exit(0)

anchor = 'std::env::set_var("XDG_CACHE_HOME"'
if anchor not in text:
    print("  No XDG cache setup found; skipping the default export folders.")
    sys.exit(0)

# Derived on the device from the app's own external files dir (.../Android/data/<pkg>/files), so
# secondary users and work profiles get their own storage root instead of /storage/emulated/0.
lines_all = text.splitlines(keepends=True)
anchor_at = next((i for i, l in enumerate(lines_all) if anchor in l), -1)
head = "".join(lines_all[: anchor_at + 1])
# The AndroidApp parameter of the function that holds the anchor line (its name varies).
fn_params = list(re.finditer(r"fn\s+\w+\s*\(\s*(\w+)\s*:\s*&?\s*(?:android_activity::)?AndroidApp\b", head))
if not fn_params:
    print("  No AndroidApp parameter found before the XDG setup; skipping the default export folders.")
    sys.exit(0)
app_name = fn_params[-1].group(1)
media_root_expr = (
    app_name + ".external_data_path()"
    ".and_then(|p| p.ancestors().nth(3).map(|android| android.join(\"media\").join(\"" + package + "\")))"
    ".unwrap_or_else(|| std::path::PathBuf::from(\"/storage/emulated/0/Android/media/" + package + "\"))"
)
pairs = (
    ("XDG_PICTURES_DIR", "Pictures"),
    ("XDG_VIDEOS_DIR", "Movies"),
    ("XDG_MUSIC_DIR", "Music"),
    ("XDG_DOCUMENTS_DIR", "Documents"),
    ("XDG_DOWNLOAD_DIR", "Download"),
)
block = (
    "        // The app's own external folder: writable with no storage permission, so an app\n"
    "        // that honours the XDG user directories exports inside its own space instead of\n"
    "        // failing on a shared folder it cannot write on Android 10+.\n"
    f"        let media_root: std::path::PathBuf = {media_root_expr};\n"
    "        for (var, sub) in [\n"
    + "".join(f'            ("{var}", "{sub}"),\n' for var, sub in pairs)
    + "        ] {\n"
    "            let dir = media_root.join(sub);\n"
    "            let _ = std::fs::create_dir_all(&dir);\n"
    "            std::env::set_var(var, &dir);\n"
    "        }\n"
)

lines = text.splitlines(keepends=True)
for i, line in enumerate(lines):
    if anchor in line:
        lines.insert(i + 1, block)
        shell.write_text("".join(lines))
        print(f"  Set the default export folders inside the app's own storage (Android/media/{package} on the device).")
        break
PY
