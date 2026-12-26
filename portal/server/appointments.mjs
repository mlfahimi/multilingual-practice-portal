import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { promisify } from 'node:util';
import { refreshTestInbox } from './test-mail.mjs';

const deriveKey = promisify(scrypt);
const apiPrefix = '/api/appointments';
const cookieName = 'us_appointment_test_session';
const sessionSeconds = 8 * 60 * 60;
const authWindowMs = 15 * 60 * 1000;
const verificationMs = 20 * 60 * 1000;
const scryptOptions = { N: 2 ** 15, r: 8, p: 3, maxmem: 48 * 1024 * 1024 };
const bodyLimit = 8192;
const slotLength = 30;
const berlin = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
const demoHours = [
  [], [[540, 720], [840, 960]], [[540, 720], [840, 960]], [[540, 720]],
  [[540, 720], [840, 960]], [[540, 720]], [],
];

class ApiError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
  }
}

function berlinTime() {
  const parts = Object.fromEntries(berlin.formatToParts(new Date()).map(({ type, value }) => [type, value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, minute: Number(parts.hour) * 60 + Number(parts.minute) };
}

function dateAtNoon(date) {
  return new Date(`${date}T12:00:00Z`);
}

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = dateAtNoon(value);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function scheduledDays() {
  const now = berlinTime();
  const day = dateAtNoon(now.date);
  const days = [];
  for (let i = 0; i < 14; i++) {
    const date = day.toISOString().slice(0, 10);
    const slots = [];
    for (const [start, end] of demoHours[day.getUTCDay()]) {
      for (let minute = start; minute + slotLength <= end; minute += slotLength) {
        if (i > 0 || minute > now.minute) slots.push(minute);
      }
    }
    if (slots.length) days.push({ date, slots });
    day.setUTCDate(day.getUTCDate() + 1);
  }
  return days;
}

function testEmail(value) {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (email.length > 254 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@(?:[a-z0-9-]+\.)+test$/.test(email)) {
    throw new ApiError(400, 'TEST_EMAIL');
  }
  return email;
}

function passwordOf(value) {
  if (typeof value !== 'string' || value.length < 12 || value.length > 128) {
    throw new ApiError(400, 'PASSWORD_LENGTH');
  }
  return value;
}

function nameOf(value) {
  const name = typeof value === 'string' ? value.trim() : '';
  if (!name || name.length > 80 || /[\p{Cc}]/u.test(name)) throw new ApiError(400, 'INVALID_NAME');
  return name;
}

function digest(token) {
  return createHash('sha256').update(token).digest('hex');
}

function sessionDigest(request) {
  const cookie = request.headers.cookie?.split(';').map(value => value.trim())
    .find(value => value.startsWith(`${cookieName}=`));
  const token = cookie?.slice(cookieName.length + 1) ?? '';
  return /^[a-f0-9]{64}$/.test(token) ? digest(token) : '';
}

function cookie(token, maxAge) {
  return `${cookieName}=${token}; Path=${apiPrefix}; HttpOnly; SameSite=Strict; Max-Age=${maxAge}`;
}

function json(response, status, data, headers = {}) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff', ...headers,
  });
  response.end(JSON.stringify(data));
}

async function bodyOf(request) {
  if (request.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
    throw new ApiError(415, 'INVALID_REQUEST');
  }
  if (Number(request.headers['content-length']) > bodyLimit) throw new ApiError(413, 'INVALID_REQUEST');
  const chunks = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > bodyLimit) {
      request.resume();
      throw new ApiError(413, 'INVALID_REQUEST');
    }
    chunks.push(chunk);
  }
  let value;
  try { value = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw new ApiError(400, 'INVALID_REQUEST'); }
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new ApiError(400, 'INVALID_REQUEST');
  return value;
}

function assertLocal(request) {
  const localAddresses = ['127.0.0.1', '::1', '::ffff:127.0.0.1'];
  const host = request.headers.host ?? '';
  if (!localAddresses.includes(request.socket.remoteAddress) || !/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host)) {
    throw new ApiError(403, 'LOCAL_ONLY');
  }
  const origin = request.headers.origin;
  if ((origin || request.method === 'POST') && origin !== `http://${host}`) {
    throw new ApiError(403, 'INVALID_REQUEST');
  }
}

export function createAppointmentsApi(databasePath, { mailDirectory } = {}) {
  if (databasePath !== ':memory:') mkdirSync(dirname(databasePath), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(databasePath, { defensive: true });
  if (databasePath !== ':memory:') chmodSync(databasePath, 0o600);
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 3000;
    CREATE TABLE IF NOT EXISTS accounts (
      id INTEGER PRIMARY KEY, first_name TEXT NOT NULL, last_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL, birth_date TEXT NOT NULL, salt TEXT NOT NULL, password_hash TEXT NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS sessions (
      digest TEXT PRIMARY KEY, account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY, account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      date TEXT NOT NULL, minute INTEGER NOT NULL CHECK (minute BETWEEN 0 AND 1410 AND minute % 30 = 0),
      UNIQUE(date, minute)
    ) STRICT;
    CREATE INDEX IF NOT EXISTS bookings_account ON bookings(account_id, date, minute);
    CREATE TABLE IF NOT EXISTS blocked_slots (
      date TEXT NOT NULL, minute INTEGER NOT NULL CHECK (minute BETWEEN 0 AND 1410 AND minute % 30 = 0),
      PRIMARY KEY(date, minute)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS verification_tokens (
      account_id INTEGER PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
      digest TEXT NOT NULL, expires_at INTEGER NOT NULL
    ) STRICT;
  `);
  // Keep the earlier prototype database readable if explicitly selected.
  db.exec('BEGIN IMMEDIATE');
  try {
    const accountColumns = new Set(db.prepare('PRAGMA table_info(accounts)').all().map(row => row.name));
    if (!accountColumns.has('role')) db.exec("ALTER TABLE accounts ADD COLUMN role TEXT NOT NULL DEFAULT 'patient' CHECK (role IN ('patient','staff'))");
    if (!accountColumns.has('verified_at')) db.exec('ALTER TABLE accounts ADD COLUMN verified_at INTEGER; DELETE FROM sessions');
    if (!accountColumns.has('password_version')) db.exec('ALTER TABLE accounts ADD COLUMN password_version INTEGER NOT NULL DEFAULT 1');
    if (!db.prepare('PRAGMA table_info(bookings)').all().some(row => row.name === 'reference')) {
      db.exec('ALTER TABLE bookings ADD COLUMN reference TEXT; UPDATE bookings SET reference=lower(hex(randomblob(16)))');
    }
    db.exec('CREATE UNIQUE INDEX IF NOT EXISTS booking_reference ON bookings(reference); COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    db.close();
    throw error;
  }
  const statements = {
    register: db.prepare(`INSERT INTO accounts (first_name,last_name,email,birth_date,salt,password_hash,password_version,role,verified_at)
      VALUES (?,?,?,?,?,?,2,?,?) ON CONFLICT(email) DO NOTHING`),
    account: db.prepare(`SELECT id, first_name AS firstName, salt, role, verified_at AS verifiedAt,
      password_hash AS passwordHash, password_version AS passwordVersion FROM accounts WHERE email = ?`),
    upgradePassword: db.prepare('UPDATE accounts SET password_hash=?, salt=?, password_version=2 WHERE id=? AND password_version=1'),
    session: db.prepare(`SELECT a.id, a.first_name AS firstName, a.role FROM sessions s JOIN accounts a ON a.id = s.account_id
      WHERE s.digest = ? AND s.expires_at > ? AND a.verified_at IS NOT NULL`),
    issueVerification: db.prepare(`INSERT INTO verification_tokens VALUES (?,?,?)
      ON CONFLICT(account_id) DO UPDATE SET digest=excluded.digest, expires_at=excluded.expires_at`),
    consumeVerification: db.prepare('DELETE FROM verification_tokens WHERE account_id=? AND digest=? AND expires_at>?'),
    markVerified: db.prepare('UPDATE accounts SET verified_at=? WHERE id=?'),
    insertSession: db.prepare('INSERT INTO sessions (digest,account_id,expires_at) VALUES (?,?,?)'),
    deleteSession: db.prepare('DELETE FROM sessions WHERE digest = ?'),
    pruneSessions: db.prepare('DELETE FROM sessions WHERE expires_at <= ?'),
    unavailable: db.prepare('SELECT date, minute FROM bookings WHERE date >= ? UNION SELECT date, minute FROM blocked_slots WHERE date >= ?'),
    blocked: db.prepare('SELECT date, minute FROM blocked_slots WHERE date >= ?'),
    myBookings: db.prepare('SELECT reference AS id, date, minute FROM bookings WHERE account_id = ? AND date >= ? ORDER BY date, minute'),
    staffBookings: db.prepare(`SELECT b.reference AS id,b.date,b.minute,a.first_name AS firstName,a.last_name AS lastName
      FROM bookings b JOIN accounts a ON a.id=b.account_id WHERE date >= ? ORDER BY date, minute`),
    book: db.prepare(`INSERT INTO bookings (account_id,date,minute,reference)
      SELECT ?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM blocked_slots WHERE date=? AND minute=?)
      ON CONFLICT(date,minute) DO NOTHING`),
    cancel: db.prepare(`DELETE FROM bookings WHERE reference=? AND (account_id=? OR ?='staff')
      AND (date>? OR (date=? AND minute>?))`),
    block: db.prepare(`INSERT INTO blocked_slots (date,minute)
      SELECT ?,? WHERE NOT EXISTS (SELECT 1 FROM bookings WHERE date=? AND minute=?)
      ON CONFLICT(date,minute) DO NOTHING`),
    unblock: db.prepare('DELETE FROM blocked_slots WHERE date=? AND minute=?'),
  };
  const dummySalt = randomBytes(16).toString('hex');
  const dummyKey = randomBytes(64);
  let attemptCount = 0;
  let attemptsResetAt = 0;
  let runningPasswordChecks = 0;
  const emailAttempts = new Map();

  function permitAuthAttempt() {
    const now = Date.now();
    if (now >= attemptsResetAt) {
      attemptCount = 0;
      emailAttempts.clear();
      attemptsResetAt = now + authWindowMs;
    }
    if (++attemptCount > 60) throw new ApiError(429, 'TRY_LATER');
  }

  function permitEmailAttempt(email) {
    const count = (emailAttempts.get(email) ?? 0) + 1;
    emailAttempts.set(email, count);
    if (count > 12) throw new ApiError(429, 'TRY_LATER');
  }

  async function passwordKey(password, salt, version = 2) {
    if (runningPasswordChecks >= 3) throw new ApiError(429, 'TRY_LATER');
    runningPasswordChecks++;
    try {
      return await deriveKey(password, salt, 64, version === 1 ? {} : scryptOptions);
    } finally { runningPasswordChecks--; }
  }

  function issueVerification(accountId, email) {
    // The test mail spool is outside the static root and can only be read on this Mac.
    if (!mailDirectory) throw new ApiError(503, 'MAIL_UNAVAILABLE');
    const code = randomBytes(10).toString('hex');
    mkdirSync(mailDirectory, { recursive: true, mode: 0o700 });
    const message = { to: email, code, expiresAt: new Date(Date.now() + verificationMs).toISOString() };
    const file = join(mailDirectory, `${digest(email)}.json`);
    statements.issueVerification.run(accountId, digest(code), Date.parse(message.expiresAt));
    writeFileSync(file, JSON.stringify(message, null, 2) + '\n', { mode: 0o600 });
    refreshTestInbox(mailDirectory);
  }

  function testViewer(account) {
    return { firstName: account.firstName, role: account.role };
  }

  function establishSession(request, response, account, status) {
    const token = randomBytes(32).toString('hex');
    const now = Date.now();
    statements.pruneSessions.run(now);
    statements.insertSession.run(digest(token), account.id, now + sessionSeconds * 1000);
    statements.deleteSession.run(sessionDigest(request));
    json(response, status, { user: testViewer(account) }, { 'Set-Cookie': cookie(token, sessionSeconds) });
  }

  async function register(request, response) {
    permitAuthAttempt();
    const fields = await bodyOf(request);
    const email = testEmail(fields.email);
    permitEmailAttempt(email);
    if (!mailDirectory) throw new ApiError(503, 'MAIL_UNAVAILABLE');
    const password = passwordOf(fields.password);
    const firstName = nameOf(fields.firstName);
    const lastName = nameOf(fields.lastName);
    if (!validDate(fields.birthDate) || fields.birthDate < '1900-01-01' || fields.birthDate > berlinTime().date) {
      throw new ApiError(400, 'INVALID_BIRTH_DATE');
    }
    const salt = randomBytes(16).toString('hex');
    const hash = (await passwordKey(password, salt)).toString('hex');
    const result = statements.register.run(firstName, lastName, email, fields.birthDate, salt, hash, 'patient', null);
    if (result.changes) issueVerification(result.lastInsertRowid, email);
    else {
      const account = statements.account.get(email);
      if (account && !account.verifiedAt && timingSafeEqual(
        await passwordKey(password, account.salt, account.passwordVersion), Buffer.from(account.passwordHash, 'hex')
      )) issueVerification(account.id, email);
    }
    json(response, 202, { verificationRequired: true });
  }

  async function login(request, response) {
    permitAuthAttempt();
    const fields = await bodyOf(request);
    const email = testEmail(fields.email);
    permitEmailAttempt(email);
    const account = statements.account.get(email);
    const password = passwordOf(fields.password);
    const key = await passwordKey(password, account?.salt ?? dummySalt, account?.passwordVersion);
    const matches = timingSafeEqual(key, account ? Buffer.from(account.passwordHash, 'hex') : dummyKey);
    if (!account || !matches) throw new ApiError(401, 'INVALID_LOGIN');
    if (!account.verifiedAt) {
      issueVerification(account.id, email);
      return json(response, 202, { verificationRequired: true });
    }
    if (account.passwordVersion === 1) {
      const salt = randomBytes(16).toString('hex');
      const hash = (await passwordKey(password, salt)).toString('hex');
      statements.upgradePassword.run(hash, salt, account.id);
    }
    establishSession(request, response, account, 200);
  }

  async function verifyEmail(request, response) {
    permitAuthAttempt();
    const { email: value, code } = await bodyOf(request);
    const email = testEmail(value);
    permitEmailAttempt(email);
    const account = statements.account.get(email);
    if (!account || typeof code !== 'string' || !/^[a-f0-9]{20}$/.test(code.trim())) {
      throw new ApiError(400, 'INVALID_CODE');
    }
    const now = Date.now();
    db.exec('BEGIN IMMEDIATE');
    try {
      if (!statements.consumeVerification.run(account.id, digest(code.trim()), now).changes) {
        throw new ApiError(400, 'INVALID_CODE');
      }
      statements.markVerified.run(now, account.id);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
    return json(response, 200, { verified: true });
  }

  async function handle(request, response, path) {
    assertLocal(request);
    const route = `${request.method} ${path.slice(apiPrefix.length)}`;
    if (route === 'POST /register') return register(request, response);
    if (route === 'POST /login') return login(request, response);
    if (route === 'POST /verify-email') return verifyEmail(request, response);
    if (route === 'POST /logout') {
      statements.deleteSession.run(sessionDigest(request));
      return json(response, 200, { user: null }, { 'Set-Cookie': cookie('', 0) });
    }
    const user = statements.session.get(sessionDigest(request), Date.now());
    if (route === 'GET /session') return json(response, 200, { user: user ? testViewer(user) : null });
    if (!user) throw new ApiError(401, 'LOGIN_REQUIRED');
    if (path.startsWith(`${apiPrefix}/staff/`) && user.role !== 'staff') throw new ApiError(403, 'FORBIDDEN');
    if (route === 'GET /availability') {
      const today = berlinTime().date;
      const taken = new Set(statements.unavailable.all(today, today).map(({ date, minute }) => `${date}/${minute}`));
      const days = scheduledDays().map(({ date, slots }) => ({ date, slots: slots.filter(minute => !taken.has(`${date}/${minute}`)) }));
      return json(response, 200, { days: days.filter(day => day.slots.length) });
    }
    if (route === 'GET /bookings') {
      const now = berlinTime();
      const bookings = statements.myBookings.all(user.id, now.date)
        .filter(({ date, minute }) => date !== now.date || minute + slotLength > now.minute);
      return json(response, 200, { bookings });
    }
    if (route === 'POST /bookings') {
      if (user.role !== 'patient') throw new ApiError(403, 'FORBIDDEN');
      const { date, minute } = await bodyOf(request);
      if (!validDate(date) || !Number.isInteger(minute)) throw new ApiError(400, 'INVALID_REQUEST');
      if (!scheduledDays().some(day => day.date === date && day.slots.includes(minute))) {
        throw new ApiError(409, 'SLOT_UNAVAILABLE');
      }
      const reference = randomBytes(16).toString('hex');
      const result = statements.book.run(user.id, date, minute, reference, date, minute);
      if (!result.changes) throw new ApiError(409, 'SLOT_UNAVAILABLE');
      return json(response, 201, { booking: { id: reference, date, minute } });
    }
    if (route === 'POST /bookings/cancel') {
      const { id } = await bodyOf(request);
      if (typeof id !== 'string' || !/^[a-f0-9]{32}$/.test(id)) throw new ApiError(400, 'INVALID_REQUEST');
      const now = berlinTime();
      if (!statements.cancel.run(id, user.id, user.role, now.date, now.date, now.minute).changes) {
        throw new ApiError(404, 'BOOKING_NOT_FOUND');
      }
      return json(response, 200, { cancelled: true });
    }
    if (route === 'GET /staff/schedule') {
      const now = berlinTime();
      const future = ({ date, minute }) => date > now.date || minute > now.minute;
      return json(response, 200, {
        days: scheduledDays(), blocked: statements.blocked.all(now.date).filter(future),
        bookings: statements.staffBookings.all(now.date).filter(future),
      });
    }
    if (route === 'POST /staff/slots') {
      const { date, minute, blocked } = await bodyOf(request);
      if (!validDate(date) || !Number.isInteger(minute) || typeof blocked !== 'boolean') throw new ApiError(400, 'INVALID_REQUEST');
      if (!scheduledDays().some(day => day.date === date && day.slots.includes(minute))) throw new ApiError(409, 'SLOT_UNAVAILABLE');
      if (blocked) {
        if (!statements.block.run(date, minute, date, minute).changes) throw new ApiError(409, 'SLOT_UNAVAILABLE');
      } else statements.unblock.run(date, minute);
      return json(response, 200, { blocked });
    }
    throw new ApiError(404, 'INVALID_REQUEST');
  }

  return {
    async provisionStaff(email, password) {
      const salt = randomBytes(16).toString('hex');
      const hash = (await passwordKey(passwordOf(password), salt)).toString('hex');
      return Boolean(statements.register.run('Praxis', 'Test', testEmail(email), '1900-01-01', salt, hash, 'staff', Date.now()).changes);
    },
    close: () => db.close(),
    middleware(request, response, next) {
      const path = (request.url ?? '').split('?')[0];
      if (!path.startsWith(`${apiPrefix}/`)) return next();
      handle(request, response, path).catch(error => {
        if (error instanceof ApiError) return json(response, error.status, { error: error.message });
        console.error('Develop appointment API failed', error.code ?? error.name);
        json(response, 500, { error: 'SERVER_ERROR' });
      });
    },
  };
}
