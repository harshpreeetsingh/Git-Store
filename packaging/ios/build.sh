#!/bin/bash
set -euo pipefail
app=build/ios/Payload/GitStore.app
mkdir -p "$app/web"
cp dist/index.html "$app/web/"
sdk=$(xcrun --sdk iphoneos --show-sdk-path)
xcrun --sdk iphoneos swiftc -parse-as-library -O -sdk "$sdk" -target arm64-apple-ios15.0 packaging/ios/Main.swift -o "$app/GitStore"
sips -z 120 120 GitStore-storefront-cat-512.png --out "$app/Icon@2x.png"
sips -z 180 180 GitStore-storefront-cat-512.png --out "$app/Icon@3x.png"
cat > "$app/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleName</key><string>GitStore</string>
<key>CFBundleDisplayName</key><string>GitStore</string>
<key>CFBundleExecutable</key><string>GitStore</string>
<key>CFBundleIdentifier</key><string>io.github.harshpreeetsingh.gitstore</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleVersion</key><string>1</string>
<key>CFBundleShortVersionString</key><string>1.0.2</string>
<key>MinimumOSVersion</key><string>15.0</string>
<key>UIDeviceFamily</key><array><integer>1</integer><integer>2</integer></array>
<key>CFBundleIconFiles</key><array><string>Icon</string></array>
<key>UILaunchScreen</key><dict/>
</dict></plist>
PLIST
plutil -lint "$app/Info.plist"
file "$app/GitStore"
(cd build/ios && zip -qr GitStore-1.00.02-iOS-unsigned.ipa Payload)
