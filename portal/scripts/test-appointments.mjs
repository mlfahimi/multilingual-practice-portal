import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { createAppointmentsApi } from '../server/appointments.mjs';

test('test accounts can reserve only available half-hour slots and see only their own bookings', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'urologie-appointments-'));
  const databasePath = join(directory, 'appointments.sqlite');
  const mailDirectory = join(directory, 'test-mail');
  const api = createAppointmentsApi(databasePath, { mailDirectory });
  const server = createServer((request, response) => api.middleware(request, response, () => response.writeHead(404).end()));
  t.after(async () => {
    if (server.listening) await new Promise(resolve => server.close(resolve));
    api.close();
    await rm(directory, { recursive: true, force: true });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;
  async function request(path, { cookie, body, source = origin } = {}) {
    const headers = { Origin: source };
    if (cookie) headers.Cookie = cookie;
    if (body) headers['Content-Type'] = 'application/json';
    const response = await fetch(`${origin}/api/appointments/${path}`, {
      headers, ...(body && { method: 'POST', body: JSON.stringify(body) }),
    });
    const cookieHeader = response.headers.get('set-cookie');
    return { status: response.status, cookie: cookieHeader?.split(';')[0], cookieHeader, data: await response.json() };
  }
  const alice = { firstName: 'Test Anna', lastName: 'Beispiel', email: 'anna@praxis.test', birthDate: '1990-01-15', password: 'Local demo password 71' };
  const bob = { ...alice, firstName: 'Test Ben', email: 'ben@praxis.test' };
  assert.equal((await request('availability')).status, 401);
  assert.equal((await request('register', { body: { ...alice, email: 'example@example.com' } })).status, 400);
  assert.equal((await request('register', { body: { ...alice, birthDate: '2000-02-30' } })).status, 400);
  assert.equal((await request('register', { body: alice, source: 'http://localhost:4170' })).status, 403);
  async function codeFor(email) {
    const file = createHash('sha256').update(email).digest('hex') + '.json';
    return JSON.parse(await readFile(join(mailDirectory, file), 'utf8')).code;
  }
  async function activate(account) {
    const start = await request('register', { body: account });
    assert.equal(start.status, 202);
    assert.deepEqual(start.data, { verificationRequired: true });
    assert.equal(start.cookie, undefined);
    const credentials = { email: account.email, password: account.password };
    const unverified = await request('login', { body: credentials });
    assert.equal(unverified.status, 202);
    assert.equal(unverified.cookie, undefined);
    if (account.email === alice.email) {
      const expired = await codeFor(account.email);
      const expiryFixture = new DatabaseSync(databasePath);
      try {
        expiryFixture.prepare('UPDATE verification_tokens SET expires_at=0 WHERE account_id=(SELECT id FROM accounts WHERE email=?)').run(account.email);
      } finally { expiryFixture.close(); }
      assert.equal((await request('verify-email', { body: { email: account.email, code: expired } })).status, 400);
      assert.equal((await request('login', { body: credentials })).status, 202);
    }
    const code = await codeFor(account.email);
    assert.equal((await request('verify-email', { body: { email: account.email, code: '0'.repeat(20) } })).status, 400);
    assert.equal((await request('verify-email', { body: { email: account.email, code } })).status, 200);
    assert.equal((await request('verify-email', { body: { email: account.email, code } })).status, 400);
    const session = await request('login', { body: credentials });
    assert.equal(session.status, 200);
    assert.deepEqual(session.data, { user: { firstName: account.firstName, role: 'patient' } });
    assert.match(session.cookieHeader, /; HttpOnly; SameSite=Strict; Max-Age=28800$/);
    return session;
  }
  const a = await activate(alice);
  const b = await activate(bob);
  const staffLogin = { email: 'rezeption@praxis.test', password: 'Local staff password 71' };
  assert.equal(await api.provisionStaff(staffLogin.email, staffLogin.password), true);
  const staff = await request('login', { body: staffLogin });
  assert.equal(staff.data.user.role, 'staff');
  assert.equal((await request('staff/schedule', { cookie: a.cookie })).status, 403);
  const duplicate = await request('register', { body: { ...alice, role: 'staff' } });
  assert.equal(duplicate.status, 202);
  assert.equal(duplicate.cookie, undefined);
  assert.equal((await request('login', { body: { email: alice.email, password: 'Incorrect example password' } })).status, 401);
  const signedIn = await request('login', { body: { email: alice.email, password: alice.password } });
  assert.equal(signedIn.status, 200);
  assert.equal((await request('bookings', { cookie: signedIn.cookie, source: 'http://localhost:4170' })).status, 403);

  const availability = await request('availability', { cookie: signedIn.cookie });
  assert.equal(availability.status, 200);
  const day = availability.data.days[0];
  assert.ok(day.slots.every(slot => slot % 30 === 0));
  const slot = { date: day.date, minute: day.slots[0] };
  assert.equal((await request('bookings', { cookie: a.cookie, body: { ...slot, minute: 17 } })).status, 409);
  const reservations = await Promise.all([a, b].map(account => request('bookings', { cookie: account.cookie, body: slot })));
  assert.deepEqual(reservations.map(result => result.status).sort(), [201, 409]);
  const after = await request('availability', { cookie: a.cookie });
  assert.ok(!after.data.days.find(value => value.date === slot.date)?.slots.includes(slot.minute));
  for (const [index, account] of [a, b].entries()) {
    const own = await request('bookings', { cookie: account.cookie });
    assert.equal(own.data.bookings.length, reservations[index].status === 201 ? 1 : 0);
  }
  const winnerIndex = reservations.findIndex(result => result.status === 201);
  const winner = [a,b][winnerIndex];
  const loser = [b,a][winnerIndex];
  const id = reservations[winnerIndex].data.booking.id;
  assert.equal((await request('bookings/cancel', { cookie: loser.cookie, body: { id } })).status, 404);
  assert.equal((await request('staff/slots', { cookie: loser.cookie, body: { ...slot, blocked: true } })).status, 403);
  const staffSchedule = await request('staff/schedule', { cookie: staff.cookie });
  assert.equal(staffSchedule.status, 200);
  assert.equal(staffSchedule.data.bookings[0].id, id);
  assert.equal('email' in staffSchedule.data.bookings[0], false);
  assert.equal((await request('staff/slots', { cookie: staff.cookie, body: { ...slot, blocked: true } })).status, 409);
  assert.equal((await request('bookings/cancel', { cookie: winner.cookie, body: { id } })).status, 200);
  const race = await Promise.all([
    request('staff/slots', { cookie: staff.cookie, body: { ...slot, blocked: true } }),
    request('bookings', { cookie: loser.cookie, body: slot }),
  ]);
  assert.equal(race.filter(result => result.status === 409).length, 1);
  if (race[0].status === 200) {
    assert.equal((await request('staff/slots', { cookie: staff.cookie, body: { ...slot, blocked: false } })).status, 200);
    assert.equal((await request('bookings', { cookie: loser.cookie, body: slot })).status, 201);
  }
  assert.equal((await request('bookings/cancel', { cookie: staff.cookie, body: { id } })).status, 404);
  assert.equal((await request('logout', { cookie: signedIn.cookie, body: {} })).status, 200);
  assert.equal((await request('bookings', { cookie: signedIn.cookie })).status, 401);

  const persisted = new DatabaseSync(databasePath, { readOnly: true });
  try {
    assert.equal(persisted.prepare('SELECT count(*) AS total FROM bookings').get().total, 1);
    const stored = persisted.prepare('SELECT birth_date, password_hash, salt FROM accounts WHERE email = ?').get(alice.email);
    assert.equal(stored.birth_date, alice.birthDate);
    assert.match(stored.password_hash, /^[a-f0-9]{128}$/);
    assert.match(stored.salt, /^[a-f0-9]{32}$/);
    assert.equal(persisted.prepare('SELECT count(*) AS total FROM verification_tokens').get().total, 0);
  } finally { persisted.close(); }
});
