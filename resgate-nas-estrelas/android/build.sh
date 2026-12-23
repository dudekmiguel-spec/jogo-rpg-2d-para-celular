#!/usr/bin/env bash
# Gera o APK sem Gradle: aapt2 + javac + d8 + apksigner.
set -euo pipefail
SDK=${ANDROID_HOME:-/opt/android}
BT=$SDK/build-tools/35.0.0
JAR=$SDK/platforms/android-34/android.jar
cd "$(dirname "$0")"
rm -rf build && mkdir -p build/classes build/assets
cp -r ../game/index.html ../game/manifest.webmanifest ../game/js ../game/icons ../game/fonts build/assets/
"$BT/aapt2" compile --dir res -o build/res.zip
"$BT/aapt2" link -o build/base.apk -I "$JAR" --manifest AndroidManifest.xml -A build/assets \
  --min-sdk-version 24 --target-sdk-version 34 --version-code 1 --version-name 1.0 build/res.zip
javac -nowarn -source 8 -target 8 -bootclasspath "$JAR" -d build/classes src/com/resgatenasestrelas/game/*.java 2>&1 | grep -v 'warning\|^Picked up' || true
(cd build/classes && jar cf ../classes.jar .)
"$BT/d8" --min-api 24 --lib "$JAR" --output build build/classes.jar
(cd build && zip -q base.apk classes.dex)
"$BT/zipalign" -f -p 4 build/base.apk build/aligned.apk
[ -f debug.keystore ] || keytool -genkeypair -keystore debug.keystore -storepass android -keypass android \
  -alias resgate -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Resgate nas Estrelas" 2>/dev/null
"$BT/apksigner" sign --ks debug.keystore --ks-pass pass:android --out ../ResgateNasEstrelas.apk build/aligned.apk
echo "APK pronto: $(cd .. && pwd)/ResgateNasEstrelas.apk"
