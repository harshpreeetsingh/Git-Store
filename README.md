<p align="center">
  <img src="https://raw.githubusercontent.com/harshpreeetsingh/Git-Store/main/GitStore-storefront-cat-512.png?v=5" width="120" alt="GitStore">
</p>

# GitStore

Discover open-source apps, explore GitHub projects and browse Windows installer download charts.

**[Download GitStore](https://harshpreeetsingh.github.io/Git-Store/#downloads)** · [Open the web app](https://harshpreeetsingh.github.io/Git-Store/app/) · [Release files and checksums](https://github.com/harshpreeetsingh/Git-Store/releases/latest)

![The GitStore catalog](docs/store.png)

Open GitStore.exe and press **Ctrl + K**. Search for **PowerToys** and check the repository against [microsoft/PowerToys](https://github.com/microsoft/PowerToys). The mapped package is Microsoft.PowerToys. You can stop here without installing anything.

[Project banner](.github/banner.png) · [Portfolio](https://harshpreeetsingh.github.io/Fieldwork/portfolio.html)

## Features

- Browse popular open-source apps
- Search GitHub repositories
- Install, update, and uninstall Windows apps with WinGet
- Track install and update progress
- Update GitStore from GitHub releases

## Install

- **Windows 10/11 x64** — Run the standalone EXE or extract the ZIP into a new folder and open GitStore.exe. Requires WebView2 and WinGet. The build is unsigned.
- **macOS 13+** — Open the universal DMG and drag GitStore to Applications. Ad-hoc signed and unnotarized. macOS may block it.
- **Debian and Ubuntu** — Install the DEB through your package manager with GTK 3 and WebKitGTK 4.1.
- **Android 8+** — Open the signed APK on your device.
- **iPhone and iPad** — Open the web app in Safari and use Share → Add to Home Screen.
- **Web** — Browse online or save the standalone HTML catalog from Releases.

Direct package management is available on Windows. Other platforms provide catalog browsing and links to publishers. Weekly and monthly rankings reflect tracked GitHub installer downloads. Coverage is partial until daily baselines accumulate.

If you used GitStore before the cross-platform launch, install the new 1.00.00 manually in a new folder because the version number was reset.

## Build

Run `npm ci` followed by `npm run build` and `node packaging/web.mjs` to refresh the web app. The packages workflow builds the Windows EXE, Windows ZIP, Linux DEB and signed Android APK. On macOS, run `bash packaging/mac/build.sh` after the web build to create the universal DMG.
