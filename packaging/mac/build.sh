set -eu
root="$PWD/../mac-build"
app="$root/disk/GitStore.app/Contents"
mkdir -p "$app/MacOS" "$app/Resources" "$root/icon.iconset" ../published
for arch in arm64 x86_64; do
 swiftc -O -target "${arch}-apple-macosx13.0" packaging/mac/main.swift -o "$root/$arch"
done
lipo -create "$root/arm64" "$root/x86_64" -output "$app/MacOS/GitStore"
for size in 16 32 128 256 512;do
 for scale in 1 2;do
  suffix=""
  if [ "$scale" = 2 ];then suffix=@2x;fi
  sips -z $((size*scale)) $((size*scale)) GitStore-storefront-cat-512.png --out "$root/icon.iconset/icon_${size}x${size}${suffix}.png" >/dev/null
 done
done
iconutil -c icns "$root/icon.iconset" -o "$app/Resources/AppIcon.icns"
cp src/mac.json dist/index.html "$app/Resources/"
cat > "$app/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleExecutable</key><string>GitStore</string>
<key>CFBundleName</key><string>GitStore</string>
<key>CFBundleIdentifier</key><string>app.gitstore.catalog</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleIconFile</key><string>AppIcon</string>
<key>CFBundleShortVersionString</key><string>1.00.03</string>
<key>CFBundleVersion</key><string>4</string>
<key>LSMinimumSystemVersion</key><string>13.0</string>
<key>NSHighResolutionCapable</key><true/>
</dict></plist>
PLIST
if [ -n "${DEVELOPER_ID:-}" ]; then
  : "${NOTARY_PROFILE:?Specify an existing notarytool keychain profile}"
  codesign --force --timestamp --options runtime --sign "$DEVELOPER_ID" "$root/disk/GitStore.app"
elif [ "${GITSTORE_REQUIRE_SIGNING:-0}" = 1 ]; then
  echo 'Missing Developer ID' >&2
  exit 1
else
  codesign --force --sign - "$root/disk/GitStore.app"
fi
codesign --verify --strict --verbose "$root/disk/GitStore.app"
ln -sfn /Applications "$root/disk/Applications"
hdiutil create -ov -volname GitStore -srcfolder "$root/disk" -format UDZO ../published/GitStore-1.00.03-macOS.dmg
dmg=../published/GitStore-1.00.03-macOS.dmg
if [ -n "${DEVELOPER_ID:-}" ]; then
  codesign --force --timestamp --sign "$DEVELOPER_ID" "$dmg"
  xcrun notarytool submit "$dmg" --keychain-profile "$NOTARY_PROFILE" --wait
  xcrun stapler staple "$dmg"
  xcrun stapler validate "$dmg"
  spctl --assess --type open --context context:primary-signature "$dmg"
fi
hdiutil verify "$dmg"
