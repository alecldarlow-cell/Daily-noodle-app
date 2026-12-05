/**
 * Sign-in and sync failures in the house's words. Supabase's own text ("Email rate limit
 * exceeded", "For security purposes…", a fetch error) never reaches the player: it is
 * read for what kind of failure it was, and the player sees one of these lines.
 */
export const AUTH_WORDS = {
  rateLimit: 'Too many sign-in emails just now. Wait a minute, then try again.',
  badEmail: 'That doesn’t look like an email address.',
  expired: 'That sign-in link has expired or was already used.',
  offline: 'Couldn’t reach the server. Check your connection and try again.',
  wrong: 'Something went wrong. Please try again.',
  codeShape: 'Type the code from the email: just its numbers.',
  badCode: 'That code is wrong or has expired. Use the newest email, or send a new one.',
  otherPhone:
    'That link doesn’t match this phone’s latest request. Open the newest email on the phone you asked from, or type its code instead.',
} as const;

/** A failure already in the house's words (the email check, "not available in this build"). */
export class AccountError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AccountError';
  }
}

/** The house's line for a message from Supabase (or a failed request). */
export function authMessage(raw: string | null | undefined): string {
  const m = (raw ?? '').toLowerCase();
  if (/rate limit|too many|only request this after|security purposes/.test(m))
    return AUTH_WORDS.rateLimit;
  if (/network|fetch|timed? ?out|offline|connection/.test(m)) return AUTH_WORDS.offline;
  if (/expired|otp|(invalid|bad).*(link|token|grant|jwt|session)|access_denied/.test(m))
    return AUTH_WORDS.expired;
  if (/email/.test(m) && /invalid|valid|format/.test(m)) return AUTH_WORDS.badEmail;
  return AUTH_WORDS.wrong;
}

/**
 * The house's line when the link's code can't be redeemed (5 Dec 2026): no secret for it on
 * this phone (asked for on another phone, by an older version, or an earlier email), which
 * Supabase reports as a missing verifier, a challenge that doesn't match or an unknown flow.
 */
export function linkMessage(raw: string | null | undefined): string {
  const m = (raw ?? '').toLowerCase();
  if (/verifier|code challenge|flow state|auth code/.test(m) && !/expired/.test(m))
    return AUTH_WORDS.otherPhone;
  return authMessage(raw);
}

/** What to show for any failure: our own words as they are, anything else by its kind. */
export function sayAccountError(e: unknown): string {
  if (e instanceof AccountError) return e.message;
  return authMessage(e instanceof Error ? e.message : null);
}

/** The house's line when a typed code is refused (#215): a code, not a link, went wrong. */
export function codeMessage(raw: string | null | undefined): string {
  const said = authMessage(raw);
  return said === AUTH_WORDS.expired ? AUTH_WORDS.badCode : said;
}
