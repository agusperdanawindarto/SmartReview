@echo off
powershell -NoProfile -Command "$p=Join-Path $env:LOCALAPPDATA 'RESTI SmartReview\internal-access.key'; if(!(Test-Path -LiteralPath $p)){throw 'Kunci editor belum tersedia'}; Set-Clipboard -Value ([IO.File]::ReadAllText($p).Trim()); Write-Host 'Kode aktivasi editor disalin. Bagikan hanya kepada editor berwenang.'"
pause
