# Sourced by the shell scripts: parses `--reel <name>` out of "$@", sets ROOT (engine), VIDEOS, REEL, REEL_DIR.
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VIDEOS="$(cd "${DUCKREEL_PROJECT:-$ROOT/..}" && pwd)"  # the project folder; DUCKREEL_PROJECT when the engine lives elsewhere
REEL=""
ARGS=""
while [ $# -gt 0 ]; do
  case "$1" in
    --reel) REEL="$2"; shift 2 ;;
    *) ARGS="$ARGS $1"; shift ;;
  esac
done
# no --reel: "defaultReel" of videos/brand/brand.json, else the only reel there is
[ -n "$REEL" ] || REEL="$(node "$ROOT/scripts/timeline.mjs" --default-reel)" || exit 2
REEL_DIR="$VIDEOS/reels/$REEL"
[ -f "$REEL_DIR/reel.json" ] || { echo "No reel '$REEL': $REEL_DIR/reel.json not found" >&2; exit 2; }
set -- $ARGS
