# Dot-source: . .\scripts\dev-env.ps1
# Expo SDK 58 Node >= 22.13 ister; makinenin genel Node'u (20.x) degismez.
# Once proje ici .tools\node, yoksa kullanicinin %USERPROFILE%\.tools\node22 klasoru kullanilir.
$projectRoot = Split-Path -Parent $PSScriptRoot
$candidates = @((Join-Path $projectRoot '.tools\node'), (Join-Path $env:USERPROFILE '.tools\node22'))
$nodeDir = $candidates | Where-Object { Test-Path (Join-Path $_ 'node.exe') } | Select-Object -First 1
if (-not $nodeDir) {
  Write-Error "Node 22 bulunamadi. https://nodejs.org/dist/ adresinden node-v22 win-x64 zip indirip $($candidates[1]) klasorune acin."
  return
}
if (-not ($env:PATH -split ';' | Where-Object { $_ -eq $nodeDir })) {
  $env:PATH = "$nodeDir;$env:PATH"
}
Write-Host "Yakinda mobil: node $(node -v), npm $(npm -v)"
# Metro 2 GB sinirinda "heap out of memory" ile kapanabiliyor.
$env:NODE_OPTIONS = "--max-old-space-size=4096"
