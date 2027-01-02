#!/bin/sh
set -eu

DEST="${1:-/voices}"
mkdir -p "$DEST"

fetch() {
  url="$1"
  out="$2"
  if [ -s "$DEST/$out" ]; then
    return 0
  fi
  echo "Downloading $out"
  curl -fL --retry 3 "$url" -o "$DEST/$out.part"
  mv "$DEST/$out.part" "$DEST/$out"
}

BASE="https://huggingface.co/rhasspy/piper-voices/resolve/main"
fetch "$BASE/ur/ur_PK/fasih/medium/ur_PK-fasih-medium.onnx" ur_PK-fasih-medium.onnx
fetch "$BASE/ur/ur_PK/fasih/medium/ur_PK-fasih-medium.onnx.json" ur_PK-fasih-medium.onnx.json
fetch "$BASE/ur/ur_PK/aegis_female/medium/ur_PK-aegis_female-medium.onnx" ur_PK-aegis_female-medium.onnx
fetch "$BASE/ur/ur_PK/aegis_female/medium/ur_PK-aegis_female-medium.onnx.json" ur_PK-aegis_female-medium.onnx.json
fetch "$BASE/en/en_US/amy/medium/en_US-amy-medium.onnx" en_US-amy-medium.onnx
fetch "$BASE/en/en_US/amy/medium/en_US-amy-medium.onnx.json" en_US-amy-medium.onnx.json
