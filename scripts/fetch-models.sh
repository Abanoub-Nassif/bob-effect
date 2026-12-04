#!/bin/sh
# Downloads the two quantized speech models that get bundled in the APK (about 92 MB).
set -e
DIR="$(dirname "$0")/../android/app/src/main/assets/models"
mkdir -p "$DIR"
for m in tiny-q5_1 base-q5_1; do
  [ -f "$DIR/ggml-$m.bin" ] || curl -L -o "$DIR/ggml-$m.bin" "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-$m.bin"
done
