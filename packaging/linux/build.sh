set -eu
mkdir -p deb/DEBIAN deb/usr/bin deb/usr/share/{applications,gitstore,icons/hicolor/512x512/apps}
install -m755 packaging/linux/gitstore deb/usr/bin/gitstore
cp src/linux.json dist/index.html deb/usr/share/gitstore/
cp GitStore-storefront-cat-512.png deb/usr/share/icons/hicolor/512x512/apps/gitstore.png
cat > deb/DEBIAN/control <<'SPEC'
Package: gitstore-catalog
Version: 1.0.2
Architecture: all
Maintainer: GitStore <harshpreeetsingh@users.noreply.github.com>
Depends: flatpak, python3, python3-gi, gir1.2-gtk-3.0, gir1.2-webkit2-4.1
Description: Discover open source software on GitHub
SPEC
cat > deb/usr/share/applications/gitstore.desktop <<'DESKTOP'
[Desktop Entry]
Name=GitStore
Type=Application
Exec=gitstore
Icon=gitstore
Categories=Utility;
Terminal=false
DESKTOP
python3 -c "compile(open('deb/usr/bin/gitstore').read(),'gitstore','exec')"
dpkg-deb --root-owner-group -Zxz --build deb out/GitStore-1.00.02-Linux.deb
dpkg-deb -I out/*.deb
