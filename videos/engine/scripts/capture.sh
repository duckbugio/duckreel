#!/bin/sh
# Take a clean screenshot from the iOS simulator into a reel.
# Usage: npm run capture -- pr-list [--reel <name>]   -> videos/reels/<name>/screens/pr-list.png
# Several simulators booted? Pick one: SIM=<udid> npm run capture -- pr-list
# (default: the booted "iPhone 18 Pro", else whatever is booted)
set -e
. "$(dirname "$0")/reel.sh"
NAME="${1:?usage: npm run capture -- <screen-name> [--reel <name>]}"
DIR="$REEL_DIR/screens"
mkdir -p "$DIR"
if [ -z "$SIM" ]; then
  SIM="$(xcrun simctl list devices booted | sed -n 's/.*iPhone 18 Pro (\([0-9A-F-]*\)) (Booted).*/\1/p' | head -1)"
  SIM="${SIM:-booted}"
fi
xcrun simctl status_bar "$SIM" override --time "9:41" --batteryState charged --batteryLevel 100 --wifiBars 3 --cellularMode notSupported
xcrun simctl io "$SIM" screenshot "$DIR/$NAME.png"
sips -g pixelWidth -g pixelHeight "$DIR/$NAME.png" | tail -2
