# RESTI SmartReview Multi-User — deployment checklist

Frontend tetap GitHub Pages. Supabase project baru dan khusus RESTI menyimpan snapshot privat; jangan gunakan database proyek lain. Data lokal tidak diubah.

1. Buat project Supabase khusus RESTI, pilih region sesuai kebijakan institusi. Jalankan `supabase/resti-multiuser.sql` di SQL Editor. Review kebijakan penyimpanan data editorial sebelum unggah data aktual.
2. Konfigurasi Google OAuth (Client ID dan Client Secret hanya di Google/Supabase dashboard). Aktifkan Google provider; masukkan redirect URL Google yang ditampilkan Supabase. Di Auth URL Configuration, site URL dan allowlist: https://agusperdanawindarto.github.io/SmartReview/ dan https://agusperdanawindarto.github.io/SmartReview/?admin=1. Jangan gunakan wildcard luas. Akun Google yang belum diotorisasi tidak dapat membaca snapshot.
3. Editor/admin login Google sekali; akun pertama dapat melihat pesan belum memperoleh izin. Di SQL Editor administrator periksa UUID dan email terverifikasi dari Authentication > Users, lalu berikan role secara eksplisit:
   ```sql
   insert into public.resti_members(user_id,role)
   select id,'admin' from auth.users where id='UUID-ADMIN-YANG-TERVERIFIKASI'::uuid;
   -- editor: role 'editor'; gunakan UUID editor terverifikasi.
   -- pencabutan akses: delete from public.resti_members where user_id='UUID-EDITOR'::uuid;
   ```
   Jangan masukkan email atau UUID aktual ke repository. Tidak ada pendaftaran role oleh pengguna.
4. GitHub Settings > Secrets and variables > Actions > Variables: buat RESTI_SUPABASE_URL dan RESTI_SUPABASE_PUBLISHABLE_KEY. Gunakan publishable/anon key saja, bukan service_role/secret. Setelah konfigurasi dan pengujian, merge branch dan jalankan deployment. Jika konfigurasi kosong, portal menolak akses data.
5. Admin buka https://agusperdanawindarto.github.io/SmartReview/?admin=1, login Google. Impor awal pilih roster D:\EDITOR RESTI 2026\RESTI_SmartReview_Roster_Import.csv dan Review Report terbaru, isi waktu ekspor aktual WIB, klik Terbitkan. Update Sabtu berikutnya cukup satu CSV dan waktu ekspor. Data mentah tidak dikirim; parser memilih kolom operasional. Snapshot diganti atomik, revision guard menolak update bersamaan/lebih lama.
6. Editor buka URL utama dan login Google. Data dimuat otomatis dan diperiksa ulang setiap 30 detik ketika tidak sedang mencari. OJS tetap sumber resmi; snapshot lebih dari 7 hari menahan rekomendasi. Pengujian produksi: anon tidak boleh membaca/menulis, akun tidak terdaftar ditolak, editor read-only, admin bisa publish, dua browser membaca revision sama, revoke akses, uji refresh, AI semantic smoke test.
7. Arsip ciphertext lama masih ada di riwayat GitHub; build baru tidak menyusun/menyertakannya. Jangan menaruh data aktual, key rahasia, token, atau daftar email di GitHub. Evaluasi kebutuhan menghapus arsip lama dengan pengelola.
