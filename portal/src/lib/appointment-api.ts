import type { AppointmentCopy } from './appointment-copy';

export class AppointmentError extends Error {
  constructor(readonly code: string) { super(code); }
}

export async function api<T>(route: string, body?: object, signal?: AbortSignal, idempotencyKey?: string): Promise<T> {
  const controller = new AbortController();
  const abort = () => controller.abort(signal?.reason);
  if (signal?.aborted) abort();
  signal?.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(() => controller.abort(new AppointmentError('REQUEST_TIMEOUT')), 20_000);
  const headers = new Headers();
  if (idempotencyKey) headers.set('Idempotency-Key', idempotencyKey);
  const multipart = body instanceof FormData;
  if (body && !multipart) headers.set('Content-Type', 'application/json');

  try {
    const response = await fetch(`/api/appointments/${route}`, {
      signal: controller.signal,
      headers,
      ...(body && { method: 'POST', body: multipart ? body : JSON.stringify(body) }),
    });
    const result = await response.json();
    if (!response.ok) throw new AppointmentError(result.error ?? 'SERVER_ERROR');
    return result as T;
  } catch (error) {
    if (controller.signal.reason instanceof AppointmentError) throw controller.signal.reason;
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

export function errorMessage(copy: AppointmentCopy, error: unknown) {
  const messages: Record<string, string> = copy.errors;
  return error instanceof AppointmentError ? messages[error.code] ?? copy.genericError : copy.genericError;
}

export function formatDay(date: string, locale: string) {
  return new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC', calendar: 'gregory' })
    .format(new Date(`${date}T12:00:00Z`));
}

export function formatTime(minute: number) {
  return `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
}

