# Yakinda mobil - Expo Go ile telefonda test. Ev modemi cihazlarin birbirini gormesini engelledigi
# icin internet tuneli gerekir. Expo'nun tuneli 504 verdigi icin (2026-12-11) cloudflared kullanilir.
# QR "QR - Yakinda.png" olarak acilir; adres her acilista degisir. Kapatmak icin pencereyi kapat.
Set-Location (Split-Path -Parent $PSScriptRoot)
. .\scripts\dev-env.ps1
$port = 8088
$cf = Join-Path $env:USERPROFILE '.tools\cloudflared\cloudflared.exe'
# Her acilista yeni gunluk: eski tunel sureci dosyayi kilitlerse silinemiyor ve olu adres okunuyordu.
$log = Join-Path $env:TEMP "yakinda-cloudflared-$PID.log"
# Pencere kapatilirsa tunel sureci arkada kalabiliyor; once onu temizle.
Get-CimInstance Win32_Process -Filter "Name='cloudflared.exe'" | Where-Object CommandLine -like "*localhost:$port*" |
  ForEach-Object { Stop-Process -Id $_.ProcessId -ErrorAction SilentlyContinue }
Remove-Item ".\QR - *.png", $log -ErrorAction SilentlyContinue
$tunnel = Start-Process -FilePath $cf -ArgumentList @('tunnel', '--url', "http://localhost:$port", '--logfile', "`"$log`"") -PassThru -WindowStyle Hidden
try {
  $url = $null
  for ($i = 0; $i -lt 60 -and -not $url; $i++) {
    Start-Sleep -Seconds 1
    $m = Select-String -Path $log -Pattern 'https://[a-z0-9-]+\.trycloudflare\.com' -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($m) { $url = $m.Matches[0].Value }
  }
  if (-not $url) { Write-Error "Tunel acilamadi, gunluk: $log"; return }
  Write-Host "Tunel: $url"
  $env:EXPO_PACKAGER_PROXY_URL = $url
  Start-Process -FilePath (Get-Command node).Source -ArgumentList @(".\scripts\tunnel-qr.mjs", "$port") -WorkingDirectory (Get-Location) -WindowStyle Hidden
  # Sunucu bellekten cokerse (kod 0 disinda) yeniden acilir; tunel ve QR ayni kalir. En fazla 20 kez.
  for ($try = 1; $try -le 20; $try++) {
    npx expo start --port $port
    if ($LASTEXITCODE -eq 0) { break }
    Write-Host "Sunucu kapandi (kod $LASTEXITCODE). 5 saniye icinde yeniden aciliyor..."
    Start-Sleep -Seconds 5
  }
  # Pencere hemen kapanmasin: hata okunabilsin.
  Read-Host 'Sunucu kapandi. Yukaridaki yazilari kopyala, sonra Enter'
}
finally {
  Stop-Process -Id $tunnel.Id -ErrorAction SilentlyContinue
}
