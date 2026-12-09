<?php
// Fungsi keamanan bersama untuk index.php (tampilan) dan api/index.php.

function pc_load_config(): ?array
{
    $file = __DIR__ . '/config.php';
    return is_file($file) ? require $file : null;
}

function pc_is_https(): bool
{
    if (!empty($_SERVER['HTTPS']) && strtolower((string) $_SERVER['HTTPS']) !== 'off') return true;
    if ((int) ($_SERVER['SERVER_PORT'] ?? 0) === 443) return true;
    // Hosting di balik proxy / CDN (Cloudflare, LiteSpeed, dll.)
    if (strtolower((string) ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https') return true;
    return false;
}

// Alihkan ke HTTPS bila 'force_https' aktif. Halaman di-redirect; API ditolak (body POST tidak ikut redirect).
function pc_enforce_https(?array $config, bool $isApi): void
{
    if (empty($config['force_https']) || pc_is_https()) return;
    if ($isApi) {
        http_response_code(403);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['error' => 'Gunakan alamat https:// untuk mengakses aplikasi ini.']);
        exit;
    }
    $host = $_SERVER['HTTP_HOST'] ?? '';
    if (!preg_match('/^[A-Za-z0-9.\-]+(:\d+)?$/', $host)) $host = $_SERVER['SERVER_NAME'] ?? 'localhost';
    header('Location: https://' . $host . ($_SERVER['REQUEST_URI'] ?? '/'), true, 301);
    exit;
}

// Header keamanan umum. $csp hanya diisi untuk halaman HTML.
function pc_security_headers(?string $csp = null): void
{
    header_remove('X-Powered-By');
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: DENY');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()');
    header('Cross-Origin-Opener-Policy: same-origin-allow-popups');
    if (pc_is_https()) header('Strict-Transport-Security: max-age=31536000');
    if ($csp) header('Content-Security-Policy: ' . $csp);
}
