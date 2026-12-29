<p align="center">
  <img src="https://raw.githubusercontent.com/harshpreeetsingh/Git-Store/main/GitStore-storefront-cat-512.png?v=5" width="120" alt="GitStore">
</p>

# GitStore

Discover open-source apps, explore GitHub projects and browse Windows installer download charts.

**[Download GitStore](https://harshpreeetsingh.github.io/Git-Store/#downloads)** · [Open the web app](https://harshpreeetsingh.github.io/Git-Store/app/) · [Release files and checksums](https://github.com/harshpreeetsingh/Git-Store/releases/latest) · [Code signing policy](https://harshpreeetsingh.github.io/Git-Store/signing.html)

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
- **iPhone and iPad** — Open the web app in Safari and use Share → Add to Home Screen. The developer IPA needs your own signing and provisioning.
- **Web** — Browse online or save the standalone HTML catalog from Releases.

Supported desktop apps can be installed with confirmation via WinGet on Windows, Homebrew on macOS or Flatpak on Linux with a user Flathub remote. Web and mobile builds offer browsing and install guidance. Weekly and monthly rankings reflect tracked GitHub installer downloads. Coverage is partial until daily baselines accumulate.

If you used GitStore before the cross-platform launch, install 1.00.03 manually in a new folder because the version number was reset.

## Build

Run `npm ci` followed by `npm run build` and `node packaging/web.mjs` to refresh the web app. The packages workflow builds the Windows EXE, Windows ZIP, Linux DEB, signed Android APK and unsigned iOS IPA. On macOS, run `bash packaging/mac/build.sh` after the web build to create the universal DMG.

### Optional web accounts

Enable GitHub, Google, Apple and Microsoft in a Clerk development application. Set VITE_CLERK_PUBLISHABLE_KEY in .env.local to its public pk_test_ key and restart Vite. Never include a secret key in the client. Only localhost and 127.0.0.1 use test keys. Production requires HTTPS and a separate pk_live_ configuration. Verify each provider and publish a privacy notice before launch.

### Optional release signing

For Windows use the Windows SDK and set GITSTORE_CERT_THUMBPRINT to the installed signing certificate thumbprint. Set GITSTORE_REQUIRE_SIGNING=1 to reject unsigned builds. On macOS set DEVELOPER_ID to the Developer ID Application identity and NOTARY_PROFILE to a notarytool keychain profile before running packaging/mac/build.sh. Without these settings Windows builds are unsigned and Mac builds are ad hoc signed.

For Supabase, set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local and restart Vite. For a hosted build, set VITE_PUBLIC_AUTH_ORIGIN to the exact HTTPS origin after adding the production callback URL in Supabase. This takes precedence over Clerk. Configure each OAuth provider in Supabase with its own client credentials, allow the exact local return URL http://127.0.0.1:1420/ and register the Supabase Auth callback with each provider. The dialog shows only enabled providers. Keep all provider secrets out of Vite. Accounts are separate between services.

### How daily discovery works

App of the day and Special mentions highlight up to six different GitHub owners. The scheduled search looks for original repositories created in the past 30 days with at least 100 stars, five forks, license metadata and a published app package. Creation date describes the repository. It cannot establish how long the author has been developing software.

Ranking starts with stars divided by days since creation plus two. When consecutive snapshots are available, recent daily star growth gets 65% of the weight. The lead rotates among the top five. Expired entries drop out even offline. A listing is not a security review. The discovery feed cannot add installer commands or package IDs.

Most Starred, Libraries & Frameworks and platform lists sort the tracked catalog by current GitHub star totals. The daily workflow updates counts without changing the catalog or the approved install mappings. Repositories missing a count appear last. Weekly and monthly download charts use the separate daily installer snapshot job. Local app management appears only in clients with a working library bridge.

## Community

[Join the Discord](https://discord.gg/yzRuSd8bgT) for setup help, troubleshooting and ideas. Mention **Git-Store** in **#app-support**. Use GitHub Issues for reproducible bugs and report security concerns privately.
