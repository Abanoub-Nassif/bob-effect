#!/bin/sh
# Downloads the two quantized speech models that get bundled in the APK (about 92 MB)
# and checks each one against a pinned SHA-256.
set -e
DIR="$(dirname "$0")/../android/app/src/main/assets/models"
mkdir -p "$DIR"
check() { # file sha
  got=$(sha256sum "$1" | cut -d' ' -f1)
  [ "$got" = "$2" ] || { echo "checksum mismatch for $1" >&2; rm -f "$1"; exit 1; }
}
get() { # name sha
  f="$DIR/ggml-$1.bin"
  if [ -f "$f" ]; then check "$f" "$2"; return; fi
  curl -fL -o "$f.part" "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-$1.bin"
  check "$f.part" "$2"
  mv "$f.part" "$f"
}
get tiny-q5_1 818710568da3ca15689e31a743197b520007872ff9576237bda97bd1b469c3d7
get base-q5_1 422f1ae452ade6f30a004d7e5c6a43195e4433bc370bf23fac9cc591f01a8898
