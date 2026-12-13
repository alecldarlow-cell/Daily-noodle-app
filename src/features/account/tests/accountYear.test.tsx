import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { router } from 'expo-router';

import { appStorage } from '@/shared/storage';

import { AccountScreen } from '../components/AccountScreen/AccountScreen';

jest.mock('expo-router', () => ({ router: { navigate: jest.fn() } }));

const seed = (n: number) => {
  const done: Record<string, unknown> = {};
  for (let i = 1; i <= n; i++)
    done[`DP·MINI·00${10 + i}`] = { s: 60, d: `2026-11-${String(i).padStart(2, '0')}` };
  appStorage.setItem('digi-mini-v1', JSON.stringify({ v: 1, done }));
};

afterEach(() => {
  jest.useRealTimers();
  appStorage.setItem('digi-mini-v1', 'null');
  appStorage.removeItem('noodle-year-banner');
});

// Your year in Noodle (13 Dec 2026, Alec): the Leagues banner can be hidden, so Account keeps
// a row for the whole window.
describe('GIVEN ten finished puzzles this year', () => {
  describe('WHEN Account opens in December, even with the Leagues banner hidden', () => {
    it('THEN Help & privacy leads with Your 2026 in Noodle, which opens the story', async () => {
      jest.useFakeTimers({ now: new Date('2026-12-14T12:00:00Z'), advanceTimers: true });
      seed(10);
      appStorage.setItem('noodle-year-banner', '2026');
      await render(<AccountScreen client={null} />);
      const links = within(screen.getByTestId('account-help-card'))
        .getAllByRole('link')
        .map((l) => l.props.accessibilityLabel);
      expect(links[0]).toBe('Your 2026 in Noodle');
      expect(links[1]).toBe('How to play');
      await fireEvent.press(screen.getByTestId('account-year'));
      expect(router.navigate).toHaveBeenCalledWith('/year?from=account');
    });
  });

  describe('WHEN Account opens in February', () => {
    it('THEN there is no year row', async () => {
      jest.useFakeTimers({ now: new Date('2027-02-01T12:00:00Z'), advanceTimers: true });
      seed(10);
      await render(<AccountScreen client={null} />);
      expect(screen.queryByTestId('account-year')).toBeNull();
    });
  });
});

describe('GIVEN nine finished puzzles in December', () => {
  it('THEN there is no year row', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-14T12:00:00Z'), advanceTimers: true });
    seed(9);
    await render(<AccountScreen client={null} />);
    expect(screen.queryByTestId('account-year')).toBeNull();
  });
});
