import { act, screen, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';

import { appStorage } from '@/shared/storage';
import { mockSite, renderWithProviders } from '@/shared/testing';

import { NativePlay } from '../../components/NativePlay';
import { clone, file97 } from './fixtures';
import { londonDay } from '@noodle/core';
import { dayHead } from '@/shared/time';

// In a file of its own: a Tangle rendered earlier in the shared NativePlay test leaves
// an act() open that swallows the next render (seen 25 Oct 2026).
const mockOptions: Record<string, unknown>[] = [];
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) },
  // players count Android's Back only while on show (usePlayerExit)
  useIsFocused: () => true,
  Stack: {
    Screen: ({ options }: { options: Record<string, unknown> }) => {
      mockOptions.push(options);
      return null;
    },
  },
}));

const DOKU = '2026-10-18-logic-doku-0097';
const bridge = <Text>bridge</Text>;

beforeEach(() => {
  for (const k of appStorage.keys()) appStorage.setItem(k, 'null');
  mockOptions.length = 0;
});
afterEach(async () => {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 30));
  });
});

describe('GIVEN a Doku opened natively', () => {
  describe('WHEN the site has its data file', () => {
    it('THEN it plays natively', async () => {
      mockSite({ [`reports/${DOKU}.json`]: file97 });
      await renderWithProviders(<NativePlay type="doku" file={DOKU} fallback={bridge} />);
      await waitFor(() => expect(screen.getByTestId('start-card')).toBeOnTheScreen(), {
        timeout: 5000,
      });
      expect(screen.getByText(dayHead('Doku', file97.date, londonDay()))).toBeOnTheScreen();
    });
  });

  describe('WHEN the data fails the page’s ship gate', () => {
    it('THEN it plays through the bridge', async () => {
      const bad = clone(file97);
      bad.data.bank[0] = 'Z';
      mockSite({ [`reports/${DOKU}.json`]: bad });
      await renderWithProviders(<NativePlay type="doku" file={DOKU} fallback={bridge} />);
      await waitFor(() => expect(screen.getByText('bridge')).toBeOnTheScreen(), { timeout: 5000 });
    });
  });
});

// From iOS 26 a swipe right anywhere on the screen goes back, so dragging across a puzzle left it
// (TestFlight, 27 Dec 2026).
describe('GIVEN an iPhone, where a swipe right anywhere goes back', () => {
  describe('WHEN a puzzle has opened in its player', () => {
    it('THEN the swipe is off, and the page has its own way back', async () => {
      mockSite({ [`reports/${DOKU}.json`]: file97 });
      await renderWithProviders(<NativePlay type="doku" file={DOKU} fallback={bridge} />);
      await waitFor(() => expect(screen.getByTestId('start-card')).toBeOnTheScreen(), {
        timeout: 5000,
      });
      expect(mockOptions.at(-1)).toMatchObject({ gestureEnabled: false });
      expect(screen.getByRole('link', { name: 'Back to Puzzles' })).toBeOnTheScreen();
    });
  });

  describe('WHEN the player can’t open it, so the page may have no way back of its own', () => {
    it('THEN the swipe is left on', async () => {
      const bad = clone(file97);
      bad.data.bank[0] = 'Z';
      mockSite({ [`reports/${DOKU}.json`]: bad });
      await renderWithProviders(<NativePlay type="doku" file={DOKU} fallback={bridge} />);
      await waitFor(() => expect(screen.getByText('bridge')).toBeOnTheScreen(), { timeout: 5000 });
      expect(mockOptions.some((o) => o.gestureEnabled === false)).toBe(false);
    });
  });
});
