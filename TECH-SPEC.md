# PasarCatat — Spesifikasi Teknis

> Aplikasi kasir & pencatatan penjualan untuk warung / pedagang pasar.
> Mobile-first, berbahasa Indonesia, multi-warung (satu akun = satu warung).
> Dokumen ini mencatat teknologi, arsitektur, data, API, dan aturan bisnis aplikasi.
> Diperbarui: 3 November 2026.

---

## 1. Ringkasan

| Item | Keterangan |
|---|---|
| Nama | PasarCatat (clone lokal dari `pasar-catat-lancar.base44.app`) |
| Jenis | Single Page Application (SPA) + REST API JSON |
| Pengguna | Pemilik warung / kasir, dan admin pengelola akun |
| Tampilan | Mobile-first (lebar maks. 448 px, `max-w-md`), navigasi bawah |
| Bahasa UI | Indonesia (halaman login/daftar berbahasa Inggris, mengikuti versi asli) |
| Mata uang | Rupiah, bilangan bulat (tanpa desimal) |
| Zona waktu | `Asia/Jakarta` (WIB), bisa diubah di konfigurasi PHP |

Aplikasi tersedia dalam **dua varian backend** dengan **tampilan (frontend) yang sama**:

| | **Varian PHP** (`app-tanpa-nodejs/`) | **Varian Node.js** (`server/` + `client/`) |
|---|---|---|
| Status | **Utama**, untuk shared hosting | Alternatif, untuk VPS / hosting Node |
| Backend | PHP 8 (tanpa framework) | Node.js + Express 5 |
| Fitur admin | ✅ Ada | ❌ Tidak ada halaman admin |
| Butuh di server | PHP + MySQL | Node.js + MySQL |
| Paket hosting | `pasarcatat-php.zip` (± 192 KB) | `pasarcatat-hosting.zip` (± 187 KB) |
| Lokal | `http://localhost/pasarcatat` (XAMPP) | `http://localhost:4000` (`npm.cmd start`) |

Kedua varian memakai **database yang sama** (`pasarcatat`) dan format API yang sama,
sehingga akun & data bisa dipakai bergantian.

---

## 2. Tech Stack

### 2.1 Frontend (`client/`)

| Teknologi | Versi | Fungsi |
|---|---|---|
| React | 18.3.1 | Library UI |
| React DOM | 18.3.1 | Render ke browser |
| React Router DOM | 6.28.0 | Routing SPA (`BrowserRouter` + `basename`) |
| Vite | 5.4.11 | Dev server & build tool |
| @vitejs/plugin-react | 4.3.4 | Dukungan JSX / Fast Refresh |
| Tailwind CSS | 3.4.17 | Styling utility-first |
| PostCSS + Autoprefixer | 8.4.49 / 10.4.20 | Pemrosesan CSS |
| Recharts | 2.13.3 | Grafik laba 7 hari (`AreaChart`) |
| date-fns (+ locale `id`) | 3.6.0 | Format tanggal Bahasa Indonesia |
| lucide-react | 0.460.0 | Ikon |
| Font Inter | Google Fonts | Tipografi |

Komponen dialog/input dibuat sendiri bergaya **shadcn/ui** (tanpa dependensi Radix).
State dikelola dengan React hooks (`useState`, `useEffect`, Context untuk auth); tanpa Redux/React Query.

**Palet warna** (Tailwind): `amber` / `orange` (aksen utama), `emerald` (laba), `stone` (teks & latar), `red` (peringatan).
Halaman login/daftar memakai `neutral` putih–hitam bergaya Base44.

**Hasil build**: 1 file JS (± 635 KB, ± 180 KB gzip) + 1 file CSS (± 22 KB).

### 2.2 Backend varian PHP (`app-tanpa-nodejs/`)

| Teknologi | Versi | Fungsi |
|---|---|---|
| PHP | **8.0+** (diuji di 8.2.12) | Bahasa backend, tanpa framework & tanpa Composer |
| PDO + `pdo_mysql` | bawaan PHP | Akses database, prepared statements |
| `password_hash` / `password_verify` | bawaan PHP | Hash password bcrypt |
| `hash_hmac` (SHA-256) | bawaan PHP | Token login JWT HS256 (implementasi sendiri) |
| Apache `mod_rewrite` / LiteSpeed | — | Routing URL lewat `.htaccess` |
| Server bawaan PHP | `php -S` | Alternatif lokal tanpa Apache (`router.php`) |

Ekstensi wajib: `pdo_mysql`, `json`, `mbstring`, `openssl`.

### 2.3 Backend varian Node.js (`server/`)

| Teknologi | Versi | Fungsi |
|---|---|---|
| Node.js | 18+ (diuji di 22.15.0) | Runtime |
| Express | 5.3.0 | Web framework / REST API |
| mysql2 | 3.24.6 | Driver MySQL (promise, pool, transaksi) |
| bcryptjs | 3.0.3 | Hash password |
| jsonwebtoken | 9.0.3 | Token login JWT |
| dotenv | 18.0.9 | Membaca `server/.env` |
| cors | 2.8.6 | Header CORS |
| concurrently | 9.1.0 | (dev) jalankan API + Vite bersamaan |

### 2.4 Database

| Item | Keterangan |
|---|---|
| Engine | MySQL 5.7+ / **MariaDB 10.3+** (lokal: MariaDB 10.4.32 dari XAMPP) |
| Storage | InnoDB (transaksi & foreign key) |
| Charset | `utf8mb4` / `utf8mb4_unicode_ci` |
| Nama default | `pasarcatat` |
| Migrasi | Otomatis: tabel dibuat jika belum ada; kolom baru (`role`, `is_active`) ditambahkan ke database lama |

### 2.5 Lingkungan pengembangan

| Alat | Versi |
|---|---|
| OS | Windows 10 Pro |
| Node.js / npm | 22.15.0 / 10.9.2 (untuk build frontend) |
| PHP | 8.2.12 (XAMPP) |
| Web server | Apache (XAMPP), port 80 |
| Database | MariaDB 10.4.32 (XAMPP), port 3306 |

---

## 3. Arsitektur

```
                 Browser (HP / laptop)
        ┌──────────────────────────────────────┐
        │  React SPA (app.html + assets/*.js)  │
        │  - routing di browser (/produk, ...)  │
        │  - token JWT di localStorage          │
        └──────────────┬───────────────────────┘
                       │ HTTPS, JSON
                       │ Authorization: Bearer <token>
                       │ X-Auth-Token: <token>   (cadangan)
        ┌──────────────▼───────────────────────┐
        │  Varian PHP                          │
        │  .htaccess ─┬─ /api/*  → api/index.php│
        │             └─ lainnya → index.php    │
        │                (sajikan app.html +    │
        │                 <base href> otomatis) │
        │  ── atau ──                          │
        │  Varian Node: Express (port 4000)    │
        │   /api/* → router, lainnya → dist/   │
        └──────────────┬───────────────────────┘
                       │ PDO / mysql2 (prepared statements)
        ┌──────────────▼───────────────────────┐
        │  MySQL / MariaDB — database pasarcatat│
        │  users · products · sales · sale_items│
        └──────────────────────────────────────┘
```

**Pola utama:**
- Frontend tidak pernah mengakses database langsung; semua lewat API.
- Semua perhitungan penting (harga, total, laba, stok) **dihitung ulang di server**; nilai dari browser tidak dipercaya.
- **Subfolder-aware** (varian PHP): `index.php` menyisipkan `<base href>` dan `window.__PASARCATAT_BASE__`,
  sehingga aplikasi bisa dipasang di `domain.com/` maupun `domain.com/kasir/` tanpa build ulang.

---

## 4. Struktur Folder

```
WaroengKita/
├── app-tanpa-nodejs/            ← VARIAN PHP (siap upload)
│   ├── .htaccess                  aturan URL + blokir file sensitif
│   ├── index.php                  menyajikan tampilan + deteksi subfolder
│   ├── app.html, assets/          hasil build React
│   ├── router.php                 router untuk `php -S` (diblokir di Apache)
│   ├── api/
│   │   ├── index.php              seluruh REST API (± 670 baris)
│   │   ├── security.php           config, header keamanan, paksa HTTPS
│   │   ├── config.example.php     contoh konfigurasi
│   │   └── config.php             konfigurasi lokal (TIDAK ikut zip)
│   ├── database/schema.sql        struktur tabel
│   └── INSTALL.md
├── client/                      ← SUMBER FRONTEND (React)
│   ├── src/
│   │   ├── main.jsx, App.jsx      entry & routing
│   │   ├── pages/                 Login, Register, Dashboard, Products,
│   │   │                          Sell, History, Admin, NotFound
│   │   ├── components/            Layout (nav bawah), AuthShell, Dialog,
│   │   │                          ProfitChart, ReceiptModal (struk)
│   │   └── lib/                   api.js, auth.jsx, base.js, format.js
│   ├── vite.config.js, tailwind.config.js
│   └── dist/                      hasil build untuk varian Node
├── server/                      ← VARIAN NODE.JS
│   ├── index.js                   Express API
│   ├── db.js                      koneksi & inisialisasi database
│   ├── schema.sql
│   └── .env / .env.example        konfigurasi (.env TIDAK ikut zip)
├── scripts/build-php.js         ← build frontend khusus varian PHP
├── package.json                 ← skrip: setup, dev, build, build:php, start
├── pasarcatat-php.zip           ← paket shared hosting (PHP)
├── pasarcatat-hosting.zip       ← paket hosting Node.js
└── *.md                         ← dokumentasi
```

---

## 5. Database

### 5.1 Diagram relasi

```
users 1 ──< products
  │
  └─ 1 ──< sales 1 ──< sale_items >── (product_id, tidak di-enforce)
```

Semua relasi ke `users` memakai `ON DELETE CASCADE`: menghapus akun ikut menghapus barang & transaksinya.

### 5.2 Tabel

**`users`** — akun (1 akun = 1 warung)

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | INT UNSIGNED PK AI | |
| `email` | VARCHAR(191) UNIQUE | login, disimpan huruf kecil |
| `password_hash` | VARCHAR(255) | bcrypt (`$2y$` PHP / `$2b$` Node — saling kompatibel) |
| `full_name` | VARCHAR(191) NULL | |
| `shop_name` | VARCHAR(191) NULL | nama toko di header & struk |
| `role` | VARCHAR(16) | `user` (default) / `admin` |
| `is_active` | TINYINT(1) | 1 = aktif, 0 = dinonaktifkan admin |
| `token_version` | INT UNSIGNED | naik saat token dicabut (reset password / keluar semua perangkat) |
| `created_at` | DATETIME | |

**`auth_attempts`** — catatan login gagal & pendaftaran (pembatas brute force, dibersihkan otomatis setelah 1 hari)

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | BIGINT UNSIGNED PK AI | |
| `kind` | VARCHAR(16) | `login_fail` / `register` |
| `ip` | VARCHAR(45) | alamat IP pengirim (`REMOTE_ADDR`) |
| `email` | VARCHAR(191) NULL | email yang dicoba |
| `created_at` | DATETIME | |

**`products`** — barang milik satu warung

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | INT UNSIGNED PK AI | |
| `user_id` | INT UNSIGNED FK → users | pemilik (kunci pemisahan data) |
| `name` | VARCHAR(191) | |
| `price` | BIGINT | harga jual (Rp) |
| `cost` | BIGINT | harga modal (Rp) |
| `stock` | INT | stok saat ini |
| `unit` | VARCHAR(32) | satuan, default `pcs` |
| `created_at`, `updated_at` | DATETIME | |

Index: `(user_id, created_at)`.

**`sales`** — satu transaksi penjualan

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | INT UNSIGNED PK AI | |
| `user_id` | INT UNSIGNED FK → users | |
| `total` | BIGINT | Σ subtotal |
| `cost_total` | BIGINT | Σ modal × qty |
| `profit` | BIGINT | `total − cost_total` |
| `paid` | BIGINT | uang dibayar (0 = tidak diisi) |
| `change_amount` | BIGINT | kembalian |
| `created_at` | DATETIME | waktu transaksi |

Index: `(user_id, created_at)`.

**`sale_items`** — snapshot barang per transaksi

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | INT UNSIGNED PK AI | |
| `sale_id` | INT UNSIGNED FK → sales | |
| `product_id` | INT UNSIGNED NULL | referensi, boleh sudah dihapus |
| `name`, `price`, `cost` | | **disalin** saat transaksi |
| `qty`, `subtotal`, `profit` | | |

Karena berupa snapshot, mengubah atau menghapus barang **tidak mengubah riwayat** penjualan lama.

---

## 6. REST API

Base URL: `<alamat-aplikasi>/api`. Format request & response: JSON.
Endpoint selain login/daftar wajib header `Authorization: Bearer <token>`
(atau `X-Auth-Token: <token>`).

### 6.1 Endpoint

| Method | Path | Fungsi | Akses |
|---|---|---|---|
| GET | `/auth/config` | `{ allow_register }` untuk tombol daftar | publik · PHP |
| POST | `/auth/register` | Daftar akun | publik (bisa ditutup) |
| POST | `/auth/login` | Login → `{ token, user }` | publik |
| POST | `/auth/logout-all` | Cabut semua token akun ini | login · PHP |
| GET | `/auth/me` | Profil akun | login |
| PUT | `/auth/me` | Ubah nama toko `{ shop_name }` | login |
| GET | `/products` | Daftar barang milik sendiri | login |
| POST | `/products` | Tambah barang | login |
| PUT | `/products/:id` | Ubah barang milik sendiri | login |
| DELETE | `/products/:id` | Hapus barang milik sendiri | login |
| GET | `/sales?limit=&offset=` | Riwayat (paginasi, maks. 1000/halaman) | login |
| POST | `/sales` | Simpan penjualan `{ items:[{product_id, qty}], paid }` | login |
| GET | `/dashboard` | Omzet & laba hari ini, laba 7 hari, stok menipis | login |
| GET | `/admin/users` | Semua akun + ringkasan | **admin** · PHP |
| POST | `/admin/users` | Buat akun | **admin** · PHP |
| PUT | `/admin/users/:id` | Ubah role / status / nama / toko | **admin** · PHP |
| POST | `/admin/users/:id/password` | Reset password | **admin** · PHP |
| DELETE | `/admin/users/:id` | Hapus akun + datanya | **admin** · PHP |

### 6.2 Kode status

| Kode | Arti |
|---|---|
| 200 | Berhasil |
| 400 | Validasi gagal (pesan dalam Bahasa Indonesia di `error`) |
| 401 | Belum login / token tidak valid / akun nonaktif (`auth_required`) |
| 403 | Bukan admin, atau login ke akun yang dinonaktifkan |
| 404 | Data tidak ditemukan **atau milik warung lain** |
| 409 | Email sudah terdaftar |
| 429 | Terlalu banyak percobaan login / daftar (lihat header `Retry-After`) |
| 500 | Kesalahan server / gagal konek database |

### 6.3 Contoh

```http
POST /api/sales
Authorization: Bearer eyJhbGciOi...
Content-Type: application/json

{ "items": [ { "product_id": 4, "qty": 2 } ], "paid": 20000 }
```

```json
{
  "id": 12,
  "items": [ { "product_id": 4, "name": "Tahu Putih", "price": 5000, "cost": 3500,
               "qty": 2, "subtotal": 10000, "profit": 3000 } ],
  "total": 10000, "cost_total": 7000, "profit": 3000,
  "paid": 20000, "change": 10000,
  "created_date": "2026-11-03T13:20:00+07:00"
}
```

---

## 7. Keamanan

| Aspek | Implementasi |
|---|---|
| Password | bcrypt (cost 10), tidak pernah disimpan/dikirim dalam bentuk asli; di-rehash otomatis bila parameter berubah |
| Aturan password (PHP) | 8–72 karakter, tolak password umum, minimal 3 karakter berbeda, tidak mengandung nama email |
| Sesi login | JWT HS256, berlaku **7 hari** (PHP) / 30 hari (Node), disimpan di `localStorage` browser |
| Pencabutan token (PHP) | Kolom `token_version`; naik saat admin reset password atau *Keluar dari semua perangkat* → semua token lama ditolak |
| Kunci JWT | `jwt_secret` (PHP) / `JWT_SECRET` (Node). PHP **menolak jalan** bila kosong, masih contoh, atau < 32 karakter |
| Brute force (PHP) | Tabel `auth_attempts`: login dikunci 15 menit setelah 5 gagal per email / 20 per IP (HTTP 429 + `Retry-After`); daftar maks. 10/jam per IP |
| Enumerasi email (PHP) | Login selalu menjalankan `password_verify` (hash pengganti untuk email tak terdaftar) → waktu respons sama |
| Admin pertama (PHP) | Hanya email `admin_email` di config; pendaftaran publik bisa ditutup (`allow_register`) |
| Pemisahan data | Setiap query difilter `user_id` di server; data warung lain dijawab 404 |
| Akun nonaktif | Dicek di **setiap request** (PHP), jadi langsung tidak berlaku walau token masih ada |
| Header (PHP) | CSP dengan nonce (`script-src 'self'`), `frame-ancestors 'none'`, X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy, HSTS (di HTTPS), `X-Powered-By` dihapus |
| HTTPS (PHP) | `force_https`: halaman di-redirect 301, API lewat http ditolak 403; mendukung proxy (`X-Forwarded-Proto`) |
| SQL injection | Prepared statements (PDO / mysql2) |
| XSS struk | Nama barang & toko di-escape sebelum dicetak |
| Integritas transaksi | Transaksi DB + `SELECT … FOR UPDATE` pada stok |
| Validasi | Di server: wajib isi, angka ≥ 0, harga > 0, format email, password ≥ 6 karakter |
| File sensitif | `.htaccess` memblokir `api/config.php`, `database/`, `router.php`, `*.sql`, `*.md`, `*.zip` |
| Rahasia | `api/config.php` & `server/.env` tidak ikut zip dan masuk `.gitignore` |
| Header login hilang | `.htaccess` meneruskan `Authorization`; cadangan `X-Auth-Token` |
| Transport | HTTPS wajib di hosting publik (SSL dari panel hosting + `force_https`) |

Pengamanan PHP ini diuji dengan 39 skenario otomatis (token palsu, kunci contoh, admin pertama,
pendaftaran ditutup, password lemah, brute force, enumerasi waktu, pencabutan token, header, paksa HTTPS):
semuanya lulus. Varian Node **tidak** memiliki pembatas brute force, aturan password baru, maupun pencabutan token.

---

## 8. Aturan Bisnis

**Penjualan**
- Harga & modal diambil dari database saat transaksi, bukan dari browser.
- Qty melebihi stok → ditolak (di tampilan dan di server).
- Uang dibayar diisi tapi kurang dari total → ditolak; tombol simpan terkunci dan tampil "Kurang Rp …".
- Uang dibayar kosong → transaksi tetap tersimpan tanpa kembalian.
- Simpan penjualan, item, dan pengurangan stok terjadi dalam **satu transaksi database**: gagal satu → semua dibatalkan.

**Barang**
- Nama & harga jual wajib; modal & stok tidak boleh negatif.
- Stok ≤ 5 ditandai merah dan muncul di "Stok menipis" di Beranda.

**Laporan**
- "Hari ini" dihitung dari jam 00:00 zona waktu server.
- Grafik laba 7 hari & ringkasan dihitung di database (tidak dibatasi jumlah transaksi).

**Akun & admin** (varian PHP)
- 1 akun = 1 warung; data antar warung terpisah total.
- Admin pertama **hanya** akun yang mendaftar dengan email `admin_email` di config (selama belum ada admin);
  pendaftar lain selalu `user`. Dengan `allow_register = false`, hanya email itu yang boleh daftar sendiri.
- Admin bisa lebih dari satu. Minimal harus ada **1 admin aktif**.
- Admin tidak bisa mencabut, menonaktifkan, atau menghapus akunnya sendiri.
- Admin hanya melihat **ringkasan** tiap warung (jumlah barang, transaksi, omzet, laba, transaksi terakhir),
  tidak bisa membuka/mengubah barang & transaksi warung lain.

---

## 9. Halaman (Frontend)

| Path | Halaman | Akses | Isi utama |
|---|---|---|---|
| `/login` | Login | tamu | email & password |
| `/register` | Daftar | tamu | nama, email, password, tombol Kembali |
| `/` | Beranda | login | omzet, transaksi & item hari ini, laba hari ini, grafik laba 7 hari, stok menipis, ubah nama toko, logout |
| `/produk` | Barang | login | daftar, tambah, ubah, hapus barang |
| `/jual` | Jual | login | grid barang, cari, keranjang, uang dibayar, kembalian, struk & cetak |
| `/riwayat` | Riwayat | login | transaksi per hari, detail, cetak ulang struk, muat lebih banyak |
| `/admin` | Kelola Akun | admin | ringkasan, cari, tambah akun, jadikan/cabut admin, nonaktif/aktif, reset password, hapus |
| `*` | 404 | — | |

Navigasi bawah: **Beranda · Barang · Jual · Riwayat** (+ **Admin** untuk admin).
Struk dicetak lewat jendela baru (lebar 280 px, font monospace) dan `window.print()`.

---

## 10. Konfigurasi

**Varian PHP** — `app-tanpa-nodejs/api/config.php`

| Kunci | Contoh | Keterangan |
|---|---|---|
| `db_host` / `db_port` | `localhost` / `3306` | |
| `db_name` / `db_user` / `db_password` | | kredensial database |
| `jwt_secret` | 64 karakter hex | kunci token login (wajib ≥ 32 karakter) |
| `admin_email` | `anda@gmail.com` | email yang menjadi admin pertama |
| `allow_register` | `false` | buka/tutup pendaftaran publik |
| `force_https` | `true` | paksa `https://` (isi `false` untuk lokal) |
| `shop_name` | `Warung Ibu` | nama toko default akun baru |
| `timezone` | `Asia/Jakarta` | WIB / WITA / WIT |

**Varian Node** — `server/.env`: `PORT`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`,
`DB_NAME`, `JWT_SECRET`, `SHOP_NAME` (bisa juga lewat environment variables hosting).

---

## 11. Build & Deploy

| Perintah (dari folder proyek) | Fungsi |
|---|---|
| `npm.cmd run setup` | Install semua dependensi + inisialisasi database (varian Node) |
| `npm.cmd run dev` | Mode pengembangan: API (4000) + Vite (5173) dengan auto-reload |
| `npm.cmd run build` | Build frontend untuk varian Node → `client/dist/` |
| `npm.cmd run build:php` | Build frontend untuk varian PHP → `app-tanpa-nodejs/app.html` + `assets/` |
| `npm.cmd start` | Jalankan varian Node di port 4000 |
| `php -S localhost:8000 router.php` | Jalankan varian PHP tanpa Apache (di dalam `app-tanpa-nodejs/`) |

> Di laptop ini, gunakan `npm.cmd` (bukan `npm`) karena *execution policy* PowerShell memblokir `npm.ps1`.

**Deploy:**
- **Shared hosting (PHP)** → `pasarcatat-php.zip`, panduan: `CARA-INSTALL-SHARED-HOSTING.md`.
- **Hosting Node.js / VPS** → `pasarcatat-hosting.zip`, panduan: `INSTALL-HOSTING.md`.
- **Lokal XAMPP** → salin isi `app-tanpa-nodejs/` ke `C:\xampp\htdocs\pasarcatat`.

---

## 12. Pengujian yang Sudah Dilakukan

Pengujian manual & skrip terhadap API dan tampilan (XAMPP, server bawaan PHP, dan Node):

- Alur lengkap: daftar → tambah barang → jual → struk → riwayat → beranda; angka dicocokkan dengan isi database.
- Validasi: stok kurang, uang kurang, pesanan kosong, harga negatif, email ganda, password pendek.
- Keamanan: akses tanpa login & token palsu (401), user biasa ke admin (403), file sensitif (403).
- **Pemisahan data**: warung lain tidak bisa melihat, mengubah, menghapus, atau menjual barang warung lain.
- Admin: tambah akun, reset password, nonaktif (langsung berlaku), jadikan/cabut admin, hapus, proteksi akun sendiri, multi-admin.
- Kompatibilitas: akun yang dibuat di varian Node bisa login di varian PHP.
- Instalasi di subfolder (`/pasarcatat/`) dan refresh langsung di halaman dalam.
- Paket zip diekstrak bersih lalu dijalankan dengan database kosong.

**Belum diuji:** hosting sungguhan, PHP 7.x, Nginx, aturan "minimal 1 admin aktif" secara langsung.

---

## 13. Batasan & Rencana Pengembangan

**Batasan saat ini**
- 1 akun = 1 warung; belum bisa **beberapa kasir dalam satu warung** yang berbagi stok.
- Varian Node tidak punya fitur admin.
- Belum ada: login Google, lupa password via email, batal/void transaksi, restock dengan riwayat stok,
  metode bayar (QRIS/transfer), catatan utang, laporan bulanan/ekspor Excel, mode offline (PWA).
- Bundle JS belum dipecah per halaman (± 635 KB).
- Token disimpan di `localStorage` (praktis, tetapi rentan jika ada XSS; dimitigasi CSP).
- Pembatas brute force memakai `REMOTE_ADDR`; di balik CDN/proxy semua pengunjung bisa terlihat satu IP.
- Varian Node belum memiliki pengamanan login tambahan dari varian PHP.

**Rekomendasi berikutnya** — lihat juga `PasarCatat-Analisa-TechSpec.md` bagian 8–9:
1. Tabel `shops` + peran pemilik/kasir agar banyak akun bisa berbagi satu warung.
2. Void transaksi (kembalikan stok) & mutasi stok masuk.
3. Metode pembayaran & buku utang pelanggan.
4. Laporan periode + ekspor, dan code-splitting frontend.
