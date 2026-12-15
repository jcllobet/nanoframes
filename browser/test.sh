#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT

cat > "$work/scene.html" <<'HTML'
<style>html { background: hsl(calc(var(--frame) * 90deg) 80% 30%) }</style>
<script>
  window.draw = async frame => {
    if (frame === 2) throw new Error('injected draw failure');
  };
</script>
HTML

frames=(node browser/frames.mjs "$work/scene.html" 161x91)
"${frames[@]}" 0 > "$work/first.png"
"${frames[@]}" 1 > "$work/second.png"
if cmp -s "$work/first.png" "$work/second.png"; then
  echo 'Changing the frame did not change the picture' >&2
  exit 1
fi
"${frames[@]}" 0:2 > "$work/range.pngs"
cat "$work/first.png" "$work/second.png" | cmp - "$work/range.pngs"

./render 30000/1001 "$work/out.mp4" cat "$work/range.pngs"
count=$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$work/out.mp4")
[[ $count == 2 ]]
cp "$work/out.mp4" "$work/original.mp4"
if ./render 24 "$work/out.mp4" "${frames[@]}" 0:3 2>"$work/error"; then
  echo 'A failed draw produced a successful export' >&2
  exit 1
fi
grep -q 'injected draw failure' "$work/error"
cmp "$work/out.mp4" "$work/original.mp4"

"${frames[@]}@2" 0 > "$work/sharp.png"
size=$(ffprobe -v error -show_entries stream=width,height -of csv=p=0 "$work/sharp.png")
[[ $size == 322,182 ]]

cat > "$work/steps.js" <<'JS'
export const hue = frame => frame * 90;
JS
cat > "$work/module.html" <<'HTML'
<script type="module">
  import { hue } from './steps.js';
  window.draw = frame => { document.documentElement.style.background = `hsl(${hue(frame)}deg 80% 30%)`; };
</script>
HTML
node browser/frames.mjs "$work/module.html" 161x91 1 > "$work/module.png"
cmp "$work/module.png" "$work/second.png"

rm "$work/steps.js"
if node browser/frames.mjs "$work/module.html" 161x91 1 > /dev/null 2>"$work/error"; then
  echo 'A page with a missing local script produced a frame' >&2
  exit 1
fi
grep -q 'steps.js' "$work/error"

node browser/components.test.mjs
