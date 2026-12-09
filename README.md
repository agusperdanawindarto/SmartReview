# RESTI SmartReview — Weekly Editorial Portal

Aplikasi satu halaman khusus Jurnal RESTI. Masukkan judul artikel, lihat shortlist AI berdasarkan kepakaran dan beban efektif, lalu verifikasi dan tugaskan reviewer melalui OJS. GitHub Pages adalah satu-satunya hosting. Tidak ada API key OJS, Supabase, atau Cloudflare dalam portal.

## Buka aplikasi
https://agusperdanawindarto.github.io/SmartReview/

Portal membuka dashboard langsung tanpa password. Tidak ada pengiriman CSV ke GitHub atau penyimpanan data aktual di browser secara persisten. Paket ciphertext lama dipertahankan sebagai arsip dan tidak lagi dibaca oleh portal. Data demo fiktif hanya muncul bila dipilih secara eksplisit.

## Pembaruan Sabtu (admin)
1. Unduh OJS Review Report CSV dan roster CSV standar (header `name,affiliation,country,expertise,usernames,mapping_status`) pada perangkat tepercaya.
2. Buka aplikasi, pilih **Update database (CSV lokal)**, pilih kedua file pada impor awal, isi waktu ekspor WIB aktual, lalu tekan **Perbarui data lokal**.
3. Dalam sesi yang sama, pembaruan berikutnya cukup memilih Review Report CSV bila roster tidak berubah. Data hilang ketika halaman ditutup, dimuat ulang atau tombol Hapus data sesi ditekan.
4. Jangan unggah CSV asli, roster, judul naskah, email, komentar review, atau kunci ke GitHub. Karena hosting publik tidak memiliki kontrol akses server, pembaruan lokal tidak tersinkronisasi ke seluruh editor. Sinkronisasi privat memerlukan hosting/data privat yang terautentikasi. Gunakan hanya perangkat dan browser tepercaya sesuai kebijakan editorial.

## Interpretasi
Snapshot berlaku maksimum tujuh hari (Sabtu ke Sabtu). Bukan data real-time; penugasan baru oleh editor lain tidak tercermin hingga pembaruan. Verifikasi OJS sebelum menugaskan. Batas beban efektif awal 3, skor AI 0.75 (ambang sementara, bukan probabilitas). Data yang identitasnya tidak terverifikasi tidak diikutkan. Tidak ada penugasan otomatis, akun pusat, atau sinkronisasi lokal lintas editor. Paket historis menggunakan AES-GCM dan PBKDF2-SHA256 600.000 iterasi; tidak digunakan dalam mode lokal tanpa sandi. Model AI diunduh saat digunakan dan inferensi berjalan di browser.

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
