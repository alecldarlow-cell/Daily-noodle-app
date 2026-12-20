/**
 * The native half of the differential replay for Rule: the model on a fake clock, reporting the
 * board after every move and the finish in the shape `scripts/replay.js` reads from the page.
 * The clock starts on Play and its text moves on a 250 ms tick.
 */
import { createSaveStore, type KV } from '@noodle/core';

import { streakLine } from '@/shared/finish-sheet/rules';

import { commitFinish, liveStreak, reopenInfo, restoreCur, saveCur } from './finishing';
import {
  apply,
  foundMsg,
  init,
  paint,
  ruleNumber,
  SAVE_KEY,
  savesAfter,
  STREAK_KEY,
  text,
  timerText,
  type RuleData,
  type RuleState,
} from './model';
import type { Scenario } from './oracle';

const TICK_MS = 250;

export interface Snapshot {
  /** Each tile: L lit, O not lit, . untested. */
  tiles: string;
  /** Each rule: its class, its words, its ✕ (X pressed, x not, - none). */
  opts: string;
  tests: string;
  parline: string;
  msg: string;
  bad: boolean;
  timer: string;
  streak: string;
  sheet: boolean;
}

export function snapshot(s: RuleState, timer: string, streak: number, sheet: boolean): Snapshot {
  const pt = paint(s);
  return {
    tiles: pt.tiles.map((c) => (c === 'lit' ? 'L' : c === 'off' ? 'O' : '.')).join(''),
    opts: pt.opts
      .map((o, i) => `${o.cls}:${text(s.p.options[i]!)}:${o.xb === null ? '-' : o.xb ? 'X' : 'x'}`)
      .join('|'),
    tests: String(pt.tests),
    parline: pt.parline,
    msg: s.msg,
    bad: s.bad,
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

const line = (n: number) => streakLine([{ value: n, label: 'day streak' }], 'Rule');

export function simulate(
  data: RuleData,
  sc: Scenario,
  openAt: number,
  playAt: number,
  firstAt: number,
) {
  const kv = memoryKV(sc.seed);
  let clockNow = openAt;
  const saves = createSaveStore(kv, { now: () => clockNow });
  let streak = liveStreak(kv, openAt);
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
    if (state.solved && !before.solved) {
      ended = commitFinish(state, elapsed, !!resumed, saves, kv, now);
      streak = ended.streak;
      state = { ...state, msg: foundMsg(state), bad: false };
    }
    now += step.ms;
    const ticks = Math.floor((now - playAt) / TICK_MS);
    snaps.push(
      snapshot(
        state,
        ended ? ended.time : timerText(base + (ticks * TICK_MS) / 1000),
        streak,
        !!ended,
      ),
    );
  }
  if (!ended) throw new Error(`simulate: ${sc.variant} never solved ${data.id}`);
  const final = {
    save: JSON.parse(kv.getItem(SAVE_KEY) || 'null') as unknown,
    streak: JSON.parse(kv.getItem(STREAK_KEY) || 'null') as unknown,
    end: ended.detail,
    share: ended.share,
    note: ended.note,
    hero: ended.hero,
    time: ended.time,
    title: 'Solved',
    kick: `Rule ${ruleNumber(data.id)}`,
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
