<p align="center">
  <img src="https://raw.githubusercontent.com/harshpreeetsingh/Git-Store/main/GitStore-storefront-cat-512.png?v=5" width="120" alt="GitStore">
</p>

# GitStore

GitStore is a catalog of open-source desktop and mobile apps. It maps selected GitHub projects to WinGet, Homebrew or Flatpak packages so you can review the repository before installing.

**[Download GitStore](https://harshpreeetsingh.github.io/Git-Store/#downloads)** · [Open the web app](https://harshpreeetsingh.github.io/Git-Store/app/) · [Release files and checksums](https://github.com/harshpreeetsingh/Git-Store/releases/latest) · [Code signing policy](https://harshpreeetsingh.github.io/Git-Store/signing.html) · [Privacy policy](https://harshpreeetsingh.github.io/Git-Store/privacy.html)

![The GitStore catalog](docs/store.png)

## What it does

- Browse platform lists, Most Starred repositories, weekly and monthly Windows installer download charts, libraries and frameworks, and GitHub Trending.
- Search by app name, repository, description or package ID (`Ctrl+K` / `⌘K`).
- On Windows, install, update and uninstall mapped apps with WinGet after a confirmation dialog.
- On macOS and Linux desktop builds, install mapped apps with Homebrew casks or user Flatpak packages.
- On the web, Android and iOS, browse the catalog and copy the install command.

A listing is not a security review. Check the GitHub repository, publisher and package ID before you install.

## Why

Package managers and GitHub stars answer different questions. GitStore keeps the repository, the package mapping and the install command on one screen, and it only offers a direct install when that mapping is already in the catalog.

## Quickstart

1. Open the [web app](https://harshpreeetsingh.github.io/Git-Store/app/) or install a desktop build from [Downloads](https://harshpreeetsingh.github.io/Git-Store/#downloads).
2. Press **Ctrl+K** (Windows/Linux) or **⌘K** (macOS).
3. Search for **PowerToys** and open the listing. Confirm the repository is [microsoft/PowerToys](https://github.com/microsoft/PowerToys) and the WinGet package is `Microsoft.PowerToys`.
4. Stop there if you only want to inspect the mapping. On Windows, Install asks for confirmation before WinGet runs.

You can also search the package ID `Microsoft.PowerToys` or the spaced query `power toys`.

### Desktop and mobile builds

- **Windows 10/11 x64** — Run the standalone EXE, or extract the ZIP into a new folder and open `GitStore.exe`. Requires WebView2 and WinGet. The current build is unsigned.
- **macOS 13+** — Open the universal DMG and drag GitStore to Applications. The build is ad-hoc signed and not notarized, so macOS may block it.
- **Debian and Ubuntu** — Install the DEB with your package manager. Requires GTK 3 and WebKitGTK 4.1.
- **Android 8+** — Open the signed APK on the device.
- **iPhone and iPad** — Open the web app in Safari and use Share → Add to Home Screen. The developer IPA needs your own signing and provisioning.
- **Web** — Use the hosted app or save the standalone HTML catalog from Releases.

If you used GitStore before the cross-platform launch, install 1.00.03 in a new folder. The version number was reset.

Windows users on 1.00.00 or 1.00.02 can update from the app.

## Architecture

The UI is a React + TypeScript app built with Vite into a single HTML file.

| Layer | Role |
| --- | --- |
| `src/catalog.ts` | Builds catalog entries from checked-in GitHub snapshots and curated lists. |
| `src/winget.json`, `src/mac.json`, `src/linux.json` | Hand-maintained repository → package ID maps. Discovery jobs cannot add install IDs. |
| `src/installs.ts` | Builds the WinGet, Homebrew or Flatpak plan for the current platform. |
| `src/search.ts` | Token search across names, repositories, descriptions and package IDs. |
| `Windows.cs`, `packaging/mac/main.swift`, `packaging/linux/gitstore` | Native shells. They allow only catalog package IDs and confirm before installing. |
| `docs/` | GitHub Pages site and the published web app. |
| `.github/workflows/discovery.yml` | Daily app-of-the-day feed and star counts. |
| `.github/workflows/downloads.yml` | Daily Windows installer download snapshots. |
| `.github/workflows/verify.yml` | Typecheck, production build and catalog tests. |

Design choices:

- Install IDs stay in reviewed JSON files. The discovery feed publishes metadata only.
- The Windows shell passes `--exact` and an allowlist so the UI cannot invent a package ID.
- The web app is a static file. It can run from GitHub Pages or as a saved HTML copy.
- Rankings refresh star counts without rewriting the catalog or the install maps.
- Weekly and monthly charts use GitHub release asset download counts. Coverage stays partial until daily baselines accumulate.

### Daily discovery

App of the day and Special mentions highlight up to six different GitHub owners. The scheduled search looks for original repositories created in the past 30 days with at least 100 stars, five forks, license metadata and a published app package. Creation date describes the repository. It cannot establish how long the author has been developing software.

Ranking starts with stars divided by days since creation plus two. When consecutive snapshots are available, recent daily star growth gets 65% of the weight. The lead rotates among the top five. Expired entries drop out even offline.

Most Starred, Libraries & Frameworks and platform lists sort the tracked catalog by current GitHub star totals. The daily workflow updates counts without changing the catalog or the approved install mappings. Repositories missing a count appear last. Local app management appears only in clients with a working library bridge.

## Build

```bash
npm ci
npm run build
node packaging/web.mjs
```

`npm run build` writes `dist/index.html`. `packaging/web.mjs` copies that file into `docs/app/` and adds the web manifest and service worker.

The packages workflow builds the Windows EXE, Windows ZIP, Linux DEB, signed Android APK and unsigned iOS IPA. On macOS, run `bash packaging/mac/build.sh` after the web build to create the universal DMG.

Verify locally with:

```bash
npm run build
node selection-test.mjs && node search-test.mjs && node catalog-test.mjs && node downloads.mjs --test
```

Playwright tests also need Chrome: `node test.cjs`, `node search-ui-test.cjs`, `node progress-test.cjs`, `node self-test.cjs`, `node account-test.cjs`.

### Optional web accounts

Production sign-in uses Supabase. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env.local` and restart Vite. For a hosted build, set `VITE_PUBLIC_AUTH_ORIGIN` to the exact HTTPS origin after adding the production callback URL in Supabase. Configure each OAuth provider in Supabase with its own client credentials, allow the local return URL `http://127.0.0.1:1420/`, and register the Supabase Auth callback with each provider. The dialog shows only enabled providers. Keep provider secrets out of Vite.

Clerk remains available as a fallback. Enable GitHub, Google, Apple and Microsoft in a Clerk development application, set `VITE_CLERK_PUBLISHABLE_KEY` to the public `pk_test_` key, and restart Vite. Only localhost and 127.0.0.1 use test keys. Production requires HTTPS and a separate `pk_live_` configuration. Never include a secret key in the client. Accounts are separate between services.

See the [privacy policy](https://harshpreeetsingh.github.io/Git-Store/privacy.html) for account data and deletion.

### Optional release signing

For Windows, use the Windows SDK and set `GITSTORE_CERT_THUMBPRINT` to the installed signing certificate thumbprint. Set `GITSTORE_REQUIRE_SIGNING=1` to reject unsigned builds. On macOS, set `DEVELOPER_ID` to the Developer ID Application identity and `NOTARY_PROFILE` to a notarytool keychain profile before running `packaging/mac/build.sh`. Without these settings, Windows builds are unsigned and Mac builds are ad-hoc signed.

## Limitations

- Direct install covers only repositories with a reviewed WinGet, Homebrew or Flatpak mapping. Other listings link to GitHub, F-Droid, the App Store or Homebrew pages.
- Web and mobile builds do not install desktop packages.
- Download charts count selected Windows installer assets from GitHub releases. They are not total product downloads.
- Most Starred is a GitHub star ranking of tracked repositories, including projects that are not packaged apps.
- Daily discovery can miss a project that has no GitHub release asset, even if the software is useful.
- The Windows build is unsigned. The Mac build is not notarized.
- GitHub Pages deploys from `docs/` after pushes to `main`. A GitHub Pages outage can fail a deploy even when the site files are valid; later deploys can succeed without a code change.

## Credits

App icons include resized PNGs from the projects themselves and [Dashboard Icons](https://github.com/homarr-labs/dashboard-icons) by Homarr Labs (Apache 2.0). Platform marks are from [Simple Icons](https://simpleicons.org) 11.15.0 (CC0). Trademarks belong to their owners. UI colors follow GitHub Primer primitives.

## Community

[Join the Discord](https://discord.gg/yzRuSd8bgT) for setup help, troubleshooting and ideas. Mention **Git-Store** in **#app-support**. Use GitHub Issues for reproducible bugs and report security concerns privately.

[Project banner](.github/banner.png) · [Portfolio](https://harshpreeetsingh.github.io/Fieldwork/portfolio.html)
