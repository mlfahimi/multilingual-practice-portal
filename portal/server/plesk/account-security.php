<?php
declare(strict_types=1);

const LOGIN_FAILURES = 4;
const LOGIN_DELAY = 900;

function loginBucket(string $email, array $config): string {
    return hash_hmac('sha256', 'login-circuit/' . $email, $config['signingKey']);
}

function enforceLogin(PDO $db, string $email, string $password, array $config, string $language): never {
    $bucket = loginBucket($email, $config);
    $now = time();
    query($db, 'DELETE FROM login_circuit WHERE expires_at<=?', [$now]);
    $db->beginTransaction();
    try {
        $account = query($db, 'SELECT id,first_name AS firstName,role,password_hash,verified_at
            FROM accounts WHERE email=? FOR UPDATE', [$email])->fetch();
        query($db, 'INSERT INTO login_circuit (bucket,failures,expires_at) VALUES (?,0,?)
            ON DUPLICATE KEY UPDATE bucket=VALUES(bucket)', [$bucket, $now + LOGIN_DELAY]);
        $guard = query($db, 'SELECT failures,expires_at FROM login_circuit WHERE bucket=?', [$bucket])->fetch();
        $active = $guard && (int)$guard['expires_at'] > $now;
        if ($active && (int)$guard['failures'] >= LOGIN_FAILURES) {
            header('Retry-After: ' . ((int)$guard['expires_at'] - $now));
            throw new AppointmentError(429, 'LOGIN_LOCKED');
        }

        $matches = password_verify($password, $account['password_hash'] ?? $config['dummyHash']);
        if (!$account || !$matches) {
            $failures = $active ? (int)$guard['failures'] + 1 : 1;
            $expires = $active && $failures < LOGIN_FAILURES ? (int)$guard['expires_at'] : $now + LOGIN_DELAY;
            query($db, 'UPDATE login_circuit SET failures=?,expires_at=? WHERE bucket=?',
                [$failures, $expires, $bucket]);
            $db->commit();
            if ($failures >= LOGIN_FAILURES) {
                header('Retry-After: ' . LOGIN_DELAY);
                throw new AppointmentError(429, 'LOGIN_LOCKED');
            }
            throw new AppointmentError(401, 'INVALID_LOGIN');
        }

        query($db, 'DELETE FROM login_circuit WHERE bucket=?', [loginBucket($email, $config)]);
        if ($account['verified_at'] === null) {
            $db->commit();
            sendVerification($db, (int)$account['id'], $email, $language, $config['signingKey']);
            respond(202, ['verificationRequired' => true]);
        }

        $token = bin2hex(random_bytes(32));
        $expires = $now + SESSION_SECONDS;
        query($db, 'DELETE FROM sessions WHERE expires_at<=? OR digest=?', [$now, sessionDigest()]);
        query($db, 'INSERT INTO sessions (digest,account_id,expires_at) VALUES (?,?,?)',
            [hash('sha256', $token), $account['id'], $expires]);
        $db->commit();
    } catch (Throwable $error) {
        if ($db->inTransaction()) $db->rollBack();
        throw $error;
    }
    secureCookie(SESSION_COOKIE, $token, $expires);
    respond(200, ['user' => viewer($account)]);
}

function resetPassword(PDO $db, string $route, array $fields, array $config): never {
    $email = emailInput($fields['email'] ?? null);
    $secret = $config['signingKey'];
    $ip = $_SERVER['REMOTE_ADDR'] ?? '';
    $request = $route === 'reset/request';
    $scope = $request ? 'reset-send/' : 'reset-use/';
    rateLimit($db, $scope . 'ip/' . $ip, $request ? 12 : 30, $secret);
    rateLimit($db, $scope . 'email/' . $email, $request ? 3 : 8, $secret);
    $now = time();
    $code = $fields['code'] ?? '';
    if (!$request && (!is_string($code) || !preg_match('/^[a-f0-9]{20}$/D', trim($code)))) {
        throw new AppointmentError(400, 'INVALID_CODE');
    }

    $db->beginTransaction();
    try {
        $account = query($db, "SELECT id FROM accounts
            WHERE email=? AND role='patient' AND verified_at IS NOT NULL FOR UPDATE", [$email])->fetch();
        $reset = $account ? query($db, 'SELECT digest,expires_at FROM password_resets WHERE account_id=?',
            [$account['id']])->fetch() : false;
        if ($request) {
            if ($account && (!$reset || (int)$reset['expires_at'] <= $now + CODE_SECONDS - 60)
                && !preg_match('/\.(test|example|invalid|localhost)$/D', $email)) {
                $code = bin2hex(random_bytes(10));
                $digest = hash_hmac('sha256', 'reset/' . $email . '/' . $code, $secret);
                query($db, 'INSERT INTO password_resets (account_id,digest,expires_at) VALUES (?,?,?)
                    ON DUPLICATE KEY UPDATE digest=VALUES(digest),expires_at=VALUES(expires_at)',
                    [$account['id'], $digest, $now + CODE_SECONDS]);
                sendResetCode($email, $code, is_string($fields['language'] ?? null) ? $fields['language'] : 'de');
            }
            $db->commit();
            respond(202, ['accepted' => true]);
        }

        $digest = hash_hmac('sha256', 'reset/' . $email . '/' . trim($code), $secret);
        if (!$reset || (int)$reset['expires_at'] <= $now || !hash_equals($reset['digest'], $digest)) {
            throw new AppointmentError(400, 'INVALID_CODE');
        }
        $password = passwordInput($fields['password'] ?? null);
        query($db, 'UPDATE accounts SET password_hash=? WHERE id=?',
            [password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]), $account['id']]);
        query($db, 'DELETE FROM password_resets WHERE account_id=?', [$account['id']]);
        query($db, 'DELETE FROM login_circuit WHERE bucket=?', [loginBucket($email, $config)]);
        query($db, 'DELETE FROM sessions WHERE account_id=?', [$account['id']]);
        $db->commit();
    } catch (Throwable $error) {
        if ($db->inTransaction()) $db->rollBack();
        if ($request && $error instanceof AppointmentError && $error->getMessage() === 'MAIL_UNAVAILABLE') {
            respond(202, ['accepted' => true]);
        }
        throw $error;
    }
    respond(200, ['reset' => true]);
}
