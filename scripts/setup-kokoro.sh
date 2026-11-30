#!/usr/bin/env bash
set -euo pipefail
root="${NANOFRAMES_KOKORO_HOME:-$HOME/.cache/nanoframes/kokoro}"
mkdir -p "$root"
"${PYTHON:-python3}" -m venv "$root/venv"
if command -v uv >/dev/null; then
  uv pip install --python "$root/venv/bin/python" kokoro-onnx==0.4.7 soundfile==0.14.0
else
  "$root/venv/bin/python" -m pip install kokoro-onnx==0.4.7 soundfile==0.14.0
fi
stage=$(mktemp -d "$root/.models.XXXXXX")
trap 'rm -rf "$stage"' EXIT
install_asset() {
  local name=$1 cache=$2 sha=$3
  if [ ! -f "$root/$name" ]; then
    if [ -f "$cache" ]; then cp "$cache" "$stage/$name"; else curl -fL "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$name" -o "$stage/$name"; fi
    (cd "$stage" && printf '%s  %s\n' "$sha" "$name" | shasum -a 256 -c -)
    mv "$stage/$name" "$root/$name"
  else
    (cd "$root" && printf '%s  %s\n' "$sha" "$name" | shasum -a 256 -c -)
  fi
}
install_asset kokoro-v1.0.onnx "$HOME/.cache/hyperframes/tts/models/kokoro-v1.0.onnx" 7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5
install_asset voices-v1.0.bin "$HOME/.cache/hyperframes/tts/voices/voices-v1.0.bin" bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d
