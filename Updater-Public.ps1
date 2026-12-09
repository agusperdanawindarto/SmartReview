$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Windows.Forms
$notice='Snapshot ini akan memuat nama, afiliasi, kepakaran, dan status beban individual. GitHub Pages bersifat publik. Lanjut hanya jika pengelola data RESTI telah menyetujui publikasi informasi tersebut.'
if([System.Windows.Forms.MessageBox]::Show($notice,'Persetujuan publikasi RESTI',[System.Windows.Forms.MessageBoxButtons]::YesNo,[System.Windows.Forms.MessageBoxIcon]::Warning) -ne 'Yes'){exit}
$picker=New-Object System.Windows.Forms.OpenFileDialog
$picker.InitialDirectory='D:\EDITOR RESTI 2026'
$picker.Filter='OJS Review Report (*.csv)|*.csv'
if($picker.ShowDialog() -ne 'OK'){exit}
$stamp=[DateTimeOffset]::new((Get-Item -LiteralPath $picker.FileName).LastWriteTimeUtc).ToOffset([TimeSpan]::FromHours(7)).ToString('yyyy-MM-ddTHH:mm:sszzz')
if([System.Windows.Forms.MessageBox]::Show("Waktu modifikasi CSV (WIB): $stamp. Pastikan sama dengan waktu ekspor aktual. Lanjut?",'Konfirmasi tanggal',[System.Windows.Forms.MessageBoxButtons]::YesNo) -ne 'Yes'){exit}
$out=Join-Path 'D:\EDITOR RESTI 2026' ('weekly.public.'+(Get-Date -Format 'yyyyMMdd-HHmmss')+'.json')
try{
 $msg=& node (Join-Path $PSScriptRoot 'scripts\prepare-public.mjs') 'D:\EDITOR RESTI 2026\RESTI_SmartReview_Roster_Import.csv' $picker.FileName $stamp $out '--approved-public-release' 2>&1
 if($LASTEXITCODE -ne 0){throw ($msg -join [Environment]::NewLine)}
 [System.Windows.Forms.MessageBox]::Show("File siap diperiksa: $out. Belum diunggah.",'RESTI Database Updater')|Out-Null
}catch{[System.Windows.Forms.MessageBox]::Show($_.Exception.Message,'Update gagal')|Out-Null}
