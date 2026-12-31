$ErrorActionPreference='Stop'
$taskRoot = Split-Path -Parent $PSScriptRoot
$sdk = Join-Path $taskRoot 'android-sdk'; if (!(Test-Path -LiteralPath $sdk) -and $env:ANDROID_HOME) { $sdk = $env:ANDROID_HOME }
$java = 'C:\Program Files\Java\jdk-26.0.2.1\bin'
$env:JAVA_HOME = Split-Path -Parent $java
$env:PATH = "$java;$env:PATH"
$tools = Join-Path $sdk 'build-tools\35.0.0'
$platform = Join-Path $sdk 'platforms\android-35\android.jar'
$build = Join-Path $PSScriptRoot 'build'
if (!(Test-Path -LiteralPath $platform)) { throw 'Android SDK platform is missing.' }
New-Item -ItemType Directory -Force -Path $build,(Join-Path $build 'classes'),(Join-Path $build 'dex'),(Join-Path $PSScriptRoot 'signing') | Out-Null
& node (Join-Path $PSScriptRoot 'prepare-assets.cjs')
if ($LASTEXITCODE -ne 0) { throw 'Asset preparation failed.' }
& (Join-Path $java 'javac.exe') -encoding UTF-8 --release 8 -classpath $platform -d (Join-Path $build 'classes') (Join-Path $PSScriptRoot 'src\in\shreeganesham\billing\MainActivity.java')
if ($LASTEXITCODE -ne 0) { throw 'Java compilation failed.' }
$classFiles = Get-ChildItem -LiteralPath (Join-Path $build 'classes') -Filter '*.class' -Recurse | ForEach-Object { $_.FullName }
& (Join-Path $tools 'd8.bat') --min-api 23 --lib $platform --output (Join-Path $build 'dex') $classFiles
if ($LASTEXITCODE -ne 0) { throw 'DEX compilation failed.' }
& (Join-Path $tools 'aapt.exe') package -f -M (Join-Path $PSScriptRoot 'AndroidManifest.xml') -I $platform -A (Join-Path $build 'assets') -F (Join-Path $build 'unsigned.apk')
if ($LASTEXITCODE -ne 0) { throw 'APK packaging failed.' }
Push-Location (Join-Path $build 'dex')
try { & (Join-Path $tools 'aapt.exe') add (Join-Path $build 'unsigned.apk') 'classes.dex'; if ($LASTEXITCODE -ne 0) { throw 'Adding DEX failed.' } } finally { Pop-Location }
& (Join-Path $tools 'zipalign.exe') -f 4 (Join-Path $build 'unsigned.apk') (Join-Path $build 'aligned.apk')
if ($LASTEXITCODE -ne 0) { throw 'APK alignment failed.' }
Add-Type -AssemblyName System.Security
$keystore=Join-Path $PSScriptRoot 'signing\billing-release.keystore'
$secretFile=Join-Path $PSScriptRoot 'signing\billing-release.dpapi'
if ((Test-Path -LiteralPath $keystore) -xor (Test-Path -LiteralPath $secretFile)) { throw 'Signing key or password is missing. Restore both files from backup; do not generate a replacement key.' }
if (!(Test-Path -LiteralPath $keystore)) {
  $randomBytes=New-Object byte[] 32; $rng=[System.Security.Cryptography.RandomNumberGenerator]::Create(); try { $rng.GetBytes($randomBytes) } finally { $rng.Dispose() }
  $env:BILLING_SIGN_PASS=[Convert]::ToBase64String($randomBytes)
  $protected=[System.Security.Cryptography.ProtectedData]::Protect([Text.Encoding]::UTF8.GetBytes($env:BILLING_SIGN_PASS),$null,[System.Security.Cryptography.DataProtectionScope]::CurrentUser)
  [IO.File]::WriteAllBytes($secretFile,$protected)
  & (Join-Path $java 'keytool.exe') -genkeypair -keystore $keystore -storepass:env BILLING_SIGN_PASS -keypass:env BILLING_SIGN_PASS -alias billing -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=Shree Ganesham Billing, O=Local Build, C=IN'
  if ($LASTEXITCODE -ne 0) { throw 'Signing key creation failed. Check the signing folder before retrying.' }
} else {
  $env:BILLING_SIGN_PASS=[Text.Encoding]::UTF8.GetString([System.Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($secretFile),$null,[System.Security.Cryptography.DataProtectionScope]::CurrentUser))
}
try {
  & (Join-Path $tools 'apksigner.bat') sign --ks $keystore --ks-pass env:BILLING_SIGN_PASS --key-pass env:BILLING_SIGN_PASS --ks-key-alias billing --out (Join-Path $taskRoot 'Shree-Ganesham-Billing.apk') (Join-Path $build 'aligned.apk')
  if ($LASTEXITCODE -ne 0) { throw 'APK signing failed.' }
} finally { Remove-Item Env:BILLING_SIGN_PASS -ErrorAction SilentlyContinue }
& (Join-Path $tools 'apksigner.bat') verify --verbose (Join-Path $taskRoot 'Shree-Ganesham-Billing.apk')
if ($LASTEXITCODE -ne 0) { throw 'APK signature verification failed.' }
