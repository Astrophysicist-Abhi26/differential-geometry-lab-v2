#!/usr/bin/env bash
set -euo pipefail

echo "============================================================"
echo " CI build: DG Lab V2 Android APK with forced DG icon"
echo "============================================================"

echo ""
echo "A) Build web app"
CAPACITOR=1 npm run build

echo ""
echo "B) Create fresh Android project"
rm -rf android
npx cap add android
npx cap sync android

echo ""
echo "C) Prepare Android icon directories"
mkdir -p android/app/src/main/res/drawable
mkdir -p android/app/src/main/res/values
mkdir -p android/app/src/main/res/mipmap-mdpi
mkdir -p android/app/src/main/res/mipmap-hdpi
mkdir -p android/app/src/main/res/mipmap-xhdpi
mkdir -p android/app/src/main/res/mipmap-xxhdpi
mkdir -p android/app/src/main/res/mipmap-xxxhdpi
mkdir -p android/app/src/main/res/mipmap-anydpi-v26

echo ""
echo "D) Remove all old/default launcher icons"
find android/app/src/main/res -name 'ic_launcher*' -type f -delete || true
rm -f android/app/src/main/res/values/ic_launcher_background.xml || true

echo ""
echo "E) Generate PNG launcher icons from assets/dg-logo.png"

test -f assets/dg-logo.png

# Foreground used by Android adaptive icon.
convert assets/dg-logo.png \
  -resize 300x300 \
  -background none \
  -gravity center \
  -extent 432x432 \
  android/app/src/main/res/drawable/ic_launcher_foreground.png

# Legacy launcher PNGs used by older launchers and some OEM launchers.
convert assets/dg-logo.png -resize 42x42   -background '#0B1B4F' -gravity center -extent 48x48     android/app/src/main/res/mipmap-mdpi/ic_launcher.png
convert assets/dg-logo.png -resize 64x64   -background '#0B1B4F' -gravity center -extent 72x72     android/app/src/main/res/mipmap-hdpi/ic_launcher.png
convert assets/dg-logo.png -resize 86x86   -background '#0B1B4F' -gravity center -extent 96x96     android/app/src/main/res/mipmap-xhdpi/ic_launcher.png
convert assets/dg-logo.png -resize 128x128 -background '#0B1B4F' -gravity center -extent 144x144   android/app/src/main/res/mipmap-xxhdpi/ic_launcher.png
convert assets/dg-logo.png -resize 170x170 -background '#0B1B4F' -gravity center -extent 192x192   android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png

cp android/app/src/main/res/mipmap-mdpi/ic_launcher.png android/app/src/main/res/mipmap-mdpi/ic_launcher_round.png
cp android/app/src/main/res/mipmap-hdpi/ic_launcher.png android/app/src/main/res/mipmap-hdpi/ic_launcher_round.png
cp android/app/src/main/res/mipmap-xhdpi/ic_launcher.png android/app/src/main/res/mipmap-xhdpi/ic_launcher_round.png
cp android/app/src/main/res/mipmap-xxhdpi/ic_launcher.png android/app/src/main/res/mipmap-xxhdpi/ic_launcher_round.png
cp android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_round.png

echo ""
echo "F) Write Android adaptive icon XML"

cat > android/app/src/main/res/values/colors.xml <<'XML'
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#0B1B4F</color>
</resources>
XML

cat > android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml <<'XML'
<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
</adaptive-icon>
XML

cat > android/app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml <<'XML'
<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
</adaptive-icon>
XML

echo ""
echo "G) Force AndroidManifest.xml to use DG launcher icon"

python3 - <<'PY'
from pathlib import Path
import re

manifest = Path("android/app/src/main/AndroidManifest.xml")
text = manifest.read_text()

text = re.sub(r'android:icon="[^"]*"', 'android:icon="@mipmap/ic_launcher"', text)
text = re.sub(r'android:roundIcon="[^"]*"', 'android:roundIcon="@mipmap/ic_launcher_round"', text)
text = re.sub(r'android:label="[^"]*"', 'android:label="DG Lab V2"', text)

if 'android:icon="@mipmap/ic_launcher"' not in text:
    text = text.replace("<application", '<application android:icon="@mipmap/ic_launcher"', 1)

if 'android:roundIcon="@mipmap/ic_launcher_round"' not in text:
    text = text.replace("<application", '<application android:roundIcon="@mipmap/ic_launcher_round"', 1)

if 'android:label="DG Lab V2"' not in text:
    text = text.replace("<application", '<application android:label="DG Lab V2"', 1)

manifest.write_text(text)
PY

echo ""
echo "H) Print icon verification before build"

echo "Manifest:"
grep -n "android:icon\|android:roundIcon\|android:label" android/app/src/main/AndroidManifest.xml || true

echo ""
echo "Icon files:"
find android/app/src/main/res -name 'ic_launcher*' -type f | sort

echo ""
echo "I) Hard verification"
grep -q 'android:icon="@mipmap/ic_launcher"' android/app/src/main/AndroidManifest.xml
grep -q 'android:roundIcon="@mipmap/ic_launcher_round"' android/app/src/main/AndroidManifest.xml
grep -q '<adaptive-icon' android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml
grep -q '@drawable/ic_launcher_foreground' android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml
test -s android/app/src/main/res/drawable/ic_launcher_foreground.png
test -s android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png

echo ""
echo "J) Remove flatDir warning if present"
sed -i '/flatDir[[:space:]]*{/,/}/d' android/build.gradle || true

echo ""
echo "K) Build debug APK"
cd android
chmod +x gradlew
./gradlew assembleDebug --warning-mode all
cd ..

echo ""
echo "L) Verify APK contains launcher icons"
unzip -l android/app/build/outputs/apk/debug/app-debug.apk | grep -E 'ic_launcher|AndroidManifest' || true

echo ""
echo "M) Prepare artifact"
mkdir -p apk-output
cp android/app/build/outputs/apk/debug/app-debug.apk apk-output/DG-Lab-V2-FINAL-REAL-ICON.apk

echo ""
echo "SUCCESS: APK built at apk-output/DG-Lab-V2-FINAL-REAL-ICON.apk"
