<?php
// Router untuk server bawaan PHP (tanpa Apache):
//   php -S localhost:8000 router.php
// Di Apache / cPanel file ini tidak dipakai (diganti .htaccess).

$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

if (preg_match('#^/api(/|$)#', $path)) {
    require __DIR__ . '/api/index.php';
    return true;
}
if (preg_match('#^/(database|api/config\.php)#', $path)) {
    http_response_code(403);
    return true;
}
if ($path !== '/' && is_file(__DIR__ . $path)) {
    return false; // file statis (assets)
}
$_SERVER['SCRIPT_NAME'] = '/index.php';
require __DIR__ . '/index.php';
return true;
