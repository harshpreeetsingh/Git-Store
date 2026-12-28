set -euo pipefail
sdk="$ANDROID_HOME"
tools="$sdk/build-tools/35.0.0"
jar="$sdk/platforms/android-35/android.jar"
if [ ! -f "$jar" ] || [ ! -f "$tools/aapt2" ]; then "$sdk/cmdline-tools/latest/bin/sdkmanager" "platforms;android-35" "build-tools;35.0.0"; fi
mkdir -p build/classes build/dex build/res/mipmap-xxxhdpi
cp GitStore-storefront-cat-512.png build/res/mipmap-xxxhdpi/icon.png
"$tools/aapt2" compile --dir build/res -o build/res.zip
"$tools/aapt2" link -o build/base.apk -I "$jar" --manifest packaging/android/AndroidManifest.xml -A dist build/res.zip
javac -source 8 -target 8 -classpath "$jar" -d build/classes packaging/android/Main.java
"$tools/d8" --min-api 26 --lib "$jar" --output build/dex build/classes/app/gitstore/catalog/*.class
(cd build/dex && zip -q ../base.apk classes.dex)
"$tools/zipalign" -f 4 build/base.apk build/aligned.apk
umask 077
trap 'rm -f build/release.p12' EXIT
echo "$STORE" | base64 -d > build/release.p12
apk=out/GitStore-1.00.03-Android.apk
"$tools/apksigner" sign --ks build/release.p12 --ks-pass env:PASS --out "$apk" build/aligned.apk
"$tools/apksigner" verify --verbose --print-certs "$apk"
rm -f "$apk.idsig"
