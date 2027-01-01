import { londonDay } from '@noodle/core';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import * as Audio from 'expo-audio';

import { onFinish, type PuzzleFinish } from '@/shared/results';
import { SOUND_FILES } from '@/shared/sound';
import { appStorage } from '@/shared/storage';
import { mockSite, renderWithProviders, sharedLine } from '@/shared/testing';

import { MiniScreen } from '../components/MiniScreen';
import { SAVE_KEY, STREAK_KEY } from '../model';
import { file105, mini105 } from './fixtures';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) },
  // players count Android's Back only while on show (usePlayerExit)
  useIsFocused: () => true,
}));
const mockRouter = (jest.requireMock('expo-router') as { router: Record<string, jest.Mock> })
  .router;
// Each test plays a whole grid through the screen.
jest.setTimeout(30_000);

const clear = () => {
  for (const k of appStorage.keys()) appStorage.setItem(k, 'null');
};
const press = (id: string) => fireEvent.press(screen.getByTestId(id));

async function solveOnScreen() {
  for (let r = 0; r < 5; r++)
    for (let c = 0; c < 5; c++) {
      const ch = mini105.grid[r]![c]!;
      if (ch === '#') continue;
      await press(`cell-${r}-${c}`);
      await press(`key-${ch}`);
    }
}

/** How many times the celebration jingle has played (AF-013). */
const played = (Audio as unknown as { __played: unknown[] }).__played;
const jingles = () => played.filter((f) => f === SOUND_FILES.jingle).length;

let finishes: PuzzleFinish[] = [];
let off = () => {};
beforeEach(() => {
  clear();
  jest.clearAllMocks();
  finishes = [];
  played.length = 0;
  off = onFinish((f) => finishes.push(f));
  mockSite({});
});
afterEach(async () => {
  off();
  await act(async () => {
    await new Promise((r) => setTimeout(r, 30));
  });
});

describe('GIVEN a Mini not yet played', () => {
  describe('WHEN it opens', () => {
    it('THEN the start card says what the page says, and Play shows the board', async () => {
      await renderWithProviders(<MiniScreen file={file105} />);
      expect(screen.getByText('No. 105, Saturday 24 October')).toBeOnTheScreen();
      // the open page says the house line; the rule sentence leads How to play (Alec, 8 Nov 2026)
      expect(
        screen.getByText(
          'A crossword small enough for a coffee break. Fill every square from the clues.',
        ),
      ).toBeOnTheScreen();
      expect(
        screen.queryByText('Ten clues, across and down. The clock starts when you tap Play.'),
      ).toBeNull();
      await fireEvent.press(screen.getByText('How to play'));
      expect(
        screen.getByText('Ten clues, across and down. The clock starts when you tap Play.'),
      ).toBeOnTheScreen();
      await fireEvent.press(screen.getByRole('button', { name: 'Play' }));
      expect(screen.getByTestId('mini-board')).toBeOnTheScreen();
      expect(screen.getByText('Mini 105')).toBeOnTheScreen();
      expect(screen.getByText('0:00')).toBeOnTheScreen();
      expect(screen.getByTestId('clue-bar')).toHaveTextContent("1A 'Please, sir, I want some ___'");
    });
  });

  describe('WHEN the board is laid out', () => {
    it('THEN it reads top to bottom: grid, clue bar, keyboard (the checks live in Help)', async () => {
      await renderWithProviders(<MiniScreen file={file105} />);
      await fireEvent.press(screen.getByRole('button', { name: 'Play' }));
      const order: string[] = [];
      const walk = (n: unknown): void => {
        if (!n || typeof n !== 'object') return;
        if (Array.isArray(n)) return n.forEach(walk);
        const node = n as { props?: { testID?: string }; children?: unknown };
        const id = node.props?.testID;
        if (id && ['mini-board', 'clue-bar', 'mini-controls', 'mini-keyboard'].includes(id))
          order.push(id);
        walk(node.children);
      };
      walk(screen.toJSON());
      expect(order).toEqual(['mini-board', 'clue-bar', 'mini-keyboard']);
    });
  });

  describe('WHEN it is played to the end through the board and keyboard', () => {
    it('THEN the result and streak are saved, the finish announced once, and the sheet shows', async () => {
      await renderWithProviders(<MiniScreen file={file105} />);
      await fireEvent.press(screen.getByRole('button', { name: 'Play' }));
      await solveOnScreen();
      const day = londonDay();
      expect(JSON.parse(appStorage.getItem(SAVE_KEY)!)).toEqual({
        v: 1,
        done: { 'DP·MINI·0105': { s: expect.any(Number), d: day } },
      });
      expect(JSON.parse(appStorage.getItem(STREAK_KEY)!)).toMatchObject({ last: day, streak: 1 });
      expect(finishes).toEqual([
        {
          path: 'reports/2026-10-24-crossword-mini-0105.html',
          type: 'mini',
          detail: expect.objectContaining({
            type: 'crossword-mini',
            tv: 3,
            outcome: 'solved',
            checks: 0,
          }),
        },
      ]);
      await waitFor(() => expect(screen.getByTestId('finish-sheet')).toBeOnTheScreen(), {
        timeout: 3000,
      });
      // Design B3: the Mini's note goes from the sheet (the model still writes it).
      expect(screen.queryByText('No checks, no reveals.')).toBeNull();
      expect(await sharedLine()).toMatch(/^✏️ Mini #105, 24 Oct — 0:0\d$/);
      expect(screen.getByTestId('solved-grid')).toBeOnTheScreen();
      expect(jingles()).toBe(1);
    });
  });
});

describe('GIVEN a Mini already finished on this phone', () => {
  it('THEN it opens on its sheet with the original time and never announces again', async () => {
    appStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ v: 1, done: { 'DP·MINI·0105': { s: 87, d: '2026-10-24' } } }),
    );
    appStorage.setItem(
      STREAK_KEY,
      JSON.stringify({ last: '2026-10-24', streak: 2, best: 4, dates: [] }),
    );
    await renderWithProviders(<MiniScreen file={file105} />);
    expect(screen.getByTestId('finish-sheet')).toBeOnTheScreen();
    expect(screen.getByTestId('finish-hero')).toHaveTextContent('1:27');
    expect(await sharedLine()).toBe('✏️ Mini #105, 24 Oct — 1:27 · 🔥2');
    expect(screen.queryByText('No checks, no reveals.')).toBeNull();
    expect(finishes).toEqual([]);
    expect(jingles()).toBe(0);
    await fireEvent.press(screen.getByText('← Puzzles'));
    expect(mockRouter.back).toHaveBeenCalled();
  });
});

describe('GIVEN the board in play', () => {
  afterEach(() => jest.useRealTimers());

  it('THEN the clock starts on Play, before any letter, and a letter doesn’t restart it', async () => {
    jest.useFakeTimers();
    await renderWithProviders(<MiniScreen file={file105} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Play' }));
    await act(async () => {
      jest.advanceTimersByTime(5000);
    });
    expect(screen.getByText('0:05')).toBeOnTheScreen();
    await press('key-M');
    await act(async () => {
      jest.advanceTimersByTime(3000);
    });
    expect(screen.getByText('0:08')).toBeOnTheScreen();
  });

  it('THEN the clue bar, arrows, delete and every Help option work, Help closing after each', async () => {
    await renderWithProviders(<MiniScreen file={file105} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Play' }));
    await fireEvent.press(screen.getByTestId('clue-bar'));
    expect(screen.getByTestId('clue-bar')).toHaveTextContent('1D Ordnance Survey sheets');
    await fireEvent.press(screen.getByRole('button', { name: 'Next clue' }));
    expect(screen.getByTestId('clue-bar')).toHaveTextContent('2D Showery');
    await fireEvent.press(screen.getByRole('button', { name: 'Previous clue' }));
    await press('key-X');
    await press('key-del');
    await press('key-del');
    const help = async (name: string) => {
      await press('key-help');
      expect(screen.getByTestId('mini-help')).toBeOnTheScreen();
      await fireEvent.press(screen.getByRole('button', { name }));
      expect(screen.queryByTestId('mini-help')).toBeNull();
    };
    await help('Check square');
    await help('Check word');
    await help('Check all');
    await help('Reveal word');
    expect(screen.getByTestId('cell-3-0')).toHaveAccessibleName(/S$/);
    await solveOnScreen();
    await waitFor(() => expect(screen.getByTestId('finish-sheet')).toBeOnTheScreen(), {
      timeout: 3000,
    });
    expect(screen.queryByText('Two checks, one word revealed.')).toBeNull(); // design B3: no note
    expect(finishes[0]!.detail).toMatchObject({ checks: 3, reveals: 1 });
    await fireEvent.press(screen.getByTestId('finish-next'));
    expect(mockRouter.back).toHaveBeenCalled();
  });
});

// On iPhone an empty <Text> is measured with a stand-in "I" and stored with no width, so a real
// "I" drew nothing (1 Jan 2027; react-native #58798).
describe('GIVEN the Mini’s board with squares still empty', () => {
  describe('WHEN an I is typed', () => {
    it('THEN its square shows the I, and no square holds an empty text', async () => {
      await renderWithProviders(<MiniScreen file={file105} />);
      await fireEvent.press(screen.getByText('Play'));
      const id = screen.getAllByRole('button', { name: /, empty$/ })[0]!.props.testID as string;
      const emptyIn = () => within(screen.getByTestId('mini-board')).queryAllByText('');
      expect(emptyIn()).toHaveLength(0);
      await press(id);
      await press('key-I');
      expect(within(screen.getByTestId(id)).getByText('I')).toBeOnTheScreen();
      expect(emptyIn()).toHaveLength(0);
    });
  });
});
