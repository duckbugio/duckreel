#!/bin/sh
# Render a reel and master its audio to -16 LUFS (true peak -1.5 dB).
# Usage: npm run render [-- --reel <name>]   -> videos/reels/<name>/<output>.mp4
#        OUTPUT=<name> npm run render         -> videos/reels/<reel>/<name>.mp4 (a new cut next to the accepted one)
# The file is written to a temporary name and moved into place only after every check passed, so a
# failed run never damages the accepted cut. After the AAC encode it measures again: loudness must be
# -16 ± 0.7 LUFS and true peak at most -1.0 dB (one re-encode with a lower ceiling if the peak is over).
# It also prints how loud the low end (under 120 Hz) is against the rest: phone speakers do not play it.
set -e
. "$(dirname "$0")/reel.sh"
cd "$ROOT"
COMP="$(node -e "console.log(require('$REEL_DIR/reel.json').composition)")"
OUT="${OUTPUT:-$(node -e "console.log(require('$REEL_DIR/reel.json').output)")}"
RAW="$VIDEOS/out/$OUT.raw.mp4"
TMP="$VIDEOS/out/$OUT.master.mp4"
mkdir -p "$VIDEOS/out"
node scripts/validate.mjs --reel "$REEL"
npx remotion render src/index.ts "$COMP" "$RAW" --log=error
# two-pass loudnorm: measure, then apply linearly (no pumping)
M="$(ffmpeg -hide_banner -i "$RAW" -af loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')"
v() { echo "$M" | sed -n "s/.*\"$1\" *: *\"\([^\"]*\)\".*/\1/p"; }
master() { # $1 = true-peak ceiling
  ffmpeg -y -v error -i "$RAW" -c:v copy \
    -af "loudnorm=I=-16:TP=$1:LRA=11:measured_I=$(v input_i):measured_TP=$(v input_tp):measured_LRA=$(v input_lra):measured_thresh=$(v input_thresh):offset=$(v target_offset):linear=true" \
    -c:a aac -b:a 256k -ar 48000 -movflags +faststart "$TMP"
}
measure() { # integrated loudness and true peak of the encoded file
  E="$(ffmpeg -hide_banner -nostats -i "$TMP" -af ebur128=peak=true -f null - 2>&1 | sed -n '/Summary/,$p')"
  I="$(echo "$E" | sed -n 's/^ *I: *\(-*[0-9.]*\) LUFS.*/\1/p' | head -1)"
  TP="$(echo "$E" | sed -n 's/^ *Peak: *\(-*[0-9.]*\) dBFS.*/\1/p' | head -1)"
}
master -1.5
measure
if [ "$(echo "$TP > -1.0" | bc -l)" = 1 ]; then echo "true peak $TP dBFS after AAC: encoding again with a lower ceiling"; master -2.5; measure; fi
OK=1
[ "$(echo "$I < -16.7 || $I > -15.3" | bc -l)" = 1 ] && { echo "✗ loudness $I LUFS is outside -16 ± 0.7"; OK=0; }
[ "$(echo "$TP > -1.0" | bc -l)" = 1 ] && { echo "✗ true peak $TP dBFS is over -1.0"; OK=0; }
LOW="$(ffmpeg -hide_banner -i "$TMP" -af lowpass=f=120,volumedetect -f null - 2>&1 | sed -n 's/.*mean_volume: \(-*[0-9.]*\) dB/\1/p')"
REST="$(ffmpeg -hide_banner -i "$TMP" -af highpass=f=120,volumedetect -f null - 2>&1 | sed -n 's/.*mean_volume: \(-*[0-9.]*\) dB/\1/p')"
[ "$OK" = 1 ] || { echo "the accepted cut was not touched; the failed master is $TMP"; rm -f "$RAW"; exit 1; }
mv "$TMP" "$REEL_DIR/$OUT.mp4"
rm "$RAW"
echo "videos/reels/$REEL/$OUT.mp4  (was $(v input_i) LUFS; now $I LUFS, true peak $TP dBFS)"
echo "low end under 120 Hz: $LOW dB vs $REST dB above it$( [ "$(echo "$LOW - $REST > -3" | bc -l)" = 1 ] && echo '  ⚠ heavier than the rest: a phone speaker drops it, loudness is wasted on it')"
