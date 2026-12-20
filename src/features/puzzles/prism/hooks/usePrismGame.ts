import type { SaveStore } from '@noodle/core';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { strongest, useHapticDiff, type Buzz } from '@/shared/haptics';
import { announceFinish, usePuzzleVisit } from '@/shared/results';
import { usePuzzleClock } from '@/shared/start-card';
import { appStorage, saves as appSaves, type CachedStorage } from '@/shared/storage';

import type { PuzzleFile } from '../../types';
import {
  anyDone,
  commitFinish,
  liveStreak,
  recordTime,
  reopenInfo,
  restoreCur,
  saveCur,
  type FinishInfo,
} from '../finishing';
import {
  apply,
  done,
  init,
  restoreDone,
  REVEALED_MSG,
  SAVE_KEY,
  savesAfter,
  solvedMsg,
  timerText,
  type Move,
  type PrismData,
  type PrismState,
} from '../model';

export type Phase = 'start' | 'play' | 'finished';

interface Deps {
  store?: CachedStorage;
  saves?: SaveStore;
  now?: () => number;
}

/** What a Prism move feels like: solved, a wrong check, or a tap that did something. */
function prismFeel(prev: PrismState, next: PrismState): Buzz | null {
  return strongest(
    next.solved && !prev.solved && 'success',
    next.shakes > prev.shakes && 'error',
    (next.beams > prev.beams || next.guess !== prev.guess) && 'tap',
  );
}

/**
 * One Prism board being played: the model's state, the clock, the start card and the finish.
 * The clock starts on Play and stops while the app is away. A part-played board is kept in
 * `digi-prism-v1.rounds` as the page keeps it, so it carries across the website and the app.
 * A Check that solves, or the second Reveal, saves the result and opens the sheet at once.
 */
export function usePrismGame(file: PuzzleFile<PrismData>, deps: Deps = {}) {
  const store = deps.store ?? appStorage;
  const saves = deps.saves ?? appSaves;
  const now = deps.now ?? Date.now;
  const id = file.data.id;

  const [opened] = useState(() => {
    const rec = saves.getDone(SAVE_KEY, id);
    const t = now();
    const streak = liveStreak(store, t);
    if (rec) {
      const time = recordTime(rec);
      return {
        streak,
        first: false,
        done: {
          state: restoreDone(file.data, rec, time),
          info: reopenInfo(file.data, rec, store, t),
        },
        resumed: null,
      };
    }
    return { streak, first: !anyDone(store), done: null, resumed: restoreCur(store, file.data) };
  });
  const { resumed } = opened;
  const [state, setState] = useState<PrismState>(
    () => opened.done?.state ?? resumed?.state ?? init(file.data),
  );
  const [phase, setPhase] = useState<Phase>(opened.done ? 'finished' : 'start');
  const [info, setInfo] = useState<FinishInfo | null>(opened.done?.info ?? null);
  const [begun, setBegun] = useState(false);
  const [endSecs, setEndSecs] = useState<number | null>(null);
  useHapticDiff(state, prismFeel);

  const { secs, readExact: read } = usePuzzleClock(begun && endSecs === null && !opened.done, {
    now,
    initial: resumed?.secs,
  });

  const finished = useRef(!!opened.done);
  useEffect(() => {
    if (!done(state) || finished.current) return;
    finished.current = true;
    const clock = read();
    setEndSecs(clock);
    const f = commitFinish(state, clock, !!resumed, opened.streak, saves, store, now());
    if (f.first) announceFinish({ path: file.path, type: null, detail: f.detail });
    setInfo(f);
    setState((s) => ({ ...s, msg: s.revealed ? REVEALED_MSG : solvedMsg(s, f.time), bad: false }));
    setPhase('finished');
  }, [state, read, saves, store, now, file.path, resumed, opened.streak]);

  // The board is written after each move the page saves after, when the app goes away, and on leaving.
  const keep = useRef(() => {});
  const saved = useRef<PrismState>(state);
  useEffect(() => {
    keep.current = () => {
      if (!finished.current && begun) saveCur(store, state, read(), saves, now());
    };
    if (savesAfter(saved.current, state)) keep.current();
    saved.current = state;
  }, [state, begun, read, saves, store, now]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st !== 'active') keep.current();
    });
    return () => {
      sub?.remove();
      keep.current();
    };
  }, []);

  const dispatch = useCallback((m: Move) => {
    // A shine, a square, a hint or a check starts the clock if Play somehow didn't, as the page's does.
    if (m.t !== 'reveal') setBegun(true);
    setState((s) => apply(s, m));
  }, []);

  const start = usePuzzleVisit(file.path, null, !!opened.done || !!resumed, 'logic-prism');
  const play = useCallback(() => {
    start();
    setBegun(true);
    setPhase('play');
  }, [start]);

  return {
    state,
    phase,
    info,
    streak: info?.streak ?? opened.streak,
    resumed: !!resumed,
    /** No Prism finished on this phone yet: "How beams behave" starts open. */
    firstEver: opened.first && !resumed,
    clock: opened.done ? opened.done.info.time : timerText(endSecs ?? secs),
    dispatch,
    play,
  };
}
