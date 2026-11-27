#!/bin/sh
# QA contact sheets: one sheet per scene at 6 fps, so you see motion, not just layout.
# Usage: npm run sheets [-- --reel <name>]   -> videos/out/qa/<name>/<scene>.jpg
set -e
. "$(dirname "$0")/reel.sh"
cd "$ROOT"
OUT="$(node -e "console.log(require('$REEL_DIR/reel.json').output)")"
DIR="$VIDEOS/out/qa/$REEL"
rm -rf "$DIR" && mkdir -p "$DIR"
node scripts/timeline.mjs --reel "$REEL" | while read ID START DUR; do
  ROWS="$(node -e "console.log(Math.max(1,Math.ceil($DUR*6/8)))")"
  ffmpeg -y -v error -ss "$START" -t "$DUR" -i "$REEL_DIR/$OUT.mp4" -vf "fps=6,scale=270:-2,tile=8x$ROWS" -frames:v 1 "$DIR/$ID.jpg" < /dev/null
  echo "videos/out/qa/$REEL/$ID.jpg  ${START}s +${DUR}s"
done
# explainer scenes: also check that every picture stays inside the safe area (no-op for promo reels)
node scripts/fit.mjs --reel "$REEL"
