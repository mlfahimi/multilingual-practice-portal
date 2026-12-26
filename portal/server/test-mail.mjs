import { mkdirSync, readdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';

const escape = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export function refreshTestInbox(directory) {
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const messages = readdirSync(directory).filter(name => /^[a-f0-9]{64}\.json$/.test(name))
    .map(name => JSON.parse(readFileSync(join(directory, name), 'utf8')))
    .filter(message => Date.parse(message.expiresAt) > Date.now())
    .sort((a, b) => b.expiresAt.localeCompare(a.expiresAt));
  const html = `<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
  <title>Lokaler Test-Posteingang</title>
  <style>body{margin:3rem auto;padding:0 1rem;max-width:42rem;font:1rem/1.6 system-ui;color:#173c36}li{margin:1rem 0}code{user-select:all}</style>
  <h1>Lokaler Test-Posteingang</h1><p>Aktualisieren Sie diese Datei nach jeder Registrierung. Die Codes sind 20 Minuten gültig.</p>
  ${messages.length ? `<ul>${messages.map(message => `<li><strong>${escape(message.to)}</strong><br><code>${escape(message.code)}</code></li>`).join('')}</ul>` : '<p>Noch keine aktuellen Codes.</p>'}
  </html>`;
  const temporary = join(directory, 'posteingang.tmp');
  writeFileSync(temporary, html, { mode: 0o600 });
  renameSync(temporary, join(directory, 'posteingang.html'));
}
