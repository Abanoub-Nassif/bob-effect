<div align="center">

<img src="https://github.com/user-attachments/assets/56077120-3a2f-421a-bd64-ebc6a77d2665" width="120" alt="Bob Effect">

# Bob Effect

**Motion graphics on Android. Layers, text, 3D objects and effects. No account, no ads.**

`Test build` · Android 9+ · Phone and tablet · Free

</div>

---

## What it is

Bob Effect makes motion graphics on a phone or a tablet: title cards, lower thirds, logo reveals, kinetic type, square and vertical clips, built from layers you can place in 3D and time on a timeline. It is a native Rust app, not a web page in a wrapper.

## Features

- **Compositions**: set the size, length and frame rate, or start from a template: Lower Third, Title Card, Logo Reveal, Kinetic Type, Social Square 1080×1080 and Vertical 9:16 Story.
- **Layers**: shape, solid, text, adjustment, light and camera layers on a timeline. Split, duplicate or delete any layer.
- **3D**: add 3D objects, orbit and rotate the view, and set rotation and position for each layer.
- **Text**: a type tool in the toolbar and a Text panel for the selected layer.
- **Drawing tools**: pen, brush, eraser, roto and puppet.
- **Effects**: an Effects tab, with effect controls for the selected layer next to its properties.
- **Viewport**: hand, zoom, orbit and rotate navigation, a camera gizmo and a zoom control.
- **Export**: render the composition to MP4, WebM, GIF or PNG from a queue. Finished files land in `Movies/Bob Effect`.
- **Phone and tablet**: one layout in portrait, a wider one on a tablet in landscape.

## Screenshots

From the current build. It has not been run on a real phone yet.

<table>
  <tr>
    <td align="center"><img src="https://github.com/user-attachments/assets/edd16e9a-5e74-4e81-a635-f14ccdcebe94" width="220"><br><sub>Home: projects and templates</sub></td>
    <td align="center"><img src="https://github.com/user-attachments/assets/89563b5c-c4d0-433a-af86-6b7a49ea8b3d" width="220"><br><sub>Editor: layers and timeline</sub></td>
    <td align="center"><img src="https://github.com/user-attachments/assets/07ce9f44-14fe-44c2-9ed6-550817b70f30" width="220"><br><sub>A 3D layer, rotated</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="https://github.com/user-attachments/assets/6b90416e-bad7-4a5f-a687-0a4954efb7c7" width="220"><br><sub>Export queue</sub></td>
    <td align="center"><img src="https://github.com/user-attachments/assets/2fdebea5-f291-493a-bc6f-0d1eb595a640" width="220"><br><sub>About</sub></td>
    <td></td>
  </tr>
</table>

<img src="https://github.com/user-attachments/assets/93a68552-31ae-42a5-9e0b-2a0da4beea49" width="720" alt="The same home screen on a tablet in landscape">

## Install

The APK for the current build is not on the Releases page yet. The two releases there today are the earlier app described below.

When the current build is published it goes on the same [Releases](../../releases) page: download the APK, allow "install from this source" when Android asks, then install.

## What this repo contains

- **The screenshots and the description above** are the current build, Bob Effect 0.26: package `com.bobeffect.app`, Android 9 or newer, `arm64-v8a` and `armeabi-v7a`, about 209 MB.
- **The source code in this repository** is the earlier build: a Capacitor/JS video editor, package `app.bobmontag.editor`, and that is what both releases on the Releases page are. Its screenshots are still in `docs/screenshots/`.
- The current app is developed in a separate repository; only its APKs will be published here.

So the code here does not build the app in the pictures.

## Build the earlier app (this repo)

```sh
npm install
./scripts/fetch-whisper.sh     # whisper.cpp source (not stored in git)
./scripts/fetch-models.sh      # speech models (not stored in git)
npx vite build && npx cap sync android   # Capacitor 9 CLI needs Node 24+
cd android && ./gradlew assembleDebug
```

Needs JDK 21, Android SDK (platform 36, build-tools), NDK 26.3.11579264 and CMake 3.22 with Ninja. Create `android/local.properties` with `sdk.dir=...` (not committed).

Stack: vanilla JS and canvas with Vite, wrapped with Capacitor. Native export and captions are Java and C++.

Every release of that build must carry a `<apk name>.sha256` file next to the APK (one line: the SHA-256 hex, then the file name). Its in-app updater refuses to download an APK without it, checks the hash, and before installing checks that the package name and signing key match the installed app and that the version is newer. Test builds are signed with a debug key, so a test build cannot update to a release-signed build (uninstall first).

## Privacy

On launch the app contacts GitHub once to ask whether a newer release exists, so it can tell you about an update. That request carries no account, no file and no usage data. There is no analytics and no ads, and everything you make stays on the device unless you export it.

## Credits and licenses

The current app:

| Part | License |
|---|---|
| EffectCraft (the editor engine) | MIT or Apache-2.0 |
| [artcraft-android](https://github.com/MostafaXS1/artcraft-android) (Android shell) | MIT |

Bob Effect is an unofficial adaptation and is not made or endorsed by the EffectCraft or ArtCraft authors.

The earlier app in this repo:

| Part | License |
|---|---|
| [whisper.cpp](https://github.com/ggml-org/whisper.cpp) (captions) | MIT |
| [AndroidX Media3](https://github.com/androidx/media) (export) | Apache-2.0 |
| [Capacitor](https://capacitorjs.com) | MIT |
| Alexandria font | SIL OFL |
| world-atlas / Natural Earth (map) | Public domain |
