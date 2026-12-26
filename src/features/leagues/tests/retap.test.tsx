/* A second tap on the Leagues tab (Alec, 21 Dec 2026): back to the top, then back to the start. */
import { londonDay } from '@noodle/core';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { useState } from 'react';
import { Pressable, Text } from 'react-native';

import { renderWithProviders } from '@/shared/testing';
import { shortDate } from '@/shared/time';

import * as api from '../api/board';
import { fetchPuzzleCards } from '../api/feed';
import { retapStep } from '../components/Board';
import { LeaguesScreen } from '../components/LeaguesScreen/LeaguesScreen';
import { loadBoard } from '../hooks/boardStore';
import {
  clearStore,
  dayBoard,
  FAMILY,
  mineRow,
  overall,
  PID,
  recordsData,
  setBoard,
} from './helpers';

jest.mock('../api/board');
jest.mock('../api/feed');
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), navigate: jest.fn() },
  useLocalSearchParams: jest.fn(() => ({})),
  useNavigation: () => ({ setParams: jest.fn() }),
}));

const m = jest.mocked(api);
const today = londonDay();
const WORK = { ...FAMILY, code: 'WXYZ6789', name: 'Work', members: 2 };

jest.setTimeout(30_000);

beforeEach(() => {
  clearStore();
  jest.clearAllMocks();
  jest.mocked(fetchPuzzleCards).mockResolvedValue([]);
  setBoard({ pid: PID, leagues: [FAMILY, WORK], cur: WORK.code, fill: { n: 0, aids: [] } });
  m.boardMine.mockResolvedValue([mineRow(), mineRow(WORK)]);
  m.boardOverall.mockResolvedValue(overall());
  m.boardDay.mockResolvedValue(dayBoard());
  m.boardRecords.mockResolvedValue(recordsData(today));
  m.boardBackfill.mockResolvedValue(0);
});

afterEach(async () => {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 60));
  });
});

/** The screen with a stand-in for the tab: each press is one more tap while it shows. */
function Harness() {
  const [retap, setRetap] = useState(0);
  return (
    <>
      <Pressable testID="tab-again" onPress={() => setRetap((n) => n + 1)}>
        <Text>Leagues</Text>
      </Pressable>
      <LeaguesScreen focused retap={retap} />
    </>
  );
}

async function open() {
  await renderWithProviders(<Harness />);
  await waitFor(() => expect(screen.getByTestId('overall-board')).toBeOnTheScreen());
}

const scrollBoard = (y: number) =>
  fireEvent.scroll(screen.getByTestId('board-scroll'), {
    nativeEvent: {
      contentOffset: { x: 0, y },
      contentSize: { width: 400, height: 2000 },
      layoutMeasurement: { width: 400, height: 800 },
    },
  });

describe('GIVEN a player on a puzzle’s board for an earlier day', () => {
  describe('WHEN they tap the Leagues tab while it shows, with the board at the top', () => {
    it('THEN it starts over on All puzzles, today, in the same league', async () => {
      await open();
      await fireEvent.press(screen.getByTestId('pill-mini'));
      await waitFor(() => expect(screen.getByTestId('day-board')).toBeOnTheScreen());
      await fireEvent.press(screen.getByTestId('pager-day-btn'));
      await fireEvent.press(screen.getByRole('button', { name: 'Previous day' }));
      await waitFor(() =>
        expect(screen.getByTestId('pager-day')).toHaveTextContent(/^Yesterday · /),
      );

      await fireEvent.press(screen.getByTestId('tab-again'));

      await waitFor(() => expect(screen.getByTestId('overall-board')).toBeOnTheScreen());
      expect(screen.getByRole('button', { name: 'All puzzles' })).toBeSelected();
      expect(screen.getByTestId('pager-day')).toHaveTextContent(`Today · ${shortDate(today)}`);
      expect(screen.queryByRole('button', { name: 'Previous day' })).toBeNull();
      expect(loadBoard().ptype).toBe('all');
      // The league is the player's choice, not where they browsed to: it stays.
      expect(loadBoard().cur).toBe(WORK.code);
      expect(screen.getByRole('button', { name: 'League: Work' })).toBeOnTheScreen();
    });
  });

  describe('WHEN the board is scrolled down', () => {
    it('THEN the first tap only scrolls it up, and the next starts over', async () => {
      await open();
      await fireEvent.press(screen.getByTestId('pill-mini'));
      await waitFor(() => expect(screen.getByTestId('day-board')).toBeOnTheScreen());
      await scrollBoard(600);

      // Scrolled down, the tap only takes the board up: it is still Mini's board.
      await fireEvent.press(screen.getByTestId('tab-again'));
      expect(screen.getByRole('button', { name: 'Mini' })).toBeSelected();
      expect(screen.getByTestId('day-board')).toBeOnTheScreen();

      // Back at the top (the scroll reports where it is), the next tap starts over.
      await scrollBoard(0);
      await fireEvent.press(screen.getByTestId('tab-again'));
      await waitFor(() => expect(screen.getByTestId('overall-board')).toBeOnTheScreen());
      expect(screen.getByRole('button', { name: 'All puzzles' })).toBeSelected();
    });
  });

  describe('WHEN the board goes up but its last scroll report never arrives', () => {
    it('THEN the next tap still starts over', async () => {
      await open();
      await fireEvent.press(screen.getByTestId('pill-mini'));
      await waitFor(() => expect(screen.getByTestId('day-board')).toBeOnTheScreen());
      await scrollBoard(600);
      await fireEvent.press(screen.getByTestId('tab-again'));
      // Android's last report on the way up, short of the top (or a quick second tap).
      await scrollBoard(40);

      await fireEvent.press(screen.getByTestId('tab-again'));
      await waitFor(() => expect(screen.getByTestId('overall-board')).toBeOnTheScreen());
      expect(screen.getByRole('button', { name: 'All puzzles' })).toBeSelected();
    });
  });

  describe('WHEN they drag the board down again after a tap took it up', () => {
    it('THEN the next tap takes it up again, not back to the start', async () => {
      await open();
      await fireEvent.press(screen.getByTestId('pill-mini'));
      await waitFor(() => expect(screen.getByTestId('day-board')).toBeOnTheScreen());
      await scrollBoard(600);
      await fireEvent.press(screen.getByTestId('tab-again'));
      await scrollBoard(0);
      await fireEvent(screen.getByTestId('board-scroll'), 'scrollBeginDrag');
      await scrollBoard(300);

      await fireEvent.press(screen.getByTestId('tab-again'));
      expect(screen.getByRole('button', { name: 'Mini' })).toBeSelected();
      expect(screen.getByTestId('day-board')).toBeOnTheScreen();
    });
  });

  describe('WHEN the board is showing', () => {
    it('THEN Android reports every scroll (it drops the last ones from 17 ms up)', async () => {
      await open();
      expect(screen.getByTestId('board-scroll').props.scrollEventThrottle).toBeLessThan(17);
    });
  });

  describe('WHEN the league menu is open', () => {
    it('THEN a tap on the tab closes it', async () => {
      await open();
      await fireEvent.press(screen.getByRole('button', { name: 'League: Work' }));
      expect(screen.getByTestId('league-menu')).toBeOnTheScreen();
      await fireEvent.press(screen.getByTestId('tab-again'));
      expect(screen.queryByTestId('league-menu')).toBeNull();
    });
  });
});

describe('GIVEN how far the board is scrolled', () => {
  it('THEN past a few points a tap goes to the top, and near the top it starts over', () => {
    expect(retapStep(0)).toBe('start');
    expect(retapStep(8)).toBe('start');
    expect(retapStep(9)).toBe('top');
    expect(retapStep(600)).toBe('top');
  });
});
