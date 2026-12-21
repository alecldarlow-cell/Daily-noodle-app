/**
 * The native half of the differential replay: plays a scenario's moves through the model on
 * a fake clock, as the screen does on a real one, and reports the board after every move and
 * the finish in the shape `scripts/replay.js` reads from the page. The clock follows the
 * page's: it starts on Play and its text moves on a 250 ms tick. A Check that solves, or the
 * second Reveal, finishes at once.
 */
import { createSaveStore, type KV } from '@noodle/core';

import { streakLine } from '@/shared/finish-sheet/rules';

import { commitFinish, liveStreak, reopenInfo, restoreCur, saveCur } from './finishing';
import {
  apply,
  CS,
  done,
  init,
  paint,
  PR,
  prismNumber,
  prismPts,
  ptsAttr,
  REVEALED_MSG,
  SAVE_KEY,
  savesAfter,
  solvedMsg,
  STREAK_KEY,
  timerText,
  type PrismData,
  type PrismState,
} from './model';
import type { Scenario } from './oracle';

const TICK_MS = 250;

export interface Snapshot {
  /** Every port: `T0=.` an arrow, `T1=2` a pair, `B3=R`; `!` when ringed red. */
  ports: string;
  /** Every prism drawn, in the page's order: its class and its triangle's points. */
  prisms: string;
  /** Every beam drawn (once the board is done): its colour and its points. */
  beams: string;
  score: string;
  placed: string;
  msg: string;
  bad: boolean;
  hintOff: boolean;
  checkOff: boolean;
  revealHidden: boolean;
  revealText: string;
  timer: string;
  streak: string;
  sheet: boolean;
}

export function snapshot(s: PrismState, timer: string, streak: number, sheet: boolean): Snapshot {
  const pt = paint(s);
  const n = s.p.n;
  return {
    ports: pt.ports
      .map((q) => `${q.port}=${q.mark === '' ? '.' : q.mark}${q.ring ? '!' : ''}`)
      .join(' '),
    prisms: pt.prisms
      .map(
        (z) =>
          `${z.cls} ${ptsAttr(prismPts(PR + (z.cell % n) * CS, PR + Math.floor(z.cell / n) * CS, CS, z.o))}`,
      )
      .join('|'),
    beams: pt.beams.map((b) => `${b.colour} ${b.pts.map((q) => q.join(',')).join(' ')}`).join('|'),
    score: String(pt.score),
    placed: pt.placed,
    msg: s.msg,
    bad: s.bad,
    hintOff: pt.off,
    checkOff: pt.off,
    revealHidden: pt.off,
    revealText: s.sure ? 'Tap again to reveal' : 'Reveal the answer',
    timer,
    streak: String(streak),
    sheet,
  };
}

export function memoryKV(seed: Record<string, unknown> = {}): KV {
  const m = new Map<string, string>();
  for (const [k, v] of Object.entries(seed)) m.set(k, JSON.stringify(v));
  return {
    getItem: (k) => (m.has(k) ? m.get(k)! : null),
    setItem: (k, v) => void m.set(k, String(v)),
  };
}

const line = (n: number) => streakLine([{ value: n, label: 'day streak' }], 'Prism');

export function simulate(
  data: PrismData,
  sc: Scenario,
  openAt: number,
  playAt: number,
  firstAt: number,
) {
  const kv = memoryKV(sc.seed);
  let clockNow = openAt;
  const saves = createSaveStore(kv, { now: () => clockNow });
  const opened = liveStreak(kv, openAt);
  let streak = opened;
  const resumed = restoreCur(kv, data);
  let state = resumed?.state ?? init(data);
  const base = resumed?.secs ?? 0;
  let now = firstAt;
  let ended: ReturnType<typeof commitFinish> | null = null;
  const snaps: Snapshot[] = [];
  for (const step of sc.steps) {
    const before = state;
    state = apply(state, step.move);
    clockNow = now;
    const elapsed = base + (now - playAt) / 1000;
    if (savesAfter(before, state)) saveCur(kv, state, elapsed, saves, now);
    if (done(state) && !done(before)) {
      ended = commitFinish(state, elapsed, !!resumed, opened, saves, kv, now);
      streak = ended.streak;
      state = {
        ...state,
        msg: state.revealed ? REVEALED_MSG : solvedMsg(state, ended.time),
        bad: false,
      };
    }
    now += step.ms;
    const ticks = Math.floor((now - playAt) / TICK_MS);
    const timer = ended ? ended.time : timerText(base + (ticks * TICK_MS) / 1000);
    snaps.push(snapshot(state, timer, streak, !!ended));
  }
  if (!ended) throw new Error(`simulate: ${sc.variant} never finished ${data.id}`);
  const final = {
    save: JSON.parse(kv.getItem(SAVE_KEY) || 'null') as unknown,
    streak: JSON.parse(kv.getItem(STREAK_KEY) || 'null') as unknown,
    end: ended.detail,
    share: ended.share,
    note: ended.note,
    hero: ended.hero,
    time: ended.time,
    title: ended.title,
    kick: `Prism ${prismNumber(data.id)}`,
    streakLine: line(ended.streak),
  };
  let reopened: Pick<typeof final, 'share' | 'note' | 'hero' | 'time' | 'streakLine'> | null = null;
  if (sc.reopen) {
    const r = reopenInfo(data, saves.getDone(SAVE_KEY, data.id)!, kv, now);
    reopened = {
      share: r.share,
      note: r.note,
      hero: r.hero,
      time: r.time,
      streakLine: line(r.streak),
    };
  }
  return { snaps, final, reopened };
}
