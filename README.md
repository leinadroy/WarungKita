# WarungKita — PasarCatat

Aplikasi **kasir & pencatatan penjualan untuk warung dan pedagang pasar**.
Mobile-first, berbahasa Indonesia, dan bisa dipakai banyak warung sekaligus (satu akun = satu warung).

Dibangun ulang dari aplikasi PasarCatat (Base44) dengan tampilan yang sama, ditambah backend sendiri,
database MySQL, fitur admin, dan pengamanan login.

---

## Fitur

- **Barang** — tambah, ubah, hapus; harga jual, modal, stok, satuan; laba per satuan.
- **Jual (kasir)** — pilih barang, keranjang, uang dibayar & kembalian, struk yang bisa dicetak.
- **Beranda** — omzet, laba & jumlah transaksi hari ini, grafik laba 7 hari, peringatan stok menipis.
- **Riwayat** — transaksi per hari, detail, cetak ulang struk.
- **Admin** — kelola semua akun: tambah, reset password, jadikan/cabut admin, nonaktifkan, hapus.
- **Data terpisah per warung** — warung satu tidak bisa melihat atau mengubah data warung lain.
- **Aman** — validasi stok & pembayaran di server, transaksi database, batas percobaan login,
  token yang bisa dicabut, header keamanan, dan paksa HTTPS.

---

## Dua versi, satu tampilan

| | **PHP** — `app-tanpa-nodejs/` | **Node.js** — `server/` + `client/` |
|---|---|---|
| Cocok untuk | **Shared hosting** (cPanel, hPanel), XAMPP | VPS / hosting yang mendukung Node.js |
| Butuh | PHP 8.0+ & MySQL/MariaDB | Node.js 18+ & MySQL/MariaDB |
| Fitur admin & pengamanan login lengkap | ✅ | ❌ |
| Status | **Utama** | Alternatif |

Kedua versi memakai **database dan format API yang sama**, jadi akun dan data bisa dipakai bergantian.

---

## Tech stack

| Bagian | Teknologi |
|---|---|
| Frontend | React 18, Vite 5, Tailwind CSS 3, React Router 6, Recharts, date-fns, lucide-react |
| Backend utama | PHP 8 tanpa framework (PDO, bcrypt, JWT HS256) + `.htaccess` (Apache/LiteSpeed) |
| Backend alternatif | Node.js, Express 5, mysql2, bcryptjs, jsonwebtoken |
| Database | MySQL 5.7+ / MariaDB 10.3+ (InnoDB, utf8mb4) |

Detail lengkap: **[TECH-SPEC.md](TECH-SPEC.md)**.

---

## Mulai cepat

### Versi PHP (tanpa Node.js)

**Di XAMPP (lokal)**

1. Salin isi folder `app-tanpa-nodejs/` ke `C:\xampp\htdocs\pasarcatat`.
2. Salin `api/config.example.php` → `api/config.php`, lalu isi:
   - user & password MySQL,
   - `jwt_secret` — teks acak ≥ 32 karakter:
     ```bash
     php -r "echo bin2hex(random_bytes(32));"
     ```
   - `admin_email` — email Anda (akun ini menjadi admin saat mendaftar),
   - `force_https` → `false` (lokal tanpa SSL).
3. Nyalakan Apache + MySQL, buka http://localhost/pasarcatat, klik **Create one**, daftar dengan `admin_email`.

Tabel database dibuat otomatis saat aplikasi pertama kali dibuka.

**Di shared hosting** — ikuti **[CARA-INSTALL-SHARED-HOSTING.md](CARA-INSTALL-SHARED-HOSTING.md)**
(langkah lengkap cPanel / hPanel / DirectAdmin, SSL, admin pertama, pindah data, mengatasi masalah).

**Tanpa Apache** — dari dalam folder `app-tanpa-nodejs/`:

```bash
php -S localhost:8000 router.php
```

### Versi Node.js

1. Salin `server/.env.example` → `server/.env`, isi koneksi database & `JWT_SECRET`.
2. Install semua dependensi dan siapkan database:

```bash
npm run setup
```

3. Build tampilan dan jalankan:

```bash
npm run build && npm start
```

Buka http://localhost:4000. Mode pengembangan (auto-reload di http://localhost:5173):

```bash
npm run dev
```

> Di Windows PowerShell yang memblokir `npm.ps1`, ganti `npm` dengan `npm.cmd`.
> Panduan deploy Node: **[INSTALL-HOSTING.md](INSTALL-HOSTING.md)**.

---

## Mengubah tampilan

Sumber tampilan ada di `client/src/` dan dipakai kedua versi. Setelah mengubahnya:

| Perintah | Hasil |
|---|---|
| `npm run build:php` | memperbarui `app-tanpa-nodejs/app.html` + `assets/` (versi PHP) |
| `npm run build` | memperbarui `client/dist/` (versi Node) |

---

## Struktur proyek

```
app-tanpa-nodejs/     Versi PHP siap upload (tampilan hasil build + API PHP)
  api/                  index.php (REST API), security.php, config.example.php
  database/schema.sql   Struktur tabel
client/               Sumber tampilan React (dipakai kedua versi)
server/               Backend Node.js / Express
scripts/build-php.js  Build tampilan untuk versi PHP
*.md                  Dokumentasi
```

---

## Dokumentasi

| File | Isi |
|---|---|
| [CARA-INSTALL-SHARED-HOSTING.md](CARA-INSTALL-SHARED-HOSTING.md) | Langkah install versi PHP di shared hosting |
| [app-tanpa-nodejs/INSTALL.md](app-tanpa-nodejs/INSTALL.md) | Ringkasan install versi PHP (hosting, XAMPP, `php -S`) |
| [INSTALL-HOSTING.md](INSTALL-HOSTING.md) | Install versi Node.js (cPanel Node App / VPS) |
| [TECH-SPEC.md](TECH-SPEC.md) | Spesifikasi teknis: arsitektur, database, API, keamanan |
| [PasarCatat-Analisa-TechSpec.md](PasarCatat-Analisa-TechSpec.md) | Analisa aplikasi PasarCatat asli (Base44) |

---

## Keamanan

- File rahasia **tidak** disimpan di repo: `app-tanpa-nodejs/api/config.php` dan `server/.env`
  (lihat `.gitignore`). Buat sendiri dari file `*.example`.
- Selalu isi `jwt_secret` / `JWT_SECRET` dengan teks acak sendiri; versi PHP menolak jalan bila masih contoh.
- Gunakan HTTPS di hosting publik (`force_https => true`).

Rincian pengamanan login: bagian *Keamanan* di [TECH-SPEC.md](TECH-SPEC.md).
