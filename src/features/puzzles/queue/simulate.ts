/**
 * The native half of the differential replay for Queue: the model on a fake clock, reporting
 * the board after every move and the finish in the shape `scripts/replay.js` reads from the
 * page. The clock starts on Play and its text moves on a 250 ms tick.
 */
import { createSaveStore, type KV } from '@noodle/core';

import { streakLine } from '@/shared/finish-sheet/rules';

import { commitFinish, liveStreak, reopenInfo, restoreCur, saveCur } from './finishing';
import {
  apply,
  clueText,
  init,
  queueNumber,
  SAVE_KEY,
  savesAfter,
  sortedMsg,
  STREAK_KEY,
  timerText,
  type QueueData,
  type QueueState,
} from './model';
import type { Scenario } from './oracle';

const TICK_MS = 250;

export interface Snapshot {
  /** Front to back: each person's name, with * on the one picked. */
  queue: string;
  /** Each clue's words, with ✓ on a ticked one. */
  clues: string;
  msg: string;
  bad: boolean;
  timer: string;
  streak: string;
  sheet: boolean;
}

export function snapshot(s: QueueState, timer: string, streak: number, sheet: boolean): Snapshot {
  return {
    queue: s.order.map((i, pos) => `${s.p.people[i]!.name}${s.sel === pos ? '*' : ''}`).join(' '),
    clues: s.p.clues
      .map((cl, i) => `${s.ticked.includes(i) ? '✓' : ''}${clueText(s.p, cl)}`)
      .join('|'),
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

const line = (n: number) => streakLine([{ value: n, label: 'day streak' }], 'Queue');

export function simulate(
  data: QueueData,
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
      state = { ...state, msg: sortedMsg(ended.hero), bad: false };
    }
    now += step.ms;
    const ticks = Math.floor((now - playAt) / TICK_MS);
    snaps.push(
      snapshot(
        state,
        ended ? ended.hero : timerText(base + (ticks * TICK_MS) / 1000),
        streak,
        !!ended,
      ),
    );
  }
  if (!ended) throw new Error(`simulate: ${sc.variant} never sorted ${data.id}`);
  const final = {
    save: JSON.parse(kv.getItem(SAVE_KEY) || 'null') as unknown,
    streak: JSON.parse(kv.getItem(STREAK_KEY) || 'null') as unknown,
    end: ended.detail,
    share: ended.share,
    note: ended.note,
    hero: ended.hero,
    title: 'Sorted',
    kick: `Queue ${queueNumber(data.id)}`,
    streakLine: line(ended.streak),
  };
  let reopened: Pick<typeof final, 'share' | 'note' | 'hero' | 'streakLine'> | null = null;
  if (sc.reopen) {
    const r = reopenInfo(data, saves.getDone(SAVE_KEY, data.id)!, kv, now);
    reopened = { share: r.share, note: r.note, hero: r.hero, streakLine: line(r.streak) };
  }
  return { snaps, final, reopened };
}
