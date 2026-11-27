#!/bin/sh
# Overlay a pixel grid on a screenshot to read callout coordinates.
# Thin lines every 50px, thick every 100px (same pixels as the screenshot).
# Usage: npm run grid -- pr-list [--reel <name>]   -> videos/out/grid-pr-list.png
set -e
. "$(dirname "$0")/reel.sh"
NAME="${1:?usage: npm run grid -- <screen-name> [--reel <name>]}"
mkdir -p "$VIDEOS/out"
ffmpeg -y -v error -i "$REEL_DIR/screens/$NAME.png" \
  -vf "drawgrid=w=50:h=50:t=1:c=0x8f52cc@0.25,drawgrid=w=100:h=100:t=2:c=0xff3d57@0.6" \
  "$VIDEOS/out/grid-$NAME.png"
echo "videos/out/grid-$NAME.png"
