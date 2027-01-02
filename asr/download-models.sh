#!/bin/sh
set -eu

DEST="${1:-/models}"
mkdir -p "$DEST"

fetch() {
  url="$1"
  out="$2"
  if [ -f "$DEST/$out" ]; then
    return 0
  fi
  echo "Downloading $out"
  curl -fsSL "$url" -o "$DEST/$out.gz"
  gzip -dc "$DEST/$out.gz" > "$DEST/$out"
  rm -f "$DEST/$out.gz"
}

BASE="https://huggingface.co/TelegramMessenger/TinyASR/resolve/main/models"
fetch "$BASE/silero_vad.onnx.gz" silero_vad.onnx
fetch "$BASE/tinylid.bin.gz" tinylid.bin
fetch "$BASE/en-ru-uk.tzf.gz" en-ru-uk.tzf
fetch "$BASE/en-es-it-pt.tzf.gz" en-es-it-pt.tzf
fetch "$BASE/fr-de.tzf.gz" fr-de.tzf
fetch "$BASE/nl-sv-no-da-is-af.tzf.gz" nl-sv-no-da-is-af.tzf
fetch "$BASE/ar.tzf.gz" ar.tzf
fetch "$BASE/tr-az.tzf.gz" tr-az.tzf
fetch "$BASE/hi-mr-ur.tzf.gz" hi-mr-ur.tzf

cat > "$DEST/index.txt" << 'EOF'
en en-ru-uk.tzf
ru en-ru-uk.tzf
uk en-ru-uk.tzf
es en-es-it-pt.tzf
it en-es-it-pt.tzf
pt en-es-it-pt.tzf
fr fr-de.tzf
de fr-de.tzf
nl nl-sv-no-da-is-af.tzf
ar ar.tzf
tr tr-az.tzf
hi hi-mr-ur.tzf
mr hi-mr-ur.tzf
ur hi-mr-ur.tzf
EOF
