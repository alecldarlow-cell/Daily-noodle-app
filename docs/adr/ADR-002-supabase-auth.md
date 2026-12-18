# ADR-002: Supabase Auth (magic links), not hand-rolled bcrypt/JWT

- Status: accepted, 24 Oct 2026 (Alec)
- Deviates from: Piers' Technical Requirements §1.1 Auth Rules (development)

## Context

Sign-in is optional and exists only so saves and streaks can follow a player between
phones (WP7). Magic-link Supabase Auth already protects the site's `admin.html`.
Piers' doc names Supabase Auth as the production intent (§9).

## Decision

Use Supabase Auth email magic links on web and app. No passwords are stored.

## Consequences

No password storage or reset flow to build; one auth system across the site and app.

## Update, 28 Nov 2026 (Alec, #215)

The same sign-in email also carries Supabase's one-time code, and the app can take it
(`verifyOtp`, type `email`), for when the link opens on another device and for App Review on
iPhone. Still no passwords. The app's code box stays hidden until the site's `features.json`
says `"signInCode": true`, which follows the email templates gaining `{{ .Token }}`.

## Update, 5 Dec 2026 (Alec, security review)

The app asks for its sign-in link with Supabase's PKCE flow (`flowType: 'pkce'`). The link
now returns to `dailynoodle://auth?code=…` with a one-use code, and only the phone that
asked holds the secret that redeems it. Before this the link carried the session itself
(`#access_token=…`), which another Android app registered for `dailynoodle://` could have
read, and any link of that shape signed the app in without asking. Links carrying a session
are now refused. The typed code is unchanged and is the way in when the link opens on
another phone. The website keeps the implicit flow: its link lands on an https page only it
can read. No new dependency. The phone has no WebCrypto, so supabase-js uses its built-in
fallback (a random verifier and the `plain` challenge method); the link still carries only
the code.
