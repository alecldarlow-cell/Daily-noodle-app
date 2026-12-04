import type { SaveStore } from '@noodle/core';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useHapticDiff } from '@/shared/haptics';
import { announceFinish, usePuzzleVisit } from '@/shared/results';
import { usePuzzleClock } from '@/shared/start-card';
import { appStorage, saves as appSaves, type CachedStorage } from '@/shared/storage';

import { isMoveOf, resumeRound, useKeepRound, type MoveSpec } from '../../progress';
import type { PuzzleFile } from '../../types';
import { commitFinish, liveStreak, reopenInfo, type FinishInfo } from '../finishing';
import {
  apply,
  init,
  recordTime,
  restore,
  SAVE_KEY,
  timerText,
  type Move,
  type PathData,
  type PathState,
} from '../model';
import { pathFeel } from './feel';
import { SHEET_DELAY_MS } from '../simulate';

export type Phase = 'start' | 'play' | 'finished';

/** Every move Path's model takes, for reading a kept round back. */
const MOVES: MoveSpec = { cell: { r: 'number', c: 'number' }, undo: {}, hint: {} };
const isMove = (x: unknown): x is Move => isMoveOf(MOVES, x);

interface Deps {
  store?: CachedStorage;
  saves?: SaveStore;
  now?: () => number;
}

/**
 * One Path being played: the model's state, the clock, the start card and the finish.
 * The clock waits at zero on the start card and starts on Play (SITE.md › Players: Path
 * and Link clocks start on Play), or on the first tap if Play was somehow skipped. On
 * the last square the result is saved (first kept), the streak bumped, and the finish
 * announced with the tracker's detail; the sheet rises 0.9 s later. A puzzle already
 * finished opens on its sheet with its saved time and never announces again. The clock
 * stops while the app is away (Alec's call, 26 Oct 2026: the page's wall clock counted
 * time in another app). A round left unfinished is kept (progress.ts) and opens again on
 * its board, at its time, with no start card.
 */
export function usePathGame(file: PuzzleFile<PathData>, deps: Deps = {}) {
  const store = deps.store ?? appStorage;
  const saves = deps.saves ?? appSaves;
  const now = deps.now ?? Date.now;
  const id = file.data.id;

  const [opened] = useState(() => {
    const rec = saves.getDone(SAVE_KEY, id);
    const t = now();
    return {
      streak: liveStreak(store, t),
      done: rec
        ? {
            state: restore(file.data, rec),
            info: reopenInfo(restore(file.data, rec), rec, store, t, file.date),
            time: recordTime(rec),
          }
        : null,
    };
  });
  const [resumed] = useState(() =>
    opened.done ? null : resumeRound(store, 'path', id, init(file.data), apply, isMove),
  );
  const moves = useRef<Move[]>(resumed?.moves ?? []);
  const [state, setState] = useState<PathState>(
    () => opened.done?.state ?? resumed?.state ?? init(file.data),
  );
  const [phase, setPhase] = useState<Phase>(opened.done ? 'finished' : resumed ? 'play' : 'start');
  const [info, setInfo] = useState<FinishInfo | null>(opened.done?.info ?? null);
  const [streak, setStreak] = useState(opened.streak);
  const [begun, setBegun] = useState(!!resumed);
  useHapticDiff(state, pathFeel);

  const begin = useCallback(() => setBegun(true), []);
  const { secs, read } = usePuzzleClock(begun && !state.solved, {
    now,
    initial: resumed?.secs,
  });
  useKeepRound({
    store,
    type: 'path',
    id,
    moves,
    read,
    live: !opened.done && begun && !state.solved,
    done: !!info,
    state,
  });
  const [endSecs, setEndSecs] = useState<number | null>(null);

  const finished = useRef(!!opened.done);
  useEffect(() => {
    if (!state.solved || finished.current) return;
    finished.current = true;
    const at = now();
    const clock = read();
    setEndSecs(clock);
    const f = commitFinish(state, clock, saves, store, at, file.date);
    if (f.first) announceFinish({ path: file.path, type: 'path', detail: f.detail });
    setStreak(f.streak);
    setInfo(f);
  }, [state, read, saves, store, now, file.path, file.date]);

  useEffect(() => {
    if (!info || phase !== 'play') return;
    const t = setTimeout(() => setPhase('finished'), SHEET_DELAY_MS);
    return () => clearTimeout(t);
  }, [info, phase]);

  // The clock starts on Play; a tap starts it too, as the page's fallback does.
  const dispatch = useCallback(
    (m: Move) => {
      if (m.t !== 'undo') begin();
      moves.current.push(m);
      setState((s) => apply(s, m));
    },
    [begin],
  );
  // Play on the start card is the page's start; a finished puzzle reopened is not.
  // A resumed round was started when it was first played.
  const start = usePuzzleVisit(file.path, 'path', !!opened.done || !!resumed);
  const play = useCallback(() => {
    start();
    begin();
    setPhase('play');
  }, [begin, start]);

  return {
    state,
    phase,
    info,
    streak,
    clock: opened.done ? opened.done.time : timerText(endSecs ?? secs),
    dispatch,
    play,
  };
}
