import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import * as RN from 'react-native';
import {
  AccessibilityInfo,
  Animated,
  BackHandler,
  StyleSheet,
  Text,
  useWindowDimensions,
} from 'react-native';

import { MOTION, forgetReduceMotion } from '@/shared/motion';
import { createCachedStorage, type AsyncBackend, type CachedStorage } from '@/shared/storage';
import { tokensFor } from '@/shared/theme';
import { PRIMARY_H } from '@/shared/ui';

import { WelcomeGate } from '../components/WelcomeGate/WelcomeGate';
import { COMPACT_H, WELCOME_COPY } from '../components/WelcomeScreen/WelcomeScreen';
import { hasPlayed, markWelcomeSeen, needsWelcome, WELCOME_KEY } from '../welcome';

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: jest.fn(() => ({ width: 390, height: 844, scale: 3, fontScale: 1 })),
}));
const mockWindow = useWindowDimensions as jest.Mock;

/** A phone's disk, in memory, holding `seed`. */
function disk(seed: Record<string, string> = {}): AsyncBackend {
  const m = new Map(Object.entries(seed));
  return {
    getAllKeys: async () => [...m.keys()],
    multiGet: async (keys) => keys.map((k) => [k, m.get(k) ?? null] as const),
    setItem: async (k, v) => {
      m.set(k, v);
    },
    removeItem: async (k) => {
      m.delete(k);
    },
  };
}

/** A launch: the store read from the disk, as the root layout waits for. */
async function launch(backend: AsyncBackend): Promise<CachedStorage> {
  const store = createCachedStorage(backend);
  await store.hydrate();
  return store;
}

/** The app as the root layout draws it: the gate around the screens, which open at Today. */
const app = (store: CachedStorage) => (
  <WelcomeGate store={store}>
    <Text testID="today">Today</Text>
  </WelcomeGate>
);

const flush = () => act(async () => undefined);
const flat = (el: { props: { style?: unknown } }) =>
  (StyleSheet.flatten(el.props.style as never) ?? {}) as Record<string, unknown>;

let timing: jest.SpyInstance;
/** Android Back, as the welcome's handler hears it. */
let back: Parameters<typeof BackHandler.addEventListener>[1] = () => false;
beforeEach(() => {
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_e, fn) => {
    back = fn;
    return { remove: jest.fn() };
  });
  forgetReduceMotion();
  mockWindow.mockImplementation(() => ({ width: 390, height: 844, scale: 3, fontScale: 1 }));
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  timing = jest.spyOn(Animated, 'timing');
});
afterEach(() => {
  jest.restoreAllMocks();
});

describe('GIVEN a first launch on a new phone', () => {
  describe('WHEN the app opens', () => {
    it('THEN the welcome shows before Today, with the mock’s copy', async () => {
      const store = await launch(disk());
      await render(app(store));
      await flush();
      expect(screen.getByTestId('welcome')).toBeOnTheScreen();
      expect(screen.queryByTestId('today')).toBeNull();
      expect(screen.getByRole('header', { name: 'Welcome to Daily Noodle' })).toBeOnTheScreen();
      expect(screen.getByText('Welcome to')).toBeOnTheScreen();
      expect(screen.getByText('Daily Noodle')).toBeOnTheScreen();
      expect(screen.getByText(WELCOME_COPY.standfirst)).toBeOnTheScreen();
      for (const title of ['A new set every day', 'Keep a streak', 'Leagues, if you want them'])
        expect(screen.getByText(title)).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Start playing' })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Skip' })).toBeOnTheScreen();
      expect(screen.getByTestId('welcome-note')).toHaveTextContent(
        'You won’t see this again. It’s under Account › How to play.',
      );
    });

    it('THEN “seen” is written under its own new key as it shows', async () => {
      const store = await launch(disk());
      await render(app(store));
      await flush();
      expect(JSON.parse(store.getItem(WELCOME_KEY)!)).toEqual({ v: 1, seen: true });
      expect(WELCOME_KEY).toBe('noodle-app-welcome');
    });
  });

  describe.each([
    [
      'taps Start playing',
      () => fireEvent.press(screen.getByRole('button', { name: 'Start playing' })),
    ],
    ['taps Skip', () => fireEvent.press(screen.getByRole('button', { name: 'Skip' }))],
    [
      'presses Android Back',
      () =>
        act(async () => {
          expect(back({} as never)).toBe(true);
        }),
    ],
  ])('WHEN the player %s', (_how, leave) => {
    it('THEN they land on Today, and the welcome never shows again', async () => {
      const backend = disk();
      const store = await launch(backend);
      const first = await render(app(store));
      await flush();
      await leave();
      expect(screen.getByTestId('today')).toBeOnTheScreen();
      expect(screen.queryByTestId('welcome')).toBeNull();
      await first.unmount();
      await store.flush();
      // The next launch reads the disk afresh.
      const next = await launch(backend);
      await render(app(next));
      await flush();
      expect(screen.getByTestId('today')).toBeOnTheScreen();
      expect(screen.queryByTestId('welcome')).toBeNull();
    });
  });
});

describe('GIVEN an existing player', () => {
  describe.each([
    ['a saved result', { 'digi-mini-v1': '{"mini-100":{"s":61}}' }],
    ['a streak', { 'digi-doku-streak': '{"n":3}' }],
    ['a Lab result', { 'digi-tilt-v1': '{"tilt-4":{"won":true}}' }],
    ['a round in progress', { 'noodle-app-rounds-mini': '{"mini-101":{}}' }],
  ])('WHEN the phone holds %s and the app opens', (_what, seed) => {
    it('THEN they go straight to Today and never see the welcome', async () => {
      const store = await launch(disk(seed));
      await render(app(store));
      await flush();
      expect(screen.getByTestId('today')).toBeOnTheScreen();
      expect(screen.queryByTestId('welcome')).toBeNull();
      expect(hasPlayed(store)).toBe(true);
      expect(store.getItem(WELCOME_KEY)).toBeNull();
    });
  });

  describe('WHEN the phone only holds settings and the website’s visit ids', () => {
    it('THEN that is not a result: the welcome shows', async () => {
      const store = await launch(
        disk({
          'digi.aid': 'a1',
          'digi.sid': 's1',
          'noodle-app-settings': '{"v":1}',
          'noodle-app-today': '[]',
          'digi-mini-v1': '',
        }),
      );
      expect(hasPlayed(store)).toBe(false);
      expect(needsWelcome(store)).toBe(true);
    });
  });
});

describe('GIVEN the welcome has been marked seen', () => {
  describe('WHEN it is marked again', () => {
    it('THEN the saved value is left as it was', async () => {
      const store = await launch(disk({ [WELCOME_KEY]: 'kept' }));
      markWelcomeSeen(store);
      expect(store.getItem(WELCOME_KEY)).toBe('kept');
      expect(needsWelcome(store)).toBe(false);
    });
  });
});

describe('GIVEN the welcome’s look', () => {
  describe.each(['light', 'dark'] as const)('WHEN the phone is in %s mode', (scheme) => {
    it('THEN Start playing is the 52 pt marigold primary, on the house canvas', async () => {
      jest.spyOn(RN, 'useColorScheme').mockReturnValue(scheme);
      const t = tokensFor(scheme);
      await render(app(await launch(disk())));
      await flush();
      const start = flat(screen.getByTestId('welcome-start'));
      expect(start.minHeight).toBe(PRIMARY_H);
      expect(start.backgroundColor).toBe(t.play);
      expect(flat(screen.getByText('Start playing')).color).toBe(t.onPlay);
      expect(flat(screen.getByTestId('welcome')).backgroundColor).toBe(t.canvas);
      expect(flat(screen.getByText('Daily Noodle')).color).toBe(t.ink);
      expect(flat(screen.getByText('Skip')).color).toBe(t.muted);
    });
  });

  describe('WHEN the phone is small (320 × 568) and its text is doubled', () => {
    it('THEN the page tightens and scrolls, Start playing stays pinned below it, and no text is cut off', async () => {
      mockWindow.mockImplementation(() => ({ width: 320, height: 568, scale: 2, fontScale: 2 }));
      expect(568).toBeLessThan(COMPACT_H);
      await render(app(await launch(disk())));
      await flush();
      expect(flat(screen.getByTestId('welcome-mark')).width).toBe(52);
      expect(flat(screen.getByText('Daily Noodle')).fontSize).toBe(36);
      const scroll = screen.getByTestId('welcome-scroll');
      expect(within(scroll).queryByTestId('welcome-start')).toBeNull();
      expect(within(screen.getByTestId('welcome-foot')).getByTestId('welcome-start')).toBeTruthy();
      // Nothing is held to a number of lines, so large text wraps rather than clipping.
      expect(JSON.stringify(screen.toJSON())).not.toContain('numberOfLines');
    });
  });

  describe('WHEN the phone is a regular size', () => {
    it('THEN the full-size mark and heading show', async () => {
      await render(app(await launch(disk())));
      await flush();
      expect(flat(screen.getByTestId('welcome-mark')).width).toBe(72);
      expect(flat(screen.getByText('Daily Noodle')).fontSize).toBe(46);
    });
  });
});

describe('GIVEN the welcome arriving', () => {
  describe('WHEN motion is allowed', () => {
    it('THEN it fades in over the shared entrance timing', async () => {
      await render(app(await launch(disk())));
      await flush();
      expect(timing).toHaveBeenCalledTimes(1);
      expect(timing.mock.calls[0]![1]).toMatchObject({ duration: MOTION.enter, toValue: 1 });
      expect(MOTION.enter).toBe(220);
    });
  });

  describe('WHEN the phone asks for reduced motion', () => {
    it('THEN there is no entrance animation', async () => {
      jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
      await render(app(await launch(disk())));
      await flush();
      expect(timing).not.toHaveBeenCalled();
      const style = [screen.getByTestId('welcome-entrance').props.style].flat(Infinity) as {
        opacity?: unknown;
      }[];
      expect(style.find((s) => s && 'opacity' in s)).toBeUndefined();
    });
  });
});

describe('GIVEN TalkBack on the welcome', () => {
  describe('WHEN it reads the page', () => {
    it('THEN it goes in order: Skip, the heading, the standfirst, each point whole, Start playing, the note', async () => {
      await render(app(await launch(disk())));
      await flush();
      const tree = JSON.stringify(screen.toJSON());
      const order = [
        '"accessibilityLabel":"Skip"',
        '"accessibilityLabel":"Welcome to Daily Noodle"',
        JSON.stringify(WELCOME_COPY.standfirst),
        ...WELCOME_COPY.points.map((p) => JSON.stringify(`${p.title}. ${p.body}`)),
        '"accessibilityLabel":"Start playing"',
        JSON.stringify(WELCOME_COPY.note),
      ].map((m) => tree.indexOf(m));
      // Each part is there, and each comes after the one before it in the screen's tree.
      expect(order.every((i) => i >= 0)).toBe(true);
      expect([...order].sort((x, y) => x - y)).toEqual(order);
      expect(screen.getByRole('header', { name: 'Welcome to Daily Noodle' })).toBeOnTheScreen();
      // The pictures beside the points are hidden from TalkBack.
      for (const p of WELCOME_COPY.points) {
        const icon = screen.getByTestId(`welcome-icon-${p.key}`, { includeHiddenElements: true });
        expect(icon.props.importantForAccessibility).toBe('no-hide-descendants');
        expect(icon.props.accessibilityElementsHidden).toBe(true);
      }
    });
  });
});
