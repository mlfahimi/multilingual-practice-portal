import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AppointmentError, api, errorMessage, formatDay, formatTime } from '../lib/appointment-api';
import type { AppointmentCopy } from '../lib/appointment-copy';
import type { CaseTopic, WorkspaceCopy } from '../lib/appointment-workspace-copy';

type CaseSummary = {
  id: string;
  date: string;
  minute: number;
  firstName: string;
  lastName: string;
  topic: CaseTopic | null;
  cancelled: boolean | 0 | 1;
};

type CaseDetails = {
  case: CaseSummary & { email?: string; birthDate?: string; note: string };
  messages: {
    id: number;
    role: 'patient' | 'staff';
    body: string | null;
    createdAt: number;
    fileId: string | null;
    fileName: string | null;
  }[];
};

type Props = {
  copy: AppointmentCopy;
  labels: WorkspaceCopy;
  staff: boolean;
  caseId?: string;
  onOpen: (id: string | undefined) => void;
  onSessionExpired: () => void;
};

export function AppointmentCases({ copy, labels, staff, caseId, onOpen, onSessionExpired }: Props) {
  const [page, setPage] = useState(0);
  const [list, setList] = useState<{ cases: CaseSummary[]; hasMore: boolean }>();
  const [details, setDetails] = useState<CaseDetails>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const pendingMessage = useRef<{ caseId: string; body: string; file: File | null; key: string } | undefined>(undefined);

  function showError(problem: unknown) {
    if (problem instanceof AppointmentError) {
      if (problem.code === 'LOGIN_REQUIRED') {
        onSessionExpired();
        return;
      }
      if (problem.code === 'INVALID_FILE' || problem.code === 'CASE_LIMIT') {
        setError(problem.code === 'INVALID_FILE' ? labels.fileError : labels.caseLimit);
        return;
      }
    }
    setError(errorMessage(copy, problem));
  }

  useEffect(() => {
    const controller = new AbortController();
    setError('');
    if (caseId) {
      setDetails(undefined);
      api<CaseDetails>(`cases/${caseId}`, undefined, controller.signal)
        .then(result => { if (!controller.signal.aborted) setDetails(result); })
        .catch(problem => { if (!controller.signal.aborted) showError(problem); });
    } else {
      setList(undefined);
      api<{ cases: CaseSummary[]; hasMore: boolean }>('cases/list', { page }, controller.signal)
        .then(result => { if (!controller.signal.aborted) setList(result); })
        .catch(problem => { if (!controller.signal.aborted) showError(problem); });
    }
    return () => controller.abort();
  }, [caseId, page, revision]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!caseId || busy) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const file = form.querySelector<HTMLInputElement>('input[type="file"]')?.files?.item(0) ?? null;
    const body = String(fields.get('body') ?? '').trim();
    const hasFile = file instanceof File && file.size > 0;
    setError('');
    if (hasFile && file.size > 2 * 1024 * 1024) {
      setError(labels.fileError);
      return;
    }
    if (!body && !hasFile) return;
    const previous = pendingMessage.current;
    const key = previous?.caseId === caseId && previous.body === body && previous.file === file
      ? previous.key : crypto.randomUUID().replaceAll('-', '');
    pendingMessage.current = { caseId, body, file, key };
    setBusy(true);
    try {
      if (hasFile) {
        fields.set('id', caseId);
        await api('cases/upload', fields, undefined, key);
      } else {
        await api('cases/message', { id: caseId, body }, undefined, key);
      }
      pendingMessage.current = undefined;
      form.reset();
      setRevision(value => value + 1);
    } catch (problem) {
      showError(problem);
    } finally { setBusy(false); }
  }

  function displayAppointment(item: CaseSummary) {
    return <>{formatDay(item.date, copy.locale)} · <bdi>{formatTime(item.minute)}–{formatTime(item.minute + 30)}</bdi></>;
  }

  const item = details?.case;
  return <section className="appointments-case" aria-label={labels.cases}>
    {caseId && <button className="appointments-reload" type="button" disabled={busy} onClick={() => onOpen(undefined)}>{labels.back}</button>}
    <h2>{caseId ? labels.caseTitle : labels.cases}</h2>
    {error && <p className="appointments-notice" role="alert">{error}</p>}
    {!error && (caseId ? !item : !list) && <p role="status">{copy.loading}</p>}
    {!caseId && list && <>
      {list.cases.length ? <ul className="appointments-schedule">
        {list.cases.map(entry => <li key={entry.id} className="appointments-row">
          <span>{displayAppointment(entry)}
            {staff && <><br /><bdi>{entry.firstName} {entry.lastName}</bdi></>}
            {!!entry.cancelled && <><br />{labels.cancelled}</>}
          </span>
          <button type="button" className="appointments-reload" onClick={() => onOpen(entry.id)}>{labels.open}</button>
        </li>)}
      </ul> : <p>{labels.noCases}</p>}
      {(page > 0 || list.hasMore) && <div className="appointments-row-actions">
        <button type="button" className="appointments-reload" disabled={page === 0} onClick={() => setPage(current => current - 1)}>{labels.previous}</button>
        <button type="button" className="appointments-reload" disabled={!list.hasMore} onClick={() => setPage(current => current + 1)}>{labels.next}</button>
      </div>}
    </>}
    {caseId && details && item && <>
      <p>{displayAppointment(item)} {item.cancelled ? ` · ${labels.cancelled}` : ''}</p>
      <dl className="appointments-case-details">
        {staff && <>
          <dt>{labels.patient}</dt><dd><bdi>{item.firstName} {item.lastName}</bdi></dd>
          <dt>{copy.birthDate}</dt><dd><bdi>{item.birthDate}</bdi></dd>
          <dt>{copy.realEmail}</dt><dd><bdi>{item.email}</bdi></dd>
        </>}
        {item.topic && <><dt>{labels.topic}</dt><dd>{labels.topics[item.topic]}</dd></>}
        {item.note && <><dt>{labels.note}</dt><dd><bdi>{item.note}</bdi></dd></>}
      </dl>
      <h3>{labels.messages}</h3>
      {details.messages.length ? <ol className="appointments-messages">
        {details.messages.map(message => <li key={message.id}>
          <div className="appointments-message-heading">
            <strong>{message.role === 'staff' ? labels.practice : labels.patient}</strong>
            <time dateTime={new Date(message.createdAt * 1000).toISOString()}>
              {new Intl.DateTimeFormat(copy.locale, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Berlin' })
                .format(message.createdAt * 1000)}
            </time>
          </div>
          {message.body && <p dir="auto">{message.body}</p>}
          {message.fileId && <a className="appointments-reload" href={`/api/appointments/cases/file/${message.fileId}`} download>
            {labels.download} <bdi>{message.fileName}</bdi>
          </a>}
        </li>)}
      </ol> : <p>{labels.noMessages}</p>}
      <form className="appointments-form" onSubmit={send} key={caseId}>
        <label>{labels.message}<textarea name="body" rows={3} maxLength={3000} required={!staff} disabled={busy} /></label>
        {staff && <label>{labels.attachment}<input type="file" name="file" accept=".pdf,.jpg,.jpeg,.png" disabled={busy} /></label>}
        <button type="submit" className="appointments-primary" disabled={busy}>{busy ? copy.loading : labels.send}</button>
        <button type="button" className="appointments-reload" disabled={busy} onClick={() => setRevision(value => value + 1)}>{copy.retry}</button>
      </form>
    </>}
  </section>;
}
