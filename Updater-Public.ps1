$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Windows.Forms
$notice='Snapshot publik berisi nama, afiliasi, kepakaran dan kategori beban reviewer dan ringkasan reminder agregat. Rincian penugasan dienkripsi untuk tautan internal. CSV mentah dan kunci akses tidak dikirim. Lanjut hanya jika publikasi ini disetujui pengelola RESTI.'
if([System.Windows.Forms.MessageBox]::Show($notice,'RESTI Database Updater',[System.Windows.Forms.MessageBoxButtons]::YesNo,[System.Windows.Forms.MessageBoxIcon]::Warning) -ne 'Yes'){exit}
$picker=New-Object System.Windows.Forms.OpenFileDialog
$picker.InitialDirectory='D:\EDITOR RESTI 2026'
$picker.Filter='OJS Review Report (*.csv)|*.csv'
if($picker.ShowDialog() -ne 'OK'){exit}
$stamp=[DateTimeOffset]::new((Get-Item -LiteralPath $picker.FileName).LastWriteTimeUtc).ToOffset([TimeSpan]::FromHours(7)).ToString('yyyy-MM-ddTHH:mm:sszzz')
if([System.Windows.Forms.MessageBox]::Show("Waktu modifikasi CSV (WIB): $stamp. Pastikan sesuai waktu ekspor aktual. Publikasikan ke GitHub?",'Konfirmasi pembaruan',[System.Windows.Forms.MessageBoxButtons]::YesNo) -ne 'Yes'){exit}
$out=Join-Path 'D:\EDITOR RESTI 2026' ('weekly.public.'+(Get-Date -Format 'yyyyMMdd-HHmmss-fff')+'.json')
try{
 Write-Host 'Memproses CSV dan memvalidasi snapshot...'
 $msg=& node (Join-Path $PSScriptRoot 'scripts\prepare-public.mjs') 'D:\EDITOR RESTI 2026\RESTI_SmartReview_Roster_Import.csv' $picker.FileName $stamp $out '--approved-public-release' 2>&1
 if($LASTEXITCODE -ne 0){throw ($msg -join [Environment]::NewLine)}
 Write-Host ($msg -join [Environment]::NewLine)
 $privateReport=($msg | ForEach-Object {$_.ToString()} | Where-Object {$_ -like "PRIVATE_REPORT:*"} | Select-Object -First 1)
 if($privateReport){$privateReport=$privateReport.Substring(15);if(Test-Path -LiteralPath $privateReport){Start-Process -FilePath $privateReport}}
 $lines=New-Object 'System.Collections.Generic.List[string]'
 & node (Join-Path $PSScriptRoot 'scripts\publish-public.mjs') $out '--approved-public-release' 2>&1 | ForEach-Object { $line=$_.ToString(); $lines.Add($line); Write-Host $line }
 if($LASTEXITCODE -ne 0){throw ($lines -join [Environment]::NewLine)}
 $website=Join-Path $env:LOCALAPPDATA 'RESTI SmartReview\RESTI SmartReview Internal.url'
 if($lines.Contains('RESULT:LIVE')){
  [System.Windows.Forms.MessageBox]::Show('Berhasil. Database terbaru sudah tersedia di website untuk seluruh editor.','RESTI - UPDATE BERHASIL')|Out-Null
  Start-Process -FilePath $website
 }elseif($lines.Contains('RESULT:SUPERSEDED')){
  [System.Windows.Forms.MessageBox]::Show('Website telah memuat snapshot yang lebih baru. Periksa tanggal data.','RESTI - Snapshot lebih baru')|Out-Null
  Start-Process $website
 }elseif($lines.Contains('RESULT:DEPLOYMENT_PENDING')){
  [System.Windows.Forms.MessageBox]::Show('Database GitHub sudah terverifikasi. Deployment website belum terverifikasi. Periksa status GitHub Actions; tidak perlu upload ulang.','RESTI - GitHub diperbarui')|Out-Null
  Start-Process 'https://github.com/agusperdanawindarto/SmartReview/actions'
 }else{throw 'Status pembaruan tidak dapat diverifikasi.'}
}catch{[System.Windows.Forms.MessageBox]::Show("Pembaruan belum terverifikasi. Snapshot lokal: $out`n$($_.Exception.Message)",'RESTI - Periksa pembaruan')|Out-Null;exit 1}
