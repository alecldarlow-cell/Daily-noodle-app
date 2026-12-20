/** The board's words and numbers, as board.html writes them. */
import { BOARD_TYPE, dayBefore, type BoardTypeId } from '@noodle/core';

import { shortDate } from '@/shared/time';

import type { DayRow, Outcome, OverallRow, PuzzleCard, RecordResult } from '../types';

/** Board links carry the link-preview version (board.html PREVIEW_V). */
const PREVIEW_V = '2';

/** A league's board on the website (board.html's invite link). The app's own shares use join.html (below). */
export function boardLink(code: string): string {
  return `https://dailynoodle.co.uk/board.html?join=${encodeURIComponent(code)}&v=${PREVIEW_V}`;
}

/**
 * The app's invite link (site SITE.md › App links): Android opens it in the app; a browser goes
 * on from join.html to board.html?join=CODE&v=2, as the website's own invite.
 */
export function inviteLink(code: string): string {
  return `https://dailynoodle.co.uk/join.html?c=${encodeURIComponent(code)}`;
}

/**
 * A leaderboard share's link (Alec, 29 Oct 2026, AF-010): join.html, which opens the app on
 * Android and, in a browser, goes on to board.html with the same puzzle and day.
 */
export function boardShareLink(code: string, p: string, d: string): string {
  return `${inviteLink(code)}&p=${encodeURIComponent(p)}&d=${encodeURIComponent(d)}`;
}

export function inviteText(name: string): string {
  return `Join ${name} on Daily Noodle: tap the link, pick a nickname, and your results go on our daily leaderboards.`;
}

export const MEDAL: Record<number, string> = { 1: '🥇', 2: '🥈', 3: '🥉' };

export function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** "Today", "Yesterday" or "Thu 22 Oct". */
export function dayName(iso: string, today: string): string {
  return iso === today ? 'Today' : iso === dayBefore(today) ? 'Yesterday' : shortDate(iso);
}

/** Seconds as m:ss (h:mm:ss from an hour). */
export function mmss(s: number | null | undefined): string {
  if (s == null) return '';
  const x = Math.round(s);
  const h = Math.floor(x / 3600);
  const m = Math.floor((x % 3600) / 60);
  const sec = x % 60;
  return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(sec).padStart(2, '0')}`;
}

const SCORED = new Set<BoardTypeId>(['tangle', 'borders', 'reckon']);

/** A row's result: the big figure and the small line under it. Records carry no outcome: finished. */
export function result(
  t: BoardTypeId,
  r: Pick<RecordResult, 'secs' | 'score' | 'mistakes'> & { outcome?: Outcome },
): { big: string; small: string } {
  // Tangle is a fixed 90-second round, so its time says nothing: points only (AF-025).
  if (SCORED.has(t))
    return {
      big: `${r.score == null ? '–' : r.score} pts`,
      small: t !== 'tangle' && r.secs ? mmss(r.secs) : '',
    };
  if (r.outcome === 'failed')
    return { big: t === 'link' ? 'Out of guesses' : 'Didn’t finish', small: '' };
  if (r.outcome === 'revealed') return { big: 'Revealed', small: '' };
  const small =
    t === 'link' ? (r.mistakes === 1 ? '1 mistake' : `${r.mistakes || 0} mistakes`) : '';
  return { big: mmss(r.secs), small };
}

/** "18 Oct", as the records write a day. */
export const dayMonth = (iso: string) => shortDate(iso).split(' ').slice(1).join(' ');

export const pts = (n: number) => `${n}${n === 1 ? ' pt' : ' pts'}`;

/** "19 Oct – 25 Oct" */
export function weekLabel(from: string, to: string): string {
  const dm = (iso: string) => shortDate(iso).split(' ').slice(1).join(' ');
  return `${dm(from)} – ${dm(to)}`;
}

/** Puzzles on a day: Tally joined the leagues on 5 Nov 2026, Tumbler on 21 Dec 2026 (board.html dayCount). */
export function dayCount(day: string): number {
  return day >= '2026-12-21' ? 10 : day >= '2026-11-05' ? 9 : 8;
}

/** Puzzles so far this week, up to the chosen day. */
export function weekDays(date: string, weekFrom: string): number {
  const from = Date.parse(`${weekFrom}T12:00:00Z`);
  const n = Math.round((Date.parse(`${date}T12:00:00Z`) - from) / 864e5) + 1;
  let sum = 0;
  for (let i = 0; i < Math.max(1, Math.min(7, n)); i++)
    sum += dayCount(new Date(from + i * 864e5).toISOString().slice(0, 10));
  return sum;
}

/** The puzzle of a type on a day, from the site's cards. */
export function puzzleOn(
  cards: readonly PuzzleCard[] | undefined,
  type: BoardTypeId,
  date: string,
) {
  return (cards || []).find((c) => c.type === type && c.date === date) ?? null;
}

/** "Share leaderboard" for one puzzle: the top five, then the league's link. */
export function shareDay(
  t: BoardTypeId,
  headline: string | null,
  date: string,
  ranked: DayRow[],
  league: { name: string; code: string },
): string {
  const T = BOARD_TYPE[t];
  const lines = [`🏆 ${T.emoji} ${headline ?? T.name} · ${shortDate(date)}`];
  for (const r of ranked.slice(0, 5)) {
    const res = result(t, r);
    lines.push(
      `${MEDAL[r.rank!] ?? `${r.rank}.`} ${r.nick} ${res.big}${res.small ? ` (${res.small})` : ''}`,
    );
  }
  if (ranked.length > 5) lines.push(`+${ranked.length - 5} more`);
  lines.push(`${league.name} leaderboard:`);
  return `${lines.join('\n')}\n${boardShareLink(league.code, t, date)}`;
}

/** "Share leaderboard" for All puzzles. */
export function shareAll(
  date: string,
  day: OverallRow[],
  league: { name: string; code: string },
): string {
  const lines = [`🏆 All puzzles · ${shortDate(date)}`];
  for (const r of day.slice(0, 5))
    lines.push(
      `${MEDAL[r.rank] ?? `${r.rank}.`} ${r.nick} ${pts(r.points)} (${r.completed}/${dayCount(date)})`,
    );
  if (day.length > 5) lines.push(`+${day.length - 5} more`);
  lines.push(`${league.name} leaderboard:`);
  return `${lines.join('\n')}\n${boardShareLink(league.code, 'all', date)}`;
}

/** The Monday card's top of the table: the medal places, five at most. */
export const recapRows = (week: OverallRow[]) => week.filter((r) => r.rank <= 3).slice(0, 5);

/** Whether `today` is a Monday, when last week's card shows. */
export const isMonday = (today: string) => new Date(`${today}T12:00:00Z`).getUTCDay() === 1;

/** The Monday card's share, as board.html writes it. */
export function shareRecap(
  league: { name: string; code: string },
  from: string,
  to: string,
  week: OverallRow[],
): string {
  const rows = recapRows(week);
  const lines = [`🏆 ${league.name} · ${weekLabel(from, to)}`];
  for (const r of rows) lines.push(`${MEDAL[r.rank] ?? `${r.rank}.`} ${r.nick} ${pts(r.points)}`);
  if (week.length > rows.length) lines.push(`+${week.length - rows.length} more`);
  lines.push(`${league.name} leaderboard:`);
  return `${lines.join('\n')}\n${boardShareLink(league.code, 'all', to)}`;
}

/**
 * The finish sheet's line about a result once it's on the board (dn-board.js showMoment):
 * a league record ("New" on the puzzle's own London day), else a personal best, else none.
 */
export function momentLine(
  m: { pb?: boolean; records?: readonly { name: string }[] | null } | null | undefined,
  typeName: string,
  fresh: boolean,
): { text: string; record: boolean } | null {
  if (!m) return null;
  if (m.records && m.records.length)
    return {
      text: `🏆 ${fresh ? 'New league record' : 'League record'} in ${m.records.map((l) => l.name).join(', ')}!`,
      record: true,
    };
  if (m.pb)
    return {
      text: `⭐ ${fresh ? 'New personal best' : 'Your personal best'} at ${typeName}!`,
      record: false,
    };
  return null;
}

/**
 * How fresh the board is (#287: pull to refresh went, so this says it instead): "Updated just
 * now" under a minute, then "Updated 2 min ago", "Updated 1 hr ago". A time a little ahead of
 * the clock (the phone's clock against the fetch) reads as just now.
 */
export function updatedText(at: number, now: number): string {
  const mins = Math.floor((now - at) / 60_000);
  if (mins < 1) return 'Updated just now';
  if (mins < 60) return `Updated ${mins} min ago`;
  return `Updated ${Math.floor(mins / 60)} hr ago`;
}
