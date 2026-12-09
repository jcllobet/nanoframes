#!/bin/sh
set -eu
if [ "$#" -ne 3 ]; then
  echo 'usage: sh push.sh IMAGE AUDIO OUTPUT.mp4' >&2
  exit 2
fi
ffmpeg -nostdin -hide_banner -loglevel error -i "$1" -i "$2" \
  -vf "scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,zoompan=z='1+0.675*(1-cos(PI*min(on/36,1)))':x='(iw-iw/zoom)*0.55':y='(ih-ih/zoom)*0.5':d=84:s=960x540:fps=24" \
  -map 0:v:0 -map 1:a:0 -af apad -t 3.5 \
  -c:v libx264 -pix_fmt yuv420p -c:a aac -ar 48000 -movflags +faststart "$3"
