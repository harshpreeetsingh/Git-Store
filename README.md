# GitStore 1.00.01

Discover open-source apps and manage Windows apps with WinGet.

Extract the ZIP into a writable folder and open GitStore.exe. Keep all seven files together. Requires WebView2 and WinGet. This build is unsigned.

GitStore checks the latest stable GitHub release at startup and every six hours. Choose Update & restart to install it. The original shortcut opens the selected version in GitStore-versions.

## Publishing updates

Set the executable product version and release tag to the same number, for example 1.00.02. Build with build-windows.ps1 using an extracted Windows runtime folder. Zip the seven runtime files at the ZIP root as GitStore-1.00.02-Windows-x64.zip. Attach it to the latest stable release in harshpreeetsingh/Git-Store. GitStore checks the SHA-256 digest supplied by GitHub.
