# RESTI SmartReview — Multi-User (staging)

Portal pencarian reviewer untuk editor RESTI. GitHub Pages menyediakan antarmuka, Supabase menyimpan snapshot privat; akses dengan Google OAuth dan daftar UUID editor yang ditetapkan administrator. Tidak ada API key OJS atau frasa sandi editorial.

- Portal editor: https://agusperdanawindarto.github.io/SmartReview/
- Updater admin: https://agusperdanawindarto.github.io/SmartReview/?admin=1
- Panduan konfigurasi: [MULTIUSER_SETUP](docs/MULTIUSER_SETUP.md).

Fitur cloud belum aktif sebelum project privat, OAuth, daftar anggota dan konfigurasi build tersedia. Versi lokal tetap terpisah. Impor pertama membutuhkan roster dan Review Report; berikutnya hanya Review Report terbaru. Gunakan waktu ekspor aktual WIB. Tidak ada data mentah, email reviewer, judul naskah, komentar atau kunci rahasia di GitHub. Snapshot mengandung data operasional internal dan tidak boleh dipublikasikan. Arsip ciphertext historis tidak lagi disertakan dalam deployment.

Data maksimal 7 hari, bukan real-time; verifikasi OJS sebelum penugasan. Skor AI bukan probabilitas dan validasi pakar belum tuntas. Tidak ada penugasan otomatis.

## Pengujian staging
```sh
npm ci --ignore-scripts
npm test
npm run test:weekly
node tests/multiuser.test.mjs
node scripts/check-public.mjs
npm run build
```

Uji integrasi produksi dengan minimal dua akun Google setelah konfigurasi cloud. Test portal versi sebelumnya adalah historis dan tidak digunakan untuk alur multi-user.
