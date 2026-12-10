/* League shares and invites are counted as board.html counts them (review of 10 Dec 2026). */
import { londonDay } from '@noodle/core';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { useLocalSearchParams } from 'expo-router';
import { Share } from 'react-native';

import { renderWithProviders } from '@/shared/testing';
import { appRecorder } from '@/shared/track';

import * as api from '../api/board';
import { fetchPuzzleCards } from '../api/feed';
import { LeaguesScreen } from '../components/LeaguesScreen/LeaguesScreen';
import { clearStore, dayBoard, FAMILY, mineRow, overall, PID, setBoard } from './helpers';

jest.mock('../api/board');
jest.mock('../api/feed');
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), navigate: jest.fn() },
  useLocalSearchParams: jest.fn(() => ({})),
  useNavigation: () => ({ setParams: jest.fn() }),
}));

const m = jest.mocked(api);
const params = jest.mocked(useLocalSearchParams);
const today = londonDay();
let shared: string[] = [];
let record: jest.SpyInstance;

jest.setTimeout(30_000);

beforeEach(() => {
  clearStore();
  jest.clearAllMocks();
  params.mockReturnValue({});
  shared = [];
  jest.spyOn(Share, 'share').mockImplementation(async (c) => {
    shared.push((c as { message: string }).message);
    return { action: 'sharedAction', activityType: undefined };
  });
  record = jest.spyOn(appRecorder, 'event').mockImplementation(() => undefined);
  jest.mocked(fetchPuzzleCards).mockResolvedValue([
    {
      path: `reports/${today}-crossword-mini-0105.html`,
      type: 'mini',
      id: 'DP·MINI·0105',
      date: today,
      headline: 'Mini 105',
    },
  ]);
  m.boardMine.mockResolvedValue([]);
  m.boardDay.mockResolvedValue(dayBoard());
  m.boardOverall.mockResolvedValue(overall());
  m.boardBackfill.mockResolvedValue(0);
  m.boardPinSet.mockResolvedValue(true);
});

afterEach(async () => {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 60));
  });
  jest.restoreAllMocks();
});

const of = (ev: string) => record.mock.calls.filter((c) => c[0] === ev);
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
function inFamily() {
  setBoard({ pid: PID, leagues: [FAMILY], cur: FAMILY.code, fill: { n: 0, aids: [] } });
  m.boardMine.mockResolvedValue([mineRow()]);
}

describe('GIVEN a player in a league', () => {
  describe('WHEN they share the All puzzles board', () => {
    it('THEN board_share {type: all} is recorded on board.html, with no league, name or message', async () => {
      inFamily();
      await renderWithProviders(<LeaguesScreen />);
      await waitFor(() => expect(screen.getByTestId('overall-board')).toBeOnTheScreen());
      await press('Share leaderboard');
      await waitFor(() => expect(shared).toHaveLength(1));
      expect(of('board_share')).toEqual([['board_share', { type: 'all' }, 'board.html']]);
      expect(JSON.stringify(record.mock.calls)).not.toMatch(/Family|ABCD2345|Alec/);
    });
  });
  describe('WHEN they share one puzzle’s board', () => {
    it('THEN board_share carries that puzzle’s type', async () => {
      inFamily();
      await renderWithProviders(<LeaguesScreen />);
      await waitFor(() => expect(screen.getByTestId('overall-board')).toBeOnTheScreen());
      await fireEvent.press(screen.getByTestId('pill-mini'));
      await waitFor(() => expect(screen.getByTestId('day-board')).toBeOnTheScreen());
      await press('Share leaderboard');
      await waitFor(() => expect(shared).toHaveLength(1));
      expect(of('board_share')).toEqual([['board_share', { type: 'mini' }, 'board.html']]);
    });
  });
});

describe('GIVEN someone starting a league', () => {
  const made = () => {
    m.boardCreate.mockResolvedValue({ code: 'NEWC2345', name: 'Hendersons' });
    m.boardMine.mockResolvedValue([
      mineRow({ ...FAMILY, code: 'NEWC2345', name: 'Hendersons', pin: false }),
    ]);
  };
  const fill = async () => {
    await fireEvent.changeText(screen.getByLabelText('League name'), 'Hendersons');
    await fireEvent.changeText(screen.getByLabelText('Your nickname'), 'Sam');
    await fireEvent.press(screen.getByTestId('rules-tick'));
  };
  describe('WHEN they tap Invite people on the new league’s card', () => {
    it('THEN board_invite {} is recorded on board.html', async () => {
      made();
      await renderWithProviders(<LeaguesScreen />);
      await press('Start a league');
      await fill();
      await press('Start league');
      await waitFor(() => expect(screen.getByTestId('notice-created')).toBeOnTheScreen());
      expect(of('board_invite')).toEqual([]);
      await fireEvent.press(
        within(screen.getByTestId('notice-created')).getByRole('button', { name: 'Invite people' }),
      );
      await waitFor(() => expect(shared).toHaveLength(1));
      expect(of('board_invite')).toEqual([['board_invite', {}, 'board.html']]);
    });
  });
  describe('WHEN they came from the finish sheet’s offer and tap Start and invite', () => {
    it('THEN the invite that opens by itself is recorded once', async () => {
      made();
      params.mockReturnValue({ go: 'start', from: 'offer', n: '1' });
      await renderWithProviders(<LeaguesScreen />);
      await fill();
      await press('Start and invite');
      await waitFor(() => expect(shared).toHaveLength(1));
      expect(of('board_invite')).toEqual([['board_invite', {}, 'board.html']]);
    });
  });
});
