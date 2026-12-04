/* #287: the board says how fresh it is ("Updated just now"), and Invite sits beside Share. */
import { londonDay } from '@noodle/core';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { useLocalSearchParams } from 'expo-router';
import { Share, StyleSheet } from 'react-native';

import { renderWithProviders } from '@/shared/testing';
import { TAP } from '@/shared/ui';

import * as api from '../api/board';
import { fetchPuzzleCards } from '../api/feed';
import { UPDATED_TICK_MS } from '../components/BoardControls';
import { LeaguesScreen } from '../components/LeaguesScreen/LeaguesScreen';
import { updatedText } from '../hooks/boardText';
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
const MIN = 60_000;
const flat = (el: { props: { style?: unknown } }) =>
  StyleSheet.flatten(el.props.style as never) as Record<string, unknown>;

jest.setTimeout(30_000);

let shared: string[] = [];

beforeEach(() => {
  clearStore();
  jest.clearAllMocks();
  shared = [];
  jest.spyOn(Share, 'share').mockImplementation(async (c) => {
    shared.push((c as { message: string }).message);
    return { action: 'sharedAction', activityType: undefined };
  });
  jest.mocked(useLocalSearchParams).mockReturnValue({});
  jest.mocked(fetchPuzzleCards).mockResolvedValue([]);
  setBoard({ pid: PID, leagues: [FAMILY], cur: FAMILY.code, fill: { n: 0, aids: [] } });
  m.boardMine.mockResolvedValue([mineRow()]);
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

async function open() {
  await renderWithProviders(<LeaguesScreen />);
  await waitFor(() => expect(screen.getByTestId('overall-board')).toBeOnTheScreen());
}

describe('GIVEN when the board last arrived (updatedText)', () => {
  const at = Date.UTC(2026, 11, 4, 12, 0, 0);
  it('THEN under a minute, or a clock a little behind, reads "Updated just now"', () => {
    expect(updatedText(at, at)).toBe('Updated just now');
    expect(updatedText(at, at + 59_999)).toBe('Updated just now');
    expect(updatedText(at, at - 5_000)).toBe('Updated just now');
  });
  it('THEN minutes read "Updated 2 min ago", up to 59', () => {
    expect(updatedText(at, at + MIN)).toBe('Updated 1 min ago');
    expect(updatedText(at, at + 2 * MIN + 30_000)).toBe('Updated 2 min ago');
    expect(updatedText(at, at + 59 * MIN)).toBe('Updated 59 min ago');
  });
  it('THEN an hour or more reads in hours', () => {
    expect(updatedText(at, at + 60 * MIN)).toBe('Updated 1 hr ago');
    expect(updatedText(at, at + 185 * MIN)).toBe('Updated 3 hr ago');
  });
});

describe('GIVEN a player in a league (#287)', () => {
  describe('WHEN the board has loaded', () => {
    it('THEN "Updated just now" shows under the pager, fixed above the scrolling board, as readable text', async () => {
      await open();
      const line = screen.getByTestId('board-updated');
      expect(line).toHaveTextContent('Updated just now');
      expect(screen.getByText('Updated just now')).toBe(line);
      expect(within(screen.getByTestId('board-scroll')).queryByTestId('board-updated')).toBeNull();
      // Straight after the pager, inside the swipe area.
      const swipe = screen.getByTestId('board-swipe');
      const kids = (swipe.children as unknown as { props: { testID?: string } }[]).map(
        (c) => c.props.testID,
      );
      expect(kids.indexOf('board-updated')).toBe(kids.indexOf('type-pager') + 1);
    });
  });

  describe('WHEN minutes pass with no new board', () => {
    it('THEN the line counts up each minute, and goes back to "just now" when the board comes again', async () => {
      jest.useFakeTimers();
      try {
        // Not focused: the tab's own minute refresh is off, so only the line's clock moves.
        const view = await renderWithProviders(<LeaguesScreen />);
        await waitFor(() => expect(screen.getByTestId('overall-board')).toBeOnTheScreen());
        expect(screen.getByTestId('board-updated')).toHaveTextContent('Updated just now');
        await act(async () => jest.advanceTimersByTime(UPDATED_TICK_MS));
        expect(screen.getByTestId('board-updated')).toHaveTextContent('Updated 1 min ago');
        await act(async () => jest.advanceTimersByTime(UPDATED_TICK_MS));
        expect(screen.getByTestId('board-updated')).toHaveTextContent('Updated 2 min ago');
        const calls = m.boardOverall.mock.calls.length;
        await act(async () => view.client.invalidateQueries());
        await waitFor(() => expect(m.boardOverall.mock.calls.length).toBeGreaterThan(calls));
        await waitFor(() =>
          expect(screen.getByTestId('board-updated')).toHaveTextContent('Updated just now'),
        );
      } finally {
        jest.useRealTimers();
      }
    });
  });

  describe('WHEN the board has not loaded yet', () => {
    it('THEN there is no "Updated" line', async () => {
      m.boardOverall.mockReturnValue(new Promise(() => {}));
      await renderWithProviders(<LeaguesScreen />);
      await waitFor(() => expect(screen.getByTestId('type-pager')).toBeOnTheScreen());
      expect(screen.queryByTestId('board-updated')).toBeNull();
    });
  });

  describe('WHEN the player taps Invite beside Share', () => {
    it('THEN it is a house button as tall as Share, and opens the same invite as the menu’s "Invite people"', async () => {
      await open();
      const actions = screen.getByTestId('share-board');
      const share = within(actions).getByRole('button', { name: 'Share leaderboard' });
      const inv = within(actions).getByRole('button', { name: 'Invite people' });
      expect(inv).toHaveTextContent('Invite');
      expect(inv.props.accessibilityHint).toBe('Share a link to join Family');
      expect(flat(inv).minHeight).toBe(TAP);
      expect(flat(inv).backgroundColor).toBe(flat(share).backgroundColor);
      await fireEvent.press(inv);
      await fireEvent.press(screen.getByTestId('league-picker'));
      await fireEvent.press(screen.getByTestId('menu-invite'));
      expect(shared).toHaveLength(2);
      expect(shared[0]).toBe(shared[1]);
      expect(shared[0]).toContain('Join Family on Daily Noodle');
      expect(shared[0]).toContain('join.html?c=ABCD2345');
    });
  });

  describe('WHEN nobody has played today', () => {
    it('THEN Invite still shows under the board, without Share', async () => {
      m.boardOverall.mockResolvedValue(overall({ day: [] }));
      await open();
      const actions = screen.getByTestId('share-board');
      expect(
        within(actions)
          .getAllByRole('button')
          .map((b) => b.props.accessibilityLabel),
      ).toEqual(['Invite people']);
    });
  });

  describe('WHEN a puzzle’s board is showing', () => {
    it('THEN Invite sits beside Share there too', async () => {
      await open();
      await fireEvent.press(screen.getByTestId('pager-next'));
      await waitFor(() => expect(screen.getByTestId('day-board')).toBeOnTheScreen());
      const actions = screen.getByTestId('share-board');
      expect(
        within(actions)
          .getAllByRole('button')
          .map((b) => b.props.accessibilityLabel),
      ).toEqual(['Share leaderboard', 'Invite people']);
      await fireEvent.press(within(actions).getByRole('button', { name: 'Invite people' }));
      expect(shared[0]).toContain('join.html?c=ABCD2345');
    });
  });
});
