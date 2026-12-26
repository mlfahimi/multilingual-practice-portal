<?php
declare(strict_types=1);

const NOTIFICATION_MAX_ATTEMPTS = 5;
const NOTIFICATION_FIRST_RETRY_SECONDS = 120;
const NOTIFICATION_LEASE_SECONDS = 300;

function practiceNotificationAddress(): string {
    $path = dirname(__DIR__) . '/termine-test-private/notification-settings.php';
    return is_file($path) ? require $path : '';
}

function enqueueCaseNotification(PDO $db, int $messageId): void {
    query($db, 'INSERT INTO portal_notifications (message_id,next_attempt_at) VALUES (?,?)', [$messageId, time()]);
}

function deliverCaseNotification(PDO $db, int $id, array $config): void {
    $now = time();
    // Lease a row so a web request and the scheduled retry cannot send it at the same time.
    $claimed = query($db, 'UPDATE portal_notifications
        SET attempts=attempts+1,next_attempt_at=?
        WHERE message_id=? AND finished_at IS NULL AND next_attempt_at<=? AND attempts<?',
        [$now + NOTIFICATION_LEASE_SECONDS, $id, $now, NOTIFICATION_MAX_ATTEMPTS])->rowCount();
    if (!$claimed) return;

    $result = null;
    $row = query($db, 'SELECT q.attempts,m.author_role,a.email AS patient_email
        FROM portal_notifications q JOIN case_messages m ON m.id=q.message_id
        JOIN appointment_cases c ON c.reference=m.case_id JOIN accounts a ON a.id=c.account_id
        WHERE q.message_id=?', [$id])->fetch();
    if (!$row) return;
    $attempt = (int)$row['attempts'];

    try {
        $recipient = $row['author_role'] === 'staff' ? $row['patient_email'] : practiceNotificationAddress();
        if (!filter_var($recipient, FILTER_VALIDATE_EMAIL) || preg_match('/\.(test|example|invalid|localhost)$/Di', $recipient)) {
            $result = 'skipped';
        } else {
            // The email intentionally has no text, attachments, filenames, patient or appointment data.
            $number = hash_hmac('sha256', 'notification/' . $id, $config['signingKey']);
            sendPortalMail(
                $recipient,
                'Neue Nachricht im Terminportal',
                "Im geschützten Terminportal gibt es eine neue Nachricht.\n\n"
                    . 'Bitte melden Sie sich an, um sie zu lesen: https://' . STAGE_HOST . "/de/termine/\n",
                '<' . $number . '@' . STAGE_HOST . '>'
            );
            $result = 'sent';
        }
    } catch (Throwable $error) {
        if ($attempt >= NOTIFICATION_MAX_ATTEMPTS) {
            $result = 'failed';
        } else {
            $base = NOTIFICATION_FIRST_RETRY_SECONDS * (2 ** ($attempt - 1));
            $delay = $base + random_int(0, intdiv($base, 4));
            $rescheduled = query($db, 'UPDATE portal_notifications SET next_attempt_at=?
                WHERE message_id=? AND attempts=? AND finished_at IS NULL', [time() + $delay, $id, $attempt])->rowCount();
            if ($rescheduled) portalLog('notification.retry', [
                'notification' => $id, 'attempt' => $attempt, 'delay_seconds' => $delay,
            ], $db);
        }
    }

    if ($result !== null) {
        $finished = query($db, 'UPDATE portal_notifications SET finished_at=?,result=?
            WHERE message_id=? AND attempts=? AND finished_at IS NULL', [time(), $result, $id, $attempt])->rowCount();
        if ($finished) portalLog('notification.' . $result, ['notification' => $id, 'attempt' => $attempt], $db);
    }
}

function deliverPendingCaseNotifications(PDO $db, array $config, int $limit = 8): void {
    // Resolve a final attempt interrupted permanently, keeping the message itself intact.
    $expired = query($db, "UPDATE portal_notifications SET finished_at=?,result='failed'
        WHERE finished_at IS NULL AND next_attempt_at<=? AND attempts>=?",
        [time(), time(), NOTIFICATION_MAX_ATTEMPTS])->rowCount();
    if ($expired) portalLog('notification.lease_expired', ['count' => $expired], $db);
    $rows = query($db, 'SELECT message_id FROM portal_notifications
        WHERE finished_at IS NULL AND next_attempt_at<=? ORDER BY next_attempt_at,message_id LIMIT 8',
        [time()])->fetchAll();
    foreach (array_slice($rows, 0, $limit) as $row) {
        deliverCaseNotification($db, (int)$row['message_id'], $config);
    }
}
