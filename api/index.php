<?php
declare(strict_types=1);

$configPath = __DIR__ . '/config.php';
if (!file_exists($configPath)) {
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'api/config.php belum dikonfigurasi.']);
    exit;
}

$cfg = require $configPath;

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowed = $cfg['allowed_origins'] ?? [];
if ($origin && in_array($origin, $allowed, true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
} else {
    header('Access-Control-Allow-Origin: https://e-management.my.id');
}
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json; charset=utf-8');

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

function respond(bool $ok, $dataOrErr = null, string $code = ''): void {
    if ($ok) {
        echo json_encode(['ok' => true, 'data' => $dataOrErr], JSON_UNESCAPED_UNICODE);
    } else {
        $out = ['ok' => false, 'error' => (string)$dataOrErr];
        if ($code !== '') $out['code'] = $code;
        echo json_encode($out, JSON_UNESCAPED_UNICODE);
    }
    exit;
}

function b64url_encode(string $raw): string {
    return rtrim(strtr(base64_encode($raw), '+/', '-_'), '=');
}

function b64url_decode(string $b64): string {
    $pad = strlen($b64) % 4;
    if ($pad) $b64 .= str_repeat('=', 4 - $pad);
    $dec = base64_decode(strtr($b64, '-_', '+/'), true);
    return $dec === false ? '' : $dec;
}

function sign_token(string $userId, string $email, string $secret): string {
    $issuedAt = (int)round(microtime(true) * 1000);
    $data = $userId . '|' . $email . '.' . $issuedAt;
    $sig = b64url_encode(hash_hmac('sha256', $data, $secret, true));
    return b64url_encode($data) . '.' . $sig;
}

function verify_token(?string $token, string $secret): ?array {
    if (!$token || strpos($token, '.') === false) return null;
    $parts = explode('.', $token, 2);
    if (count($parts) !== 2) return null;
    $data = b64url_decode($parts[0]);
    if ($data === '') return null;
    $expected = b64url_encode(hash_hmac('sha256', $data, $secret, true));
    if (!hash_equals($expected, $parts[1])) return null;
    $dotIdx = strrpos($data, '.');
    if ($dotIdx === false) return null;
    $subject = substr($data, 0, $dotIdx);
    $issuedAt = (float)substr($data, $dotIdx + 1);
    if ($issuedAt <= 0 || ((microtime(true) * 1000) - $issuedAt) > 2592000000) return null;
    $pipeIdx = strpos($subject, '|');
    if ($pipeIdx === false) return ['userId' => $subject, 'email' => ''];
    return ['userId' => substr($subject, 0, $pipeIdx), 'email' => substr($subject, $pipeIdx + 1)];
}

try {
    $dsn = sprintf('mysql:host=%s;dbname=%s;charset=utf8mb4', $cfg['db_host'], $cfg['db_name']);
    $pdo = new PDO($dsn, $cfg['db_user'], $cfg['db_pass'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
} catch (Throwable $e) {
    respond(false, 'Koneksi MySQL gagal.', 'DB_CONNECT_ERROR');
}

$raw = file_get_contents('php://input');
$req = json_decode($raw ?: '{}', true);
if (!is_array($req)) respond(false, 'Payload JSON tidak valid.');

$action = (string)($req['action'] ?? '');
$token = $req['token'] ?? null;
$payload = is_array($req['payload'] ?? null) ? $req['payload'] : [];

if ($action === 'ping') {
    respond(true, ['status' => 'mysql ok', 'version' => '2.0.0-beta.2']);
}

if ($action === 'login') {
    $email = strtolower(trim((string)($payload['email'] ?? '')));
    $password = (string)($payload['password'] ?? '');
    if ($email === '' || $password === '') respond(false, 'Email dan password wajib diisi.');

    $stmt = $pdo->prepare('SELECT * FROM users WHERE LOWER(email) = ? LIMIT 1');
    $stmt->execute([$email]);
    $u = $stmt->fetch();
    if (!$u) respond(false, 'Email atau password salah.');

    $hash = hash('sha256', ($u['salt'] ?? '') . ':' . $password);
    if (!hash_equals((string)$u['password_hash'], $hash)) {
        respond(false, 'Email atau password salah.');
    }
    if (strtolower((string)$u['status']) !== 'active') {
        respond(false, 'Akun sedang dibekukan.', 'ACCOUNT_FROZEN');
    }

    $tok = sign_token((string)$u['id'], (string)$u['email'], (string)$cfg['hmac_secret']);
    unset($u['password_hash'], $u['salt']);
    respond(true, ['token' => $tok, 'user' => $u]);
}

$auth = verify_token(is_string($token) ? $token : null, (string)$cfg['hmac_secret']);
if (!$auth) {
    respond(false, 'Sesi berakhir atau tidak valid.', 'UNAUTHORIZED');
}
$userId = $auth['userId'];

$stmtU = $pdo->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
$stmtU->execute([$userId]);
$user = $stmtU->fetch();
if (!$user) respond(false, 'Akun tidak ditemukan.', 'UNAUTHORIZED');

$tier = in_array($user['tier'] ?? '', ['small', 'medium', 'extra'], true) ? $user['tier'] : 'small';
$tierRank = ['small' => 1, 'medium' => 2, 'extra' => 3][$tier];
$maxWallets = ['small' => 3, 'medium' => 5, 'extra' => 10][$tier];

function normalize_col_value(string $col, $val) {
    $numCols = ['initial_balance', 'amount', 'limit_amount', 'target_amount', 'current_amount', 'paid_amount', 'qty', 'buy_price'];
    if (in_array($col, $numCols, true)) {
        return ($val === '' || $val === null || !is_numeric($val)) ? 0 : (float)$val;
    }
    return $val === null ? '' : (string)$val;
}

function compute_lifecycle(array $u): array {
    $expRaw = trim((string)($u['expires_at'] ?? ''));
    if ($expRaw === '') {
        return ['is_expired' => false, 'days_remaining' => 999, 'days_past_expiry' => 0, 'lifecycle_stage' => 'active'];
    }
    $expTs = strtotime($expRaw);
    if ($expTs === false) {
        return ['is_expired' => false, 'days_remaining' => 999, 'days_past_expiry' => 0, 'lifecycle_stage' => 'active'];
    }
    $diffDays = (int)floor(($expTs - time()) / 86400);
    if ($diffDays >= 0) {
        return ['is_expired' => false, 'days_remaining' => $diffDays, 'days_past_expiry' => 0, 'lifecycle_stage' => 'active'];
    }
    $past = abs($diffDays);
    return [
        'is_expired' => true,
        'days_remaining' => 0,
        'days_past_expiry' => $past,
        'lifecycle_stage' => $past > 14 ? 'purged' : ($past > 3 ? 'frozen' : 'grace'),
    ];
}

if ($action === 'getAll') {
    $modules = ['wallets', 'transactions', 'budgets', 'goals', 'documents', 'assets'];
    $res = [];
    foreach ($modules as $mod) {
        if ($tier === 'small' && in_array($mod, ['budgets', 'goals', 'documents', 'assets'], true)) {
            $res[$mod] = [];
            continue;
        }
        if ($mod === 'assets' && $tierRank < 3) {
            $res[$mod] = [];
            continue;
        }
        $st = $pdo->prepare("SELECT * FROM `$mod` WHERE user_id = ?");
        $st->execute([$userId]);
        $res[$mod] = $st->fetchAll();
    }
    unset($user['password_hash'], $user['salt']);
    $lc = compute_lifecycle($user);
    $res['user'] = array_merge($user, ['tier' => $tier], $lc);
    $res['plan'] = array_merge(['tier' => $tier, 'max_wallets' => $maxWallets, 'expires_at' => $user['expires_at'] ?? ''], $lc);

    $res['subscriptions'] = [];
    $res['subscription_payments'] = [];
    $res['subscription_invites'] = [];
    $res['notifications'] = [];
    if ($tierRank >= 2) {
        $allSubs = $pdo->query('SELECT * FROM subscriptions')->fetchAll();
        $mySubs = array_values(array_filter($allSubs, static function ($s) use ($userId) {
            if (($s['owner_user_id'] ?? '') === $userId) return true;
            $members = json_decode((string)($s['member_ids'] ?? '[]'), true);
            return is_array($members) && in_array($userId, $members, true);
        }));
        $res['subscriptions'] = $mySubs;
        $subIds = array_column($mySubs, 'id');
        if ($subIds) {
            $ph = implode(',', array_fill(0, count($subIds), '?'));
            $stPay = $pdo->prepare("SELECT * FROM subscription_payments WHERE subscription_id IN ($ph) ORDER BY paid_at DESC");
            $stPay->execute($subIds);
            $res['subscription_payments'] = $stPay->fetchAll();
        }
        $ownedIds = array_column(array_filter($mySubs, static fn($s) => ($s['owner_user_id'] ?? '') === $userId), 'id');
        if ($ownedIds) {
            $ph2 = implode(',', array_fill(0, count($ownedIds), '?'));
            $stInv = $pdo->prepare("SELECT * FROM subscription_invites WHERE subscription_id IN ($ph2) AND LOWER(status) = 'unused'");
            $stInv->execute($ownedIds);
            $res['subscription_invites'] = $stInv->fetchAll();
        }
        $stNotif = $pdo->prepare("SELECT * FROM notifications WHERE user_id = ? AND `read` <> 'true' ORDER BY created_at DESC");
        $stNotif->execute([$userId]);
        $res['notifications'] = $stNotif->fetchAll();
    }

    $res['shared_goals'] = [];
    $res['shared_goal_deposits'] = [];
    $res['shared_goal_invites'] = [];
    if ($tierRank >= 3) {
        $allSg = $pdo->query('SELECT * FROM shared_goals')->fetchAll();
        $mySg = array_values(array_filter($allSg, static function ($s) use ($userId) {
            if (($s['owner_user_id'] ?? '') === $userId) return true;
            $members = json_decode((string)($s['member_ids'] ?? '[]'), true);
            return is_array($members) && in_array($userId, $members, true);
        }));
        $res['shared_goals'] = $mySg;
        $sgIds = array_column($mySg, 'id');
        if ($sgIds) {
            $ph = implode(',', array_fill(0, count($sgIds), '?'));
            $stDep = $pdo->prepare("SELECT * FROM shared_goal_deposits WHERE subscription_id IN ($ph) ORDER BY paid_at DESC");
            $stDep->execute($sgIds);
            $res['shared_goal_deposits'] = $stDep->fetchAll();
        }
        $ownedSgIds = array_column(array_filter($mySg, static fn($s) => ($s['owner_user_id'] ?? '') === $userId), 'id');
        if ($ownedSgIds) {
            $ph2 = implode(',', array_fill(0, count($ownedSgIds), '?'));
            $stInv2 = $pdo->prepare("SELECT * FROM shared_goal_invites WHERE subscription_id IN ($ph2) AND LOWER(status) = 'unused'");
            $stInv2->execute($ownedSgIds);
            $res['shared_goal_invites'] = $stInv2->fetchAll();
        }
    }

    $stSup = $pdo->prepare("SELECT COUNT(*) AS cnt FROM support_messages WHERE user_id = ? AND sender = 'admin' AND read_by_user <> 'true'");
    $stSup->execute([$userId]);
    $res['unread_support_count'] = (int)($stSup->fetch()['cnt'] ?? 0);
    respond(true, $res);
}

if ($action === 'upsertItem') {
    $mod = (string)($payload['module'] ?? '');
    $allowedMods = ['wallets', 'transactions', 'budgets', 'goals', 'documents', 'assets'];
    if (!in_array($mod, $allowedMods, true)) respond(false, 'Module tidak valid.');
    $item = is_array($payload['item'] ?? null) ? $payload['item'] : [];
    $now = gmdate('c');
    $id = trim((string)($item['id'] ?? ''));

    $colsStmt = $pdo->query("SHOW COLUMNS FROM `$mod`");
    $cols = array_map(static fn($r) => $r['Field'], $colsStmt->fetchAll());

    if ($id !== '') {
        $chk = $pdo->prepare("SELECT id FROM `$mod` WHERE id = ? AND user_id = ? LIMIT 1");
        $chk->execute([$id, $userId]);
        if ($chk->fetch()) {
            $item['user_id'] = $userId;
            $item['updated_at'] = $now;
            $sets = [];
            $vals = [];
            foreach ($cols as $c) {
                if ($c === 'id' || !array_key_exists($c, $item)) continue;
                $sets[] = "`$c` = ?";
                $vals[] = normalize_col_value($c, $item[$c]);
            }
            if ($sets) {
                $vals[] = $id;
                $vals[] = $userId;
                $pdo->prepare("UPDATE `$mod` SET " . implode(', ', $sets) . " WHERE id = ? AND user_id = ?")->execute($vals);
            }
            $stRow = $pdo->prepare("SELECT * FROM `$mod` WHERE id = ? AND user_id = ? LIMIT 1");
            $stRow->execute([$id, $userId]);
            respond(true, ['item' => $stRow->fetch()]);
        }
    }

    if ($mod === 'wallets') {
        $cnt = $pdo->prepare('SELECT COUNT(*) AS c FROM wallets WHERE user_id = ?');
        $cnt->execute([$userId]);
        if ((int)$cnt->fetch()['c'] >= $maxWallets) {
            respond(false, "Batas maksimal dompet untuk paket " . strtoupper($tier) . " ($maxWallets dompet) telah tercapai.");
        }
    }

    $newId = $id !== '' ? $id : (substr($mod, 0, 3) . '_' . bin2hex(random_bytes(4)));
    $item['id'] = $newId;
    $item['user_id'] = $userId;
    if (in_array('created_at', $cols, true) && empty($item['created_at'])) $item['created_at'] = $now;
    if (in_array('updated_at', $cols, true)) $item['updated_at'] = $now;

    $insertCols = [];
    $insertVals = [];
    foreach ($cols as $c) {
        if (!array_key_exists($c, $item)) continue;
        $insertCols[] = "`$c`";
        $insertVals[] = normalize_col_value($c, $item[$c]);
    }
    $marks = implode(', ', array_fill(0, count($insertCols), '?'));
    $pdo->prepare("INSERT INTO `$mod` (" . implode(', ', $insertCols) . ") VALUES ($marks)")->execute($insertVals);
    $stRow = $pdo->prepare("SELECT * FROM `$mod` WHERE id = ? AND user_id = ? LIMIT 1");
    $stRow->execute([$newId, $userId]);
    respond(true, ['item' => $stRow->fetch()]);
}

if ($action === 'deleteItem') {
    $mod = (string)($payload['module'] ?? '');
    $id = (string)($payload['id'] ?? '');
    if (!in_array($mod, ['wallets', 'transactions', 'budgets', 'goals', 'documents', 'assets'], true)) {
        respond(false, 'Module tidak valid.');
    }
    $stmt = $pdo->prepare("DELETE FROM `$mod` WHERE id = ? AND user_id = ?");
    $stmt->execute([$id, $userId]);
    respond(true, ['deleted' => $id]);
}

if ($action === 'updateProfile') {
    $now = gmdate('c');
    $fields = ['name', 'business_name', 'currency', 'drive_folder_id'];
    $sets = ['updated_at = ?'];
    $vals = [$now];
    foreach ($fields as $f) {
        if (array_key_exists($f, $payload)) {
            $sets[] = "`$f` = ?";
            $vals[] = trim((string)$payload[$f]);
        }
    }
    $vals[] = $userId;
    $pdo->prepare('UPDATE users SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($vals);
    $stU = $pdo->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
    $stU->execute([$userId]);
    $u = $stU->fetch();
    unset($u['password_hash'], $u['salt']);
    respond(true, ['user' => $u]);
}

respond(false, 'Aksi diteruskan ke GAS.', 'FORWARD_TO_GAS');
