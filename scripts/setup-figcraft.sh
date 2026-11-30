#!/usr/bin/env bash
set -euo pipefail
version="0.19.0"
asset="figcraft-cli-${version}-macos-universal.zip"
sha="435a282994cbcdb35d6dfbf9d52e303fce7b3ab47ed21b8759723704d1a546e7"
root="${NANOFRAMES_FIGCRAFT_HOME:-$HOME/.cache/nanoframes/figcraft}/${version}"
bin="$root/figcraft-cli"

if [ "$(uname -s)" != "Darwin" ]; then
  echo "setup-figcraft.sh currently pins the macOS universal binary; install figcraft-cli v${version} for your platform from https://github.com/storytold/figcraft/releases/tag/v${version}" >&2
  exit 1
fi

mkdir -p "$root"
if [ ! -x "$bin" ]; then
  stage=$(mktemp -d "$root/.stage.XXXXXX")
  trap 'rm -rf "$stage"' EXIT
  if [ -f "$HOME/Downloads/$asset" ]; then
    cp "$HOME/Downloads/$asset" "$stage/$asset"
  else
    curl -fL "https://github.com/storytold/figcraft/releases/download/v${version}/${asset}" -o "$stage/$asset"
  fi
  (cd "$stage" && printf '%s  %s\n' "$sha" "$asset" | shasum -a 256 -c -)
  unzip -q "$stage/$asset" -d "$stage/unpacked"
  cp "$stage/unpacked/figcraft-cli-${version}-macos-universal/figcraft-cli" "$bin"
  chmod +x "$bin"
fi

if [ -d /opt/homebrew/bin ] && [ -w /opt/homebrew/bin ]; then
  ln -sf "$bin" /opt/homebrew/bin/figcraft-cli
fi

"$bin" --version
echo "Installed pinned figcraft-cli ${version} at $bin"
