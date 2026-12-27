set -eu
root="$PWD/../mac-build"
app="$root/disk/GitStore.app/Contents"
mkdir -p "$app/MacOS" "$app/Resources" "$root/icon.iconset" ../published
for arch in arm64 x86_64; do
 swiftc -O -target "${arch}-apple-macosx12.0" packaging/mac/main.swift -o "$root/$arch"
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
cp dist/index.html "$app/Resources/"
cat > "$app/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleExecutable</key><string>GitStore</string>
<key>CFBundleName</key><string>GitStore</string>
<key>CFBundleIdentifier</key><string>app.gitstore.catalog</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleIconFile</key><string>AppIcon</string>
<key>CFBundleShortVersionString</key><string>1.00.00</string>
<key>CFBundleVersion</key><string>1</string>
<key>LSMinimumSystemVersion</key><string>12.0</string>
<key>NSHighResolutionCapable</key><true/>
</dict></plist>
PLIST
codesign --force --sign - "$root/disk/GitStore.app"
codesign --verify --strict --verbose "$root/disk/GitStore.app"
ln -sfn /Applications "$root/disk/Applications"
hdiutil create -ov -volname GitStore -srcfolder "$root/disk" -format UDZO ../published/GitStore-1.00.00-macOS.dmg
hdiutil verify ../published/GitStore-1.00.00-macOS.dmg
