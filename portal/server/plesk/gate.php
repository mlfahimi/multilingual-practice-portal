<?php
declare(strict_types=1);
require __DIR__ . '/common.php';
stageHeaders();
requireHost();
// Same-origin form and API requests must retain an Origin in the browser.
header('Referrer-Policy: same-origin');
header("Content-Security-Policy: frame-ancestors 'none'");
$config = stageConfig();
if (hasInvite($config) && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $html = file_get_contents(__DIR__ . '/index.html');
    echo str_replace('<meta name="referrer" content="no-referrer" />',
        '<meta name="referrer" content="same-origin" />', $html);
    exit;
}
$failed = false;
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = $_POST['key'] ?? '';
    $key = is_string($input) && strlen($input) <= 128 ? trim($input) : '';
    if (sameOrigin() && $key !== '' && hash_equals($config['inviteHash'], hash('sha256', $key))) {
        $expires = time() + 8 * 3600;
        secureCookie(STAGE_COOKIE, $expires . '.' . hash_hmac('sha256', (string)$expires, $config['signingKey']), $expires);
        header('Location: /de/termine/', true, 303);
        exit;
    }
    http_response_code(403);
    $failed = true;
}
header("Content-Security-Policy: default-src 'self'; style-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
?><!doctype html>
<html lang="de">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Terminportal testen · Urologie Musterstadt</title>
<link rel="stylesheet" href="/stage.css">
<main>
    <a href="https://example.test/"><img src="/assets/logo.svg" width="56" height="56" alt="Urologie Musterstadt"></a>
    <h1>Terminportal testen</h1>
    <p>Der Testzugang ist für eingeladene Testpersonen bestimmt. Buchungen gelten im Testkalender.</p>
    <?php if ($failed): ?><p role="alert">Der Zugangscode ist ungültig.</p><?php endif ?>
    <form method="post">
        <label>Zugangscode <input name="key" type="password" maxlength="128" required autocomplete="off"></label>
        <button>Testportal öffnen</button>
    </form>
</main>
</html>
