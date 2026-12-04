import { fireEvent, render, screen } from '@testing-library/react-native';
import {
  StyleSheet,
  useWindowDimensions,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { LabStartCard } from '@/shared/lab/LabStartCard';

import { StartCard } from '../StartCard';
import { ART_SIZE, ART_SIZE_SHORT } from '../StartLayout';
import { SHORT_SCREEN } from '../useStartFit';

// #253: at 320 × 568 (the #202 emulator's small screen) Play fell off the bottom of every
// start card. A short phone gets the compact card; every other phone keeps the full one.
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: jest.fn(() => ({ width: 412, height: 915, scale: 2.6, fontScale: 1 })),
}));
const mockWindow = useWindowDimensions as jest.Mock;
const phone = (width: number, height: number) =>
  mockWindow.mockImplementation(() => ({ width, height, scale: 2, fontScale: 1 }));

const card = () => (
  <StartCard
    type="mini"
    n={105}
    date="2026-10-24"
    rule="Ten clues, across and down. The clock starts with your first letter."
    stats={{ streak: 4, best: 6, played: 12 }}
    onPlay={jest.fn()}
    onBack={jest.fn()}
  />
);
const flat = (el: { props: { style?: unknown } }): ViewStyle & TextStyle =>
  StyleSheet.flatten(el.props.style as StyleProp<ViewStyle & TextStyle>) ?? {};
/** The picture on the card: its size is the art's width. */
const artSize = (id = 'start-card') => {
  const picture = screen.getByTestId(`${id}-art`).children[0];
  if (!picture || typeof picture === 'string') throw new Error('no picture on the card');
  return flat(picture).width;
};
const titleSize = () => flat(screen.getByRole('header', { name: 'Mini' })).fontSize;
const layout = (id: string, y: number, height: number) =>
  fireEvent(screen.getByTestId(id), 'layout', {
    nativeEvent: { layout: { x: 0, y, width: 360, height } },
  });

beforeEach(() => phone(412, 915));

describe('GIVEN a short phone (320 × 568, #253)', () => {
  beforeEach(() => phone(320, 568));

  describe('WHEN a start card opens', () => {
    it('THEN it is compact from the first frame: a smaller name and picture, tighter card', async () => {
      await render(card());
      expect(artSize()).toBe(ART_SIZE_SHORT);
      expect(titleSize()).toBe(52);
      expect(flat(screen.getByTestId('start-card-card'))).toMatchObject({
        marginTop: 12,
        paddingTop: 14,
        gap: 10,
      });
    });

    it('THEN the name, the day’s line, the numbers and a full-size Play are all still there', async () => {
      await render(card());
      expect(screen.getByRole('header', { name: 'Mini' })).toBeOnTheScreen();
      expect(screen.getByText(/^No\. 105/)).toBeOnTheScreen();
      expect(screen.getByText('4')).toBeOnTheScreen();
      const play = screen.getByRole('button', { name: 'Play' });
      expect(flat(play).minHeight).toBe(52);
    });
  });

  describe('WHEN a Lab trial’s start card opens', () => {
    it('THEN it is compact too (every card shares the layout)', async () => {
      await render(
        <LabStartCard
          type="tumbler"
          n={35}
          date="2026-11-21"
          line="Spin the wheels."
          how={['Line up a word.']}
          played={4}
          onPlay={jest.fn()}
          onBack={jest.fn()}
        />,
      );
      expect(artSize('lab-start')).toBe(ART_SIZE_SHORT);
    });
  });
});

describe.each([
  ['an iPhone SE (375 × 667)', 375, 667],
  ['a tall phone (412 × 915)', 412, 915],
])('GIVEN %s', (_name, width, height) => {
  describe('WHEN a start card opens', () => {
    it('THEN it is the full card, as before', async () => {
      phone(width, height);
      expect(height).toBeGreaterThanOrEqual(SHORT_SCREEN);
      await render(card());
      expect(artSize()).toBe(ART_SIZE);
      expect(titleSize()).toBe(72);
      expect(flat(screen.getByTestId('start-card-card'))).toMatchObject({
        marginTop: 22,
        paddingTop: 22,
        gap: 16,
      });
    });
  });
});

describe('GIVEN a phone tall enough to start with the full card', () => {
  describe('WHEN the full card runs past the screen (a long line, a large font)', () => {
    it('THEN it goes compact, and stays compact once the compact card fits', async () => {
      await render(card());
      await layout('start-card-scroll', 0, 600);
      await layout('start-card-card', 190, 380); // ends at 570: fits
      expect(artSize()).toBe(ART_SIZE);
      await layout('start-card-card', 190, 440); // ends at 630: past the 600 on screen
      expect(artSize()).toBe(ART_SIZE_SHORT);
      await layout('start-card-card', 120, 300); // the compact card fits
      expect(artSize()).toBe(ART_SIZE_SHORT);
    });
  });

  describe('WHEN the screen’s height then changes (the phone turned)', () => {
    it('THEN the full card is tried again, and kept while it fits', async () => {
      await render(card());
      await layout('start-card-scroll', 0, 600);
      await layout('start-card-card', 190, 440);
      expect(artSize()).toBe(ART_SIZE_SHORT);
      await layout('start-card-scroll', 0, 900);
      expect(artSize()).toBe(ART_SIZE);
      await layout('start-card-card', 190, 440); // ends at 630, inside 900
      expect(artSize()).toBe(ART_SIZE);
    });
  });
});
