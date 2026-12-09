<?php
// PasarCatat — backend PHP (pengganti server Express). Endpoint & format JSON sama persis.

declare(strict_types=1);

require __DIR__ . '/security.php';

function fatal_config(string $message): void
{
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => $message]);
    exit;
}

$CONFIG = pc_load_config();
if ($CONFIG === null) fatal_config('File api/config.php belum dibuat. Salin dari api/config.example.php.');

// Tolak jalan dengan kunci token kosong / contoh / pendek: token bisa dipalsukan siapa saja
$secret = (string) ($CONFIG['jwt_secret'] ?? '');
if (strlen($secret) < 32 || stripos($secret, 'GANTI') !== false) {
    fatal_config('jwt_secret di api/config.php belum diisi dengan teks acak minimal 32 karakter.');
}

date_default_timezone_set($CONFIG['timezone'] ?? 'Asia/Jakarta');
pc_enforce_https($CONFIG, true);
pc_security_headers();
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

const TOKEN_TTL = 7 * 24 * 3600;        // masa berlaku token login: 7 hari
const LOGIN_MAX_FAIL_EMAIL = 5;          // gagal per email dalam jendela waktu
const LOGIN_MAX_FAIL_IP = 20;            // gagal per IP dalam jendela waktu
const LOGIN_WINDOW_MIN = 15;             // jendela & lama kunci (menit)
const REGISTER_MAX_PER_IP_HOUR = 10;
// Hash bcrypt pengganti untuk email yang tidak terdaftar, agar waktu proses login sama
const DUMMY_HASH = '$2y$10$smSwEB7Pz5f8gOpeDQ6Y7.uBmxlVZdaqj6jvzyYveDfkph7B3pnlu';

class HttpError extends Exception
{
    public int $status;
    public function __construct(int $status, string $message)
    {
        parent::__construct($message);
        $this->status = $status;
    }
}

function respond($data, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function to_int($v): int
{
    return is_numeric($v) ? (int) round((float) $v) : 0;
}

// ---------- Database ----------
function db(): PDO
{
    static $pdo = null;
    global $CONFIG;
    if ($pdo) return $pdo;
    $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $CONFIG['db_host'], $CONFIG['db_port'] ?? 3306, $CONFIG['db_name']);
    $pdo = new PDO($dsn, $CONFIG['db_user'], $CONFIG['db_password'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    // Samakan "hari ini" di MySQL dengan zona waktu PHP
    $pdo->exec("SET time_zone = '" . (new DateTime())->format('P') . "'");
    ensure_schema($pdo);
    return $pdo;
}

// Buat tabel otomatis jika belum ada, lalu tambahkan kolom baru pada database lama
function ensure_schema(PDO $pdo): void
{
    $exists = $pdo->query("SHOW TABLES LIKE 'sale_items'")->fetchColumn();
    if (!$exists) {
        $sql = file_get_contents(__DIR__ . '/../database/schema.sql');
        $sql = preg_replace('/^\s*--.*$/m', '', $sql);
        foreach (array_filter(array_map('trim', explode(';', $sql))) as $stmt) {
            $pdo->exec($stmt);
        }
    }
    $cols = $pdo->query('SHOW COLUMNS FROM users')->fetchAll(PDO::FETCH_COLUMN);
    if (!in_array('role', $cols, true)) {
        $pdo->exec("ALTER TABLE users ADD COLUMN role VARCHAR(16) NOT NULL DEFAULT 'user' AFTER shop_name");
    }
    if (!in_array('is_active', $cols, true)) {
        $pdo->exec('ALTER TABLE users ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1 AFTER role');
    }
    if (!in_array('token_version', $cols, true)) {
        $pdo->exec('ALTER TABLE users ADD COLUMN token_version INT UNSIGNED NOT NULL DEFAULT 0 AFTER is_active');
    }
    if (!$pdo->query("SHOW TABLES LIKE 'auth_attempts'")->fetchColumn()) {
        $pdo->exec("CREATE TABLE auth_attempts (
            id         BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            kind       VARCHAR(16) NOT NULL,
            ip         VARCHAR(45) NOT NULL,
            email      VARCHAR(191) NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            INDEX idx_attempts_email (kind, email, created_at),
            INDEX idx_attempts_ip (kind, ip, created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    }
}

function q(string $sql, array $params = []): PDOStatement
{
    $st = db()->prepare($sql);
    $st->execute($params);
    return $st;
}

function placeholders(array $items): string
{
    return implode(',', array_fill(0, count($items), '?'));
}

// ---------- JWT (HS256) ----------
function b64url(string $s): string
{
    return rtrim(strtr(base64_encode($s), '+/', '-_'), '=');
}

function b64url_decode(string $s): string
{
    return base64_decode(strtr($s, '-_', '+/')) ?: '';
}

function jwt_sign(array $payload): string
{
    global $CONFIG;
    $payload['iat'] = time();
    $payload['exp'] = time() + TOKEN_TTL;
    $h = b64url(json_encode(['alg' => 'HS256', 'typ' => 'JWT']));
    $p = b64url(json_encode($payload));
    $sig = b64url(hash_hmac('sha256', "$h.$p", $CONFIG['jwt_secret'], true));
    return "$h.$p.$sig";
}

function jwt_verify(string $token): ?array
{
    global $CONFIG;
    $parts = explode('.', $token);
    if (count($parts) !== 3) return null;
    [$h, $p, $sig] = $parts;
    $expected = b64url(hash_hmac('sha256', "$h.$p", $CONFIG['jwt_secret'], true));
    if (!hash_equals($expected, $sig)) return null;
    $data = json_decode(b64url_decode($p), true);
    if (!is_array($data) || ($data['exp'] ?? 0) < time()) return null;
    return $data;
}

function bearer_token(): ?string
{
    // Sebagian hosting (CGI/FastCGI) membuang header Authorization, jadi cek beberapa sumber
    $h = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if (!$h && function_exists('getallheaders')) {
        foreach (getallheaders() as $k => $v) {
            if (strcasecmp($k, 'Authorization') === 0) $h = $v;
        }
    }
    if (stripos($h, 'Bearer ') === 0) return substr($h, 7);
    return $_SERVER['HTTP_X_AUTH_TOKEN'] ?? null;
}

// Cek token + akun masih ada & aktif (nonaktif langsung berlaku tanpa menunggu token habis)
function auth_user(): array
{
    $token = bearer_token();
    $data = $token ? jwt_verify($token) : null;
    if (!$data || empty($data['id'])) respond(['error' => 'auth_required'], 401);
    $user = q('SELECT * FROM users WHERE id = ?', [(int) $data['id']])->fetch();
    if (!$user || !(int) $user['is_active']) respond(['error' => 'auth_required'], 401);
    // Token lama dicabut saat reset password / "keluar dari semua perangkat"
    if ((int) ($data['tv'] ?? -1) !== (int) $user['token_version']) respond(['error' => 'auth_required'], 401);
    return $user;
}

function issue_token(array $user): string
{
    return jwt_sign(['id' => (int) $user['id'], 'tv' => (int) $user['token_version']]);
}

// ---------- Batas percobaan (brute force) ----------
function client_ip(): string
{
    // Sengaja hanya REMOTE_ADDR: header X-Forwarded-For bisa dipalsukan pengirim
    return substr((string) ($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0'), 0, 45);
}

function attempts(string $kind, string $field, string $value, int $minutes): int
{
    return (int) q(
        "SELECT COUNT(*) FROM auth_attempts WHERE kind = ? AND $field = ? AND created_at >= NOW() - INTERVAL ? MINUTE",
        [$kind, $value, $minutes]
    )->fetchColumn();
}

function record_attempt(string $kind, ?string $email): void
{
    q('INSERT INTO auth_attempts (kind, ip, email) VALUES (?, ?, ?)', [$kind, client_ip(), $email]);
    if (random_int(1, 50) === 1) q('DELETE FROM auth_attempts WHERE created_at < NOW() - INTERVAL 1 DAY');
}

function too_many(string $message): void
{
    header('Retry-After: ' . (LOGIN_WINDOW_MIN * 60));
    throw new HttpError(429, $message);
}

function check_login_limit(string $email): void
{
    if (attempts('login_fail', 'email', $email, LOGIN_WINDOW_MIN) >= LOGIN_MAX_FAIL_EMAIL
        || attempts('login_fail', 'ip', client_ip(), LOGIN_WINDOW_MIN) >= LOGIN_MAX_FAIL_IP) {
        too_many('Terlalu banyak percobaan login. Coba lagi dalam ' . LOGIN_WINDOW_MIN . ' menit.');
    }
}

function check_register_limit(): void
{
    if (attempts('register', 'ip', client_ip(), 60) >= REGISTER_MAX_PER_IP_HOUR) {
        too_many('Terlalu banyak pendaftaran dari jaringan ini. Coba lagi nanti.');
    }
}

// ---------- Aturan pendaftaran & admin pertama ----------
function admin_email(): string
{
    global $CONFIG;
    return strtolower(trim((string) ($CONFIG['admin_email'] ?? '')));
}

// Pendaftaran publik bisa ditutup; email admin di config tetap boleh daftar selama belum ada admin
function registration_open_for(string $email = ''): bool
{
    global $CONFIG;
    if (!empty($CONFIG['allow_register'])) return true;
    return admin_email() !== '' && $email === admin_email() && admin_count() === 0;
}

function auth(): int
{
    return (int) auth_user()['id'];
}

function require_admin(): array
{
    $user = auth_user();
    if ($user['role'] !== 'admin') respond(['error' => 'Hanya untuk admin.'], 403);
    return $user;
}

function admin_count(): int
{
    return (int) q("SELECT COUNT(*) FROM users WHERE role = 'admin' AND is_active = 1")->fetchColumn();
}

// ---------- Helpers ----------
function public_user(array $u): array
{
    global $CONFIG;
    return [
        'id' => (int) $u['id'],
        'email' => $u['email'],
        'full_name' => $u['full_name'],
        'shop_name' => $u['shop_name'] ?: $CONFIG['shop_name'],
        'role' => $u['role'] ?? 'user',
    ];
}

const COMMON_PASSWORDS = [
    '12345678', '123456789', '1234567890', '87654321', '11111111', '00000000', '12341234', '11223344',
    'password', 'password1', 'password123', 'passw0rd', 'qwerty123', 'qwertyuiop', 'asdfghjk', 'iloveyou',
    'sayang123', 'bismillah', 'indonesia', 'jakarta123', 'admin123', 'admin1234', 'adminadmin', 'warung123',
    'pasarcatat', 'kasir123', 'abcd1234', 'abc12345', 'welcome1', 'letmein1',
];

function validate_new_password(string $password, string $email = ''): void
{
    if (strlen($password) < 8) throw new HttpError(400, 'Password minimal 8 karakter.');
    // bcrypt hanya memakai 72 byte pertama
    if (strlen($password) > 72) throw new HttpError(400, 'Password maksimal 72 karakter.');
    $lower = strtolower($password);
    if (in_array($lower, COMMON_PASSWORDS, true) || count(array_unique(str_split($lower))) < 3) {
        throw new HttpError(400, 'Password terlalu mudah ditebak. Gunakan kombinasi huruf dan angka yang tidak umum.');
    }
    $local = strtolower(strstr($email, '@', true) ?: '');
    if (strlen($local) >= 4 && strpos($lower, $local) !== false) {
        throw new HttpError(400, 'Password tidak boleh mengandung nama email.');
    }
}

function validate_email(string $email): void
{
    if ($email === '') throw new HttpError(400, 'Email wajib diisi.');
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) throw new HttpError(400, 'Format email tidak valid.');
    if (q('SELECT id FROM users WHERE email = ?', [$email])->fetch()) throw new HttpError(409, 'Email sudah terdaftar.');
}

function admin_user_out(array $u): array
{
    return [
        'id' => (int) $u['id'],
        'email' => $u['email'],
        'full_name' => $u['full_name'],
        'shop_name' => $u['shop_name'],
        'role' => $u['role'],
        'is_active' => (bool) (int) $u['is_active'],
        'created_date' => iso_date($u['created_at']),
        'product_count' => (int) ($u['product_count'] ?? 0),
        'sale_count' => (int) ($u['sale_count'] ?? 0),
        'revenue' => (int) ($u['revenue'] ?? 0),
        'profit' => (int) ($u['profit'] ?? 0),
        'last_sale_date' => !empty($u['last_sale']) ? iso_date($u['last_sale']) : null,
    ];
}

function admin_load_user(int $id): array
{
    $u = q(
        'SELECT u.*,
                (SELECT COUNT(*) FROM products p WHERE p.user_id = u.id) product_count,
                (SELECT COUNT(*) FROM sales s WHERE s.user_id = u.id) sale_count,
                (SELECT COALESCE(SUM(total),0) FROM sales s WHERE s.user_id = u.id) revenue,
                (SELECT COALESCE(SUM(profit),0) FROM sales s WHERE s.user_id = u.id) profit,
                (SELECT MAX(created_at) FROM sales s WHERE s.user_id = u.id) last_sale
           FROM users u WHERE u.id = ?',
        [$id]
    )->fetch();
    if (!$u) throw new HttpError(404, 'Akun tidak ditemukan.');
    return $u;
}

function iso_date(string $mysqlDate): string
{
    return (new DateTime($mysqlDate))->format(DateTime::ATOM);
}

function product_out(array $p): array
{
    return [
        'id' => (int) $p['id'],
        'name' => $p['name'],
        'price' => (int) $p['price'],
        'cost' => (int) $p['cost'],
        'stock' => (int) $p['stock'],
        'unit' => $p['unit'],
        'created_date' => iso_date($p['created_at']),
    ];
}

function product_in(array $b): array
{
    $name = trim((string) ($b['name'] ?? ''));
    $price = to_int($b['price'] ?? 0);
    $cost = to_int($b['cost'] ?? 0);
    $stock = to_int($b['stock'] ?? 0);
    $unit = trim((string) ($b['unit'] ?? '')) ?: 'pcs';
    if ($name === '') throw new HttpError(400, 'Nama barang wajib diisi.');
    if ($price <= 0) throw new HttpError(400, 'Harga jual harus lebih dari 0.');
    if ($cost < 0 || $stock < 0) throw new HttpError(400, 'Modal dan stok tidak boleh negatif.');
    return compact('name', 'price', 'cost', 'stock', 'unit');
}

function load_sales(int $uid, array $ids): array
{
    if (!$ids) return [];
    $sales = q('SELECT * FROM sales WHERE user_id = ? AND id IN (' . placeholders($ids) . ') ORDER BY created_at DESC, id DESC', array_merge([$uid], $ids))->fetchAll();
    $items = q('SELECT * FROM sale_items WHERE sale_id IN (' . placeholders($ids) . ') ORDER BY id', $ids)->fetchAll();
    $bySale = [];
    foreach ($items as $it) {
        $bySale[$it['sale_id']][] = [
            'product_id' => $it['product_id'] !== null ? (int) $it['product_id'] : null,
            'name' => $it['name'],
            'price' => (int) $it['price'],
            'cost' => (int) $it['cost'],
            'qty' => (int) $it['qty'],
            'subtotal' => (int) $it['subtotal'],
            'profit' => (int) $it['profit'],
        ];
    }
    return array_map(fn($s) => [
        'id' => (int) $s['id'],
        'items' => $bySale[$s['id']] ?? [],
        'total' => (int) $s['total'],
        'cost_total' => (int) $s['cost_total'],
        'profit' => (int) $s['profit'],
        'paid' => (int) $s['paid'],
        'change' => (int) $s['change_amount'],
        'created_date' => iso_date($s['created_at']),
    ], $sales);
}

// ---------- Routing ----------
$method = $_SERVER['REQUEST_METHOD'];
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
// Ambil bagian setelah ".../api" (aplikasi bisa dipasang di subfolder)
$pos = strrpos($path, '/api/');
$route = $pos === false ? '/' : substr($path, $pos + 4);
$route = '/' . trim(preg_replace('#^/index\.php#', '', $route), '/');
$body = json_decode(file_get_contents('php://input') ?: '[]', true) ?: [];

try {
    // --- Auth ---
    // Info publik untuk halaman login (apakah tombol daftar ditampilkan)
    if ($route === '/auth/config' && $method === 'GET') {
        respond(['allow_register' => registration_open_for('') || (admin_email() !== '' && admin_count() === 0)]);
    }

    if ($route === '/auth/register' && $method === 'POST') {
        $email = strtolower(trim((string) ($body['email'] ?? '')));
        $password = (string) ($body['password'] ?? '');
        $fullName = trim((string) ($body['full_name'] ?? '')) ?: null;
        if ($email === '' || $password === '') throw new HttpError(400, 'Email dan password wajib diisi.');
        if (!registration_open_for($email)) throw new HttpError(403, 'Pendaftaran ditutup. Minta admin untuk membuatkan akun.');
        check_register_limit();
        record_attempt('register', $email);
        validate_new_password($password, $email);
        validate_email($email);
        // Admin pertama hanya email yang ditulis di config (admin_email), bukan siapa pun yang daftar duluan
        $role = (admin_email() !== '' && $email === admin_email() && admin_count() === 0) ? 'admin' : 'user';
        q('INSERT INTO users (email, password_hash, full_name, shop_name, role) VALUES (?, ?, ?, ?, ?)', [
            $email, password_hash($password, PASSWORD_BCRYPT), $fullName, $CONFIG['shop_name'], $role,
        ]);
        $user = q('SELECT * FROM users WHERE id = ?', [(int) db()->lastInsertId()])->fetch();
        respond(['token' => issue_token($user), 'user' => public_user($user)]);
    }

    if ($route === '/auth/login' && $method === 'POST') {
        $email = strtolower(trim((string) ($body['email'] ?? '')));
        $password = (string) ($body['password'] ?? '');
        check_login_limit($email);
        $user = q('SELECT * FROM users WHERE email = ?', [$email])->fetch();
        // Selalu jalankan password_verify agar email terdaftar/tidak tidak bisa dibedakan dari lamanya respons
        $valid = password_verify($password, $user ? $user['password_hash'] : DUMMY_HASH);
        if (!$user || !$valid) {
            record_attempt('login_fail', $email);
            throw new HttpError(401, 'Email atau password salah.');
        }
        if (!(int) $user['is_active']) throw new HttpError(403, 'Akun ini dinonaktifkan. Hubungi admin.');
        q("DELETE FROM auth_attempts WHERE kind = 'login_fail' AND email = ?", [$email]);
        if (password_needs_rehash($user['password_hash'], PASSWORD_BCRYPT)) {
            q('UPDATE users SET password_hash = ? WHERE id = ?', [password_hash($password, PASSWORD_BCRYPT), (int) $user['id']]);
        }
        respond(['token' => issue_token($user), 'user' => public_user($user)]);
    }

    // Cabut semua token akun ini (keluar dari semua perangkat)
    if ($route === '/auth/logout-all' && $method === 'POST') {
        $uid = auth();
        q('UPDATE users SET token_version = token_version + 1 WHERE id = ?', [$uid]);
        respond(['ok' => true]);
    }

    if ($route === '/auth/me') {
        $uid = auth();
        if ($method === 'PUT') {
            $shop = trim((string) ($body['shop_name'] ?? '')) ?: $CONFIG['shop_name'];
            q('UPDATE users SET shop_name = ? WHERE id = ?', [$shop, $uid]);
        }
        $user = q('SELECT * FROM users WHERE id = ?', [$uid])->fetch();
        if (!$user) respond(['error' => 'auth_required'], 401);
        respond(public_user($user));
    }

    // --- Products ---
    if ($route === '/products') {
        $uid = auth();
        if ($method === 'GET') {
            $rows = q('SELECT * FROM products WHERE user_id = ? ORDER BY created_at DESC, id DESC', [$uid])->fetchAll();
            respond(array_map('product_out', $rows));
        }
        if ($method === 'POST') {
            $p = product_in($body);
            q('INSERT INTO products (user_id, name, price, cost, stock, unit) VALUES (?, ?, ?, ?, ?, ?)', [$uid, $p['name'], $p['price'], $p['cost'], $p['stock'], $p['unit']]);
            respond(product_out(q('SELECT * FROM products WHERE id = ?', [(int) db()->lastInsertId()])->fetch()));
        }
    }

    if (preg_match('#^/products/(\d+)$#', $route, $m)) {
        $uid = auth();
        $id = (int) $m[1];
        if ($method === 'PUT') {
            $p = product_in($body);
            $own = q('SELECT id FROM products WHERE id = ? AND user_id = ?', [$id, $uid])->fetch();
            if (!$own) throw new HttpError(404, 'Barang tidak ditemukan.');
            q('UPDATE products SET name = ?, price = ?, cost = ?, stock = ?, unit = ? WHERE id = ?', [$p['name'], $p['price'], $p['cost'], $p['stock'], $p['unit'], $id]);
            respond(product_out(q('SELECT * FROM products WHERE id = ?', [$id])->fetch()));
        }
        if ($method === 'DELETE') {
            $st = q('DELETE FROM products WHERE id = ? AND user_id = ?', [$id, $uid]);
            if (!$st->rowCount()) throw new HttpError(404, 'Barang tidak ditemukan.');
            respond(['ok' => true]);
        }
    }

    // --- Sales ---
    if ($route === '/sales' && $method === 'GET') {
        $uid = auth();
        $limit = min(max(to_int($_GET['limit'] ?? 200) ?: 200, 1), 1000);
        $offset = max(to_int($_GET['offset'] ?? 0), 0);
        $ids = q("SELECT id FROM sales WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT $limit OFFSET $offset", [$uid])->fetchAll(PDO::FETCH_COLUMN);
        respond(load_sales($uid, array_map('intval', $ids)));
    }

    // Simpan penjualan dalam satu transaksi: harga dari server, stok dikunci FOR UPDATE
    if ($route === '/sales' && $method === 'POST') {
        $uid = auth();
        $qtyById = [];
        foreach ((array) ($body['items'] ?? []) as $it) {
            $id = to_int($it['product_id'] ?? 0);
            $qty = to_int($it['qty'] ?? 0);
            if ($id > 0 && $qty > 0) $qtyById[$id] = ($qtyById[$id] ?? 0) + $qty;
        }
        if (!$qtyById) throw new HttpError(400, 'Pesanan masih kosong.');
        $paid = max(to_int($body['paid'] ?? 0), 0);

        $pdo = db();
        $pdo->beginTransaction();
        try {
            $ids = array_keys($qtyById);
            $products = q('SELECT * FROM products WHERE user_id = ? AND id IN (' . placeholders($ids) . ') FOR UPDATE', array_merge([$uid], $ids))->fetchAll();
            if (count($products) !== count($qtyById)) throw new HttpError(400, 'Ada barang yang sudah tidak tersedia. Muat ulang halaman.');

            $lines = [];
            foreach ($products as $p) {
                $qty = $qtyById[(int) $p['id']];
                if ($qty > (int) $p['stock']) throw new HttpError(400, "Stok {$p['name']} tidak cukup (sisa {$p['stock']} {$p['unit']}).");
                $price = (int) $p['price'];
                $cost = (int) $p['cost'];
                $lines[] = ['product_id' => (int) $p['id'], 'name' => $p['name'], 'price' => $price, 'cost' => $cost, 'qty' => $qty, 'subtotal' => $price * $qty, 'profit' => ($price - $cost) * $qty];
            }
            $total = array_sum(array_column($lines, 'subtotal'));
            $costTotal = array_sum(array_map(fn($l) => $l['cost'] * $l['qty'], $lines));
            if ($paid > 0 && $paid < $total) throw new HttpError(400, 'Uang dibayar kurang dari total.');
            $change = $paid > 0 ? $paid - $total : 0;

            q('INSERT INTO sales (user_id, total, cost_total, profit, paid, change_amount) VALUES (?, ?, ?, ?, ?, ?)', [$uid, $total, $costTotal, $total - $costTotal, $paid, $change]);
            $saleId = (int) $pdo->lastInsertId();
            foreach ($lines as $l) {
                q('INSERT INTO sale_items (sale_id, product_id, name, price, cost, qty, subtotal, profit) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [$saleId, $l['product_id'], $l['name'], $l['price'], $l['cost'], $l['qty'], $l['subtotal'], $l['profit']]);
                q('UPDATE products SET stock = stock - ? WHERE id = ?', [$l['qty'], $l['product_id']]);
            }
            $pdo->commit();
        } catch (Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }
        respond(load_sales($uid, [$saleId])[0]);
    }

    // --- Dashboard ---
    if ($route === '/dashboard' && $method === 'GET') {
        $uid = auth();
        $today = q('SELECT COALESCE(SUM(total),0) total, COALESCE(SUM(profit),0) profit, COUNT(*) count FROM sales WHERE user_id = ? AND created_at >= CURDATE()', [$uid])->fetch();
        $items = q('SELECT COALESCE(SUM(i.qty),0) FROM sale_items i JOIN sales s ON s.id = i.sale_id WHERE s.user_id = ? AND s.created_at >= CURDATE()', [$uid])->fetchColumn();
        $daily = q("SELECT DATE_FORMAT(created_at, '%Y-%m-%d') d, SUM(profit) profit, SUM(total) total FROM sales WHERE user_id = ? AND created_at >= CURDATE() - INTERVAL 6 DAY GROUP BY d", [$uid])->fetchAll();
        $productCount = q('SELECT COUNT(*) FROM products WHERE user_id = ?', [$uid])->fetchColumn();
        $saleCount = q('SELECT COUNT(*) FROM sales WHERE user_id = ?', [$uid])->fetchColumn();
        $low = q('SELECT * FROM products WHERE user_id = ? AND stock <= 5 ORDER BY stock ASC, name ASC', [$uid])->fetchAll();
        respond([
            'today' => ['total' => (int) $today['total'], 'profit' => (int) $today['profit'], 'count' => (int) $today['count'], 'items' => (int) $items],
            'daily' => array_map(fn($r) => ['date' => $r['d'], 'profit' => (int) $r['profit'], 'total' => (int) $r['total']], $daily),
            'product_count' => (int) $productCount,
            'sale_count' => (int) $saleCount,
            'low_stock' => array_map('product_out', $low),
        ]);
    }

    // --- Admin ---
    if ($route === '/admin/users' && $method === 'GET') {
        require_admin();
        $rows = q(
            'SELECT u.*,
                    COALESCE(p.n,0) product_count, COALESCE(s.n,0) sale_count,
                    COALESCE(s.revenue,0) revenue, COALESCE(s.profit,0) profit, s.last_sale
               FROM users u
               LEFT JOIN (SELECT user_id, COUNT(*) n FROM products GROUP BY user_id) p ON p.user_id = u.id
               LEFT JOIN (SELECT user_id, COUNT(*) n, SUM(total) revenue, SUM(profit) profit, MAX(created_at) last_sale
                            FROM sales GROUP BY user_id) s ON s.user_id = u.id
              ORDER BY u.created_at DESC, u.id DESC'
        )->fetchAll();
        $users = array_map('admin_user_out', $rows);
        respond([
            'users' => $users,
            'summary' => [
                'user_count' => count($users),
                'active_count' => count(array_filter($users, fn($u) => $u['is_active'])),
                'admin_count' => count(array_filter($users, fn($u) => $u['role'] === 'admin')),
                'sale_count' => array_sum(array_column($users, 'sale_count')),
                'revenue' => array_sum(array_column($users, 'revenue')),
            ],
        ]);
    }

    if ($route === '/admin/users' && $method === 'POST') {
        require_admin();
        $email = strtolower(trim((string) ($body['email'] ?? '')));
        $password = (string) ($body['password'] ?? '');
        validate_email($email);
        validate_new_password($password, $email);
        $role = ($body['role'] ?? 'user') === 'admin' ? 'admin' : 'user';
        q('INSERT INTO users (email, password_hash, full_name, shop_name, role) VALUES (?, ?, ?, ?, ?)', [
            $email,
            password_hash($password, PASSWORD_BCRYPT),
            trim((string) ($body['full_name'] ?? '')) ?: null,
            trim((string) ($body['shop_name'] ?? '')) ?: $CONFIG['shop_name'],
            $role,
        ]);
        respond(admin_user_out(admin_load_user((int) db()->lastInsertId())));
    }

    if (preg_match('#^/admin/users/(\d+)$#', $route, $m) && $method === 'PUT') {
        $me = require_admin();
        $target = admin_load_user((int) $m[1]);
        $isSelf = (int) $target['id'] === (int) $me['id'];
        $role = array_key_exists('role', $body) ? (($body['role'] === 'admin') ? 'admin' : 'user') : $target['role'];
        $active = array_key_exists('is_active', $body) ? ($body['is_active'] ? 1 : 0) : (int) $target['is_active'];
        $losingAdmin = $target['role'] === 'admin' && (int) $target['is_active'] === 1 && ($role !== 'admin' || !$active);
        if ($isSelf && $losingAdmin) throw new HttpError(400, 'Anda tidak bisa mencabut admin atau menonaktifkan akun sendiri.');
        if ($losingAdmin && admin_count() <= 1) throw new HttpError(400, 'Harus ada minimal satu admin aktif.');
        $fullName = array_key_exists('full_name', $body) ? (trim((string) $body['full_name']) ?: null) : $target['full_name'];
        $shop = array_key_exists('shop_name', $body) ? (trim((string) $body['shop_name']) ?: $CONFIG['shop_name']) : $target['shop_name'];
        q('UPDATE users SET role = ?, is_active = ?, full_name = ?, shop_name = ? WHERE id = ?', [$role, $active, $fullName, $shop, (int) $target['id']]);
        respond(admin_user_out(admin_load_user((int) $target['id'])));
    }

    if (preg_match('#^/admin/users/(\d+)/password$#', $route, $m) && $method === 'POST') {
        require_admin();
        $target = admin_load_user((int) $m[1]);
        $password = (string) ($body['password'] ?? '');
        validate_new_password($password, $target['email']);
        // Ganti password sekaligus keluarkan akun itu dari semua perangkat
        q('UPDATE users SET password_hash = ?, token_version = token_version + 1 WHERE id = ?', [password_hash($password, PASSWORD_BCRYPT), (int) $target['id']]);
        q("DELETE FROM auth_attempts WHERE kind = 'login_fail' AND email = ?", [$target['email']]);
        respond(['ok' => true]);
    }

    if (preg_match('#^/admin/users/(\d+)$#', $route, $m) && $method === 'DELETE') {
        $me = require_admin();
        $target = admin_load_user((int) $m[1]);
        if ((int) $target['id'] === (int) $me['id']) throw new HttpError(400, 'Anda tidak bisa menghapus akun sendiri.');
        if ($target['role'] === 'admin' && (int) $target['is_active'] === 1 && admin_count() <= 1) {
            throw new HttpError(400, 'Harus ada minimal satu admin aktif.');
        }
        // Barang & transaksi ikut terhapus (ON DELETE CASCADE)
        q('DELETE FROM users WHERE id = ?', [(int) $target['id']]);
        respond(['ok' => true]);
    }

    respond(['error' => 'Endpoint tidak ditemukan.'], 404);
} catch (HttpError $e) {
    respond(['error' => $e->getMessage()], $e->status);
} catch (PDOException $e) {
    error_log('[PasarCatat] ' . $e->getMessage());
    $msg = in_array($e->getCode(), [1045, 1049, 2002], false) || strpos($e->getMessage(), 'SQLSTATE[HY000] [') !== false
        ? 'Gagal konek ke database. Periksa api/config.php.'
        : 'Terjadi kesalahan di server.';
    respond(['error' => $msg], 500);
} catch (Throwable $e) {
    error_log('[PasarCatat] ' . $e->getMessage());
    respond(['error' => 'Terjadi kesalahan di server.'], 500);
}
