import type { SaveStore } from '@noodle/core';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { strongest, useHapticDiff, type Buzz } from '@/shared/haptics';
import { announceFinish, usePuzzleVisit } from '@/shared/results';
import { usePuzzleClock } from '@/shared/start-card';
import { appStorage, saves as appSaves, type CachedStorage } from '@/shared/storage';

import type { PuzzleFile } from '../../types';
import {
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
  init,
  restoreDone,
  SAVE_KEY,
  savesAfter,
  sortedMsg,
  timerText,
  type Move,
  type QueueData,
  type QueueState,
} from '../model';

export type Phase = 'start' | 'play' | 'finished';

interface Deps {
  store?: CachedStorage;
  saves?: SaveStore;
  now?: () => number;
}

function queueFeel(prev: QueueState, next: QueueState): Buzz | null {
  return strongest(
    next.solved && !prev.solved && 'success',
    next.shakes > prev.shakes && 'error',
    (next.sel !== prev.sel || next.swaps !== prev.swaps || next.ticked !== prev.ticked) && 'tap',
  );
}

/**
 * One Queue being played: the model's state, the clock, the start card and the finish. The
 * clock starts on Play and stops while the app is away. A part-sorted queue is kept in
 * `digi-queue-v1.rounds` as the page keeps it. A Check that sorts it saves and opens the sheet.
 */
export function useQueueGame(file: PuzzleFile<QueueData>, deps: Deps = {}) {
  const store = deps.store ?? appStorage;
  const saves = deps.saves ?? appSaves;
  const now = deps.now ?? Date.now;
  const id = file.data.id;

  const [opened] = useState(() => {
    const rec = saves.getDone(SAVE_KEY, id);
    const t = now();
    if (rec) {
      const time = recordTime(rec);
      return {
        streak: liveStreak(store, t),
        done: {
          state: restoreDone(file.data, rec, time),
          info: reopenInfo(file.data, rec, store, t),
        },
        resumed: null,
      };
    }
    return { streak: liveStreak(store, t), done: null, resumed: restoreCur(store, file.data) };
  });
  const { resumed } = opened;
  const [state, setState] = useState<QueueState>(
    () => opened.done?.state ?? resumed?.state ?? init(file.data),
  );
  const [phase, setPhase] = useState<Phase>(opened.done ? 'finished' : 'start');
  const [info, setInfo] = useState<FinishInfo | null>(opened.done?.info ?? null);
  const [begun, setBegun] = useState(false);
  const [endSecs, setEndSecs] = useState<number | null>(null);
  useHapticDiff(state, queueFeel);

  const { secs, readExact: read } = usePuzzleClock(begun && endSecs === null && !opened.done, {
    now,
    initial: resumed?.secs,
  });

  const finished = useRef(!!opened.done);
  useEffect(() => {
    if (!state.solved || finished.current) return;
    finished.current = true;
    const clock = read();
    setEndSecs(clock);
    const f = commitFinish(state, clock, !!resumed, saves, store, now());
    if (f.first) announceFinish({ path: file.path, type: null, detail: f.detail });
    setInfo(f);
    setState((s) => ({ ...s, msg: sortedMsg(f.hero), bad: false }));
    setPhase('finished');
  }, [state, read, saves, store, now, file.path, resumed]);

  const keep = useRef(() => {});
  const saved = useRef<QueueState>(state);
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
    // A tap on a person or Check starts the clock if Play somehow didn't; a clue doesn't (the page's).
    if (m.t !== 'clue') setBegun(true);
    setState((s) => apply(s, m));
  }, []);

  const start = usePuzzleVisit(file.path, null, !!opened.done || !!resumed, 'logic-queue');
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
    clock: opened.done ? opened.done.info.hero : timerText(endSecs ?? secs),
    dispatch,
    play,
  };
}
