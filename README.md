<div align="center">

<img src="docs/logo.png" width="120" alt="Bob Montag logo">

# Bob Montag

**A free video editor for Android. No watermark. No account. Captions work offline.**

`Test build` · Android 7+ · Arabic-first interface · Free forever

</div>

---

## What it is

Bob Montag edits video on your phone. It is built to run fast on weak phones, it never adds a watermark, and it never asks you to sign in. Captions are made on the phone itself with whisper.cpp, so no internet is needed.

## Features

- **Captions**: offline speech to text (tiny and base models), Arabic, English, French, Spanish, Turkish or auto-detect. Four caption styles. Edit any line by hand.
- **Cut**: trim the start and end, delete a part from the middle, undo.
- **Remove silences**: cuts the quiet gaps for you.
- **Speed and speed ramp**, **volume**, **split**.
- **Reels crop**: turn a long video into 9:16, 4:5 or 1:1, pick the part you want.
- **Effects**: GLSL effects such as flash, pixelate, wave, glass and retouch.
- **Items**: text, 3D text, arc text, stickers and shapes on the video.
- **Map trip**: a flight line between two countries over a globe.
- **Export**: hardware H.264/AAC through Android Media3.
- **Projects** page, **About** page and a real in-app **updater**.

## Screenshots

Made with test content generated in this repo, not personal media.

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/home-projects-about.png" width="300"><br><sub>Home, projects, about</sub></td>
    <td align="center"><img src="docs/screenshots/tool-grid.png" width="200"><br><sub>Tool grid</sub></td>
    <td align="center"><img src="docs/screenshots/updates.png" width="200"><br><sub>Updates</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/captions.png" width="200"><br><sub>Captions</sub></td>
    <td align="center"><img src="docs/screenshots/cut.png" width="200"><br><sub>Cut</sub></td>
    <td align="center"><img src="docs/screenshots/reels.png" width="200"><br><sub>Reels crop</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/effects.png" width="200"><br><sub>Effects</sub></td>
    <td align="center"><img src="docs/screenshots/items.png" width="200"><br><sub>Items</sub></td>
    <td></td>
  </tr>
</table>

## Install and update

1. Open the [Releases](../../releases) page and download the APK from the newest release.
2. Allow "install from this source" when Android asks, then install.
3. Updates: open **Updates** in the app. It checks this repo's releases, downloads the new APK and installs it. A version already downloaded is not downloaded again.

**Release integrity.** Every release must carry a `<apk name>.sha256` file next to the APK (one line: the SHA-256 hex, then the file name). The in-app updater refuses to download an APK without it, checks the hash, and before installing checks that the package name and signing key match the installed app and that the version is newer. Make it with `sha256sum BobMontag-X.apk > BobMontag-X.apk.sha256`. Test builds are signed with a debug key, so a test build cannot update to a release-signed build (uninstall first).

The APK is big (about 104 MB) because it carries both speech models and both CPU types (armv7 and arm64).

> **Status:** test build. It was checked in desktop Chrome and by compiling the Android project. It has not been verified on a real phone yet.

## Build from source

```sh
npm install
./scripts/fetch-whisper.sh     # whisper.cpp source (not stored in git)
./scripts/fetch-models.sh      # speech models (not stored in git)
npx vite build && npx cap sync android   # Capacitor 9 CLI needs Node 24+
cd android && ./gradlew assembleDebug
```

Needs JDK 21, Android SDK (platform 36, build-tools), NDK 26.3.11579264 and CMake 3.22 with Ninja. Create `android/local.properties` with `sdk.dir=...` (not committed).

Stack: vanilla JS and canvas with Vite, wrapped with Capacitor. Native export and captions are Java and C++.

## Credits and licenses

| Part | License |
|---|---|
| [whisper.cpp](https://github.com/ggml-org/whisper.cpp) (captions) | MIT |
| [AndroidX Media3](https://github.com/androidx/media) (export) | Apache-2.0 |
| [Capacitor](https://capacitorjs.com) | MIT |
| Alexandria font | SIL OFL |
| world-atlas / Natural Earth (map) | Public domain |

Design is inspired by EditFast. All names, art and code here are original.
