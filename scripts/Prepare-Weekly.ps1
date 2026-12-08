param([Parameter(Mandatory=$true)][string]$Roster,[Parameter(Mandatory=$true)][string]$Report,[Parameter(Mandatory=$true)][string]$ExportedAt,[Parameter(Mandatory=$true)][string]$Output)
$ErrorActionPreference='Stop'
$secret=Read-Host 'Frasa sandi unik editorial (minimal 20 karakter)' -AsSecureString
$ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
try {
  $plain=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
  if($plain.Length -lt 20){throw 'Frasa sandi terlalu pendek.'}
  $plain | node (Join-Path $PSScriptRoot 'prepare-weekly.mjs') $Roster $Report $ExportedAt $Output
  if($LASTEXITCODE -ne 0){throw 'Paket gagal dibuat.'}
} finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr); Remove-Variable plain -ErrorAction SilentlyContinue }
