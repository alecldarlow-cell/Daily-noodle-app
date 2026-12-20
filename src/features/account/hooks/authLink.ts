/**
 * The sign-in link arrives back in the app as dailynoodle://auth?code=… (Supabase's email
 * link with redirect_to the app, PKCE flow from 5 Dec 2026). Read the code, or the error
 * Supabase put there instead.
 *
 * A link carrying the session itself (#access_token=…&refresh_token=…, what the app asked
 * for before 5 Dec 2026) is refused as `stale`: anyone can make such a link, so taking one
 * would let a link sign this phone into somebody else's account.
 */
export type AuthLink =
  | { ok: true; code: string }
  | { ok: false; error: string }
  | { ok: false; stale: true }
  | null;

export function readAuthLink(url: string | null | undefined): AuthLink {
  // Only links to the app's auth path: dailynoodle://auth, …/--/auth in development builds.
  if (!url || !/:\/\/(?:[^#?]*\/)?auth(?:[/?#]|$)/.test(url)) return null;
  const params = new URLSearchParams();
  const hash = url.split('#')[1] ?? '';
  const query = url.split('#')[0]!.split('?')[1] ?? '';
  for (const part of [query, hash]) new URLSearchParams(part).forEach((v, k) => params.set(k, v));
  const err = params.get('error_description') || params.get('error');
  if (err) return { ok: false, error: err.replace(/\+/g, ' ') };
  const code = params.get('code');
  if (code) return { ok: true, code };
  if (params.get('access_token') || params.get('refresh_token')) return { ok: false, stale: true };
  return null;
}
