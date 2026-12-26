<?php
declare(strict_types=1);

const CASE_TOPICS = ['prevention', 'urinary', 'diagnostics', 'andrology', 'followup', 'other'];
const FILE_LIMIT = 2 * 1024 * 1024;
const CASE_FILES_LIMIT = 10;
const CASE_MESSAGES_LIMIT = 200;
const CASE_PAGE_SIZE = 30;

function workspaceText(mixed $value, int $maxLength): string {
    if (!is_string($value) || !preg_match('/\A[^\x00-\x08\x0B\x0C\x0E-\x1F\x7F]*\z/u', $value)
        || preg_match_all('/./us', $value) > $maxLength) {
        throw new AppointmentError(400, 'INVALID_REQUEST');
    }
    return trim($value);
}

function caseKey(array $config): string {
    return hash_hkdf('sha256', $config['signingKey'], 32, 'urologie-stage-case-data-v1');
}

function sealCaseData(string $data, string $context, array $config): string {
    $nonce = random_bytes(12);
    $sealed = openssl_encrypt($data, 'aes-256-gcm', caseKey($config), OPENSSL_RAW_DATA, $nonce, $tag, $context, 16);
    if ($sealed === false) throw new RuntimeException('Case encryption failed');
    return $nonce . $tag . $sealed;
}

function openCaseData(string $data, string $context, array $config): string {
    $plain = openssl_decrypt(substr($data, 28), 'aes-256-gcm', caseKey($config), OPENSSL_RAW_DATA,
        substr($data, 0, 12), substr($data, 12, 16), $context);
    if ($plain === false) throw new RuntimeException('Case decryption failed');
    return $plain;
}

function caseReference(mixed $id): string {
    if (!is_string($id) || !preg_match('/^[a-f0-9]{32}$/D', $id)) throw new AppointmentError(400, 'INVALID_REQUEST');
    return $id;
}

function ownedCase(PDO $db, string $id, array $user, bool $lock = false): array {
    $staff = $user['role'] === 'staff';
    $item = query($db, 'SELECT c.reference AS id,c.day AS date,c.minute,c.topic,c.note,c.cancelled_at,
            a.first_name AS firstName,a.last_name AS lastName,a.birth_date AS birthDate,a.email
        FROM appointment_cases c JOIN accounts a ON a.id=c.account_id
        WHERE c.reference=? AND (c.account_id=? OR ?=1)' . ($lock ? ' FOR UPDATE' : ''),
        [$id, $user['id'], (int)$staff])->fetch();
    if (!$item) throw new AppointmentError(404, 'BOOKING_NOT_FOUND');
    return $item;
}

function workspaceList(PDO $db, array $fields, array $user): never {
    $page = $fields['page'] ?? 0;
    if (!is_int($page) || $page < 0 || $page > 10000) throw new AppointmentError(400, 'INVALID_REQUEST');
    $statement = $db->prepare('SELECT c.reference AS id,c.day AS date,c.minute,c.topic,c.cancelled_at IS NOT NULL AS cancelled,
            a.first_name AS firstName,a.last_name AS lastName
        FROM appointment_cases c JOIN accounts a ON a.id=c.account_id
        WHERE c.account_id=? OR ?=1
        ORDER BY c.day DESC,c.minute DESC,c.reference DESC LIMIT ? OFFSET ?');
    $statement->bindValue(1, (int)$user['id'], PDO::PARAM_INT);
    $statement->bindValue(2, (int)($user['role'] === 'staff'), PDO::PARAM_INT);
    $statement->bindValue(3, CASE_PAGE_SIZE + 1, PDO::PARAM_INT);
    $statement->bindValue(4, $page * CASE_PAGE_SIZE, PDO::PARAM_INT);
    $statement->execute();
    $items = $statement->fetchAll();
    $hasMore = count($items) > CASE_PAGE_SIZE;
    if ($hasMore) array_pop($items);
    respond(200, ['cases' => $items, 'hasMore' => $hasMore]);
}

function workspaceDetail(PDO $db, string $id, array $user, array $config): never {
    $case = ownedCase($db, $id, $user);
    $case['note'] = $case['note'] === null ? '' : openCaseData($case['note'], $id . '/note', $config);
    $case['cancelled'] = $case['cancelled_at'] !== null;
    unset($case['cancelled_at']);
    if ($user['role'] !== 'staff') unset($case['email'], $case['birthDate']);
    $messages = query($db, 'SELECT id,author_role AS role,body,created_at AS createdAt,file_id AS fileId,file_name AS fileName
        FROM case_messages WHERE case_id=? ORDER BY id', [$id])->fetchAll();
    foreach ($messages as &$message) {
        if ($message['body'] !== null) $message['body'] = openCaseData($message['body'], $id . '/message', $config);
    }
    respond(200, ['case' => $case, 'messages' => $messages]);
}

function storeCaseMessage(PDO $db, string $id, string $body, ?array $file, array $user, array $config): never {
    $key = $_SERVER['HTTP_IDEMPOTENCY_KEY'] ?? null;
    if ($key !== null && !preg_match('/^[a-f0-9]{32}$/D', $key)) throw new AppointmentError(400, 'INVALID_REQUEST');
    $fingerprint = $key === null ? null : hash_hmac('sha256', serialize([$user['id'], $body, $file]), $config['signingKey']);
    $db->beginTransaction();
    try {
        ownedCase($db, $id, $user, true);
        if ($key !== null) {
            $existing = query($db, 'SELECT request_fingerprint FROM case_messages
                WHERE case_id=? AND author_role=? AND request_key=?', [$id, $user['role'], $key])->fetchColumn();
            if ($existing !== false) {
                if (!hash_equals($existing, $fingerprint)) throw new AppointmentError(409, 'IDEMPOTENCY_CONFLICT');
                $db->commit();
                respond(201, ['sent' => true]);
            }
        }
        $limits = query($db, 'SELECT COUNT(*) AS messages,COUNT(file_id) AS files FROM case_messages WHERE case_id=?',
            [$id])->fetch();
        if ((int)$limits['messages'] >= CASE_MESSAGES_LIMIT || ($file && (int)$limits['files'] >= CASE_FILES_LIMIT)) {
            throw new AppointmentError(409, 'CASE_LIMIT');
        }
        $fileId = $file ? bin2hex(random_bytes(16)) : null;
        $sealed = $body === '' ? null : sealCaseData($body, $id . '/message', $config);
        $data = $file ? sealCaseData($file['data'], $id . '/file/' . $fileId, $config) : null;
        $statement = $db->prepare('INSERT INTO case_messages
            (case_id,author_role,body,created_at,file_id,file_name,file_type,file_data,request_key,request_fingerprint)
            VALUES (?,?,?,?,?,?,?,?,?,?)');
        $statement->bindValue(1, $id);
        $statement->bindValue(2, $user['role']);
        $statement->bindValue(3, $sealed, $sealed === null ? PDO::PARAM_NULL : PDO::PARAM_LOB);
        $statement->bindValue(4, time(), PDO::PARAM_INT);
        $statement->bindValue(5, $fileId, $fileId === null ? PDO::PARAM_NULL : PDO::PARAM_STR);
        $statement->bindValue(6, $file['name'] ?? null, $file ? PDO::PARAM_STR : PDO::PARAM_NULL);
        $statement->bindValue(7, $file['type'] ?? null, $file ? PDO::PARAM_STR : PDO::PARAM_NULL);
        $statement->bindValue(8, $data, $file ? PDO::PARAM_LOB : PDO::PARAM_NULL);
        $statement->bindValue(9, $key, $key === null ? PDO::PARAM_NULL : PDO::PARAM_STR);
        $statement->bindValue(10, $fingerprint, $fingerprint === null ? PDO::PARAM_NULL : PDO::PARAM_STR);
        $statement->execute();
        $messageId = (int)$db->lastInsertId();
        enqueueCaseNotification($db, $messageId);
        $db->commit();
    } catch (Throwable $error) {
        if ($db->inTransaction()) $db->rollBack();
        throw $error;
    }
    if (empty($config['notificationWorkerScheduled'])) {
        try {
            deliverCaseNotification($db, $messageId, $config);
        } catch (Throwable $error) {
            portalLog('notification.deferred', ['notification' => $messageId, 'type' => get_class($error)], $db);
        }
    }
    respond(201, ['sent' => true]);
}

function workspaceUpload(PDO $db, array $user, array $config): never {
    if ($user['role'] !== 'staff') throw new AppointmentError(403, 'FORBIDDEN');
    $upload = $_FILES['file'] ?? [];
    if (!is_string($upload['tmp_name'] ?? null) || ($upload['error'] ?? null) !== UPLOAD_ERR_OK
        || $upload['size'] < 1 || $upload['size'] > FILE_LIMIT || !is_uploaded_file($upload['tmp_name'])) {
        throw new AppointmentError(400, 'INVALID_FILE');
    }
    $id = caseReference($_POST['id'] ?? null);
    ownedCase($db, $id, $user);
    $types = ['application/pdf' => 'pdf', 'image/jpeg' => 'jpg', 'image/png' => 'png'];
    $type = (new finfo(FILEINFO_MIME_TYPE))->file($upload['tmp_name']);
    if (!isset($types[$type])) throw new AppointmentError(400, 'INVALID_FILE');

    $name = preg_replace('/[^\p{L}\p{N} _-]/u', '_', pathinfo($upload['name'], PATHINFO_FILENAME)) ?: 'Dokument';
    preg_match('/^.{1,95}/us', $name, $part);
    $file = ['name' => $part[0] . '.' . $types[$type], 'type' => $type, 'data' => file_get_contents($upload['tmp_name'])];
    if (!is_string($file['data'])) throw new AppointmentError(400, 'INVALID_FILE');
    storeCaseMessage($db, $id, workspaceText($_POST['body'] ?? '', 3000), $file, $user, $config);
}

function workspaceFile(PDO $db, string $id, array $user, array $config): never {
    $file = query($db, 'SELECT m.case_id,m.file_name,m.file_type,m.file_data FROM case_messages m
        JOIN appointment_cases c ON c.reference=m.case_id WHERE m.file_id=? AND (c.account_id=? OR ?=1)',
        [$id, $user['id'], (int)($user['role'] === 'staff')])->fetch();
    if (!$file) throw new AppointmentError(404, 'BOOKING_NOT_FOUND');
    $data = openCaseData($file['file_data'], $file['case_id'] . '/file/' . $id, $config);
    header('Content-Type: ' . $file['file_type']);
    header("Content-Disposition: attachment; filename*=UTF-8''" . rawurlencode($file['file_name']));
    header("Content-Security-Policy: sandbox; default-src 'none'");
    header('Content-Length: ' . strlen($data));
    echo $data;
    exit;
}

function handleWorkspace(PDO $db, string $method, string $route, array $user, array $config): never {
    if ($method === 'POST' && $route === 'cases/list') workspaceList($db, readBody(), $user);
    if ($method === 'POST' && $route === 'cases/message') {
        $fields = readBody();
        $body = workspaceText($fields['body'] ?? '', 3000);
        if ($body === '') throw new AppointmentError(400, 'INVALID_REQUEST');
        storeCaseMessage($db, caseReference($fields['id'] ?? null), $body, null, $user, $config);
    }
    if ($method === 'POST' && $route === 'cases/upload') workspaceUpload($db, $user, $config);
    if ($method === 'GET' && preg_match('#^cases/file/([a-f0-9]{32})$#D', $route, $parts)) {
        workspaceFile($db, $parts[1], $user, $config);
    }
    if ($method === 'GET' && preg_match('#^cases/([a-f0-9]{32})$#D', $route, $parts)) {
        workspaceDetail($db, $parts[1], $user, $config);
    }
    throw new AppointmentError(404, 'INVALID_REQUEST');
}
