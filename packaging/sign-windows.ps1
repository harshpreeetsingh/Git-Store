param([Parameter(Mandatory=$true)][string]$File)
$ErrorActionPreference = 'Stop'
$thumb = $env:GITSTORE_CERT_THUMBPRINT
if (!$thumb) {
    if ($env:GITSTORE_REQUIRE_SIGNING -eq '1') { throw 'Missing code-signing certificate' }
    Write-Warning "Local unsigned build of $File"
    exit 0
}
if ($thumb -notmatch '^[A-Fa-f0-9]{40}$') { throw 'Invalid certificate thumbprint' }
$tool = Get-ChildItem "${env:ProgramFiles(x86)}\Windows Kits\10\bin\*\x64\signtool.exe" |
    Sort-Object FullName -Descending | Select-Object -First 1
if (!$tool) { throw 'Install the Windows SDK signing tools' }
& $tool.FullName sign /sha1 $thumb /fd SHA256 /tr http://timestamp.digicert.com /td SHA256 $File
if ($LASTEXITCODE) { throw "Signing failed for $File" }
& $tool.FullName verify /pa /v $File
if ($LASTEXITCODE -or (Get-AuthenticodeSignature $File).SignerCertificate.Thumbprint -ne $thumb) { throw 'Signature verification failed' }
