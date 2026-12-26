/** The published site the app reads from. */
export const SITE = 'https://dailynoodle.co.uk';

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly url: string,
  ) {
    super(`HTTP ${status} for ${url}`);
  }
}

/** GET a JSON file from the site, bypassing HTTP caches, with a time limit. */
export async function getJson<T = unknown>(path: string, timeoutMs = 15_000): Promise<T> {
  const url = `${SITE}/${path.replace(/^\//, '')}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { 'Cache-Control': 'no-cache' } });
    if (!res.ok) throw new HttpError(res.status, url);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Whether a failed load looks like the phone being offline, rather than the site answering
 * badly: fetch's own network failure or our time limit running out. Expo's fetch, which the
 * app runs on, reports both as a plain Error reading "fetch failed: …" (its FetchError);
 * React Native's own reported a TypeError, "Network request failed". A server error or a broken file is not "No connection".
 * (The phone's network status, from NetInfo, only says when to try again: shared/query, R6.)
 */
export function isConnectionError(e: unknown): boolean {
  if (e instanceof HttpError) return false;
  if (e instanceof Error && e.name === 'AbortError') return true;
  if (e instanceof Error && e.message.startsWith('fetch failed: ')) return true;
  return e instanceof TypeError && /network|fetch|internet|offline/i.test(e.message);
}
