<?php
declare(strict_types=1);

use PHPMailer\PHPMailer\PHPMailer;

function sendVerificationCode(string $email, string $code, string $language): void {
    [$subject, $body] = match ($language) {
        'fa' => ['کد تأیید پورتال آزمایشی اورولوژی شورته',
            "کد تأیید ایمیل شما: $code\n\nاین کد یک‌بار مصرف است و ۲۰ دقیقه اعتبار دارد. اگر درخواست ثبت‌نام نداده‌اید، این پیام را نادیده بگیرید."],
        'en' => ['Urologie Musterstadt test portal verification code',
            "Your email verification code: $code\n\nIt works once and expires in 20 minutes. If you did not request it, you can ignore this message."],
        default => ['Bestätigungscode für das Testportal der Urologie Musterstadt',
            "Ihr Bestätigungscode: $code\n\nDer Code ist einmalig verwendbar und 20 Minuten gültig. Falls Sie ihn nicht angefordert haben, ignorieren Sie diese Nachricht."],
    };

    sendPortalMail($email, $subject, $body);
}

function sendResetCode(string $email, string $code, string $language): void {
    [$subject, $body] = match ($language) {
        'fa' => ['کد بازنشانی رمز پورتال اورولوژی شورته',
            "کد بازنشانی رمز: $code\n\nاین کد یک‌بار مصرف است و ۲۰ دقیقه اعتبار دارد. اگر این درخواست را نداده‌ای، پیام را نادیده بگیر."],
        'en' => ['Urologie Musterstadt portal password reset',
            "Your password reset code: $code\n\nIt works once and expires in 20 minutes. If you did not request it, ignore this message."],
        default => ['Passwort zurücksetzen – Urologie Musterstadt',
            "Ihr Code zum Zurücksetzen des Passworts: $code\n\nDer Code ist einmalig verwendbar und 20 Minuten gültig. Falls Sie ihn nicht angefordert haben, ignorieren Sie diese Nachricht."],
    };
    sendPortalMail($email, $subject, $body);
}

function sendPortalMail(string $email, string $subject, string $body, ?string $messageId = null): void {
    $private = dirname(__DIR__) . '/termine-test-private';
    $settings = $private . '/mail-settings.php';
    if (!is_file($settings)) throw new AppointmentError(503, 'MAIL_UNAVAILABLE');
    $smtp = require $settings;
    require_once $private . '/phpmailer/Exception.php';
    require_once $private . '/phpmailer/PHPMailer.php';
    require_once $private . '/phpmailer/SMTP.php';

    try {
        $mail = new PHPMailer(true);
        $mail->isSMTP();
        $mail->Host = $smtp['host'];
        $mail->Port = $smtp['port'];
        $mail->SMTPSecure = $smtp['port'] === 465 ? PHPMailer::ENCRYPTION_SMTPS : PHPMailer::ENCRYPTION_STARTTLS;
        if (isset($smtp['tlsName'])) {
            $mail->SMTPOptions = ['ssl' => ['peer_name' => $smtp['tlsName']]];
        }
        $mail->SMTPAuth = true;
        $mail->Username = $smtp['username'];
        $mail->Password = $smtp['password'];
        $mail->Timeout = 8;
        $mail->getSMTPInstance()->Timelimit = 8;
        $mail->CharSet = PHPMailer::CHARSET_UTF8;
        $mail->setFrom($smtp['username'], 'Urologie Musterstadt');
        $mail->addAddress($email);
        $mail->Subject = $subject;
        $mail->Body = $body;
        if ($messageId !== null) $mail->MessageID = $messageId;
        $mail->send();
    } catch (\PHPMailer\PHPMailer\Exception $error) {
        $reason = strtolower($error->getMessage());
        $smtpStatus = (int)($mail->getSMTPInstance()->getError()['smtp_code'] ?? 0);
        $phase = match (true) {
            str_contains($reason, 'certificate'), str_contains($reason, 'crypto') => 'tls',
            str_contains($reason, 'timed out') => 'timeout',
            str_contains($reason, 'refused') => 'refused',
            str_contains($reason, 'authenticate') => 'authentication',
            str_contains($reason, 'connect') => 'connection',
            str_contains($reason, 'recipient') => 'recipient',
            default => 'submission',
        };
        portalLog('smtp.error', ['phase' => $phase, 'status' => $smtpStatus]);
        throw new AppointmentError(503, 'MAIL_UNAVAILABLE');
    }
}
