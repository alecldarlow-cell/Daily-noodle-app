/* Tapping a tab while its page shows (Alec, 21 Dec 2026): counted, and the page goes to the top. */
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { Pressable, Text } from 'react-native';

import { Screen } from '@/shared/ui';

import { RetapContext, useOnRetap, useRetap, type TabNavigation } from '..';

describe('GIVEN a tab’s navigation', () => {
  const nav = (focused: boolean) => {
    let press: () => void = () => {};
    const off = jest.fn();
    const n: TabNavigation = {
      addListener: jest.fn((_e, cb) => {
        press = cb;
        return off;
      }),
      isFocused: () => focused,
    };
    return { n, off, press: () => press() };
  };

  describe('WHEN the tab is pressed while its page shows', () => {
    it('THEN it counts a re-tap', async () => {
      const { n, press } = nav(true);
      const { result } = await renderHook(() => useRetap(n));
      expect(result.current).toBe(0);
      await act(async () => press());
      await act(async () => press());
      expect(result.current).toBe(2);
    });
  });

  describe('WHEN the tab is pressed from another tab', () => {
    it('THEN nothing is counted, so the board stays where it was', async () => {
      const { n, press } = nav(false);
      const { result } = await renderHook(() => useRetap(n));
      await act(async () => press());
      expect(result.current).toBe(0);
    });
  });

  describe('WHEN the page goes away', () => {
    it('THEN it stops listening', async () => {
      const { n, off } = nav(true);
      const { unmount } = await renderHook(() => useRetap(n));
      await unmount();
      expect(off).toHaveBeenCalled();
    });
  });
});

describe('GIVEN a page listening for re-taps', () => {
  function Page({ onRetap }: { onRetap: () => void }) {
    useOnRetap(onRetap);
    return null;
  }

  describe('WHEN it first shows', () => {
    it('THEN nothing runs', async () => {
      const onRetap = jest.fn();
      await render(
        <RetapContext value={0}>
          <Page onRetap={onRetap} />
        </RetapContext>,
      );
      expect(onRetap).not.toHaveBeenCalled();
    });
  });

  describe('WHEN the count goes up', () => {
    it('THEN it runs once per tap', async () => {
      const onRetap = jest.fn();
      const { rerender } = await render(
        <RetapContext value={0}>
          <Page onRetap={onRetap} />
        </RetapContext>,
      );
      await rerender(
        <RetapContext value={1}>
          <Page onRetap={onRetap} />
        </RetapContext>,
      );
      await rerender(
        <RetapContext value={2}>
          <Page onRetap={onRetap} />
        </RetapContext>,
      );
      expect(onRetap).toHaveBeenCalledTimes(2);
    });
  });

  describe('WHEN it is outside any tab', () => {
    it('THEN nothing runs', async () => {
      const onRetap = jest.fn();
      await render(<Page onRetap={onRetap} />);
      expect(onRetap).not.toHaveBeenCalled();
    });
  });
});

describe('GIVEN a scrolling Screen inside a tab', () => {
  function Tab() {
    const [taps, setTaps] = useState(0);
    return (
      <RetapContext value={taps}>
        <Pressable testID="tab-again" onPress={() => setTaps((n) => n + 1)}>
          <Text>Tab</Text>
        </Pressable>
        <Screen title="Today" testID="page">
          <Text>Body</Text>
        </Screen>
      </RetapContext>
    );
  }

  describe('WHEN its tab is tapped again', () => {
    it('THEN the page scrolls to the top', async () => {
      const scrollTo = jest.fn();
      const { ScrollView } = jest.requireActual<typeof import('react-native')>('react-native');
      const spy = jest
        .spyOn(ScrollView.prototype as never as { scrollTo: typeof scrollTo }, 'scrollTo')
        .mockImplementation(scrollTo);
      await render(<Tab />);
      expect(screen.getByTestId('page-scroll')).toBeOnTheScreen();
      await fireEvent.press(screen.getByTestId('tab-again'));
      expect(scrollTo).toHaveBeenCalledWith({ y: 0, animated: true });
      spy.mockRestore();
    });
  });
});
