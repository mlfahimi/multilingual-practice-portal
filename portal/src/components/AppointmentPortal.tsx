import { useEffect, useState, type FormEvent } from 'react';
import { ArrowUpRight, CalendarDays, Clock3, Moon, Sun } from 'lucide-react';
import { appointmentCopy, type AppointmentCopy, type AppointmentLanguage } from '../lib/appointment-copy';
import { AppointmentError, api, errorMessage, formatDay, formatTime } from '../lib/appointment-api';
import { workspaceCopy, type WorkspaceCopy } from '../lib/appointment-workspace-copy';
import { AppointmentCases } from './AppointmentCases';
import './appointments.css';

type User = { firstName: string; role: 'patient' | 'staff' };
type Availability = { date: string; slots: number[] };
type Booking = { id: string; date: string; minute: number };
type AuthMode = 'login' | 'register' | 'verify' | 'forgot' | 'reset';

function initialTheme() {
  try {
    const saved = localStorage.getItem('us-theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch { /* Theme remains available without browser storage. */ }
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function AppointmentPortal({ lang }: { lang: AppointmentLanguage }) {
  const copy = appointmentCopy[lang];
  const workspace = workspaceCopy[lang];
  const [theme, setTheme] = useState(initialTheme);
  const [viewer, setViewer] = useState<User | null | undefined>();
  const [deliversEmail, setDeliversEmail] = useState<boolean>();
  const [workspaceEnabled, setWorkspaceEnabled] = useState(false);
  const [tab, setTab] = useState<'calendar' | 'cases'>('calendar');
  const [caseId, setCaseId] = useState<string>();
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
    document.title = `${copy.title} · Urologie Musterstadt`;
    const controller = new AbortController();
    api<{ user: User | null; emailDelivery?: 'smtp'; caseWorkspace?: boolean }>('session', undefined, controller.signal)
      .then(result => {
        setDeliversEmail(result.emailDelivery === 'smtp');
        setWorkspaceEnabled(result.caseWorkspace === true);
        setViewer(result.user);
      })
      .catch(error => {
        if (controller.signal.aborted) return;
        setViewer(null);
        setNotice(errorMessage(copy, error));
      });
    return () => controller.abort();
  }, [lang, copy]);

  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try { localStorage.setItem('us-theme', next); } catch { /* Theme changes for this visit. */ }
  }

  async function authenticate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setNotice('');
    setBusy(true);
    try {
      setConfirmation('');
      if (mode === 'forgot') {
        await api('reset/request', { email: values.email, language: lang });
        setEmail(String(values.email));
        setMode('reset');
      } else if (mode === 'reset') {
        if (values.password !== values.repeat) {
          setNotice(workspace.mismatch);
          return;
        }
        await api('reset/complete', { email: values.email, code: values.code, password: values.password });
        setEmail(String(values.email));
        setMode('login');
        setConfirmation(workspace.resetSuccess);
      } else if (mode === 'verify') {
        await api('verify-email', values);
        setEmail(String(values.email));
        setMode('login');
        setConfirmation(copy.verified);
      } else {
        const result = await api<{ user?: User; verificationRequired?: boolean }>(mode, { ...values, language: lang });
        if (result.verificationRequired) {
          setEmail(String(values.email));
          setMode('verify');
        } else if (result.user) setViewer(result.user);
        else throw new AppointmentError('SERVER_ERROR');
      }
    } catch (error) {
      if (error instanceof AppointmentError && error.code === 'LOGIN_LOCKED') setNotice(workspace.locked);
      else setNotice(deliversEmail && error instanceof AppointmentError && error.code === 'MAIL_UNAVAILABLE'
        ? copy.deliveryFailed : errorMessage(copy, error));
    }
    finally { setBusy(false); }
  }

  async function logout() {
    setBusy(true);
    setNotice('');
    try {
      await api('logout', {});
      setMode('login');
      setViewer(null);
      setCaseId(undefined);
      setTab('calendar');
    } catch (error) { setNotice(errorMessage(copy, error)); }
    finally { setBusy(false); }
  }

  function sessionExpired() {
    setMode('login');
    setViewer(null);
    setCaseId(undefined);
    setTab('calendar');
    setNotice(copy.errors.LOGIN_REQUIRED);
  }

  function openCase(id: string) {
    setCaseId(id);
    setTab('cases');
  }

  const authHeading = {
    login: copy.signIn, register: copy.signUp, verify: copy.verify, forgot: workspace.resetTitle, reset: workspace.resetTitle,
  }[mode];

  return <div className="appointments">
    <header className="appointments-header">
      <a href={`/${lang}/`} className="appointments-brand" aria-label={copy.home}>
        <img src="/assets/logo.svg" alt="" width="58" height="58" />
        <span dir="ltr"><strong>Urologie</strong><small>Musterstadt</small></span>
      </a>
      <div className="appointments-tools">
        <nav aria-label={copy.language}>
          {(['de', 'en', 'fa'] as const).map(code => <a key={code} href={`/${code}/termine/`} lang={code}
            aria-current={lang === code ? 'page' : undefined}>{code === 'fa' ? 'فا' : code.toUpperCase()}</a>)}
        </nav>
        <button type="button" className="appointments-theme" onClick={toggleTheme} aria-label={copy.theme}>
          {theme === 'dark' ? <Sun size={19} aria-hidden="true" /> : <Moon size={19} aria-hidden="true" />}
        </button>
      </div>
    </header>
    <main className="appointments-layout">
      <div className="appointments-intro">
        <p className="appointments-test">{copy.test}</p>
        <h1>{copy.title}</h1>
        <p>{copy.intro}</p>
        <div className="appointments-details"><Clock3 size={19} aria-hidden="true" /><span>{copy.duration}<small>{copy.timeZone}</small></span></div>
        {deliversEmail !== undefined && <p className="appointments-demo">{workspaceEnabled ? workspace.staging : deliversEmail ? copy.privateTrial : copy.demo}</p>}
        <a className="appointments-home" href={`/${lang}/`}>{copy.home} <ArrowUpRight size={15} aria-hidden="true" /></a>
      </div>
      <section className="appointments-panel" aria-label={copy.title}>
        {notice && <p className="appointments-notice" role="alert">{notice}</p>}
        {viewer === undefined && <p role="status">{copy.loading}</p>}
        {viewer === null && <>
          <div className="appointments-auth-switch">
            {(['login', 'register'] as const).map(option => <button type="button" key={option} aria-pressed={mode === option}
              disabled={busy} onClick={() => { setMode(option); setNotice(''); setConfirmation(''); }}>{option === 'login' ? copy.signIn : copy.signUp}</button>)}
          </div>
          <h2>{authHeading}</h2>
          {confirmation && <p className="appointments-confirmation" role="status">{confirmation}</p>}
          {mode === 'reset' && <p>{workspace.resetHint}</p>}
          {mode === 'verify' && <p>{deliversEmail ? copy.emailCodeHint : copy.codeHint}</p>}
          <form key={mode} className="appointments-form" onSubmit={authenticate}>
            {mode === 'register' && <>
              <div className="appointments-names">
                <label>{copy.firstName}<input name="firstName" autoComplete="given-name" maxLength={80} required /></label>
                <label>{copy.lastName}<input name="lastName" autoComplete="family-name" maxLength={80} required /></label>
              </div>
              <label>{copy.birthDate}<input name="birthDate" type="date" dir="ltr" min="1900-01-01" autoComplete="bday" required /></label>
            </>}
            <label>{deliversEmail ? copy.realEmail : copy.email}<input name="email" type="email" dir="ltr" defaultValue={email}
              placeholder={deliversEmail ? undefined : 'demo@praxis.test'} autoComplete="username" maxLength={254} required /></label>
            {(mode === 'verify' || mode === 'reset') && <label>{mode === 'reset' || deliversEmail ? workspace.resetCode : copy.code}
              <input name="code" dir="ltr" autoComplete="one-time-code" minLength={20} maxLength={20} required /></label>}
            {mode !== 'verify' && mode !== 'forgot' && <label>{mode === 'reset' ? workspace.newPassword : copy.password}
              <input name="password" type="password" dir="ltr" autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                minLength={12} maxLength={128} required aria-describedby={mode === 'register' ? 'appointment-password-hint' : undefined} />
              {mode === 'register' && <small id="appointment-password-hint">{copy.passwordHint}</small>}
            </label>}
            {mode === 'reset' && <label>{workspace.repeatPassword}
              <input name="repeat" type="password" dir="ltr" autoComplete="new-password" minLength={12} maxLength={128} required /></label>}
            <button type="submit" className="appointments-primary" disabled={busy}>
              {busy ? copy.loading : mode === 'forgot' ? workspace.sendCode : authHeading}
            </button>
            {workspaceEnabled && mode === 'login' && <button className="appointments-reload" type="button" disabled={busy}
              onClick={event => {
                const form = event.currentTarget.form;
                if (form) setEmail(String(new FormData(form).get('email') ?? ''));
                setMode('forgot'); setNotice(''); setConfirmation('');
              }}>{workspace.forgot}</button>}
          </form>
        </>}
        {viewer && <>
          <div className="appointments-account"><p>{copy.greeting} <bdi>{viewer.firstName}</bdi></p>
            <button type="button" onClick={logout} disabled={busy}>{copy.signOut}</button></div>
          {workspaceEnabled && <div className="appointments-auth-switch appointments-workspace-tabs">
            <button type="button" aria-pressed={tab === 'calendar'} onClick={() => setTab('calendar')}>{workspace.calendar}</button>
            <button type="button" aria-pressed={tab === 'cases'} onClick={() => { setCaseId(undefined); setTab('cases'); }}>{workspace.cases}</button>
          </div>}
          {tab === 'cases' ? <AppointmentCases copy={copy} labels={workspace} staff={viewer.role === 'staff'}
            caseId={caseId} onOpen={setCaseId} onSessionExpired={sessionExpired} />
            : viewer.role === 'staff'
              ? <StaffCalendar copy={copy} onSessionExpired={sessionExpired} openCase={workspaceEnabled ? openCase : undefined} labels={workspace} />
              : <BookingCalendar copy={copy} onSessionExpired={sessionExpired} openCase={workspaceEnabled ? openCase : undefined} labels={workspace} />}
        </>}
      </section>
    </main>
  </div>;
}

function BookingCalendar({ copy, onSessionExpired, openCase, labels }: { copy: AppointmentCopy; onSessionExpired: () => void; openCase?: (id: string) => void; labels: WorkspaceCopy }) {
  const [days, setDays] = useState<Availability[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [date, setDate] = useState('');
  const [minute, setMinute] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState<Booking | null>(null);
  const slots = days.find(day => day.date === date)?.slots ?? [];

  async function refresh(signal?: AbortSignal) {
    const [availability, own] = await Promise.all([
      api<{ days: Availability[] }>('availability', undefined, signal),
      api<{ bookings: Booking[] }>('bookings', undefined, signal),
    ]);
    setDays(availability.days);
    setBookings(own.bookings);
    setDate(current => availability.days.some(day => day.date === current) ? current : availability.days[0]?.date ?? '');
  }

  function showError(problem: unknown) {
    if (problem instanceof AppointmentError && problem.code === 'LOGIN_REQUIRED') onSessionExpired();
    else setError(errorMessage(copy, problem));
  }

  useEffect(() => {
    const controller = new AbortController();
    refresh(controller.signal).catch(problem => {
      if (!controller.signal.aborted) showError(problem);
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  async function reloadAvailability() {
    setLoading(true);
    setMinute(null);
    setError('');
    try { await refresh(); } catch (problem) { showError(problem); }
    finally { setLoading(false); }
  }

  async function reserve(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (minute === null || submitting) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    setSubmitting(true);
    setError('');
    setConfirmation(null);
    try {
      const details = openCase ? { topic: fields.get('topic'), note: fields.get('note') } : {};
      const { booking } = await api<{ booking: Booking }>('bookings', { date, minute, ...details });
      form.reset();
      setConfirmation(booking);
      setBookings(current => [...current, booking].sort((a, b) => a.date.localeCompare(b.date) || a.minute - b.minute));
      const remainingDays = days.map(day => day.date === date
        ? { ...day, slots: day.slots.filter(slot => slot !== minute) }
        : day).filter(day => day.slots.length);
      setDays(remainingDays);
      if (!remainingDays.some(day => day.date === date)) setDate(remainingDays[0]?.date ?? '');
      setMinute(null);
    } catch (problem) {
      showError(problem);
      if (problem instanceof AppointmentError && problem.code === 'SLOT_UNAVAILABLE') {
        setMinute(null);
        await refresh().catch(showError);
      }
    } finally { setSubmitting(false); }
  }

  async function cancel(booking: Booking) {
    if (submitting || !window.confirm(copy.cancelConfirm)) return;
    setSubmitting(true);
    setConfirmation(null);
    setError('');
    try {
      await api('bookings/cancel', {id: booking.id});
      setBookings(current => current.filter(item => item.id !== booking.id));
      await refresh();
    } catch (problem) { showError(problem); }
    finally { setSubmitting(false); }
  }

  function describe(booking: Booking) {
    return <>{formatDay(booking.date, copy.locale)} · <bdi>{formatTime(booking.minute)}–{formatTime(booking.minute + 30)}</bdi></>;
  }

  return <>
    <h2>{copy.available}</h2>
    {confirmation && <p className="appointments-confirmation" role="status">{copy.confirmed}<br />{describe(confirmation)}</p>}
    {error && <p className="appointments-notice" role="alert">{error}</p>}
    {loading ? <p role="status">{copy.loading}</p> : days.length ? <form className="appointments-form" onSubmit={reserve}>
      <label>{copy.date}<select value={date} onChange={event => { setDate(event.target.value); setMinute(null); setError(''); }} disabled={submitting}>
        {days.map(day => <option value={day.date} key={day.date}>{formatDay(day.date, copy.locale)}</option>)}
      </select></label>
      <fieldset className="appointments-times"><legend>{copy.time}</legend>
        {slots.length ? <div>{slots.map(slot => <button key={slot} type="button" aria-pressed={minute === slot}
          disabled={submitting} onClick={() => setMinute(slot)}><bdi>{formatTime(slot)}</bdi></button>)}</div> : <p>{copy.noSlots}</p>}
      </fieldset>
      {openCase && <>
        <label>{labels.topic}<select name="topic" defaultValue="" required disabled={submitting}>
          <option value="" disabled>{labels.chooseTopic}</option>
          {Object.entries(labels.topics).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
        </select></label>
        <label>{labels.note}<textarea name="note" rows={3} maxLength={1500} disabled={submitting} /></label>
      </>}
      <button type="submit" className="appointments-primary" disabled={minute === null || submitting}>{submitting ? copy.loading : copy.confirm}</button>
    </form> : <p>{copy.noSlots}</p>}
    <button type="button" className="appointments-reload" disabled={submitting || loading} onClick={reloadAvailability}>{copy.retry}</button>
    <div className="appointments-booked"><h3><CalendarDays size={19} aria-hidden="true" />{copy.booked}</h3>
      {bookings.length ? <ul>{bookings.map(booking => <li key={booking.id} className="appointments-row">
        <span>{describe(booking)}</span>
        <div className="appointments-row-actions">
          {openCase && <button type="button" className="appointments-reload" onClick={() => openCase(booking.id)}>{labels.open}</button>}
          <button type="button" className="appointments-reload" disabled={submitting} onClick={() => cancel(booking)}>{copy.cancelBooking}</button>
        </div>
      </li>)}</ul> : <p>{copy.noBookings}</p>}
    </div>
  </>;
}

type StaffBooking = Booking & { firstName: string; lastName: string };
type Schedule = {
  days: Availability[];
  blocked: Pick<Booking, 'date' | 'minute'>[];
  bookings: StaffBooking[];
};

function StaffCalendar({ copy, onSessionExpired, openCase, labels }: { copy: AppointmentCopy; onSessionExpired: () => void; openCase?: (id: string) => void; labels: WorkspaceCopy }) {
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [date, setDate] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function refresh(signal?: AbortSignal) {
    const next = await api<Schedule>('staff/schedule', undefined, signal);
    setSchedule(next);
    setDate(current => next.days.some(day => day.date === current) ? current : next.days[0]?.date ?? '');
  }

  function showError(problem: unknown) {
    if (problem instanceof AppointmentError && problem.code === 'LOGIN_REQUIRED') onSessionExpired();
    else setError(errorMessage(copy, problem));
  }

  useEffect(() => {
    const controller = new AbortController();
    refresh(controller.signal).catch(problem => {
      if (!controller.signal.aborted) showError(problem);
    });
    return () => controller.abort();
  }, []);

  async function update(route?: string, payload?: object) {
    if (pending) return;
    setPending(true);
    setError('');
    try {
      if (route) await api(route, payload);
      await refresh();
    } catch (problem) {
      showError(problem);
      if (problem instanceof AppointmentError && problem.code === 'SLOT_UNAVAILABLE') await refresh().catch(showError);
    } finally { setPending(false); }
  }

  const slots = schedule?.days.find(day => day.date === date)?.slots ?? [];
  const booked = new Map(schedule?.bookings.filter(item => item.date === date).map(item => [item.minute, item]));
  const blocked = new Set(schedule?.blocked.filter(item => item.date === date).map(item => item.minute));

  return <>
    <h2>{copy.staff}</h2>
    {error && <p className="appointments-notice" role="alert">{error}</p>}
    {!schedule && !error && <p role="status">{copy.loading}</p>}
    {schedule && (schedule.days.length ? <>
      <div className="appointments-form"><label>{copy.date}
        <select value={date} disabled={pending} onChange={event => setDate(event.target.value)}>
          {schedule.days.map(day => <option value={day.date} key={day.date}>{formatDay(day.date, copy.locale)}</option>)}
        </select>
      </label></div>
      <ul className="appointments-schedule">
        {slots.map(minute => {
          const reservation = booked.get(minute);
          const isBlocked = blocked.has(minute);
          const time = formatTime(minute);
          return <li className="appointments-row" key={minute}>
            <span><bdi>{time}</bdi> · {reservation
              ? <bdi>{reservation.firstName} {reservation.lastName}</bdi>
              : isBlocked ? copy.blocked : copy.free}</span>
            {reservation
              ? <div className="appointments-row-actions">
                {openCase && <button type="button" className="appointments-reload" onClick={() => openCase(reservation.id)}>{labels.open}</button>}
                <button className="appointments-reload" type="button" disabled={pending} aria-label={`${copy.cancelBooking} ${time}`}
                  onClick={() => { if (window.confirm(copy.cancelConfirm)) void update('bookings/cancel', {id: reservation.id}); }}>{copy.cancelBooking}</button>
              </div>
              : <button className="appointments-reload" type="button" disabled={pending} aria-label={`${isBlocked ? copy.unblock : copy.block} ${time}`}
                onClick={() => void update('staff/slots', {date, minute, blocked: !isBlocked})}>{isBlocked ? copy.unblock : copy.block}</button>}
          </li>;
        })}
      </ul>
    </> : <p>{copy.noSlots}</p>)}
    <button className="appointments-reload" type="button" disabled={pending} onClick={() => void update()}>{copy.retry}</button>
  </>;
}
