<?php
declare(strict_types=1);

require __DIR__ . '/common.php';
require __DIR__ . '/verification-mail.php';
require __DIR__ . '/notification-mail.php';
require __DIR__ . '/account-security.php';
require __DIR__ . '/case-workspace.php';

const AUTH_WINDOW = 900;
const SESSION_SECONDS = 28800;
const CODE_SECONDS = 1200;
const HOURS = [[], [[540, 720], [840, 960]], [[540, 720], [840, 960]], [[540, 720]],
    [[540, 720], [840, 960]], [[540, 720]], []];

final class AppointmentError extends RuntimeException {
    public function __construct(public readonly int $status, string $code) {
        parent::__construct($code);
    }
}

function respond(int $status, array $data): never {
    http_response_code($status);
    echo json_encode($data, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    exit;
}

function query(PDO $db, string $sql, array $params = []): PDOStatement {
    $statement = $db->prepare($sql);
    $statement->execute($params);
    return $statement;
}

function isDuplicate(PDOException $error): bool {
    return ($error->errorInfo[1] ?? null) === 1062;
}

function readBody(): array {
    $type = strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0]));
    if ($type !== 'application/json') throw new AppointmentError(415, 'INVALID_REQUEST');
    $raw = file_get_contents('php://input', false, null, 0, 16385);
    if ($raw === false || strlen($raw) > 16384) throw new AppointmentError(413, 'INVALID_REQUEST');
    $value = json_decode($raw);
    if (!$value instanceof stdClass) throw new AppointmentError(400, 'INVALID_REQUEST');
    return (array)$value;
}

function emailInput(mixed $value): string {
    $email = is_string($value) ? strtolower(trim($value)) : '';
    if (strlen($email) > 254 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        throw new AppointmentError(400, 'INVALID_EMAIL');
    }
    return $email;
}

function passwordInput(mixed $value): string {
    if (!is_string($value) || !preg_match('/^.{12,128}$/usD', $value) || str_contains($value, "\0")) {
        throw new AppointmentError(400, 'PASSWORD_LENGTH');
    }
    // Domain-separated prehash avoids bcrypt's 72-byte input limit for Unicode passwords.
    return hash('sha256', "urologie-appointment-password\0" . $value);
}

function nameInput(mixed $value): string {
    $name = is_string($value) ? trim($value) : '';
    if (!preg_match('/^[^\p{Cc}]{1,80}$/uD', $name)) throw new AppointmentError(400, 'INVALID_NAME');
    return $name;
}

function validDate(mixed $date): bool {
    if (!is_string($date) || !preg_match('/^(\d{4})-(\d{2})-(\d{2})$/D', $date, $parts)) return false;
    return checkdate((int)$parts[2], (int)$parts[3], (int)$parts[1]);
}

function berlinNow(): DateTimeImmutable {
    return new DateTimeImmutable('now', new DateTimeZone('Europe/Berlin'));
}

function minutes(DateTimeImmutable $time): int {
    return (int)$time->format('G') * 60 + (int)$time->format('i');
}

function scheduledDays(DateTimeImmutable $now): array {
    $days = [];
    for ($i = 0, $day = $now; $i < 14; $i++, $day = $day->modify('+1 day')) {
        $slots = [];
        foreach (HOURS[(int)$day->format('w')] as [$start, $end]) {
            for ($minute = $start; $minute + 30 <= $end; $minute += 30) {
                if ($i > 0 || $minute > minutes($now)) $slots[] = $minute;
            }
        }
        if ($slots) $days[] = ['date' => $day->format('Y-m-d'), 'slots' => $slots];
    }
    return $days;
}

function selectedSlot(array $fields, DateTimeImmutable $now): array {
    $date = $fields['date'] ?? null;
    $minute = $fields['minute'] ?? null;
    if (!validDate($date) || !is_int($minute)) throw new AppointmentError(400, 'INVALID_REQUEST');
    foreach (scheduledDays($now) as $day) {
        if ($day['date'] === $date && in_array($minute, $day['slots'], true)) return [$date, $minute];
    }
    throw new AppointmentError(409, 'SLOT_UNAVAILABLE');
}

function rateLimit(PDO $db, string $key, int $limit, string $signingKey): void {
    $window = intdiv(time(), AUTH_WINDOW) * AUTH_WINDOW;
    $bucket = hash_hmac('sha256', $window . '/' . $key, $signingKey);
    query($db, 'DELETE FROM auth_attempts WHERE window_start < ?', [$window - AUTH_WINDOW]);
    query($db, 'INSERT INTO auth_attempts (bucket,window_start,hits) VALUES (?,?,1)
        ON DUPLICATE KEY UPDATE hits = hits + 1', [$bucket, $window]);
    if ((int)query($db, 'SELECT hits FROM auth_attempts WHERE bucket = ?', [$bucket])->fetchColumn() > $limit) {
        throw new AppointmentError(429, 'TRY_LATER');
    }
}

function sendVerification(PDO $db, int $accountId, string $email, string $language, string $signingKey): void {
    if (preg_match('/\.(test|example|invalid|localhost)$/D', $email)) {
        throw new AppointmentError(400, 'INVALID_EMAIL');
    }
    // Serialize reissues for this account. Keep the previous code if sending fails.
    $db->beginTransaction();
    try {
        $account = query($db, 'SELECT verified_at,verification_expires FROM accounts WHERE id=? FOR UPDATE',
            [$accountId])->fetch();
        if ($account && $account['verified_at'] === null && (int)$account['verification_expires'] <= time() + CODE_SECONDS - 60) {
            $code = bin2hex(random_bytes(10));
            query($db, 'UPDATE accounts SET verification_digest=?,verification_expires=? WHERE id=?',
                [hash_hmac('sha256', $email . '/' . $code, $signingKey), time() + CODE_SECONDS, $accountId]);
            sendVerificationCode($email, $code, $language);
        }
        $db->commit();
    } catch (Throwable $error) {
        if ($db->inTransaction()) $db->rollBack();
        throw $error;
    }
}

function auth(PDO $db, string $route, array $fields, array $config, DateTimeImmutable $now): never {
    $email = emailInput($fields['email'] ?? null);
    $language = is_string($fields['language'] ?? null) ? $fields['language'] : 'de';
    rateLimit($db, 'ip/' . ($_SERVER['REMOTE_ADDR'] ?? ''), 60, $config['signingKey']);
    rateLimit($db, 'email/' . $email, 12, $config['signingKey']);
    if ($route === 'verify-email') {
        $code = $fields['code'] ?? null;
        if (!is_string($code) || !preg_match('/^[a-f0-9]{20}$/D', trim($code))) {
            throw new AppointmentError(400, 'INVALID_CODE');
        }
        $ended = query($db, 'UPDATE accounts SET verified_at=?,verification_digest=NULL,verification_expires=NULL
            WHERE email=? AND verified_at IS NULL AND verification_digest=? AND verification_expires>?',
            [time(), $email, hash_hmac('sha256', $email . '/' . trim($code), $config['signingKey']), time()])->rowCount();
        if (!$ended) throw new AppointmentError(400, 'INVALID_CODE');
        respond(200, ['verified' => true]);
    }

    $password = passwordInput($fields['password'] ?? null);
    if ($route === 'register') {
        $first = nameInput($fields['firstName'] ?? null);
        $last = nameInput($fields['lastName'] ?? null);
        $birth = $fields['birthDate'] ?? null;
        if (!validDate($birth) || $birth < '1900-01-01' || $birth > $now->format('Y-m-d')) {
            throw new AppointmentError(400, 'INVALID_BIRTH_DATE');
        }
        if (preg_match('/\.(test|example|invalid|localhost)$/D', $email)) throw new AppointmentError(400, 'INVALID_EMAIL');
        $hash = password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);
        try {
            query($db, 'INSERT INTO accounts (first_name,last_name,email,birth_date,password_hash) VALUES (?,?,?,?,?)',
                [$first, $last, $email, $birth, $hash]);
            $accountId = (int)$db->lastInsertId();
        } catch (PDOException $error) {
            if (!isDuplicate($error)) throw $error;
            $existing = query($db, 'SELECT id,verified_at,password_hash FROM accounts WHERE email=?', [$email])->fetch();
            $accountId = $existing && $existing['verified_at'] === null && password_verify($password, $existing['password_hash'])
                ? (int)$existing['id'] : null;
        }
        if ($accountId !== null) sendVerification($db, $accountId, $email, $language, $config['signingKey']);
        respond(202, ['verificationRequired' => true]);
    }

    enforceLogin($db, $email, $password, $config, $language);
}

function sessionDigest(): string {
    $token = $_COOKIE[SESSION_COOKIE] ?? '';
    return is_string($token) && preg_match('/^[a-f0-9]{64}$/D', $token) ? hash('sha256', $token) : '';
}

function viewer(array $account): array {
    return ['firstName' => $account['firstName'], 'role' => $account['role']];
}

function insertSlot(PDO $db, string $date, int $minute, ?int $accountId, ?string $reference): void {
    try {
        query($db, 'INSERT INTO slots (day,minute,account_id,reference) VALUES (?,?,?,?)',
            [$date, $minute, $accountId, $reference]);
    } catch (PDOException $error) {
        if (!isDuplicate($error)) throw $error;
        throw new AppointmentError(409, 'SLOT_UNAVAILABLE');
    }
}

function handle(PDO $db, string $method, string $route, array $config): never {
    $now = berlinNow();
    $today = $now->format('Y-m-d');
    $time = minutes($now);
    if ($method === 'POST' && in_array($route, ['register', 'login', 'verify-email'], true)) {
        auth($db, $route, readBody(), $config, $now);
    }
    if ($method === 'POST' && in_array($route, ['reset/request', 'reset/complete'], true)) {
        resetPassword($db, $route, readBody(), $config);
    }
    if ($method === 'POST' && $route === 'logout') {
        query($db, 'DELETE FROM sessions WHERE digest=?', [sessionDigest()]);
        secureCookie(SESSION_COOKIE, '', 1);
        respond(200, ['user' => null]);
    }

    $user = query($db, 'SELECT a.id,a.first_name AS firstName,a.role FROM sessions s
        JOIN accounts a ON a.id=s.account_id WHERE s.digest=? AND s.expires_at>? AND a.verified_at IS NOT NULL',
        [sessionDigest(), time()])->fetch();
    if ($method === 'GET' && $route === 'session') {
        if ($user && empty($config['notificationWorkerScheduled'])) {
            try {
                deliverPendingCaseNotifications($db, $config, 1);
            } catch (Throwable $error) {
                portalLog('notification.worker_error', ['type' => get_class($error)], $db);
            }
        }
        respond(200, ['user' => $user ? viewer($user) : null, 'emailDelivery' => 'smtp', 'caseWorkspace' => true]);
    }
    if (!$user) throw new AppointmentError(401, 'LOGIN_REQUIRED');
    $staff = $user['role'] === 'staff';
    if (str_starts_with($route, 'staff/') && !$staff) throw new AppointmentError(403, 'FORBIDDEN');

    if (str_starts_with($route, 'cases/')) handleWorkspace($db, $method, $route, $user, $config);

    switch ($method . ' ' . $route) {
        case 'GET availability':
            $taken = [];
            foreach (query($db, 'SELECT day,minute FROM slots WHERE day>=? AND day<?',
                [$today, $now->modify('+14 days')->format('Y-m-d')]) as $slot) {
                $taken[$slot['day']][(int)$slot['minute']] = true;
            }
            $days = [];
            foreach (scheduledDays($now) as $day) {
                $slots = array_values(array_filter($day['slots'], fn($minute) => !isset($taken[$day['date']][$minute])));
                if ($slots) $days[] = ['date' => $day['date'], 'slots' => $slots];
            }
            respond(200, ['days' => $days]);
        case 'GET bookings':
            $bookings = query($db, 'SELECT reference AS id,day AS date,minute FROM slots
                WHERE account_id=? AND (day>? OR (day=? AND minute>?)) ORDER BY day,minute',
                [$user['id'], $today, $today, $time - 30])->fetchAll();
            respond(200, ['bookings' => $bookings]);
        case 'POST bookings':
            if ($staff) throw new AppointmentError(403, 'FORBIDDEN');
            $fields = readBody();
            [$date, $minute] = selectedSlot($fields, $now);
            $topic = $fields['topic'] ?? 'other';
            if (!in_array($topic, CASE_TOPICS, true)) throw new AppointmentError(400, 'INVALID_REQUEST');
            $note = workspaceText($fields['note'] ?? '', 1500);
            $id = bin2hex(random_bytes(16));
            $data = $note === '' ? null : sealCaseData($note, $id . '/note', $config);
            $db->beginTransaction();
            try {
                insertSlot($db, $date, $minute, (int)$user['id'], $id);
                $statement = $db->prepare('INSERT INTO appointment_cases (reference,account_id,day,minute,topic,note)
                    VALUES (?,?,?,?,?,?)');
                $statement->bindValue(1, $id);
                $statement->bindValue(2, (int)$user['id'], PDO::PARAM_INT);
                $statement->bindValue(3, $date);
                $statement->bindValue(4, $minute, PDO::PARAM_INT);
                $statement->bindValue(5, $topic);
                $statement->bindValue(6, $data, $data === null ? PDO::PARAM_NULL : PDO::PARAM_LOB);
                $statement->execute();
                $db->commit();
            } catch (Throwable $error) {
                if ($db->inTransaction()) $db->rollBack();
                throw $error;
            }
            respond(201, ['booking' => ['id' => $id, 'date' => $date, 'minute' => $minute]]);
        case 'POST bookings/cancel':
            $id = readBody()['id'] ?? null;
            if (!is_string($id) || !preg_match('/^[a-f0-9]{32}$/D', $id)) throw new AppointmentError(400, 'INVALID_REQUEST');
            $db->beginTransaction();
            try {
                $removed = query($db, 'DELETE FROM slots WHERE reference=? AND (account_id=? OR ?=1)
                    AND (day>? OR (day=? AND minute>?))',
                    [$id, $user['id'], (int)$staff, $today, $today, $time])->rowCount();
                if (!$removed) throw new AppointmentError(404, 'BOOKING_NOT_FOUND');
                query($db, 'UPDATE appointment_cases SET cancelled_at=? WHERE reference=?', [time(), $id]);
                $db->commit();
            } catch (Throwable $error) {
                if ($db->inTransaction()) $db->rollBack();
                throw $error;
            }
            respond(200, ['cancelled' => true]);
        case 'GET staff/schedule':
            $bookings = [];
            $blocked = [];
            foreach (query($db, 'SELECT s.reference AS id,s.day AS date,s.minute,a.first_name AS firstName,
                a.last_name AS lastName FROM slots s LEFT JOIN accounts a ON a.id=s.account_id
                WHERE s.day>? OR (s.day=? AND s.minute>?) ORDER BY s.day,s.minute', [$today, $today, $time]) as $slot) {
                if ($slot['id'] === null) $blocked[] = ['date' => $slot['date'], 'minute' => (int)$slot['minute']];
                else $bookings[] = $slot;
            }
            respond(200, ['days' => scheduledDays($now), 'blocked' => $blocked, 'bookings' => $bookings]);
        case 'POST staff/slots':
            $fields = readBody();
            [$date, $minute] = selectedSlot($fields, $now);
            $blocked = $fields['blocked'] ?? null;
            if (!is_bool($blocked)) throw new AppointmentError(400, 'INVALID_REQUEST');
            if ($blocked) insertSlot($db, $date, $minute, null, null);
            else query($db, 'DELETE FROM slots WHERE day=? AND minute=? AND account_id IS NULL', [$date, $minute]);
            respond(200, ['blocked' => $blocked]);
        default:
            throw new AppointmentError(404, 'INVALID_REQUEST');
    }
}

function appointmentDatabase(array $config): PDO {
    $db = new PDO($config['dsn'], $config['dbUser'], $config['dbPassword'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
        PDO::ATTR_STRINGIFY_FETCHES => false,
        PDO::ATTR_TIMEOUT => 3,
    ]);
    $db->exec('SET SESSION innodb_lock_wait_timeout=3, SESSION lock_wait_timeout=3, SESSION max_statement_time=5');
    return $db;
}

if (defined('APPOINTMENT_LIBRARY_ONLY')) return;
stageHeaders();
requireHost();
header('Content-Type: application/json; charset=utf-8');
header('X-Request-ID: ' . portalRequestId());
try {
    $config = stageConfig();
    if (!hasInvite($config)) throw new AppointmentError(403, 'FORBIDDEN');
    $method = $_SERVER['REQUEST_METHOD'];
    if (($method === 'POST' || isset($_SERVER['HTTP_ORIGIN'])) && !sameOrigin()) {
        throw new AppointmentError(403, 'INVALID_REQUEST');
    }
    $route = $_GET['route'] ?? '';
    if (!is_string($route) || !preg_match('#^[a-z0-9-]+(?:/[a-z0-9-]+){0,2}$#D', $route)) {
        throw new AppointmentError(404, 'INVALID_REQUEST');
    }
    $db = appointmentDatabase($config);
    handle($db, $method, $route, $config);
} catch (AppointmentError $error) {
    if ($error->status >= 500) portalLog('api.error', ['status' => $error->status, 'code' => $error->getMessage()], $db ?? null);
    respond($error->status, ['error' => $error->getMessage()]);
} catch (Throwable $error) {
    $driverCode = $error instanceof PDOException ? (int)($error->errorInfo[1] ?? $error->getCode()) : 0;
    $temporary = in_array($driverCode, [1040, 1205, 1213, 1969, 2002, 2006, 2013], true);
    portalLog($temporary ? 'db.temporarily_unavailable' : 'api.exception', [
        'type' => get_class($error), 'database_code' => $driverCode,
    ], $db ?? null);
    if ($temporary) {
        header('Retry-After: 3');
        respond(503, ['error' => 'TEMPORARILY_UNAVAILABLE']);
    }
    respond(500, ['error' => 'SERVER_ERROR']);
}
