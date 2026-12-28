param([Parameter(Mandatory=$true)][string]$RuntimeDirectory)
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$runtime=(Resolve-Path $RuntimeDirectory).Path
npm run build
if($LASTEXITCODE){throw 'Frontend build failed'}
& "$env:WINDIR/Microsoft.NET/Framework64/v4.0.30319/csc.exe" /nologo /target:winexe /win32icon:src-tauri/icons/icon.ico /platform:x64 "/out:$runtime/GitStore.exe" /resource:src/winget.json,packages.json /resource:src/publishers.json,publishers.json /r:System.Web.Extensions.dll /r:System.IO.Compression.dll "/r:$runtime/Microsoft.Web.WebView2.Core.dll" "/r:$runtime/Microsoft.Web.WebView2.WinForms.dll" Windows.cs SelfUpdate.cs
if($LASTEXITCODE){throw 'Desktop build failed'}
Copy-Item dist/index.html "$runtime/GitStore.html" -Force

& "$PSScriptRoot/packaging/sign-windows.ps1" -File "$runtime/GitStore.exe"
