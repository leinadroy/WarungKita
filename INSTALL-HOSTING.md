# Instalasi PasarCatat di Hosting

Aplikasi ini adalah **aplikasi Node.js** (Express + MySQL). Hosting harus mendukung Node.js
(cPanel dengan menu **Setup Node.js App**, atau VPS). Hosting yang hanya PHP tidak bisa menjalankannya.

Kebutuhan: Node.js 18 ke atas, MySQL 5.7+ / MariaDB 10.3+.

Isi paket:

```
app.js              ← file utama (startup file)
package.json
server/             ← backend API + skema database
client/dist/        ← tampilan (sudah di-build, tidak perlu build ulang)
```

---

## A. cPanel (Setup Node.js App)

### 1. Buat database
1. cPanel → **MySQL® Databases**.
2. Buat database, mis. `namaakun_pasarcatat`.
3. Buat user database + password, lalu **Add User To Database** dengan **ALL PRIVILEGES**.

Tabel akan dibuat otomatis saat aplikasi pertama kali jalan.
(Opsional: bisa juga import `server/schema.sql` lewat phpMyAdmin.)

### 2. Upload file
1. cPanel → **File Manager** → buka folder home (`/home/namaakun`, **di luar** `public_html`).
2. Upload `pasarcatat-hosting.zip` ke sana → klik kanan → **Extract**.
   Zip sudah berisi folder `pasarcatat`, jadi hasilnya `/home/namaakun/pasarcatat/app.js`.

### 3. Buat aplikasi Node.js
cPanel → **Setup Node.js App** → **Create Application**:

| Isian | Nilai |
|---|---|
| Node.js version | 18 atau lebih baru |
| Application mode | Production |
| Application root | `pasarcatat` |
| Application URL | domain / subdomain yang diinginkan |
| Application startup file | `app.js` |

Di bagian **Environment variables**, tambahkan:

| Name | Value |
|---|---|
| `DB_HOST` | `localhost` |
| `DB_PORT` | `3306` |
| `DB_USER` | user database dari langkah 1 |
| `DB_PASSWORD` | password database |
| `DB_NAME` | nama database dari langkah 1 |
| `JWT_SECRET` | teks acak panjang (min. 32 karakter) |
| `SHOP_NAME` | `Warung Ibu` (atau nama toko Anda) |

Jangan isi `PORT`, karena cPanel mengaturnya sendiri.

Klik **Create**.

### 4. Install dependency & jalankan
1. Di halaman aplikasi tadi klik **Run NPM Install**.
2. Klik **Restart**.
3. Buka URL aplikasi → halaman login muncul → klik **Create one** untuk membuat akun.

> Alternatif environment variables: salin `server/.env.example` menjadi `server/.env`
> lalu isi nilainya lewat File Manager.

---

## B. VPS (Ubuntu / Debian)

```bash
# 1. Install Node.js 20 & MySQL/MariaDB (jika belum)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs mariadb-server unzip

# 2. Buat database & user
sudo mysql -e "CREATE DATABASE pasarcatat CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'pasarcatat'@'localhost' IDENTIFIED BY 'GANTI_PASSWORD';
GRANT ALL PRIVILEGES ON pasarcatat.* TO 'pasarcatat'@'localhost'; FLUSH PRIVILEGES;"

# 3. Ekstrak & install
unzip pasarcatat-hosting.zip -d /var/www/
cd /var/www/pasarcatat
npm install --omit=dev
cp server/.env.example server/.env
nano server/.env        # isi DB_USER, DB_PASSWORD, DB_NAME, JWT_SECRET

# 4. Jalankan permanen dengan PM2
sudo npm install -g pm2
pm2 start app.js --name pasarcatat
pm2 save && pm2 startup
```

Aplikasi berjalan di port `4000` (atur lewat `PORT` di `.env`). Arahkan domain ke sana
dengan Nginx sebagai reverse proxy:

```nginx
server {
    server_name pasarcatat.domainanda.com;
    location / {
        proxy_pass http://127.0.0.1:4000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Lalu pasang HTTPS: `sudo certbot --nginx -d pasarcatat.domainanda.com`.

---

## Catatan

- **Wajib pakai HTTPS** di hosting publik, karena password dikirim saat login.
- Ganti `JWT_SECRET` dengan nilai acak sendiri; jika diganti nanti, semua user harus login ulang.
- Data dari laptop **tidak ikut** di paket ini. Untuk memindahkan data: export database
  `pasarcatat` di phpMyAdmin lokal → import di phpMyAdmin hosting.
- Jika muncul "Gagal konek ke database", cek lagi DB_HOST / DB_USER / DB_PASSWORD / DB_NAME
  dan pastikan user sudah ditambahkan ke database dengan ALL PRIVILEGES.
- Jika muncul "Lewati CREATE DATABASE" di log, itu normal di shared hosting asalkan
  database sudah dibuat lewat cPanel.
