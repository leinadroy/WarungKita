# PasarCatat — Versi Tanpa Node.js (PHP + MySQL)

Versi ini hanya butuh **PHP 8.0+ (disarankan 8.1+)** dan **MySQL / MariaDB**, yaitu yang tersedia
di hampir semua shared hosting (cPanel, Plesk, dll.) dan XAMPP.
Tampilan & fitur sama dengan versi Node.js, dan memakai struktur database yang sama.

Isi folder:

```
index.php            ← pintu masuk tampilan
app.html, assets/    ← tampilan (React yang sudah di-build)
api/index.php        ← backend API
api/config.example.php → salin jadi api/config.php
database/schema.sql  ← struktur tabel
.htaccess            ← aturan URL untuk Apache / LiteSpeed
router.php           ← hanya untuk server bawaan PHP (php -S)
```

Ekstensi PHP yang dibutuhkan: `pdo_mysql`, `json`, `openssl` (umumnya sudah aktif).

---

## A. Hosting (cPanel / shared hosting)

1. **Buat database**: cPanel → *MySQL® Databases* → buat database + user → *Add User To Database* (ALL PRIVILEGES).
2. **Upload**: cPanel → *File Manager* → buka `public_html` (atau subfolder, mis. `public_html/kasir`)
   → upload `pasarcatat-php.zip` → klik kanan → *Extract*.
   Isi zip langsung berupa file aplikasi (tanpa folder pembungkus), jadi pastikan `index.php` ada di folder tujuan.
   > File `.htaccess` adalah file tersembunyi; aktifkan *Show Hidden Files* di File Manager untuk melihatnya.
3. **Konfigurasi**: di folder `api/`, salin `config.example.php` → `config.php`, lalu isi:
   `db_host` (biasanya `localhost`), `db_name`, `db_user`, `db_password`, dan `jwt_secret` (teks acak panjang).
4. Buka domain Anda (mis. `https://domainanda.com/` atau `https://domainanda.com/kasir/`)
   → klik **Create one** untuk membuat akun.

Tabel dibuat otomatis saat pertama kali dibuka. Jika user database tidak punya izin `CREATE`,
import `database/schema.sql` lewat phpMyAdmin terlebih dahulu.

## B. Lokal dengan XAMPP

1. Salin folder ini ke `C:\xampp\htdocs\pasarcatat`.
2. Buat `api/config.php` dari `config.example.php` (isi user & password MySQL, `jwt_secret`, `admin_email`,
   dan `force_https => false` karena lokal tanpa SSL).
3. Nyalakan Apache + MySQL di XAMPP Control Panel, buka http://localhost/pasarcatat/

## C. Tanpa Apache (server bawaan PHP)

```bash
php -S localhost:8000 router.php
```

Lalu buka http://localhost:8000

---

## Admin

- Isi `admin_email` di `api/config.php` dengan email Anda, lalu daftar memakai email itu: akun tersebut menjadi admin.
  Email lain tidak pernah otomatis menjadi admin.
- `allow_register => false` (disarankan) menutup pendaftaran publik; akun lain dibuat admin lewat menu Admin.
- Admin melihat menu **Admin** di navigasi bawah untuk:
  melihat semua akun beserta jumlah barang, transaksi & omzetnya; menambah akun; reset password;
  menjadikan/mencabut admin; menonaktifkan/mengaktifkan akun; dan menghapus akun (beserta datanya).
- Admin tidak bisa mencabut, menonaktifkan, atau menghapus akunnya sendiri, dan minimal harus ada satu admin aktif.
- Akun yang dinonaktifkan langsung keluar dan tidak bisa login.
- Menjadikan admin lewat phpMyAdmin (mis. jika lupa akun admin):

  ```sql
  UPDATE users SET role = 'admin', is_active = 1 WHERE email = 'email@anda.com';
  ```

- Database lama (dari versi sebelumnya) otomatis ditambah kolom `role` & `is_active` saat aplikasi dibuka.

---

## Keamanan login

- `jwt_secret` wajib teks acak ≥ 32 karakter; jika masih contoh, API menolak jalan.
- `force_https => true` memaksa akses lewat `https://` (isi `false` untuk lokal tanpa SSL).
- Login dikunci 15 menit setelah 5 kali salah per email atau 20 kali per IP.
- Password minimal 8 karakter, maksimal 72, bukan password umum, tidak mengandung nama email.
- Token login berlaku 7 hari; dicabut otomatis saat admin reset password atau saat user memilih
  *Keluar dari semua perangkat*.
- Header keamanan (CSP, X-Frame-Options, Referrer-Policy, HSTS di HTTPS) dipasang oleh PHP.

---

## Catatan

- Aplikasi otomatis menyesuaikan diri jika dipasang di subfolder.
- **Gunakan HTTPS** di hosting publik.
- Berjalan di **Apache** dan **LiteSpeed** (memakai `.htaccess`). Di **Nginx**, arahkan `/api/*` ke `api/index.php`
  dan halaman lain ke `index.php` (`try_files $uri $uri/ /index.php;`).
- `api/config.php` dan folder `database/` diblokir dari akses luar oleh `.htaccess`.
- Memindahkan data dari laptop: export database `pasarcatat` di phpMyAdmin lokal → import di hosting.
  Akun lama (dibuat di versi Node.js) tetap bisa login.
- Jika muncul *"Gagal konek ke database"*, periksa isi `api/config.php`.
- Jika setelah login langsung terlempar ke halaman login lagi, hosting membuang header Authorization;
  aplikasi sudah mengirim cadangan `X-Auth-Token`, tetapi pastikan `.htaccess` ikut ter-upload.
