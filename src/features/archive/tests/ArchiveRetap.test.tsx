/* A tap on the Archive tab while it shows (Alec, 21 Dec 2026): back to the top, filters kept. */
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { useState } from 'react';
import { Pressable, ScrollView, SectionList, Text } from 'react-native';

import { RetapContext } from '@/shared/retap';
import { appStorage } from '@/shared/storage';
import { mockSite, renderWithProviders } from '@/shared/testing';

import { ArchiveScreen } from '../components/ArchiveScreen/ArchiveScreen';
import { FEED_LITE } from './fixtures';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), navigate: jest.fn() } }));

beforeEach(() => {
  for (const k of appStorage.keys()) appStorage.setItem(k, 'null');
  jest.clearAllMocks();
  mockSite({ 'feed-lite.json': FEED_LITE });
});

afterEach(async () => {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 50));
  });
});

function Tab() {
  const [taps, setTaps] = useState(0);
  return (
    <RetapContext value={taps}>
      <Pressable testID="tab-again" onPress={() => setTaps((n) => n + 1)}>
        <Text>Archive</Text>
      </Pressable>
      <ArchiveScreen />
    </RetapContext>
  );
}

describe('GIVEN the Archive filtered to Mini', () => {
  describe('WHEN its tab is tapped again', () => {
    it('THEN the list scrolls to the top and still shows only Mini', async () => {
      // The list hands back its ScrollView (SectionList.getScrollResponder); in tests it has
      // none, so stand one in.
      const scrollTo = jest.fn();
      const responder = jest
        .spyOn(SectionList.prototype, 'getScrollResponder')
        .mockReturnValue({ scrollTo } as never);
      await renderWithProviders(<Tab />);
      await waitFor(() => expect(screen.getByTestId('archive-DP·PATH·0050')).toBeOnTheScreen());
      await fireEvent.press(screen.getByTestId('archive-type'));
      await fireEvent.press(screen.getByRole('button', { name: 'Mini' }));

      await fireEvent.press(screen.getByTestId('tab-again'));

      expect(scrollTo).toHaveBeenCalledWith({ y: 0, animated: true });
      expect(screen.getByRole('button', { name: 'Puzzles: Mini' })).toBeOnTheScreen();
      expect(screen.queryByTestId('archive-DP·PATH·0050')).toBeNull();
      responder.mockRestore();
    });
  });
});

describe('GIVEN the Archive as a calendar', () => {
  describe('WHEN its tab is tapped again', () => {
    it('THEN the calendar scrolls to the top and stays a calendar', async () => {
      const scrollTo = jest
        .spyOn(ScrollView.prototype as never as { scrollTo: () => void }, 'scrollTo')
        .mockImplementation(() => {});
      await renderWithProviders(<Tab />);
      await waitFor(() => expect(screen.getByTestId('view-calendar')).toBeOnTheScreen());
      await fireEvent.press(screen.getByTestId('view-calendar'));
      await waitFor(() => expect(screen.getByTestId('archive-calendar-scroll')).toBeOnTheScreen());

      await fireEvent.press(screen.getByTestId('tab-again'));

      expect(scrollTo).toHaveBeenCalledWith({ y: 0, animated: true });
      expect(screen.getByTestId('archive-calendar-scroll')).toBeOnTheScreen();
      scrollTo.mockRestore();
    });
  });
});
