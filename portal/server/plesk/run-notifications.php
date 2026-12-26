<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') exit(1);
define('APPOINTMENT_LIBRARY_ONLY', true);
require dirname(__DIR__) . '/termine-test/appointments.php';

try {
    $config = stageConfig();
    $db = appointmentDatabase($config);
    deliverPendingCaseNotifications($db, $config);
    portalLog('notification.worker_completed', [], $db);
} catch (Throwable $error) {
    portalLog('notification.worker_error', ['type' => get_class($error)], $db ?? null);
    fwrite(STDERR, 'Appointment notification worker could not complete its run.' . PHP_EOL);
    exit(1);
}
