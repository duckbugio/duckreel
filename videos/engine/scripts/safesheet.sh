#!/bin/sh
# Feed safe-area sheet: the settled frame of every scene with the controls of a feed painted over it.
# Red: the header (top 250 px), the account and description (under 1700 px), the buttons (x > 920 from 1215 px).
# Blue: the 55 px a tall phone cuts off each side. Nothing readable may sit under a painted zone.
# Usage: npm run safesheet [-- --reel <name>]   -> videos/out/safe/<name>.jpg
set -e
. "$(dirname "$0")/reel.sh"
cd "$ROOT"
OUT="$(node -e "console.log(require('$REEL_DIR/reel.json').output)")"
DIR="$VIDEOS/out/safe"
TMP="$DIR/.$REEL"
rm -rf "$TMP" && mkdir -p "$TMP"
UI="drawbox=0:0:1080:250:red@0.35:fill,drawbox=0:1700:1080:220:red@0.35:fill,drawbox=920:1215:160:485:red@0.35:fill,drawbox=0:0:55:1920:blue@0.4:fill,drawbox=1025:0:55:1920:blue@0.4:fill"
N=0
node scripts/timeline.mjs --reel "$REEL" | while read ID START DUR; do
  N=$((N + 1))
  AT="$(node -e "console.log(($START + $DUR * 0.85).toFixed(2))")"
  ffmpeg -y -v error -ss "$AT" -i "$REEL_DIR/$OUT.mp4" -frames:v 1 -vf "$UI,scale=360:-2" "$TMP/$(printf %03d $N).jpg" < /dev/null
done
COUNT="$(ls "$TMP" | wc -l | tr -d ' ')"
ffmpeg -y -v error -pattern_type glob -i "$TMP/*.jpg" -vf "tile=${COUNT}x1" -frames:v 1 "$DIR/$REEL.jpg"
rm -rf "$TMP"
echo "videos/out/safe/$REEL.jpg  ($COUNT scenes): look at it, nothing readable under red or blue"
