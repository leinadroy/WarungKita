# PasarCatat — Analisa & Tech Spec

> Sumber: https://pasar-catat-lancar.base44.app/
> Tanggal analisa: 2 November 2026
> Metode: membaca bundle JS produksi (`/assets/index-CCe9GSaP.js`) dan endpoint publik. Isi aplikasi di balik login **tidak** dibuka langsung (tanpa akun), jadi data nyata, aturan akses di server (RLS), dan skema entitas resmi di Base44 belum terverifikasi. Semua yang ditulis di bawah ini diturunkan dari kode frontend.

---

## 1. Ringkasan

PasarCatat adalah aplikasi **kasir & pencatatan penjualan sederhana untuk warung / pedagang pasar**, mobile-first, berbahasa Indonesia. Fiturnya:

1. Kelola daftar barang (harga jual, modal, stok, satuan)
2. Catat penjualan dengan keranjang, hitung kembalian
3. Struk yang bisa dicetak
4. Dashboard: omzet & laba hari ini, grafik laba 7 hari, peringatan stok menipis
5. Riwayat penjualan per hari

Aplikasinya kecil: **4 halaman, 2 entitas data, tanpa backend function custom, tanpa integrasi pihak ketiga** (selain auth Base44 / Google).

---

## 2. Tech Stack (hasil deteksi)

| Lapisan | Teknologi |
|---|---|
| Platform | **Base44** (AI app builder, BaaS) — App ID `6a96804897a0b040056ad071` |
| Frontend | React 18 + Vite (bundle tunggal ~924 KB, tidak di-code-split) |
| Routing | React Router v6 |
| Styling | Tailwind CSS, palet `amber` / `stone` / `emerald` |
| Komponen UI | shadcn/ui (Radix Dialog, Input, Label), ikon lucide-react |
| Grafik | Recharts (`AreaChart`) |
| Tanggal | date-fns + locale `id` |
| Toast | sonner |
| Data | Base44 SDK (`base44.entities.*`) — CRUD langsung dari client |
| Auth | Base44 Auth: email/password + Google OAuth, register, lupa/reset password |
| Data fetching | `useEffect` + `useState` manual (React Query terpasang di root tapi tidak dipakai di halaman) |
| Analytics | Base44 analytics (`/analytics/track/batch`, `/app-logs/.../log-user-in-app`) |

---

## 3. Routing & Navigasi

| Path | Halaman | Akses |
|---|---|---|
| `/login` | Login | publik |
| `/register` | Daftar akun | publik |
| `/forgot-password` | Lupa password | publik |
| `/reset-password` | Reset password | publik |
| `/` | **Beranda** (dashboard) | login |
| `/produk` | **Barang** (master produk) | login |
| `/jual` | **Jual** (kasir / POS) | login |
| `/riwayat` | **Riwayat** penjualan | login |
| `*` | 404 | — |

- Layout: container `max-w-md` (tampilan HP), **bottom navigation** 4 tab: Beranda · Barang · Jual · Riwayat. Tab "Jual" ditonjolkan (warna amber, stroke lebih tebal).
- Route terproteksi dibungkus guard; jika belum login → redirect ke `/login`.
- Catatan: public settings app = `public_without_login`, tapi semua halaman inti tetap dipagari login di sisi frontend.

---

## 4. Model Data

### 4.1 `Product`

| Field | Tipe | Wajib | Default | Keterangan |
|---|---|---|---|---|
| `id` | string | auto | — | dari Base44 |
| `name` | string | ✅ | — | contoh: "Bawang Merah" |
| `price` | number | ✅ | — | harga jual (Rp) |
| `cost` | number | | `0` | harga beli / modal (Rp) |
| `stock` | number | | `0` | stok saat ini |
| `unit` | string | | `"pcs"` | satuan (kg, ikat, pcs, dll.) |
| `created_date` | datetime | auto | — | dipakai untuk sort |

### 4.2 `Sale`

| Field | Tipe | Keterangan |
|---|---|---|
| `id` | string | auto |
| `items` | array\<SaleItem\> | **snapshot** barang saat transaksi |
| `total` | number | Σ subtotal |
| `cost_total` | number | Σ (cost × qty) |
| `profit` | number | `total − cost_total` |
| `paid` | number | uang dibayar (boleh 0 / kosong) |
| `change` | number | kembalian, `max(0, paid − total)` |
| `created_date` | datetime | auto; jadi waktu transaksi |

`SaleItem` (embedded):

| Field | Tipe |
|---|---|
| `product_id` | string |
| `name` | string |
| `price` | number |
| `cost` | number |
| `qty` | number |
| `subtotal` | number (`price × qty`) |
| `profit` | number (`(price − cost) × qty`) |

Desain snapshot ini bagus: mengubah/menghapus produk **tidak** merusak riwayat penjualan lama.

### 4.3 Relasi

```
Product 1 ──< SaleItem >── 1 Sale     (via product_id, tidak di-enforce)
```

---

## 5. Spesifikasi Fitur per Halaman

### 5.1 Beranda (`/`)

- Load paralel: `Sale.list("-created_date", 100)` + `Product.list("-created_date", 100)`.
- Header: "Selamat datang kembali 👋" + nama toko **"Warung Ibu" (hardcoded)**.
- Kartu **Penjualan Hari Ini**: total omzet, jumlah transaksi, jumlah item terjual (filter `created_date >= 00:00 hari ini`, waktu lokal browser).
- Kartu **Laba Hari Ini**.
- **Grafik Perkembangan Laba** 7 hari terakhir (area chart, sumbu Y format `Rp 5rb` / `Rp 1.2jt`, tooltip tanggal lengkap).
- Tombol besar **"Catat Penjualan Baru"** → `/jual`.
- Shortcut ke Daftar Barang (jumlah barang) & Riwayat Jual (jumlah transaksi).
- **Peringatan stok menipis**: produk dengan `stock <= 5`, tampil maks. 4.

### 5.2 Barang (`/produk`)

- List produk (`Product.list(..., 200)`): nama, harga/satuan, laba per satuan (jika modal > 0), stok (merah jika ≤ 5).
- Tambah / Ubah lewat dialog: Nama, Harga Jual, Harga Modal, Stok, Satuan.
- Validasi: hanya `name` dan `price` wajib diisi. Tidak ada cek angka negatif, harga < modal, atau nama duplikat.
- Hapus: `confirm()` bawaan browser → `Product.delete(id)`.

### 5.3 Jual / Kasir (`/jual`)

- Grid produk 2 kolom + pencarian nama (client-side, case-insensitive).
- Keranjang disimpan di state `{ productId: qty }`; tombol Tambah / + / −.
- Panel bawah (sticky): daftar pesanan, **Total**, **Estimasi Laba**, input **Uang dibayar** → tampil **Kembali**.
- Tombol **Simpan Penjualan**:
  1. `Sale.create({...})`
  2. `Product.bulkUpdate([{ id, stock: max(0, stock − qty) }])`
  3. Reset keranjang → tampilkan modal struk.
- Modal **Penjualan Tersimpan**: preview struk + tombol **Cetak Struk** (buka `window.open`, tulis HTML struk 280px monospace, lalu `print()`), atau **Selesai** → kembali ke `/`.

### 5.4 Riwayat (`/riwayat`)

- `Sale.list("-created_date", 200)`, dikelompokkan per tanggal (`yyyy-MM-dd`), urut terbaru.
- Header grup: tanggal, total omzet hari itu, laba hari itu.
- Item transaksi: jam, jumlah item, 2 nama barang pertama, total; bisa di-expand untuk detail, laba, dibayar, kembalian.
- Tidak ada filter tanggal, pencarian, export, hapus/void transaksi, atau cetak ulang struk.

---

## 6. Alur Utama

```
Login ──► Beranda ──► [Catat Penjualan Baru] ──► Jual
                                                  │ pilih barang, isi uang dibayar
                                                  ▼
                                    Sale.create  +  Product.bulkUpdate (stok)
                                                  │
                                                  ▼
                                  Modal struk ──► Cetak / Selesai ──► Beranda
```

---

## 7. Temuan & Risiko

### 7.1 Logika bisnis / bug

| # | Temuan | Dampak | Prioritas |
|---|---|---|---|
| B1 | **Tidak ada validasi stok** saat jual — qty bisa melebihi stok; stok lalu di-clamp ke 0 diam-diam | Stok tidak akurat, penjualan "fiktif" tidak terdeteksi | Tinggi |
| B2 | **Uang dibayar < total tetap bisa disimpan** (kembalian jadi 0, tidak ada peringatan / status utang) | Kasir bisa salah terima uang tanpa sadar | Tinggi |
| B3 | Simpan penjualan **tidak atomik**: `Sale.create` lalu `Product.bulkUpdate` terpisah dari client. Jika langkah 2 gagal, sale tercatat tapi stok tidak berkurang | Data tidak konsisten | Tinggi |
| B4 | **Race condition stok**: stok baru dihitung dari data yang di-load saat halaman dibuka. Dua HP/tab yang menjual bersamaan saling menimpa | Stok salah pada multi-device | Sedang |
| B5 | Dashboard hanya mengambil **100 sale terakhir** → "Penjualan Hari Ini" & grafik 7 hari **kurang hitung** jika transaksi > 100 | Angka laporan salah di hari ramai | Tinggi |
| B6 | Riwayat dibatasi 200 transaksi, **tanpa paginasi** | Transaksi lama tidak bisa dilihat | Sedang |
| B7 | Daftar produk dibatasi 100 (Beranda) / 200 (Barang & Jual) | Produk ke-201 tidak muncul di kasir | Sedang |
| B8 | Hari dihitung dengan **timezone browser**, bukan WIB/server | Bisa geser jika HP salah zona waktu | Rendah |
| B9 | Tidak ada validasi angka negatif / desimal pada harga, modal, stok | Data kotor | Rendah |
| B10 | Error API tidak ditangani (hanya `try/finally`, tidak ada `catch` / toast error) | User tidak tahu kalau simpan gagal | Sedang |
| B11 | Tombol simpan bisa ditekan saat koneksi lambat — dilindungi `disabled` saat loading, tapi tidak ada idempotency key | Kemungkinan transaksi dobel di jaringan buruk | Rendah |

### 7.2 Keamanan

| # | Temuan | Catatan |
|---|---|---|
| S1 | **Semua CRUD dilakukan langsung dari client** ke entitas Base44. Keamanan data sepenuhnya bergantung pada aturan akses (RLS) entitas di Base44 | **Perlu dicek**: apakah `Product`/`Sale` dibatasi per user (`created_by`)? Jika tidak, user lain yang mendaftar bisa membaca/mengubah data warung lain. Belum bisa diverifikasi tanpa akses dashboard Base44 |
| S2 | Registrasi terbuka (`/register`) | Siapa pun bisa daftar. Aman hanya jika S1 benar |
| S3 | Struk dibuat dengan `document.write` dan **nama barang tidak di-escape** | Nama barang berisi HTML/script akan dieksekusi di jendela cetak (self-XSS; berisiko jika data dibagi antar user) |
| S4 | Nilai `total`, `profit`, `stock` dihitung di client lalu dikirim apa adanya | Bisa dimanipulasi lewat DevTools; tidak ada validasi server |

### 7.3 UX / Produk

- Nama toko **"Warung Ibu" hardcoded** (dashboard & struk) — belum ada pengaturan profil toko.
- Tidak ada **void / hapus / edit transaksi** jika salah input.
- Tidak ada **cetak ulang struk** dari Riwayat.
- Tidak ada **restock / riwayat stok masuk**; stok hanya bisa diubah manual lewat edit produk.
- Tidak ada metode pembayaran (tunai / QRIS / transfer) maupun **catatan utang / bon** — padahal sangat umum di warung.
- Tidak ada laporan mingguan/bulanan, produk terlaris, atau export (Excel/PDF).
- Tidak ada kategori produk / barcode.
- Tidak ada dukungan offline (PWA), padahal sinyal di pasar sering jelek.
- Hapus produk pakai `confirm()` bawaan browser (kurang konsisten dengan UI lain).

### 7.4 Performa & kode

- Bundle tunggal ~924 KB tanpa code-splitting (Recharts ikut di-load di semua halaman).
- Tidak ada caching data: tiap pindah tab memanggil ulang API (React Query sudah terpasang, tidak dipakai).
- Fungsi format Rupiah diduplikasi di tiap halaman (`YN`, `XN`, `sM`, `zn`, `_u`, `Zi`).
- Agregasi (omzet harian, grafik) dihitung di client dari data mentah — tidak skala.

---

## 8. Rekomendasi (Prioritas)

### P0 — Benerin dulu
1. **Cek & aktifkan RLS** di Base44: `Product` dan `Sale` hanya bisa dibaca/diubah oleh `created_by == user` (atau per `shop_id`).
2. **Validasi stok** di kasir: blokir / peringatkan jika qty > stok.
3. **Validasi pembayaran**: jika `paid < total`, minta konfirmasi atau tandai sebagai *utang*.
4. **Pindahkan simpan penjualan ke backend function** (Base44 function): buat Sale + kurangi stok dalam satu proses, hitung ulang total/laba di server, stok dikurangi berdasarkan nilai terkini (bukan snapshot client).
5. **Filter query berdasarkan tanggal** di server (`created_date >= hari ini`) untuk dashboard, bukan `list(100)`.
6. Escape HTML di template struk.
7. Tambah penanganan error + toast ("Gagal menyimpan, coba lagi").

### P1 — Fitur inti warung
- Profil toko (nama, alamat, no. HP) → dipakai di header & struk.
- Void/batal transaksi (kembalikan stok) + cetak ulang struk.
- Stok masuk / restock dengan riwayat.
- Metode bayar (Tunai / QRIS / Transfer) + **buku utang pelanggan**.
- Paginasi / infinite scroll di Riwayat + filter tanggal.

### P2 — Nilai tambah
- Laporan mingguan/bulanan, produk terlaris, margin per produk.
- Export Excel/PDF, share struk via WhatsApp.
- Kategori & scan barcode.
- PWA + mode offline dengan antrean sinkronisasi.
- Code-splitting per route, pakai React Query untuk cache.

---

## 9. Usulan Skema Data v2 (jika dikembangkan ulang)

```text
Shop        { id, owner_id, name, address, phone, created_date }
Product     { id, shop_id, name, category, price, cost, stock, unit, barcode?, is_active }
Sale        { id, shop_id, items[], total, cost_total, profit,
              payment_method: "cash"|"qris"|"transfer"|"debt",
              paid, change, customer_id?, status: "completed"|"void",
              created_by, created_date }
StockMove   { id, shop_id, product_id, type: "in"|"out"|"adjust"|"void",
              qty, ref_sale_id?, note, created_date }
Customer    { id, shop_id, name, phone, debt_balance }
DebtPayment { id, shop_id, customer_id, amount, created_date }
```

Semua entitas diberi `shop_id` + RLS per toko, sehingga nanti bisa multi-kasir dalam satu warung.

---

## 10. Kesimpulan

PasarCatat sudah merupakan **MVP yang rapi dan fokus**: UI mobile-first yang bersih, alur kasir cepat, snapshot item penjualan sudah benar, dan perhitungan laba sudah ada sejak awal — nilai jual utama untuk pedagang kecil.

Kelemahan utamanya ada di **integritas data**: semua logika (total, laba, stok) jalan di client tanpa validasi server, simpan penjualan tidak atomik, dan laporan dihitung dari data yang dibatasi 100–200 baris. Untuk pemakaian nyata harian, perbaiki P0 (terutama **RLS**, **validasi stok/pembayaran**, dan **simpan via backend function**) sebelum menambah fitur baru.
