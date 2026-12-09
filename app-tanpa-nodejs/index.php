<?php
// Menyajikan tampilan (React build) dan memberi tahu letak folder aplikasi,
// sehingga bisa dipasang di root domain maupun subfolder (mis. /app-tanpa-nodejs/).

require __DIR__ . '/api/security.php';

$config = pc_load_config();
pc_enforce_https($config, false);

$base = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'])), '/') . '/';
$nonce = base64_encode(random_bytes(16));
$html = file_get_contents(__DIR__ . '/app.html');
$inject = '<base href="' . htmlspecialchars($base, ENT_QUOTES) . '" />'
    . '<script nonce="' . $nonce . '">window.__PASARCATAT_BASE__ = ' . json_encode($base) . ';</script>';
$html = preg_replace('/<head>/i', '<head>' . $inject, $html, 1);

// CSP: skrip hanya dari server sendiri (+ skrip sisipan di atas lewat nonce).
// style 'unsafe-inline' diperlukan untuk struk cetak & atribut style dari grafik.
pc_security_headers(implode('; ', [
    "default-src 'self'",
    "script-src 'self' 'nonce-$nonce'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
]));
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-cache');
echo $html;
