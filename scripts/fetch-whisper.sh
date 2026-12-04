#!/bin/sh
# Downloads whisper.cpp (MIT) at the commit this app was built against and verifies the pin.
set -e
PIN=197887742188b0ca0368e350b6815e57a80e1375
DIR="$(dirname "$0")/../android/app/src/main/cpp/whisper.cpp"
[ -d "$DIR" ] && { echo "already there: $DIR"; exit 0; }
git clone https://github.com/ggml-org/whisper.cpp "$DIR"
git -C "$DIR" checkout "$PIN"
[ "$(git -C "$DIR" rev-parse HEAD)" = "$PIN" ] || { echo "whisper.cpp is not at the pinned commit" >&2; rm -rf "$DIR"; exit 1; }
rm -rf "$DIR/.git" "$DIR/samples" "$DIR/examples" "$DIR/bindings" "$DIR/media" "$DIR/tests"
