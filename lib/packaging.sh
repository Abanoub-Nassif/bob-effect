#!/usr/bin/env bash
# Asset embedding, native compilation, and Gradle packaging for ArtCraft Android.
# Extracted from lib/build-common.sh as part of modularization (issue #73).

# Move a freshly cloned dependency to an exact commit and prove it landed there. A release must
# build from bytes that were reviewed, not from whatever the branch pointed at that morning.
pin_checkout() {
    local dir="$1" sha="$2" label="$3" head
    if [[ -z "$sha" ]]; then
        echo "  -> WARNING: no pinned commit for $label (set CRAFT_FONTS_SHA / CRAFT_I18N_SHA); using the branch head." >&2
        return 0
    fi
    git -C "$dir" fetch --depth 1 origin "$sha" >/dev/null 2>&1 || true
    if ! git -C "$dir" -c advice.detachedHead=false checkout --detach "$sha" >/dev/null 2>&1; then
        fail "Could not check $label out at the pinned commit $sha."
    fi
    head="$(git -C "$dir" rev-parse HEAD 2>/dev/null || true)"
    [[ "$head" == "$sha" ]] || fail "$label is at ${head:-nothing}, not at the pinned commit $sha. Refusing to build from an unexpected source."
    echo "  -> $label pinned at ${sha:0:12}"
}

embed_craft_assets() {
    # Craft fonts
    local craft_fonts_dir="$ROOT/source/craft-fonts"
    if [[ -f "$craft_fonts_dir/fonts/manifest.txt" ]]; then
        echo "Reusing the craft-fonts checkout in $craft_fonts_dir"
    elif [[ -e "$craft_fonts_dir" ]]; then
        if [[ -d "$craft_fonts_dir" && -z "$(ls -A "$craft_fonts_dir" 2>/dev/null)" ]]; then
            rmdir "$craft_fonts_dir" 2>/dev/null || true
        fi
        if [[ -e "$craft_fonts_dir" ]]; then
            echo "The craft-fonts checkout at $craft_fonts_dir has no fonts/manifest.txt; leaving it alone." >&2
        fi
    fi
    if [[ ! -e "$craft_fonts_dir" ]]; then
        echo "Fetching craft-fonts (the shared faces the apps embed)..."
        git clone --depth 1 https://github.com/storytold/craft-fonts.git "$craft_fonts_dir" || {
            echo "Could not fetch craft-fonts; the apps will build without the shared faces." >&2
        }
        pin_checkout "$craft_fonts_dir" "${CRAFT_FONTS_SHA:-}" craft-fonts
    fi
    if [[ -f "$craft_fonts_dir/fonts/manifest.txt" ]]; then
        export CRAFT_FONTS_DIR="$craft_fonts_dir"
        echo "  -> embedding the craft-fonts faces ($(grep -cve '^#' -e '^$' "$craft_fonts_dir/fonts/manifest.txt") of them)"
    fi

    # Craft i18n
    local craft_i18n_dir="$ROOT/source/craft-i18n"
    if [[ -d "$craft_i18n_dir/locales" ]]; then
        echo "Reusing the craft-i18n checkout in $craft_i18n_dir"
    elif [[ -e "$craft_i18n_dir" ]]; then
        if [[ -d "$craft_i18n_dir" && -z "$(ls -A "$craft_i18n_dir" 2>/dev/null)" ]]; then
            rmdir "$craft_i18n_dir" 2>/dev/null || true
        fi
        if [[ -e "$craft_i18n_dir" ]]; then
            echo "The craft-i18n checkout at $craft_i18n_dir has no locales/; leaving it alone." >&2
        fi
    fi
    if [[ ! -e "$craft_i18n_dir" ]]; then
        echo "Fetching craft-i18n (the shared translations the apps embed)..."
        git clone --depth 1 https://github.com/storytold/craft-i18n.git "$craft_i18n_dir" || {
            echo "Could not fetch craft-i18n; the apps will build without the shared translations." >&2
        }
        pin_checkout "$craft_i18n_dir" "${CRAFT_I18N_SHA:-}" craft-i18n
    fi
    if [[ -d "$craft_i18n_dir/locales" ]]; then
        export CRAFT_I18N_DIR="$craft_i18n_dir"
        echo "  -> embedding the craft-i18n catalogs"
    fi

    # PdfCraft OCR models
    if [[ "$APP" == "pdfcraft" ]]; then
        local models_dir="$ROOT/$SRC/assets/models"
        if [[ ! -f "$models_dir/text-detection.onnx" || ! -f "$models_dir/text-recognition.onnx" ]]; then
            echo "Fetching OCR models for PdfCraft..."
            mkdir -p "$models_dir"
            curl -sSL "https://ocrs-models.s3-accelerate.amazonaws.com/text-detection.onnx" -o "$models_dir/text-detection.onnx" || true
            curl -sSL "https://ocrs-models.s3-accelerate.amazonaws.com/text-recognition.onnx" -o "$models_dir/text-recognition.onnx" || true
        fi
        if [[ -f "$models_dir/text-detection.onnx" && -f "$models_dir/text-recognition.onnx" ]]; then
            echo "  -> packaging OCR models for PdfCraft"
        fi
    fi

    # Contributor credits
    if [[ -f "$ROOT/data/contributors/$APP.json" && -d "$ROOT/$SRC/contributors" ]]; then
        echo "  -> embedding refreshed contributor snapshot from data/contributors/$APP.json"
        cp "$ROOT/data/contributors/$APP.json" "$ROOT/$SRC/contributors/contributors.json"
    fi
}

build_native_library() {
    # Generate AndroidManifest.xml, themes.xml and Gradle project
    echo "  -> generating AndroidManifest.xml, the theme resource and the Gradle project"
    python3 "$ROOT/lib/android_project.py" "$ROOT" "$ANDROID_DIR" "$APP" "$APP_VERSION"

    # shellcheck source=/dev/null
    source "$ANDROID_DIR/.artcraft-gradle.properties"

    echo "  -> pre-fetching Cargo dependencies"
    cargo fetch --manifest-path "$ANDROID_DIR/Cargo.toml" || true

    echo "  -> patching wgpu for Adreno Vulkan swapchain support across the suite"
    python3 "$ROOT/lib/cargo_patches.py" patch-wgpu-registry

    # craft-platform compiles its Wayland/X11 clipboard backend on every Unix target, Android
    # included, and that backend needs the Linux-only wl_clipboard_rs crate. Route Android to
    # the no-op backend (the real clipboard goes through the patched egui-winit JNI bridge).
    python3 "$ROOT/lib/cargo_patches.py" patch-craft-libs

    if [[ "$MODE" == "release" ]]; then
        local var_sha="${APP_UPPER}_BUILD_SHA"
        if [[ -z "${!var_sha:-}" && -d "$ROOT/$SRC/.git" ]]; then
            local app_commit_sha
            app_commit_sha="$(git -C "$ROOT/$SRC" rev-parse HEAD 2>/dev/null || true)"
            if [[ -n "$app_commit_sha" ]]; then
                export "${APP_UPPER}_BUILD_SHA"="$app_commit_sha"
                export "${APP_UPPER}_BUILD_DATE"="$(date -u +%Y-%m-%d)"
                export BUILD_SHA="$app_commit_sha"
                export BUILD_DATE="$(date -u +%Y-%m-%d)"
            fi
        fi
    fi

    export RUST_FONTCONFIG_DLOPEN=1
    # NOVA_ABIS=both also builds 32-bit armv7 (armeabi-v7a) next to arm64-v8a.
    #
    # One cargo-ndk run per ABI, each with its own clang target. A single run for both ABIs
    # leaves bindgen without a target, and the 32-bit scripting library came out as a stub
    # (2.7 KB against 828 KB on arm64), so expressions would break on armv7 phones.
    local abis=("arm64-v8a")
    if [[ "${NOVA_ABIS:-arm64}" == "both" ]]; then
        abis=("arm64-v8a" "armeabi-v7a")
    fi
    rm -rf "$ANDROID_DIR/jniLibs"

    # For apps using path dependencies from workspace root
    local ndk_jobs=""
    if [[ "$APP" == "solidcraft" ]]; then
        export CARGO_BUILD_JOBS=2
        ndk_jobs="-j 2"
    else
        export CARGO_BUILD_JOBS="${CARGO_BUILD_JOBS:-4}"
        ndk_jobs="-j ${CARGO_BUILD_JOBS}"
    fi

    local abi clang_target
    for abi in "${abis[@]}"; do
        case "$abi" in
            arm64-v8a) clang_target="aarch64-linux-android$MIN_SDK" ;;
            armeabi-v7a) clang_target="armv7a-linux-androideabi$MIN_SDK" ;;
            *) fail "Unknown ABI $abi" ;;
        esac
        export BINDGEN_EXTRA_CLANG_ARGS="--target=$clang_target"
        echo "  -> native library for $abi (clang --target=$clang_target)"
        if [[ "$APP" == "solidcraft" || "$APP" == "pcbcraft" || "$APP" == "fieldcraft" || "$APP" == "ferrite" || "$APP" == "papercraft" || "$APP" == "pixelcraft" || "$APP" == "clothcraft" ]]; then
            local ndk_package="$APP-android"
            local ndk_manifest="$ROOT/$SRC/Cargo.toml"
            if [[ "$MODE" == "release" ]]; then
                cargo ndk -t "$abi" -P "$MIN_SDK" -o "$ANDROID_DIR/jniLibs" --manifest-path "$ndk_manifest" build --release $ndk_jobs -p "$ndk_package" 2>&1 | tee -a "$ROOT/$LOG" || fail "Release native build failed for $abi. Log: $ROOT/$LOG"
            else
                cargo ndk -t "$abi" -P "$MIN_SDK" -o "$ANDROID_DIR/jniLibs" --manifest-path "$ndk_manifest" build $ndk_jobs -p "$ndk_package" 2>&1 | tee -a "$ROOT/$LOG" || fail "Debug native build failed for $abi. Log: $ROOT/$LOG"
            fi
        else
            if [[ "$MODE" == "release" ]]; then
                cargo ndk -t "$abi" -P "$MIN_SDK" -o "$ANDROID_DIR/jniLibs" build --release $ndk_jobs 2>&1 | tee -a "$ROOT/$LOG" || fail "Release native build failed for $abi. Log: $ROOT/$LOG"
            else
                cargo ndk -t "$abi" -P "$MIN_SDK" -o "$ANDROID_DIR/jniLibs" build $ndk_jobs 2>&1 | tee -a "$ROOT/$LOG" || fail "Debug native build failed for $abi. Log: $ROOT/$LOG"
            fi
        fi
    done
    unset BINDGEN_EXTRA_CLANG_ARGS

    # Fail closed on a stubbed 32-bit scripting engine: the user's own phone is armv7, and a
    # library that links but carries no code would break expressions only there.
    local a64_lib="$ANDROID_DIR/jniLibs/arm64-v8a/libboa_engine.so"
    local v7_lib="$ANDROID_DIR/jniLibs/armeabi-v7a/libboa_engine.so"
    if [[ -f "$a64_lib" && -f "$v7_lib" ]]; then
        local s64 s7
        s64=$(stat -c %s "$a64_lib")
        s7=$(stat -c %s "$v7_lib")
        echo "  -> libboa_engine.so: arm64 $s64 bytes, armv7 $s7 bytes"
        if (( s7 * 2 < s64 )); then
            fail "the 32-bit scripting engine is a stub ($s7 bytes against $s64 on arm64); expressions and scripts would break on armv7 phones. Fix the armv7 build or build arm64 only."
        fi
    fi

    # Bundle libc++_shared.so if needed
    local needs_libcxx
    needs_libcxx="$(find "$ANDROID_DIR/jniLibs" -name "*.so" -exec readelf -d {} + 2>/dev/null | grep 'Shared library: \[libc++_shared\.so\]' || true)"
    if [[ -n "$needs_libcxx" ]]; then
        echo "  -> bundling libc++_shared.so from NDK..."
        local abi triple libcxx
        for abi in arm64-v8a armeabi-v7a; do
            [[ -d "$ANDROID_DIR/jniLibs/$abi" ]] || continue
            if [[ "$abi" == "arm64-v8a" ]]; then triple="aarch64-linux-android"; else triple="arm-linux-androideabi"; fi
            libcxx="$NDK/toolchains/llvm/prebuilt/linux-x86_64/sysroot/usr/lib/$triple/libc++_shared.so"
            if [[ -f "$libcxx" ]]; then
                cp -f "$libcxx" "$ANDROID_DIR/jniLibs/$abi/libc++_shared.so"
            else
                echo "  -> WARNING: the NDK has no libc++_shared.so for $abi; the app will not start" >&2
            fi
        done
    fi
}

package_and_sign_apk() {
    local gradle_jdk
    gradle_jdk="$(find_gradle_jdk || true)"
    if [[ -z "$gradle_jdk" ]]; then
        echo "  -> no JDK 17-23 found; downloading Temurin JDK 21 into .cache/jdk"
        gradle_jdk="$(bootstrap_gradle_jdk)"
    fi
    echo "  -> Gradle JDK: $gradle_jdk"

    # Bob Effect's adaptive launcher icon. The artwork's own background is a gradient, so the
    # builder's flat-colour flood fill cannot strip it and the generated foreground keeps a hard
    # square inside the mask. Both layers are therefore taken from the app's own files: a gradient
    # background built from the artwork, and the transparent mark alone, scaled into the 66.56/108
    # safe zone every launcher guarantees to show.
    if [[ -d "$ANDROID_DIR/res" ]]; then
        mkdir -p "$ANDROID_DIR/res/drawable-xxxhdpi"
        if [[ -f "$ROOT/assets/novamotion/icon-bg.png" ]]; then
            cp -f "$ROOT/assets/novamotion/icon-bg.png" "$ANDROID_DIR/res/drawable-xxxhdpi/ic_launcher_background.png"
            rm -f "$ANDROID_DIR/res/drawable/ic_launcher_background.xml"
            echo "  -> launcher background: gradient from assets/novamotion/icon-bg.png"
        fi
        if [[ -f "$ROOT/assets/novamotion/mark.png" ]]; then
            python3 - "$ROOT/assets/novamotion/mark.png" "$ANDROID_DIR/res/drawable-xxxhdpi/ic_launcher_foreground.png" <<'PYICON'
import sys
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
canvas_px = 432                      # 108dp at xxxhdpi
art_px = round(canvas_px * 66.56 / 108)  # the safe zone the launcher always shows
mark = Image.open(src).convert("RGBA")
mark.thumbnail((art_px, art_px), Image.LANCZOS)
canvas = Image.new("RGBA", (canvas_px, canvas_px), (0, 0, 0, 0))
canvas.alpha_composite(mark, ((canvas_px - mark.width) // 2, (canvas_px - mark.height) // 2))
canvas.save(out)
PYICON
            echo "  -> launcher foreground: the transparent mark, inside the 66% safe zone"
        fi
    fi

    local gradle_task gradle_variant final_apk
    if [[ "$MODE" == "release" ]]; then
        gradle_task="assembleRelease"
        gradle_variant="release"
        final_apk="$ROOT/output/$APP-$APP_VERSION.apk"
    else
        gradle_task="assembleDebug"
        gradle_variant="debug"
        final_apk="$ROOT/output/$APP-$APP_VERSION-debug.apk"
    fi

    echo "  -> packaging and signing with Gradle ($gradle_task)"
    (
        cd "$ANDROID_DIR/android" && \
        JAVA_HOME="$gradle_jdk" \
        ARTCRAFT_KEYSTORE="$KEY" \
        ARTCRAFT_KEYSTORE_PASSWORD="$KEY_PASSWORD" \
        ARTCRAFT_KEY_ALIAS="$KEY_ALIAS" \
        ARTCRAFT_KEY_PASSWORD="$KEY_PASSWORD" \
        ./gradlew --console=plain "$gradle_task"
    ) 2>&1 | tee -a "$ROOT/$LOG"
    local gradle_status="${PIPESTATUS[0]}"
    if [[ "$gradle_status" -ne 0 ]]; then
        fail "Gradle $gradle_task failed (exit $gradle_status). Log: $ROOT/$LOG"
    fi

    local apk_dir="$ANDROID_DIR/android/build/outputs/apk/$gradle_variant"
    local built_apk
    built_apk="$(find "$apk_dir" -maxdepth 1 -type f -name '*.apk' ! -name '*-unsigned.apk' 2>/dev/null | head -n1)"
    [[ -n "$built_apk" && -f "$built_apk" ]] || {
        echo "Expected a Gradle APK under $apk_dir" >&2
        echo "Searching generated artifacts:" >&2
        find "$ANDROID_DIR/android/build/outputs" -type f -name '*.apk' -print >&2 || true
        fail "Gradle reported success but the APK artifact was not found. Log: $ROOT/$LOG"
    }
    cp -f "$built_apk" "${final_apk}.tmp" && mv -f "${final_apk}.tmp" "$final_apk"

    say 7 "Verifying the Android file bridge and signature in the built APK..."
    verify_apk_signature "$final_apk"
    verify_android_bridge "$APP" "$built_apk"

    say 8 "Build succeeded."
    echo "App: $TITLE"
    echo "Mode: $MODE"
    echo "APK: $final_apk"
    echo "Size: $(du -h "$final_apk" | awk '{print $1}')"
    echo "SHA-256: $(sha256sum "$final_apk" | awk '{print $1}')"
    echo "Log: $ROOT/$LOG"
    echo
    echo "This is a locally signed build. Keep keys/artcraft-builder.jks for compatible future updates."
    echo "Public distribution should use a separately managed signing key."
}
