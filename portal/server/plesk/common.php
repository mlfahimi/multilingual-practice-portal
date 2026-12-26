<?php
declare(strict_types=1);

const STAGE_HOST = 'portal.example.test';
const STAGE_COOKIE = '__Host-us_stage';
const SESSION_COOKIE = '__Host-us_termin';
const STAFF_EMAIL = 'rezeption@praxis.test';

function portalRequestId(): string {
    static $id;
    return $id ??= bin2hex(random_bytes(8));
}

function portalLog(string $event, array $fields = [], ?PDO $db = null): void {
    $request = portalRequestId();
    if ($db !== null && !$db->inTransaction()) {
        try {
            query($db, 'SET STATEMENT max_statement_time=1 FOR INSERT INTO portal_events
                (logged_at,event_name,request_id,details) VALUES (?,?,?,?)',
                [time(), $event, $request, json_encode($fields, JSON_THROW_ON_ERROR)]);
            $id = (int)$db->lastInsertId();
            if ($id > 2048 && $id % 128 === 0) {
                query($db, 'SET STATEMENT max_statement_time=1 FOR DELETE FROM portal_events WHERE id<=?', [$id - 2048]);
            }
            return;
        } catch (Throwable $error) {
            error_log('Appointment portal log storage unavailable. Request ' . $request);
        }
    }
    error_log(json_encode(['time' => gmdate('c'), 'event' => $event, 'request' => $request] + $fields));
}

function stageConfig(): array {
    static $config;
    return $config ??= require dirname(__DIR__) . '/termine-test-private/config.php';
}

function stageHeaders(): void {
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: DENY');
    header('Referrer-Policy: no-referrer');
    header('X-Robots-Tag: noindex, nofollow');
}

function requireHost(): void {
    if (strtolower($_SERVER['HTTP_HOST'] ?? '') !== STAGE_HOST || strtolower($_SERVER['HTTPS'] ?? '') !== 'on') {
        http_response_code(403);
        exit;
    }
}

function sameOrigin(): bool {
    return ($_SERVER['HTTP_ORIGIN'] ?? '') === 'https://' . STAGE_HOST;
}

function secureCookie(string $name, string $value, int $expires): void {
    setcookie($name, $value, ['expires' => $expires, 'path' => '/', 'secure' => true, 'httponly' => true, 'samesite' => 'Strict']);
}

function hasInvite(array $config): bool {
    $value = $_COOKIE[STAGE_COOKIE] ?? '';
    if (!is_string($value) || !preg_match('/^(\d{10})\.([a-f0-9]{64})$/D', $value, $match) || (int)$match[1] < time()) return false;
    return hash_equals(hash_hmac('sha256', $match[1], $config['signingKey']), $match[2]);
}
