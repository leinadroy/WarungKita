<?php
// Salin file ini menjadi config.php lalu isi sesuai database Anda.
return [
    'db_host'     => 'localhost',
    'db_port'     => 3306,
    'db_name'     => 'pasarcatat',
    'db_user'     => 'root',
    'db_password' => '',

    // WAJIB: teks acak minimal 32 karakter. Aplikasi menolak jalan jika masih contoh ini.
    // Buat dengan:  php -r "echo bin2hex(random_bytes(32));"
    // Jika diganti, semua user harus login ulang.
    'jwt_secret'  => 'GANTI-DENGAN-TEKS-ACAK-PANJANG',

    // Email yang menjadi ADMIN pertama saat mendaftar (selama belum ada admin).
    // Selain email ini, pendaftar selalu menjadi user biasa.
    'admin_email' => '',

    // true  = siapa pun boleh daftar lewat halaman "Create one"
    // false = pendaftaran ditutup; akun dibuat oleh admin (email admin_email tetap bisa daftar sekali)
    'allow_register' => false,

    // true = paksa https:// (disarankan di hosting). Isi false untuk lokal tanpa SSL.
    'force_https' => true,

    // Nama toko default untuk akun baru
    'shop_name'   => 'Warung Ibu',

    // Zona waktu untuk "hari ini" di laporan
    'timezone'    => 'Asia/Jakarta',
];
