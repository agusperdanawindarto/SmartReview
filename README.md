# RESTI SmartReview — Weekly Editorial Portal

Aplikasi satu halaman khusus Jurnal RESTI. Masukkan judul artikel, lihat shortlist AI berdasarkan kepakaran dan beban efektif, lalu verifikasi dan tugaskan reviewer melalui OJS. GitHub Pages adalah satu-satunya hosting. Tidak ada API key OJS, Supabase, atau Cloudflare dalam portal.

## Buka aplikasi
https://agusperdanawindarto.github.io/SmartReview/

Portal otomatis membaca `public/data/weekly.enc.json` dari deployment terbaru. Jika paket produksi belum diterbitkan, tombol **Coba dengan data contoh** menampilkan profil fiktif; tidak boleh digunakan untuk penugasan. Jika paket tersedia, editor cukup membuka dengan frasa sandi sekali per sesi. Tidak ada unggahan CSV pada halaman editor.

Paket awal 8 Desember 2026 ditransfer sebagai 19 fragmen ciphertext dalam `snapshots/20261208/`; CI menyusun file asli dan memeriksa SHA-256 sebelum deployment. Pembaruan berikutnya tetap cukup satu file `public/data/weekly.enc.json`, yang diprioritaskan di atas paket awal.

## Pembaruan Sabtu (admin saja)
1. Unduh OJS Review Report CSV lengkap. Catat tanggal/jam ekspor aktual WIB. Simpan di perangkat terpercaya, di luar repository.
2. Gunakan roster CSV standar (header `name,affiliation,country,expertise,usernames,mapping_status`) yang sudah disinkronkan dan diperiksa.
3. Jalankan skrip lokal pada checkout repository (PowerShell, Node 22 atau lebih baru):
   ```powershell
   .\scripts\Prepare-Weekly.ps1 -Roster 'D:\private\roster.csv' -Report 'D:\private\reviews.csv' -ExportedAt '2026-12-12T08:00:00+07:00' -Output 'D:\private\weekly.enc.json'
   ```
   Contoh tanggal dan path harus diganti dengan nilai aktual. Masukkan frasa sandi editorial yang kuat, unik, minimal 20 karakter, disalurkan ke editor secara aman. Skrip menolak output yang sudah ada untuk menghindari overwrite tidak sengaja.
4. Setelah persetujuan pengelola editorial untuk menyimpan ciphertext di hosting publik, unggah/replace **hanya** `public/data/weekly.enc.json` melalui GitHub. Push ke main memicu GitHub Actions dan pembaruan Pages otomatis. Periksa hasil Actions dan tanggal data di website.
5. Jangan pernah mengunggah CSV asli, roster, judul naskah, email, komentar review, frasa sandi atau kunci. GitHub adalah repository publik; ciphertext pun dapat diunduh dan historinya dapat bertahan. Enkripsi bukan pengganti kontrol akses server; perangkat terpercaya dan frasa sandi berentropi tinggi diperlukan. Jangan gunakan data aktual bila kebijakan RESTI melarang penyimpanan ciphertext di publik.

## Interpretasi
Snapshot berlaku maksimum tujuh hari (Sabtu ke Sabtu). Bukan data real-time; penugasan baru oleh editor lain tidak tercermin hingga pembaruan. Verifikasi OJS sebelum menugaskan. Batas beban efektif awal 3, skor AI 0.75 (ambang sementara, bukan probabilitas). Data yang identitasnya tidak terverifikasi tidak diikutkan. Tidak ada penugasan otomatis, akun pusat, atau sinkronisasi lokal lintas editor. Enkripsi AES-GCM, PBKDF2-SHA256 600.000 iterasi. Frasa sandi tidak disimpan dalam repository atau browser. Model AI diunduh saat digunakan dan inferensi berjalan di browser.

## Pengujian
```sh
npm ci --ignore-scripts
npm test
npm run test:weekly
node scripts/check-public.mjs
npm run build
npm run test:portal
```
Set RUN_SEMANTIC=1 untuk smoke test AI. Pengujian menggunakan data sintetis. Akurasi terhadap label pakar dan persetujuan keamanan operasional masih diperlukan. Kode MVP terdahulu dipertahankan sebagai riwayat pengembangan; portal baru memakai src/portal.js.
