import { londonDay } from '@noodle/core';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import { onFinish, type PuzzleFinish } from '@/shared/results';
import { appStorage } from '@/shared/storage';
import { mockSite, renderWithProviders, sharedLine } from '@/shared/testing';

import { CUR_H, LIST_H, tileRects } from '../components/TangleBoard';
import { dayCard, TangleScreen } from '../components/TangleScreen';
import { KEY } from '../model';
import { findPath } from '../oracle';
import { file19, tangle19 } from './fixtures';
import { dayHead } from '@/shared/time';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) },
  // players count Android's Back only while on show (usePlayerExit)
  useIsFocused: () => true,
}));
const mockRouter = (jest.requireMock('expo-router') as { router: Record<string, jest.Mock> })
  .router;
// Each test plays a round through the screen, many steps of the fake clock; a busy
// machine can take longer than Jest's 5 s default.
jest.setTimeout(30_000);

const SIDE = 400;
const rects = tileRects(SIDE);
const at = (i: number) => ({
  nativeEvent: {
    locationX: rects[i]!.left + rects[i]!.width / 2,
    locationY: rects[i]!.top + rects[i]!.height / 2,
  },
});

/** Let `ms` pass on the fake clock in short steps (the board ticks every 100 ms). */
async function run(ms: number) {
  for (let t = 0; t < ms; t += 500)
    await act(async () => {
      jest.advanceTimersByTime(Math.min(500, ms - t));
    });
}
async function layOut() {
  await fireEvent(screen.getByTestId('tangle-board-wrap'), 'layout', {
    nativeEvent: { layout: { width: SIDE, height: SIDE, x: 0, y: 0 } },
  });
}
async function trace(w: string) {
  const p = findPath(tangle19, w)!;
  const grid = screen.getByTestId('tangle-grid');
  await fireEvent(grid, 'responderGrant', at(p[0]!));
  for (const i of p.slice(1)) await fireEvent(grid, 'responderMove', at(i));
  await fireEvent(grid, 'responderRelease', at(p.at(-1)!));
}

let finishes: PuzzleFinish[] = [];
let off = () => {};
let appState: ((s: AppStateStatus) => void)[] = [];
const setAppState = (s: AppStateStatus) => appState.forEach((fn) => fn(s));
beforeEach(() => {
  for (const k of appStorage.keys()) appStorage.setItem(k, 'null');
  jest.clearAllMocks();
  jest.useFakeTimers();
  finishes = [];
  appState = [];
  off = onFinish((f) => finishes.push(f));
  mockSite({});
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_e, fn) => {
    appState.push(fn as (s: AppStateStatus) => void);
    return { remove: () => undefined } as ReturnType<typeof AppState.addEventListener>;
  });
});
afterEach(async () => {
  off();
  await run(500);
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('GIVEN a Tangle not yet played', () => {
  it('THEN its home card offers the round, and the round plays to its result', async () => {
    await renderWithProviders(<TangleScreen file={file19} />);
    expect(screen.getByText(dayHead('Tangle', file19.date, londonDay()))).toBeOnTheScreen();
    expect(screen.getByText('No. 19, Sunday, 25 October')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('play-card'));
    await layOut();
    expect(screen.getByTestId('tangle-count')).toHaveTextContent('3');
    await run(3100);
    expect(screen.getByTestId('tangle-current')).toHaveTextContent(
      'Drag across letters, or tap them',
    );
    await trace('ago');
    expect(screen.getByTestId('tangle-toast')).toHaveTextContent('+1 AGO');
    await trace('original');
    expect(screen.getByTestId('tangle-score')).toHaveTextContent('13');
    expect(screen.getByText('★ ORIGINAL +12')).toBeOnTheScreen();
    await run(91_000);
    const doc = JSON.parse(appStorage.getItem(KEY)!);
    expect(doc.done['DP·TANG·0019']).toEqual({
      o: 'played',
      s: 13,
      w: 2,
      st: true,
      d: londonDay(),
    });
    expect(finishes).toEqual([
      {
        path: 'reports/2026-10-25-word-tangle-0019.html',
        type: 'tangle',
        detail: expect.objectContaining({
          type: 'word-tangle',
          outcome: 'scored',
          score: 13,
          words: 2,
        }),
      },
    ]);
    expect(screen.getByTestId('finish-sheet')).toBeOnTheScreen();
    expect(screen.getByTestId('finish-title')).toHaveTextContent('Time’s up');
    expect(await sharedLine()).toBe('🧶 Tangle #19, 25 Oct — 13 points, 2 words ★');
    expect(
      screen.getByText('2 words, including the longest, ORIGINAL, for 12 points.'),
    ).toBeOnTheScreen();
    expect(screen.getByTestId('tangle-recap')).toBeOnTheScreen();
    // the day's board, then a word traced on a board under its group, and closed again
    expect(screen.getByTestId('tangle-recap-board')).toBeOnTheScreen();
    expect(screen.queryByTestId('tangle-recap-trace')).toBeNull();
    await fireEvent.press(screen.getByTestId('tangle-recap-word-original'));
    expect(screen.getByTestId('tangle-recap-trace')).toBeOnTheScreen();
    expect(screen.getByText('ORIGINAL, 12 points, found. Tap again to close.')).toBeOnTheScreen();
    for (const i of findPath(tangle19, 'original')!)
      expect(screen.getByTestId(`tangle-recap-on-${i}`)).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('tangle-recap-word-original'));
    expect(screen.queryByTestId('tangle-recap-trace')).toBeNull();
    await fireEvent.press(screen.getAllByText(/^Show \d+ more$/)[0]!);
    await fireEvent.press(screen.getByText(/^Rarer words: /));
  });

  it('THEN going back mid-round pauses it and leaves for Puzzles, and the app leaving pauses it behind Resume', async () => {
    await renderWithProviders(<TangleScreen file={file19} />);
    await fireEvent.press(screen.getByTestId('play-card'));
    await layOut();
    await run(3100);
    await trace('air');
    expect(screen.getByRole('header', { name: 'Tangle 19' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Back to Puzzles' }));
    expect(mockRouter.back).toHaveBeenCalled();
    expect(screen.getByText('Round paused')).toBeOnTheScreen();
    expect(screen.getByText(/^1:[23]\d left, 1 point so far\.$/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('play-card'));
    await layOut();
    await run(3100);
    await act(async () => setAppState('background'));
    await act(async () => setAppState('active'));
    expect(screen.getByRole('button', { name: 'Resume' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Resume' }));
    expect(screen.getByTestId('tangle-count')).toHaveTextContent('3');
    expect(JSON.parse(appStorage.getItem(KEY)!).days['DP·TANG·0019']).toMatchObject({
      state: 'playing',
      found: ['air'],
    });
  });
});

describe('GIVEN a Tangle round in play on iOS (#251)', () => {
  it('WHEN the app goes inactive (a call, the app switcher) THEN the clock stops and the round waits behind Resume', async () => {
    await renderWithProviders(<TangleScreen file={file19} />);
    await fireEvent.press(screen.getByTestId('play-card'));
    await layOut();
    await run(3100);
    await trace('air');
    await act(async () => setAppState('inactive'));
    const kept = JSON.parse(appStorage.getItem(KEY)!).days['DP·TANG·0019'];
    expect(kept).toMatchObject({ state: 'playing', found: ['air'] });
    await run(120_000); // two minutes in the app switcher: more than the whole round
    await act(async () => setAppState('active'));
    expect(screen.getByRole('button', { name: 'Resume' })).toBeOnTheScreen();
    expect(JSON.parse(appStorage.getItem(KEY)!).days['DP·TANG·0019']).toMatchObject({
      state: 'playing',
      left: kept.left,
    });
    expect(finishes).toEqual([]);
  });
});

describe('GIVEN a Tangle already played today', () => {
  it('THEN it opens on its result, says Your score, and never announces again', async () => {
    appStorage.setItem(
      KEY,
      JSON.stringify({
        v: 1,
        days: { 'DP·TANG·0019': { state: 'done', found: ['ago', 'air'], left: 0, score: 2 } },
        done: { 'DP·TANG·0019': { o: 'played', s: 2, w: 2, st: false, d: '2026-10-25' } },
        streak: { last: '2026-10-25', n: 1, best: 1 },
        best: 2,
        snd: true,
        rm: null,
        fs: true,
      }),
    );
    await renderWithProviders(<TangleScreen file={file19} />);
    expect(screen.getByTestId('finish-title')).toHaveTextContent('Your score');
    expect(await sharedLine()).toBe('🧶 Tangle #19, 25 Oct — 2 points, 2 words');
    expect(finishes).toEqual([]);
    await fireEvent.press(screen.getByText('← Puzzles'));
    expect(mockRouter.back).toHaveBeenCalled();
  });
});

describe('GIVEN a Tangle round in play', () => {
  describe('WHEN words are traced, found and toasted', () => {
    it('THEN everything above the letters keeps one height, so the board never moves', async () => {
      await renderWithProviders(<TangleScreen file={file19} />);
      await fireEvent.press(screen.getByTestId('play-card'));
      await layOut();
      await run(3100);
      const heights = () => ({
        list: screen.getByTestId('tangle-list'),
        cur: screen.getByTestId('tangle-cur'),
      });
      const before = heights();
      expect(before.list).toHaveStyle({ height: LIST_H });
      expect(before.cur).toHaveStyle({ height: CUR_H });
      expect(screen.queryByTestId('tangle-toast')).toBeNull();
      // mid-trace: the word in progress shows
      const p = findPath(tangle19, 'original')!;
      const grid = screen.getByTestId('tangle-grid');
      await fireEvent(grid, 'responderGrant', at(p[0]!));
      await fireEvent(grid, 'responderMove', at(p[1]!));
      expect(screen.getByTestId('tangle-cur')).toHaveStyle({ height: CUR_H });
      await fireEvent(grid, 'responderRelease', at(p[1]!));
      // found: a toast and a word in the list
      await trace('ago');
      expect(screen.getByTestId('tangle-toast')).toBeOnTheScreen();
      expect(screen.getByTestId('tangle-cur')).toHaveStyle({ height: CUR_H });
      expect(screen.getByTestId('tangle-list')).toHaveStyle({ height: LIST_H });
      expect(screen.getByTestId('tangle-current')).toHaveProp('numberOfLines', 1);
    });
  });
});

describe('GIVEN Tangle’s home card heading', () => {
  it('THEN the model keeps the page’s wording, and the screen names the puzzle’s day', () => {
    const card = { head: 'Ready to play', status: 's' };
    expect(dayCard(card, '2026-10-26', '2026-10-26').head).toBe('Ready to play');
    expect(dayCard(card, '2026-10-25', '2026-10-26').head).toBe('Yesterday’s Tangle');
    expect(dayCard(card, '2026-10-01', '2026-10-26').head).toBe('From the archive');
    // a done or paused round's own heading is left as it is
    expect(dayCard({ head: 'Round paused' }, '2026-10-01', '2026-10-26').head).toBe('Round paused');
  });
});
