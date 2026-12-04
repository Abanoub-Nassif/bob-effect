#!/bin/sh
# Downloads whisper.cpp (MIT) at the commit this app was built against.
set -e
DIR="$(dirname "$0")/../android/app/src/main/cpp/whisper.cpp"
[ -d "$DIR" ] && { echo "already there: $DIR"; exit 0; }
git clone https://github.com/ggml-org/whisper.cpp "$DIR"
git -C "$DIR" checkout 197887742188b0ca0368e350b6815e57a80e1375
rm -rf "$DIR/.git" "$DIR/samples" "$DIR/examples" "$DIR/bindings" "$DIR/media" "$DIR/tests"
