#!/usr/bin/env bash
# The #202 emulator pass: Maestro flows in .maestro/review/ on a booted Android emulator,
# once per device setting. Screenshots land in $OUT; a summary is written to $OUT/summary.md.
# A failing flow is recorded and the run carries on; the script fails at the end if any did.
set -u
OUT=${OUT:-emulator-results}
mkdir -p "$OUT"
export APP_ID=${APP_ID:-uk.co.dailynoodle.app}
FAILED=0
: > "$OUT/summary.md"

# ONLY (comma-separated check names) picks some checks; empty runs them all.
wanted() { [ -z "${ONLY:-}" ] || [[ ",$ONLY," == *",$1,"* ]]; }

# What's on screen: every element's id, text and label, top to bottom (the first $1 lines).
screen() {
  adb shell uiautomator dump /sdcard/ui.xml > /dev/null 2>&1 && adb shell cat /sdcard/ui.xml \
    | tr '>' '\n' | grep -o 'text="[^"]*"\|resource-id="[^"]*"\|content-desc="[^"]*"' | grep -v '=""' | head -"$1"
}

flow() { # name file [env...]
  local name=$1 file=$2; shift 2
  wanted "$name" || return 0
  local args=(-e "APP_ID=$APP_ID")
  for e in "$@"; do args+=(-e "$e"); done
  if maestro test "${args[@]}" --test-output-dir "$OUT/$name" "$file" > "$OUT/$name.log" 2>&1; then
    echo "- ✅ $name" >> "$OUT/summary.md"
  else
    echo "- ❌ $name (see $name.log)" >> "$OUT/summary.md"
    # Maestro's own logger can end the log with a long Java stack trace (it writes after its
    # file is closed); leave that out, so the failing step shows.
    echo "::group::$name failed"
    grep -v -E '^\s+at |^Caused by|^\s*\.\.\. [0-9]+ more|log4j|Thread-[0-9]+ ERROR' "$OUT/$name.log" | tail -40
    # The app is still on the screen where the check failed: say what was there.
    echo "--- on screen when it failed"
    screen 80
    echo "::endgroup::"
    FAILED=1
  fi
  # Maestro writes screenshots to the working directory.
  mkdir -p "$OUT/$name"; mv ./*.png "$OUT/$name/" 2>/dev/null || true
}

# Play wholly on screen on every daily's start card (#253): each card is opened fresh, then
# the screen is read and Play's bounds checked against the card's scroll view
# (scripts/start-fit.js). One check over all nine.
DAILY_TYPES="mini doku sweep path link tangle borders reckon tally"
start_fit() { # name
  local name=$1 t dpi ok=1
  wanted "$name" || return 0
  dpi=$(adb shell wm density | grep -o '[0-9]\+' | tail -1)
  : > "$OUT/$name.log"
  for t in $DAILY_TYPES; do
    if ! maestro test -e "APP_ID=$APP_ID" -e "TYPE=$t" .maestro/review/start-card.yaml >> "$OUT/$name.log" 2>&1; then
      echo "$t: its start card didn't open" >> "$OUT/$name.log"; ok=0; continue
    fi
    adb shell uiautomator dump /sdcard/fit.xml > /dev/null 2>&1
    adb shell cat /sdcard/fit.xml | node scripts/start-fit.js "$dpi" "$t" >> "$OUT/$name.log" 2>&1 || ok=0
  done
  if [ $ok = 1 ]; then echo "- ✅ $name" >> "$OUT/summary.md"; else
    echo "- ❌ $name (see $name.log)" >> "$OUT/summary.md"; FAILED=1; fi
  echo "::group::$name"; grep -E "fits|cut off|didn't open|no Play" "$OUT/$name.log"; echo "::endgroup::"
  mkdir -p "$OUT/$name"; mv ./*.png "$OUT/$name/" 2>/dev/null || true
}

reset() {
  # Close any system dialog left on screen (e.g. a launcher "isn't responding").
  adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS > /dev/null 2>&1 || true
  adb shell settings put system font_scale 1.0
  adb shell wm size reset; adb shell wm density reset
  adb shell cmd uimode night no
  for k in window_animation_scale transition_animation_scale animator_duration_scale; do
    adb shell settings put global $k 1
  done
}

reset
# Smoke: open the app by hand, then print what's on screen and any JavaScript or crash
# lines, so a run whose flows all fail still says why (the screenshots need the artifact).
echo "::group::Smoke: launch and screen"
adb logcat -c
adb shell monkey -p "$APP_ID" -c android.intent.category.LAUNCHER 1 > /dev/null 2>&1
sleep 25
screen 60
echo "--- logcat (JS, errors, crashes)"
adb logcat -d | grep -E "ReactNativeJS|AndroidRuntime|FATAL|expo|E/unknown" | tail -60
echo "::endgroup::"
adb shell am force-stop "$APP_ID"

flow back .maestro/review/back.yaml
flow borders-round .maestro/review/borders-round.yaml
# Leave mid-puzzle in every player (#202): half a minute away, then closed by Android while
# away. Each must come back as it was, its clock neither reset nor counting the time away.
# One check per player: resume-mini and so on (`only` takes them by name).
RESUME_TYPES="mini doku sweep path link tangle borders reckon tally cryptic tilt tumbler redact prism queue rule"
for t in $RESUME_TYPES; do
  flow "resume-$t" ".maestro/review/resume/$t.yaml"
done
flow screens-normal .maestro/review/screens.yaml SET=normal

adb shell cmd uimode night yes
flow screens-dark .maestro/review/screens.yaml SET=dark
flow borders-round-dark .maestro/review/borders-round.yaml
reset

adb shell settings put system font_scale 2.0
flow screens-text2 .maestro/review/screens.yaml SET=text2
reset

# About an iPhone SE's 320 × 568 pt: 720 × 1280 px at 360 dpi is 320 × 569 dp.
adb shell wm size 720x1280; adb shell wm density 360
flow screens-small .maestro/review/screens.yaml SET=small
start_fit start-fit-small
reset

for k in window_animation_scale transition_animation_scale animator_duration_scale; do
  adb shell settings put global $k 0
done
flow screens-reduced-motion .maestro/review/screens.yaml SET=reduced
reset

# Google Play screenshots (#201), light then dark, with a tidy status bar (Android's demo
# mode: 9:41, full battery and signal, no notifications). store/frame-play-shots.py frames them.
if wanted play-light || wanted play-dark; then
  adb shell settings put global sysui_demo_allowed 1
  adb shell am broadcast -a com.android.systemui.demo -e command enter > /dev/null
  adb shell am broadcast -a com.android.systemui.demo -e command clock -e hhmm 0941 > /dev/null
  adb shell am broadcast -a com.android.systemui.demo -e command battery -e level 100 -e plugged false > /dev/null
  adb shell am broadcast -a com.android.systemui.demo -e command network -e wifi show -e level 4 > /dev/null
  adb shell am broadcast -a com.android.systemui.demo -e command notifications -e visible false > /dev/null
  flow play-light .maestro/review/play-shots.yaml SET=light
  adb shell cmd uimode night yes
  flow play-dark .maestro/review/play-shots.yaml SET=dark
  adb shell am broadcast -a com.android.systemui.demo -e command exit > /dev/null
  reset
fi

echo "" >> "$OUT/summary.md"
echo "Screenshots per run are in the artifact; flows in .maestro/review/." >> "$OUT/summary.md"
cat "$OUT/summary.md"
exit $FAILED
