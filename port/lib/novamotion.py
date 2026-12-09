#!/usr/bin/env python3
"""Nova Motion source patches for the EffectCraft checkout (touch shell for phone and tablet)."""
import sys
from pathlib import Path

root, src, app = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3]
if app != "effectcraft":
    sys.exit(0)

ui = src / "crates" / "ui-egui" / "src"


def edit(path: Path, old: str, new: str) -> None:
    text = path.read_text(encoding="utf-8")
    if new in text:
        return
    if old not in text:
        sys.exit(f"Nova Motion patch anchor not found in {path}: {old[:60]!r}")
    path.write_text(text.replace(old, new, 1), encoding="utf-8")


(ui / "mobile.rs").write_text((root / "templates" / "novamotion" / "mobile.rs").read_text(encoding="utf-8"), encoding="utf-8")
# The app mark is embedded by mobile.rs with include_bytes!, so it has to sit next to it.
(ui / "bob-tile.png").write_bytes((root / "templates" / "novamotion" / "bob-tile.png").read_bytes())
# Inter Bold, the shell's heavy face, and the licence it ships under, both embedded by mobile.rs.
for name in ("Inter-Bold.ttf", "Inter-OFL.txt"):
    (ui / name).write_bytes((root / "templates" / "novamotion" / name).read_bytes())
lib_rs = ui / "lib.rs"
t = lib_rs.read_text(encoding="utf-8")
if "pub mod mobile;" not in t:
    lib_rs.write_text(t.rstrip() + "\npub mod mobile;\n", encoding="utf-8")

if not (ui / "android_fullscreen.rs").exists():
    # host test checkouts have no builder patches: provide the module the shell's Settings page uses
    (ui / "android_fullscreen.rs").write_text((root / "templates" / "android" / "android_fullscreen.rs").read_text(encoding="utf-8"), encoding="utf-8")
    t = lib_rs.read_text(encoding="utf-8")
    if "mod android_fullscreen;" not in t:
        lib_rs.write_text(t.rstrip() + "\npub mod android_fullscreen;\n", encoding="utf-8")

(ui / "export_bridge.rs").write_text(
    (root / "templates" / "android" / "export_bridge.rs").read_text(encoding="utf-8"), encoding="utf-8"
)
t = lib_rs.read_text(encoding="utf-8")
if "mod export_bridge;" not in t:
    lib_rs.write_text(t.rstrip() + "\npub mod export_bridge;\n", encoding="utf-8")

edit(ui / "dock_ui.rs", "    fn panel_body(&mut self,", "    pub(crate) fn panel_body(&mut self,")

frame = ui / "app" / "frame.rs"
edit(frame, "        if self.ui.show_menu_bar {\n", "        let nova_shell = crate::mobile::active(full);\n        if self.ui.show_menu_bar && !nova_shell {\n")
edit(frame, "        header::show(self, ui, header);\n", "        if !nova_shell {\n            header::show(self, ui, header);\n        }\n")
edit(frame, "        self.dock_area(ui, body);\n", "        if nova_shell {\n            crate::mobile::show(self, ui, full);\n        } else {\n            self.dock_area(ui, body);\n        }\n")
edit(frame, "egui::pos2(full.min.x + 16.0, full.max.y - 44.0 - lift)", "egui::pos2(full.min.x + 16.0, full.max.y - 44.0 - lift - crate::mobile::toast_lift(full))")
print("Nova Motion: touch shell installed")
