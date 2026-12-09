# Cara Install PasarCatat (versi PHP) di Shared Hosting

Panduan langkah demi langkah memasang **`pasarcatat-php.zip`** di shared hosting
(cPanel, hPanel, DirectAdmin, dll.). Tidak butuh Node.js, cukup **PHP + MySQL**.

Waktu yang dibutuhkan: ± 15 menit.

---

## Daftar Isi

1. [Persiapan](#1-persiapan)
2. [Atur versi PHP](#2-atur-versi-php)
3. [Buat database MySQL](#3-buat-database-mysql)
4. [Upload & ekstrak zip](#4-upload--ekstrak-zip)
5. [Isi file konfigurasi](#5-isi-file-konfigurasi)
6. [Aktifkan HTTPS (SSL)](#6-aktifkan-https-ssl)
7. [Buka aplikasi & buat akun admin](#7-buka-aplikasi--buat-akun-admin)
8. [(Opsional) Pindahkan data dari laptop](#8-opsional-pindahkan-data-dari-laptop)
9. [Cek akhir](#9-cek-akhir)
10. [Mengatasi masalah](#10-mengatasi-masalah)
11. [Update aplikasi di kemudian hari](#11-update-aplikasi-di-kemudian-hari)

---

## 1. Persiapan

Yang perlu disiapkan:

| Kebutuhan | Keterangan |
|---|---|
| File `pasarcatat-php.zip` | ± 192 KB, dari folder proyek di laptop |
| Akses panel hosting | cPanel / hPanel / DirectAdmin |
| Domain atau subdomain | mis. `kasir.domainanda.com` atau `domainanda.com/kasir` |
| PHP | **8.0 ke atas** (disarankan 8.1–8.3) |
| Database | MySQL 5.7+ atau MariaDB 10.3+ |
| Server web | Apache atau LiteSpeed (hampir semua shared hosting) |

Nama menu di tiap panel berbeda-beda. Patokannya:

| Langkah | cPanel | hPanel (Hostinger / Niagahoster) | DirectAdmin |
|---|---|---|---|
| Versi PHP | *Select PHP Version* / *MultiPHP Manager* | *Advanced → PHP Configuration* | *PHP Version Selector* |
| Database | *MySQL® Databases* | *Databases → Management* | *MySQL Management* |
| File | *File Manager* | *Files → File Manager* | *File Manager* |
| phpMyAdmin | *phpMyAdmin* | *Databases → phpMyAdmin* | *phpMyAdmin* |
| SSL | *SSL/TLS Status* / *Let's Encrypt* | *Security → SSL* | *SSL Certificates* |

> Contoh di bawah memakai **cPanel**. Di panel lain langkahnya sama, hanya nama menunya yang berbeda.

### Tentukan alamat aplikasi

Pilih salah satu:

- **Domain utama** (`https://domainanda.com`): file diletakkan di `public_html/`.
- **Subfolder** (`https://domainanda.com/kasir`): file diletakkan di `public_html/kasir/`.
- **Subdomain** (`https://kasir.domainanda.com`): buat subdomain dulu (cPanel → *Domains* / *Subdomains*),
  lalu catat folder *Document Root*-nya, mis. `public_html/kasir` atau `kasir.domainanda.com/`.

Aplikasi otomatis menyesuaikan diri dengan pilihan mana pun.

---

## 2. Atur versi PHP

1. cPanel → **Select PHP Version** (atau **MultiPHP Manager**).
2. Pilih **PHP 8.1** atau lebih baru untuk domain yang akan dipakai → **Apply**.
3. Di tab **Extensions**, pastikan ekstensi berikut **dicentang**:
   - `pdo_mysql` (atau `nd_pdo_mysql`)
   - `mbstring`
   - `openssl`
   - `json` (di PHP 8 sudah selalu aktif)

---

## 3. Buat database MySQL

1. cPanel → **MySQL® Databases**.
2. **Create New Database**: isi nama, mis. `pasarcatat` → **Create Database**.
   cPanel biasanya menambahkan awalan nama akun, sehingga nama lengkapnya jadi mis. **`namaakun_pasarcatat`**.
3. **Add New User**: isi username, mis. `kasir`, dan klik **Password Generator** untuk password yang kuat.
   Nama lengkapnya jadi mis. **`namaakun_kasir`**.
4. **Add User To Database**: pilih user dan database tadi → **Add** → centang **ALL PRIVILEGES** → **Make Changes**.

**Catat 3 hal ini**, karena akan dipakai di langkah 5:

```
Nama database : namaakun_pasarcatat
User database : namaakun_kasir
Password      : (password dari Password Generator)
```

> Tabel tidak perlu dibuat manual; aplikasi membuatnya otomatis saat pertama kali dibuka.

---

## 4. Upload & ekstrak zip

1. cPanel → **File Manager**.
2. Klik **Settings** (kanan atas) → centang **Show Hidden Files (dotfiles)** → **Save**.
   Ini penting supaya file **`.htaccess`** terlihat.
3. Masuk ke folder tujuan (lihat langkah 1), mis. `public_html` atau `public_html/kasir`.
   - Jika memakai subfolder dan foldernya belum ada: **+ Folder** → beri nama `kasir`.
   - Jika `public_html` sudah berisi website lain, **gunakan subfolder/subdomain** agar tidak bentrok.
4. Klik **Upload** → pilih `pasarcatat-php.zip` → tunggu sampai 100% → kembali ke File Manager.
5. Klik kanan `pasarcatat-php.zip` → **Extract** → pastikan lokasi ekstrak = folder tujuan → **Extract Files**.
6. Pastikan isi folder tujuan sekarang seperti ini (**langsung**, tanpa folder pembungkus):

   ```
   .htaccess
   app.html
   index.php
   router.php
   INSTALL.md
   api/
      config.example.php
      index.php
   assets/
      index-xxxx.js
      index-xxxx.css
   database/
      schema.sql
   ```

7. Hapus `pasarcatat-php.zip` dari hosting (sudah tidak diperlukan).

---

## 5. Isi file konfigurasi

1. Masuk ke folder **`api/`**.
2. Klik kanan **`config.example.php`** → **Copy** → ubah nama tujuan menjadi **`config.php`** (di folder `api/` yang sama).
3. Klik kanan **`config.php`** → **Edit**.
4. Ubah isinya sesuai catatan langkah 3:

   ```php
   <?php
   return [
       'db_host'     => 'localhost',
       'db_port'     => 3306,
       'db_name'     => 'namaakun_pasarcatat',
       'db_user'     => 'namaakun_kasir',
       'db_password' => 'PASSWORD_DATABASE_ANDA',

       'jwt_secret'  => 'TEKS_ACAK_PANJANG_MIN_32_KARAKTER',

       'admin_email' => 'email-anda@gmail.com',

       'allow_register' => false,

       'force_https' => true,

       'shop_name'   => 'Warung Ibu',

       'timezone'    => 'Asia/Jakarta',
   ];
   ```

   | Isian | Keterangan |
   |---|---|
   | `db_host` | hampir selalu `localhost`. Beberapa hosting memakai alamat lain, lihat info di halaman database |
   | `db_name`, `db_user`, `db_password` | dari langkah 3, **lengkap dengan awalan** `namaakun_` |
   | `jwt_secret` | kunci rahasia login. Isi dengan teks acak **minimal 32 karakter** (lihat di bawah). Jika masih `GANTI-DENGAN-TEKS-ACAK-PANJANG` atau terlalu pendek, aplikasi **menolak jalan** |
   | `admin_email` | **email Anda**. Hanya email ini yang menjadi admin saat mendaftar pertama kali |
   | `allow_register` | `false` (disarankan) = pendaftaran publik ditutup, akun kasir/toko dibuat admin. `true` = siapa pun boleh daftar |
   | `force_https` | `true` = semua akses dipaksa lewat `https://`. Isi `false` hanya jika SSL belum aktif |
   | `shop_name` | nama toko default untuk akun baru |
   | `timezone` | `Asia/Jakarta` (WIB), `Asia/Makassar` (WITA), atau `Asia/Jayapura` (WIT) |

   **Cara membuat `jwt_secret`** — jalankan di laptop (PowerShell / terminal):

   ```bash
   php -r "echo bin2hex(random_bytes(32));"
   ```

   Salin hasilnya (64 karakter) ke `jwt_secret`. Atau gunakan *Password Generator* di cPanel dengan panjang 40+.

5. Klik **Save Changes**.

> Tanda kutip `'...'` harus tetap ada. Jika password database mengandung tanda kutip tunggal `'`, tulis sebagai `\'`.

---

## 6. Aktifkan HTTPS (SSL)

Wajib, karena password dikirim saat login.

1. cPanel → **SSL/TLS Status** (atau **Let's Encrypt SSL**) → pilih domain → **Run AutoSSL** / **Issue**.
2. Tunggu sampai status hijau.
3. Pastikan aplikasi dibuka dengan alamat **`https://`**.
   Banyak panel punya opsi **Force HTTPS Redirect** (cPanel → *Domains* → aktifkan *Force HTTPS Redirect*).

---

## 7. Buka aplikasi & buat akun admin

1. Buka alamat aplikasi, mis. `https://domainanda.com/kasir`.
2. Halaman **Welcome back** muncul → klik **Create one**.
3. Daftar memakai **email yang sama persis dengan `admin_email`** di `config.php`, dengan password yang kuat
   → **Create account**. Akun ini otomatis menjadi **ADMIN**.

   Aturan password: minimal 8 karakter, maksimal 72, bukan password umum (mis. `12345678`, `password`),
   dan tidak mengandung nama email.

> 🔒 Email selain `admin_email` **tidak akan** menjadi admin. Jika `allow_register` = `false`,
> orang lain tidak bisa mendaftar sama sekali. Setelah admin terdaftar, tombol *Create one* hilang.

4. Setelah masuk, di navigasi bawah muncul 5 menu: **Beranda · Barang · Jual · Riwayat · Admin**.
5. Untuk menambah akun kasir/toko lain: menu **Admin** → **Tambah**.

---

## 8. (Opsional) Pindahkan data dari laptop

Lewati langkah ini jika ingin mulai dari data kosong.

**Di laptop (XAMPP):**

1. Buka http://localhost/phpmyadmin → pilih database **`pasarcatat`** di kiri.
2. Tab **Export** → *Export method*: **Quick**, *Format*: **SQL** → **Export**.
   File `pasarcatat.sql` tersimpan.

**Di hosting:**

3. **Jika aplikasi sudah sempat dibuka** (langkah 7), tabel kosong sudah dibuat. Hapus dulu:
   phpMyAdmin hosting → pilih database `namaakun_pasarcatat` → centang semua tabel → *With selected*: **Drop** → **Yes**.
4. Tab **Import** → pilih `pasarcatat.sql` → **Import**.
5. Buka aplikasi dan **login dengan akun lama** dari laptop. Akun admin dari laptop tetap menjadi admin.

> Jika import gagal karena perintah `CREATE DATABASE`, ulangi export memakai *Export method*: **Custom**
> dan pastikan opsi **Add CREATE DATABASE / USE statement** tidak dicentang.

---

## 9. Cek akhir

Pastikan semua ini berjalan:

- [ ] Halaman login tampil di `https://...` (gembok hijau di browser).
- [ ] Bisa daftar, lalu menu **Admin** muncul untuk akun pertama.
- [ ] Tambah satu barang di menu **Barang**.
- [ ] Catat satu penjualan di menu **Jual** → struk muncul → stok berkurang.
- [ ] Refresh browser saat di halaman **Riwayat**: halaman tetap tampil (tidak error 404).
- [ ] Buka `https://.../api/config.php` di browser → harus **ditolak** (403 Forbidden atau Not Found), **bukan** menampilkan isi file.
- [ ] Buka `https://.../database/schema.sql` → harus **ditolak** (403).

---

## 10. Mengatasi masalah

| Gejala | Penyebab & solusi |
|---|---|
| **"File api/config.php belum dibuat"** | Langkah 5 belum dilakukan, atau file masih bernama `config.example.php`. |
| **"jwt_secret di api/config.php belum diisi…"** | `jwt_secret` masih contoh atau kurang dari 32 karakter. Isi dengan teks acak (langkah 5). |
| **"Gunakan alamat https://"** / halaman terus mengalihkan | `force_https` = `true` tetapi SSL belum aktif. Aktifkan SSL (langkah 6), atau sementara isi `false`. |
| **"Terlalu banyak percobaan login"** | Pengaman brute force: 5 kali salah per email (atau 20 kali per jaringan) → dikunci 15 menit. Tunggu, atau admin **Reset password** akun tersebut (kunci langsung dibuka). |
| **"Pendaftaran ditutup"** | `allow_register` = `false`. Akun dibuat admin lewat menu **Admin → Tambah**. Untuk admin pertama, pastikan email sama persis dengan `admin_email`. |
| **"Password terlalu mudah ditebak"** | Gunakan minimal 8 karakter campuran huruf & angka yang tidak umum. |
| **Tiba-tiba harus login ulang** | Normal setelah 7 hari, setelah password di-reset admin, atau setelah memilih *Keluar dari semua perangkat*. |
| **"Gagal konek ke database"** | Cek `db_name`, `db_user`, `db_password` di `config.php` (harus **lengkap dengan awalan** `namaakun_`). Pastikan user sudah di-*Add To Database* dengan ALL PRIVILEGES. Cek `db_host` di info database hosting. |
| **Error 500 / halaman putih** | Versi PHP terlalu lama atau ekstensi `pdo_mysql` belum aktif (langkah 2). Lihat detailnya di cPanel → **Errors**, atau file `error_log` di folder aplikasi. |
| **Halaman Barang/Jual/Riwayat 404 saat di-refresh** | File `.htaccess` tidak ikut terupload/terekstrak. Aktifkan *Show Hidden Files* dan pastikan `.htaccess` ada di folder aplikasi. Jika ada, minta hosting memastikan `mod_rewrite` & `AllowOverride` aktif. |
| **Tampilan polos / tidak berwarna** | Folder `assets/` tidak lengkap. Ekstrak ulang zip. |
| **Setelah login langsung kembali ke halaman login** | Hosting membuang header login. Pastikan `.htaccess` ada. Aplikasi sudah mengirim cadangan header `X-Auth-Token`; jika masih terjadi, minta hosting meneruskan header `Authorization` ke PHP. Juga pastikan `jwt_secret` tidak diubah-ubah. |
| **"Akun ini dinonaktifkan"** | Akun dinonaktifkan admin. Aktifkan lagi lewat menu **Admin**. |
| **Lupa password akun biasa** | Admin → buka akun → **Reset password**. |
| **Lupa akun admin / tidak ada admin** | phpMyAdmin → database aplikasi → tab **SQL**, jalankan perintah di bawah tabel ini. |
| **Jam transaksi tidak sesuai** | Ubah `timezone` di `config.php` (WIB/WITA/WIT). |
| **Error tabel tidak bisa dibuat** | User database tidak punya izin CREATE. Import `database/schema.sql` lewat phpMyAdmin → tab **Import**. |

Menjadikan akun tertentu admin lewat phpMyAdmin (tab **SQL**):

```sql
UPDATE users SET role = 'admin', is_active = 1 WHERE email = 'email@anda.com';
```

Melihat daftar akun & admin:

```sql
SELECT id, email, full_name, role, is_active, created_at FROM users;
```

---

## 11. Update aplikasi di kemudian hari

Jika ada versi baru `pasarcatat-php.zip`:

1. **Backup dulu**: phpMyAdmin → database → **Export** (simpan file `.sql`), dan download `api/config.php`.
2. File Manager → hapus folder **`assets/`** lama.
3. Upload & ekstrak zip baru ke folder yang sama → pilih **timpa (overwrite)** jika ditanya.
   File `api/config.php` **tidak** ikut di zip, jadi konfigurasi Anda aman.
4. Buka aplikasi → tekan **Ctrl + F5** (refresh penuh) agar browser memuat tampilan terbaru.

Data di database tidak terhapus saat update. Jika ada kolom baru, aplikasi menambahkannya otomatis.

---

## Ringkasan Singkat

```
1. PHP 8.1+  +  ekstensi pdo_mysql
2. Buat database + user (ALL PRIVILEGES), catat nama lengkapnya
3. Upload pasarcatat-php.zip ke public_html (atau subfolder) → Extract
4. api/config.example.php → salin jadi api/config.php → isi database, jwt_secret, admin_email
5. Aktifkan SSL (https)
6. Buka aplikasi → Create one → daftar dengan admin_email = ADMIN
```
