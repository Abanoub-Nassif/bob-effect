//! Nova Motion: a touch-first shell (phone and tablet looks) over the EffectCraft panels.
//! Added by the Nova Motion builder; the engine and the panel bodies are unchanged.

use std::sync::atomic::{AtomicU8, Ordering};

use egui::{Align2, Color32, FontId, Rect, Sense, Ui, pos2, vec2};
use serde_json::json;

use crate::dock::PanelKind;
use crate::{EffectcraftApp, panels};

/// 0 Auto, 1 Phone, 2 Tablet, 3 Desktop (the original EffectCraft workspace).
static LAYOUT: AtomicU8 = AtomicU8::new(0);
/// 0 Auto-rotate, 1 Landscape, 2 Portrait.
static ORIENT: AtomicU8 = AtomicU8::new(0);
static PAGE: AtomicU8 = AtomicU8::new(0);
static SHEET: AtomicU8 = AtomicU8::new(0);
static EDIT_TAB: AtomicU8 = AtomicU8::new(0);

pub const APP_NAME: &str = "Nova Motion";
pub const APP_VERSION: &str = env!("CARGO_PKG_VERSION");
pub const RELEASES_URL: &str = "https://github.com/Abanoub-Nassif/nova-motion/releases";

#[derive(Clone, Copy, PartialEq, Eq)]
enum Look {
    Phone,
    Tablet,
    Desktop,
}

const P_PREVIEW: u8 = 0;
const P_LAYERS: u8 = 1;
const P_EDIT: u8 = 2;
const P_EFFECTS: u8 = 3;
const P_MEDIA: u8 = 4;
const P_MORE: u8 = 5;
const P_SETTINGS: u8 = 6;
const P_UPDATES: u8 = 7;
const P_ABOUT: u8 = 8;

/// The orientation the user chose in Settings (0 auto, 1 landscape, 2 portrait). The Android
/// launcher reads it to lock the screen.
pub fn orientation_choice() -> u8 {
    ORIENT.load(Ordering::Relaxed)
}

pub fn set_orientation_choice(v: u8) {
    ORIENT.store(v.min(2), Ordering::Relaxed);
    if let Ok(g) = ORIENT_HANDLER.lock()
        && let Some(h) = g.as_ref()
    {
        h(v.min(2));
    }
}

static ORIENT_HANDLER: std::sync::Mutex<Option<Box<dyn Fn(u8) + Send + Sync>>> = std::sync::Mutex::new(None);

/// The launcher registers how to lock the screen (0 auto, 1 landscape, 2 portrait).
pub fn set_orientation_handler(h: impl Fn(u8) + Send + Sync + 'static) {
    if let Ok(mut g) = ORIENT_HANDLER.lock() {
        *g = Some(Box::new(h));
    }
}

fn look_for(full: Rect) -> Look {
    match LAYOUT.load(Ordering::Relaxed) {
        1 => Look::Phone,
        2 => Look::Tablet,
        3 => Look::Desktop,
        _ => {
            if cfg!(target_os = "android") || std::env::var_os("NOVA_FORCE_TOUCH").is_some() {
                if full.width().min(full.height()) < 600.0 { Look::Phone } else { Look::Tablet }
            } else {
                Look::Desktop
            }
        }
    }
}

/// Whether the touch shell replaces the desktop workspace for a window of this size.
pub fn active(full: Rect) -> bool {
    look_for(full) != Look::Desktop
}

struct Pal {
    bg: Color32,
    bar: Color32,
    card: Color32,
    accent: Color32,
    text: Color32,
    dim: Color32,
    line: Color32,
}

fn pal(app: &EffectcraftApp) -> Pal {
    let t = app.tokens;
    Pal { bg: t.app_bg, bar: t.header_bg, card: t.panel_bg, accent: t.accent, text: t.text, dim: t.text_dim, line: t.separator }
}

#[cfg(test)]
fn a11y(label: &str) -> String {
    format!("nova:{label}")
}

#[cfg(not(test))]
fn a11y(label: &str) -> String {
    label.to_string()
}

fn font(size: f32) -> FontId {
    FontId::proportional(size)
}

/// A flat touch button; returns true when tapped.
fn tap(ui: &mut Ui, id: &str, r: Rect, label: &str, on: bool, p: &Pal, size: f32) -> bool {
    let resp = ui.interact(r, egui::Id::new(("nova", id)), Sense::click());
    resp.widget_info(|| egui::WidgetInfo::labeled(egui::WidgetType::Button, true, a11y(label)));
    let fill = if on { p.accent.gamma_multiply(0.30) } else if resp.hovered() || resp.is_pointer_button_down_on() { p.line } else { Color32::TRANSPARENT };
    ui.painter().rect_filled(r.shrink(2.0), 10.0, fill);
    let col = if on { p.accent } else { p.text };
    ui.painter().text(r.center(), Align2::CENTER_CENTER, label, font(size), col);
    resp.clicked()
}

fn run(app: &mut EffectcraftApp, ctx: &egui::Context, id: &str) {
    if let Err(e) = crate::menus::invoke(app, ctx, id, json!({})) {
        app.ui.status = e;
    }
}

/// Draw the shell filling `full`.
pub fn show(app: &mut EffectcraftApp, ui: &mut Ui, full: Rect) {
    let ctx = ui.ctx().clone();
    let look = look_for(full);
    let p = pal(app);
    let phone = look == Look::Phone;
    ui.painter().rect_filled(full, 0.0, p.bg);

    let bar_h = if phone { 52.0 } else { 60.0 };
    let bar = Rect::from_min_size(full.min, vec2(full.width(), bar_h));
    ui.painter().rect_filled(bar, 0.0, p.bar);
    ui.painter().text(pos2(bar.min.x + 16.0, bar.center().y), Align2::LEFT_CENTER, APP_NAME, font(if phone { 18.0 } else { 20.0 }), p.text);
    let btn = if phone { 46.0 } else { 52.0 };
    let mut x = bar.max.x - 6.0 - btn;
    if !app.ui.start_screen {
        if tap(ui, "add", Rect::from_min_size(pos2(x, bar.min.y + 4.0), vec2(btn, bar_h - 8.0)), "+", false, &p, 26.0) {
            SHEET.store(1, Ordering::Relaxed);
        }
        x -= btn;
        if tap(ui, "redo", Rect::from_min_size(pos2(x, bar.min.y + 4.0), vec2(btn, bar_h - 8.0)), "Redo", false, &p, 12.0) {
            run(app, &ctx, "edit.redo");
        }
        x -= btn;
        if tap(ui, "undo", Rect::from_min_size(pos2(x, bar.min.y + 4.0), vec2(btn, bar_h - 8.0)), "Undo", false, &p, 12.0) {
            run(app, &ctx, "edit.undo");
        }
    }

    let nav_h = if phone { 58.0 } else { 0.0 };
    let rail_w = if phone { 0.0 } else { 92.0 };
    let body = Rect::from_min_max(pos2(full.min.x + rail_w, bar.max.y), pos2(full.max.x, full.max.y - nav_h));

    let page = PAGE.load(Ordering::Relaxed);
    if app.ui.start_screen && page < P_SETTINGS {
        home(app, ui, body, &p, phone);
    } else {
        match page {
            P_SETTINGS => settings_page(app, ui, body, &p),
            P_UPDATES => updates_page(app, ui, body, &p),
            P_ABOUT => about_page(app, ui, body, &p),
            P_MORE => more_page(app, ui, body, &p),
            _ => workspace(app, ui, body, page, look),
        }
    }

    // Navigation: bottom bar on phones, a side rail on tablets.
    let items: [(&str, u8); 6] = [("Preview", P_PREVIEW), ("Layers", P_LAYERS), ("Edit", P_EDIT), ("Effects", P_EFFECTS), ("Media", P_MEDIA), ("More", P_MORE)];
    if phone {
        let nav = Rect::from_min_max(pos2(full.min.x, full.max.y - nav_h), full.max);
        ui.painter().rect_filled(nav, 0.0, p.bar);
        let w = nav.width() / items.len() as f32;
        for (i, (label, id)) in items.iter().enumerate() {
            let r = Rect::from_min_size(pos2(nav.min.x + w * i as f32, nav.min.y), vec2(w, nav_h));
            let on = page == *id || (*id == P_MORE && page >= P_SETTINGS);
            if tap(ui, &format!("nav{id}"), r, label, on, &p, 12.5) {
                PAGE.store(*id, Ordering::Relaxed);
            }
        }
    } else {
        let rail = Rect::from_min_max(pos2(full.min.x, bar.max.y), pos2(full.min.x + rail_w, full.max.y));
        ui.painter().rect_filled(rail, 0.0, p.bar);
        for (i, (label, id)) in items.iter().enumerate() {
            let r = Rect::from_min_size(pos2(rail.min.x + 4.0, rail.min.y + 8.0 + 62.0 * i as f32), vec2(rail_w - 8.0, 56.0));
            let on = page == *id || (*id == P_MORE && page >= P_SETTINGS);
            if tap(ui, &format!("nav{id}"), r, label, on, &p, 13.0) {
                PAGE.store(*id, Ordering::Relaxed);
            }
        }
    }

    if SHEET.load(Ordering::Relaxed) == 1 {
        add_sheet(app, ui, full, &p, phone);
    }
    if !app.ui.status.is_empty() {
        let r = Rect::from_min_size(pos2(full.min.x + 8.0, full.max.y - nav_h - 30.0), vec2(full.width() - 16.0, 26.0));
        ui.painter().rect_filled(r, 8.0, p.card);
        let s: String = app.ui.status.chars().take(110).collect();
        ui.painter().text(r.left_center() + vec2(10.0, 0.0), Align2::LEFT_CENTER, s, font(12.0), p.dim);
    }
}

fn panel(app: &mut EffectcraftApp, ui: &mut Ui, kind: PanelKind, r: Rect) {
    app.ui.focused = kind;
    app.panel_body(ui, kind, r);
}

fn workspace(app: &mut EffectcraftApp, ui: &mut Ui, body: Rect, page: u8, look: Look) {
    let viewer = panels::viewers::active_panel(app);
    let landscape = body.width() > body.height();
    let gap = 4.0;
    match (look, page) {
        // Phone: the Preview page is the viewer with a short timeline under it.
        (Look::Phone, P_PREVIEW) => {
            if landscape {
                let w = (body.width() * 0.6).floor();
                panel(app, ui, viewer, Rect::from_min_max(body.min, pos2(body.min.x + w - gap, body.max.y)));
                panel(app, ui, PanelKind::Timeline, Rect::from_min_max(pos2(body.min.x + w, body.min.y), body.max));
            } else {
                let h = (body.height() * 0.5).floor();
                panel(app, ui, viewer, Rect::from_min_max(body.min, pos2(body.max.x, body.min.y + h - gap)));
                panel(app, ui, PanelKind::Timeline, Rect::from_min_max(pos2(body.min.x, body.min.y + h), body.max));
            }
        }
        (Look::Phone, P_LAYERS) => panel(app, ui, PanelKind::Timeline, body),
        (Look::Phone, P_EFFECTS) => panel(app, ui, PanelKind::EffectsPresets, body),
        (Look::Phone, P_MEDIA) => panel(app, ui, PanelKind::Project, body),
        (Look::Phone, _) => edit_pages(app, ui, body),
        // Tablet: the viewer stays visible; the chosen tool sits beside it (landscape) or below it (portrait).
        (_, _) => {
            let side = match page {
                P_LAYERS => PanelKind::Timeline,
                P_EFFECTS => PanelKind::EffectsPresets,
                P_MEDIA => PanelKind::Project,
                P_EDIT => PanelKind::Properties,
                _ => PanelKind::Timeline,
            };
            let (a, b) = if landscape {
                let w = (body.width() * 0.58).floor();
                (Rect::from_min_max(body.min, pos2(body.min.x + w - gap, body.max.y)), Rect::from_min_max(pos2(body.min.x + w, body.min.y), body.max))
            } else {
                let h = (body.height() * 0.45).floor();
                (Rect::from_min_max(body.min, pos2(body.max.x, body.min.y + h - gap)), Rect::from_min_max(pos2(body.min.x, body.min.y + h), body.max))
            };
            panel(app, ui, viewer, a);
            if page == P_EDIT {
                let (top, rest) = (Rect::from_min_size(b.min, vec2(b.width(), 44.0)), Rect::from_min_max(pos2(b.min.x, b.min.y + 44.0), b.max));
                edit_tabs(app, ui, top);
                edit_body(app, ui, rest);
            } else {
                panel(app, ui, side, b);
            }
        }
    }
}

fn edit_tabs(app: &mut EffectcraftApp, ui: &mut Ui, r: Rect) {
    let p = pal(app);
    let labels = ["Properties", "Effect controls", "Text"];
    let w = r.width() / labels.len() as f32;
    let cur = EDIT_TAB.load(Ordering::Relaxed);
    for (i, l) in labels.iter().enumerate() {
        let rr = Rect::from_min_size(pos2(r.min.x + w * i as f32, r.min.y), vec2(w, r.height()));
        if tap(ui, &format!("edit{i}"), rr, l, cur as usize == i, &p, 13.0) {
            EDIT_TAB.store(i as u8, Ordering::Relaxed);
        }
    }
}

fn edit_body(app: &mut EffectcraftApp, ui: &mut Ui, r: Rect) {
    let kind = match EDIT_TAB.load(Ordering::Relaxed) {
        1 => PanelKind::EffectControls,
        2 => PanelKind::Character,
        _ => PanelKind::Properties,
    };
    panel(app, ui, kind, r);
}

fn edit_pages(app: &mut EffectcraftApp, ui: &mut Ui, body: Rect) {
    let top = Rect::from_min_size(body.min, vec2(body.width(), 44.0));
    let rest = Rect::from_min_max(pos2(body.min.x, body.min.y + 44.0), body.max);
    edit_tabs(app, ui, top);
    edit_body(app, ui, rest);
}

fn home(app: &mut EffectcraftApp, ui: &mut Ui, body: Rect, p: &Pal, phone: bool) {
    let ctx = ui.ctx().clone();
    let short = body.height() < 480.0;
    let w = (body.width() - 32.0).min(520.0);
    let x = body.center().x - w / 2.0;
    let mut y = body.min.y + if short { 8.0 } else if phone { 28.0 } else { 56.0 };
    if !short {
        ui.painter().text(pos2(body.center().x, y), Align2::CENTER_TOP, "Make motion graphics", font(if phone { 24.0 } else { 30.0 }), p.text);
        y += if phone { 44.0 } else { 56.0 };
        ui.painter().text(pos2(body.center().x, y), Align2::CENTER_TOP, "Layers, effects, text and 3D objects", font(14.0), p.dim);
        y += 48.0;
    }
    let (bh, gap) = if short { (40.0, 48.0) } else { (56.0, 68.0) };
    for (label, cmd, primary) in [("New project", "file.newProject", true), ("Open project", "file.open", false), ("New composition", "app.newComp", false)] {
        let r = Rect::from_min_size(pos2(x, y), vec2(w, bh));
        let resp = ui.interact(r, egui::Id::new(("home", cmd)), Sense::click());
        resp.widget_info(|| egui::WidgetInfo::labeled(egui::WidgetType::Button, true, a11y(label)));
        let fill = if primary { p.accent } else { p.card };
        ui.painter().rect_filled(r, 14.0, if resp.hovered() { fill.gamma_multiply(1.1) } else { fill });
        ui.painter().text(r.center(), Align2::CENTER_CENTER, label, font(16.0), if primary { Color32::WHITE } else { p.text });
        if resp.clicked() {
            match crate::menus::invoke(app, &ctx, cmd, json!({})) {
                Err(e) => app.ui.status = e,
                Ok(r) if crate::menus::waits_on_dialog(&r) => {}
                Ok(_) => app.ui.start_screen = false,
            }
        }
        y += gap;
    }
    y += if short { 0.0 } else { 8.0 };
    let r = Rect::from_min_size(pos2(x, y), vec2(w, 44.0));
    if tap(ui, "home-settings", Rect::from_min_size(r.min, vec2(w / 2.0, 44.0)), "Settings", false, p, 14.0) {
        PAGE.store(P_SETTINGS, Ordering::Relaxed);
    }
    if tap(ui, "home-updates", Rect::from_min_size(pos2(r.min.x + w / 2.0, r.min.y), vec2(w / 2.0, 44.0)), "Updates", false, p, 14.0) {
        PAGE.store(P_UPDATES, Ordering::Relaxed);
    }
}

fn page_frame<R>(ui: &mut Ui, body: Rect, p: &Pal, title: &str, add: impl FnOnce(&mut Ui) -> R) {
    let back = Rect::from_min_size(body.min + vec2(6.0, 6.0), vec2(80.0, 40.0));
    if tap(ui, "back", back, "< Back", false, p, 14.0) {
        PAGE.store(P_MORE, Ordering::Relaxed);
    }
    ui.painter().text(pos2(back.max.x + 8.0, back.center().y), Align2::LEFT_CENTER, title, font(18.0), p.text);
    let inner = Rect::from_min_max(pos2(body.min.x + 16.0, body.min.y + 56.0), pos2(body.max.x - 16.0, body.max.y - 8.0));
    let mut child = ui.new_child(egui::UiBuilder::new().max_rect(inner).id_salt(("nova-page", title)));
    child.set_clip_rect(inner.intersect(ui.clip_rect()));
    egui::ScrollArea::vertical().auto_shrink([false, false]).show(&mut child, |ui| {
        ui.set_width(inner.width());
        add(ui);
    });
}

fn choice(ui: &mut Ui, label: &str, opts: &[&str], cur: u8) -> Option<u8> {
    let mut out = None;
    ui.label(egui::RichText::new(label).strong());
    ui.horizontal_wrapped(|ui| {
        for (i, o) in opts.iter().enumerate() {
            if ui.add(egui::Button::new(*o).selected(cur as usize == i).min_size(vec2(96.0, 40.0))).clicked() {
                out = Some(i as u8);
            }
        }
    });
    ui.add_space(14.0);
    out
}

fn more_page(app: &mut EffectcraftApp, ui: &mut Ui, body: Rect, p: &Pal) {
    let ctx = ui.ctx().clone();
    let two = body.height() < 480.0;
    let tw = (body.width() - 32.0).min(if two { 760.0 } else { 520.0 });
    let w = if two { (tw - 12.0) / 2.0 } else { tw };
    let x0 = body.center().x - tw / 2.0;
    let y0 = body.min.y + if two { 8.0 } else { 16.0 };
    let rh = if two { 44.0 } else { 52.0 };
    let step = if two { 52.0 } else { 60.0 };
    let rows: [(&str, &str); 7] = [
        ("Save project", "file.save"),
        ("Open project", "file.open"),
        ("New project", "file.newProject"),
        ("Export / render", "@render"),
        ("Settings", "@settings"),
        ("Updates", "@updates"),
        ("About", "@about"),
    ];
    for (i, (label, cmd)) in rows.into_iter().enumerate() {
        let (cx, cy) = if two { (x0 + (i % 2) as f32 * (w + 12.0), y0 + (i / 2) as f32 * step) } else { (x0, y0 + i as f32 * step) };
        let r = Rect::from_min_size(pos2(cx, cy), vec2(w, rh));
        let resp = ui.interact(r, egui::Id::new(("more", cmd)), Sense::click());
        resp.widget_info(|| egui::WidgetInfo::labeled(egui::WidgetType::Button, true, a11y(label)));
        ui.painter().rect_filled(r, 12.0, if resp.hovered() { p.line } else { p.card });
        ui.painter().text(r.left_center() + vec2(16.0, 0.0), Align2::LEFT_CENTER, label, font(15.0), p.text);
        if resp.clicked() {
            match cmd {
                "@render" => {
                    app.show_panel(PanelKind::RenderQueue);
                    run(app, &ctx, "comp.addToRenderQueue");
                }
                "@settings" => PAGE.store(P_SETTINGS, Ordering::Relaxed),
                "@updates" => PAGE.store(P_UPDATES, Ordering::Relaxed),
                "@about" => PAGE.store(P_ABOUT, Ordering::Relaxed),
                c => {
                    run(app, &ctx, c);
                    if c == "file.newProject" || c == "file.open" {
                        PAGE.store(P_PREVIEW, Ordering::Relaxed);
                    }
                }
            }
        }
    }
}

fn settings_page(app: &mut EffectcraftApp, ui: &mut Ui, body: Rect, p: &Pal) {
    let _ = app;
    page_frame(ui, body, p, "Settings", |ui| {
        if let Some(v) = choice(ui, "Layout", &["Auto", "Phone", "Tablet", "Desktop"], LAYOUT.load(Ordering::Relaxed)) {
            LAYOUT.store(v, Ordering::Relaxed);
        }
        if let Some(v) = choice(ui, "Screen orientation", &["Auto-rotate", "Landscape", "Portrait"], ORIENT.load(Ordering::Relaxed)) {
            set_orientation_choice(v);
        }
        ui.label("Desktop layout is the full EffectCraft workspace with docked panels. Use it with a keyboard and mouse.");
        ui.add_space(12.0);
        crate::android_fullscreen::ui(ui);
    });
}

fn updates_page(app: &mut EffectcraftApp, ui: &mut Ui, body: Rect, p: &Pal) {
    let ctx = ui.ctx().clone();
    let _ = app;
    page_frame(ui, body, p, "Updates", |ui| {
        ui.label(format!("{APP_NAME} version {APP_VERSION}"));
        ui.add_space(8.0);
        ui.label("New versions are published on the releases page. Download the APK there and install it over this one. Your projects stay.");
        ui.add_space(12.0);
        if ui.add(egui::Button::new("Open releases page").min_size(vec2(200.0, 44.0))).clicked() {
            ctx.open_url(egui::OpenUrl::new_tab(RELEASES_URL));
        }
        ui.add_space(8.0);
        ui.hyperlink_to(RELEASES_URL, RELEASES_URL);
        ui.add_space(18.0);
        ui.label(egui::RichText::new("What is new").strong());
        ui.label("- Phone and tablet layouts, with the viewer, layers, edit tools, effects and media one tap away.");
        ui.label("- Screen orientation setting.");
        ui.label("- 3D objects from the + button.");
    });
}

fn about_page(app: &mut EffectcraftApp, ui: &mut Ui, body: Rect, p: &Pal) {
    let _ = app;
    page_frame(ui, body, p, "About", |ui| {
        ui.label(egui::RichText::new(format!("{APP_NAME} {APP_VERSION}")).heading());
        ui.add_space(8.0);
        ui.label("A phone and tablet motion graphics app built on EffectCraft.");
        ui.add_space(8.0);
        ui.label("EffectCraft is open source (MIT or Apache-2.0). Nova Motion is an unofficial adaptation and is not made or endorsed by the EffectCraft or ArtCraft authors. The Android shell is based on MostafaXS1/artcraft-android (MIT).");
    });
}

/// The + sheet: things to add to the current composition, 3D objects first.
fn add_sheet(app: &mut EffectcraftApp, ui: &mut Ui, full: Rect, p: &Pal, phone: bool) {
    let ctx = ui.ctx().clone();
    let scrim = ui.interact(full, egui::Id::new("nova-scrim"), Sense::click());
    ui.painter().rect_filled(full, 0.0, Color32::from_black_alpha(140));
    let w = (full.width() - 24.0).min(460.0);
    let h = 6.0 * 58.0 + 70.0;
    let x = if phone { full.center().x - w / 2.0 } else { full.max.x - w - 12.0 };
    let r = Rect::from_min_size(pos2(x, full.min.y + 62.0), vec2(w, h));
    ui.painter().rect_filled(r, 16.0, p.card);
    ui.painter().text(r.min + vec2(16.0, 14.0), Align2::LEFT_TOP, "Add", font(17.0), p.text);
    let items: [(&str, &str); 6] = [
        ("3D object (cube, sphere, ...)", "@primitive"),
        ("Text", "layer.newText"),
        ("Solid (colour layer)", "layer.newSolid"),
        ("Null object", "layer.newNull"),
        ("Footage (video, image, audio)", "file.import"),
        ("New composition", "app.newComp"),
    ];
    let mut y = r.min.y + 50.0;
    let mut picked: Option<&str> = None;
    for (label, cmd) in items {
        let rr = Rect::from_min_size(pos2(r.min.x + 8.0, y), vec2(w - 16.0, 52.0));
        if tap(ui, &format!("add-{cmd}"), rr, label, false, p, 15.0) {
            picked = Some(cmd);
        }
        y += 58.0;
    }
    if let Some(cmd) = picked {
        SHEET.store(0, Ordering::Relaxed);
        if cmd == "@primitive" {
            if let Err(e) = panels::primitive_dialog::open(app) {
                app.ui.status = e;
            }
        } else {
            run(app, &ctx, cmd);
        }
    } else if scrim.clicked() && !r.contains(scrim.interact_pointer_pos().unwrap_or(pos2(-1.0, -1.0))) {
        SHEET.store(0, Ordering::Relaxed);
    }
}

/// Test and tooling hooks.
pub fn current_page() -> u8 {
    PAGE.load(Ordering::Relaxed)
}

pub fn set_page(v: u8) {
    PAGE.store(v, Ordering::Relaxed);
}

pub fn sheet_open() -> bool {
    SHEET.load(Ordering::Relaxed) == 1
}

#[cfg(test)]
mod nova_shell {
    use super::*;
    use egui_kittest::kittest::Queryable;

    fn shots_dir() -> Option<std::path::PathBuf> {
        let d = std::path::PathBuf::from(std::env::var_os("NOVA_SHOTS")?);
        std::fs::create_dir_all(&d).ok()?;
        Some(d)
    }

    fn shot(h: &mut egui_kittest::Harness<'_, EffectcraftApp>, name: &str) {
        h.run_steps(3);
        if let Some(d) = shots_dir() {
            match h.render() {
                Ok(img) => {
                    img.save(d.join(format!("{name}.png"))).expect("save screenshot");
                }
                Err(e) => panic!("render {name}: {e}"),
            }
        }
    }

    fn app(w: f32, h: f32) -> egui_kittest::Harness<'static, EffectcraftApp> {
        let mut session = effectcraft_engine::Session::default();
        session.execute("comp.new", json!({"width": 640, "height": 360, "duration": 4, "name": "Demo"})).unwrap();
        session.execute("layer.newSolid", json!({"color": "#2a5bd7", "width": 640, "height": 360})).unwrap();
        egui_kittest::Harness::builder()
            .with_size(vec2(w, h))
            .with_pixels_per_point(2.0)
            .with_context_setup(crate::framework::install_headless)
            .build_eframe(|_| EffectcraftApp::new(session))
    }

    fn click(h: &mut egui_kittest::Harness<'_, EffectcraftApp>, label: &str) {
        h.get_by_label(&format!("nova:{label}")).click();
        h.run_steps(3);
    }

    fn run_look(w: f32, h: f32, layout: u8, tag: &str) {
        LAYOUT.store(layout, Ordering::Relaxed);
        PAGE.store(P_PREVIEW, Ordering::Relaxed);
        SHEET.store(0, Ordering::Relaxed);
        let mut hz = app(w, h);
        hz.state_mut().ui.start_screen = true;
        hz.run_steps(4);
        shot(&mut hz, &format!("{tag}-home"));
        for l in ["New project", "Open project", "New composition", "Settings", "Updates"] {
            assert!(hz.query_by_label(&format!("nova:{l}")).is_some(), "home button missing: {l}");
        }
        click(&mut hz, "Updates");
        assert_eq!(current_page(), P_UPDATES);
        shot(&mut hz, &format!("{tag}-updates"));
        click(&mut hz, "< Back");
        assert_eq!(current_page(), P_MORE);
        hz.state_mut().ui.start_screen = false;
        hz.run_steps(4);
        for (label, page) in [("Preview", P_PREVIEW), ("Layers", P_LAYERS), ("Edit", P_EDIT), ("Effects", P_EFFECTS), ("Media", P_MEDIA), ("More", P_MORE)] {
            click(&mut hz, label);
            assert_eq!(current_page(), page, "{label}");
            shot(&mut hz, &format!("{tag}-{}", label.to_lowercase()));
        }
        for (label, page, name) in [("Settings", P_SETTINGS, "settings"), ("Updates", P_UPDATES, "updates2"), ("About", P_ABOUT, "about")] {
            click(&mut hz, "More");
            click(&mut hz, label);
            assert_eq!(current_page(), page, "{label}");
            shot(&mut hz, &format!("{tag}-{name}"));
        }
        click(&mut hz, "More");
        click(&mut hz, "Settings");
        for l in ["Auto", "Phone", "Tablet", "Landscape", "Portrait", "Auto-rotate"] {
            assert!(hz.query_by_label(l).is_some(), "settings option missing: {l}");
        }
        hz.get_by_label("Landscape").click();
        hz.run_steps(3);
        assert_eq!(orientation_choice(), 1);
        hz.get_by_label("Portrait").click();
        hz.run_steps(3);
        assert_eq!(orientation_choice(), 2);
        hz.get_by_label("Auto-rotate").click();
        hz.run_steps(3);
        assert_eq!(orientation_choice(), 0);
        click(&mut hz, "Preview");
        click(&mut hz, "+");
        assert!(sheet_open());
        shot(&mut hz, &format!("{tag}-add"));
        for l in ["3D object (cube, sphere, ...)", "Text", "Solid (colour layer)", "Null object", "Footage (video, image, audio)", "New composition"] {
            assert!(hz.query_by_label(&format!("nova:{l}")).is_some(), "add item missing: {l}");
        }
        click(&mut hz, "3D object (cube, sphere, ...)");
        assert!(!sheet_open());
        assert!(hz.state().dialog.is_some(), "3D object dialog did not open");
        shot(&mut hz, &format!("{tag}-3d-dialog"));
        hz.state_mut().dialog = None;
        hz.run_steps(2);
        click(&mut hz, "+");
        click(&mut hz, "Text");
        hz.run_steps(2);
        hz.state_mut().dialog = None;
        click(&mut hz, "Undo");
        click(&mut hz, "Redo");
    }

    #[test]
    fn nova_shell_phone_portrait() {
        run_look(412.0, 892.0, 1, "phone-portrait");
    }

    #[test]
    fn nova_shell_phone_landscape() {
        run_look(892.0, 412.0, 1, "phone-landscape");
    }

    #[test]
    fn nova_shell_tablet_landscape() {
        run_look(1280.0, 800.0, 2, "tablet-landscape");
    }

    #[test]
    fn nova_shell_tablet_portrait() {
        run_look(800.0, 1280.0, 2, "tablet-portrait");
    }
}
