import { render, screen } from '@testing-library/react-native';
import * as RN from 'react-native';
import { StyleSheet } from 'react-native';

import { renderWithProviders } from '@/shared/testing';

import { OpSign, TallyBoard } from '../components/TallyBoard';
import { tallyColors } from '../components/colors';
import { init, type TallyData } from '../model';
import { tally1 } from './fixtures';

// Alec, 8 Dec 2026 (option B): a player read a cage's ÷ as + (the typeface's dots were tiny at
// clue size), and in dark mode the cage walls were barely brighter than the lines inside cages.

const flat = (id: string) => StyleSheet.flatten(screen.getByTestId(id).props.style);
type Host = { props: { style?: unknown }; children: unknown[] };
const kids = (id: string) => (screen.getByTestId(id) as unknown as Host).children as Host[];
type Style = RN.ViewStyle & RN.TextStyle;
const styleOf = (h: Host): Style =>
  (StyleSheet.flatten(h.props.style as RN.StyleProp<Style>) ?? {}) as Style;

// Tally 1 has × and − cages; one with + and ÷ shows the other two signs.
const mixed: TallyData = {
  ...tally1,
  cages: [
    { c: [11, 15], op: '/', t: 2 },
    { c: [1, 2, 3], op: '*', t: 12 },
    { c: [0, 4, 5], op: '*', t: 24 },
    { c: [12, 13, 14], op: '+', t: 6 },
    { c: [6, 7, 10], op: '+', t: 4 },
    { c: [8, 9], op: '-', t: 2 },
  ],
};

describe('GIVEN a cage sign', () => {
  describe('WHEN it is drawn', () => {
    it('THEN ÷ is a bar with two dots and no upright, so it cannot read as +', async () => {
      await render(<OpSign op="/" color="#123456" />);
      const parts = kids('tally-sign-div');
      expect(parts).toHaveLength(3);
      const styles = parts.map(styleOf);
      const round = styles.filter((s) => s.width === 3.8 && s.height === 3.8);
      expect(round.map((s) => s.borderRadius)).toEqual([1.9, 1.9]);
      // the dots sit at the top and bottom of the 15pt box, clear of the bar across its middle
      expect(round.map((s) => s.top)).toEqual([0, 15 - 3.8]);
      expect(styles.every((s) => s.backgroundColor === '#123456')).toBe(true);
    });

    it('THEN + has a bar across and one down, × is the same turned, and − is one bar', async () => {
      await render(
        <>
          <OpSign op="+" color="#000" />
          <OpSign op="*" color="#000" />
          <OpSign op="-" color="#000" />
        </>,
      );
      expect(kids('tally-sign-add')).toHaveLength(2);
      expect(kids('tally-sign-mul')).toHaveLength(2);
      expect(kids('tally-sign-sub')).toHaveLength(1);
      expect(flat('tally-sign-mul').transform).toEqual([{ rotate: '45deg' }, { scale: 0.9 }]);
      expect(flat('tally-sign-add').transform).toBeUndefined();
    });
  });
});

describe('GIVEN a Tally board', () => {
  afterEach(() => jest.restoreAllMocks());

  describe.each([
    ['dark', '#D5D9E6', '#2E3346'],
    ['light', '#141726', '#E2E5EC'],
  ] as const)('WHEN the phone is in %s mode', (scheme, wall, soft) => {
    it('THEN cage walls are 4pt in the bright wall colour, over fainter lines inside cages', async () => {
      jest.spyOn(RN, 'useColorScheme').mockReturnValue(scheme);
      expect(tallyColors(scheme === 'dark')).toMatchObject({ wall, gridSoft: soft });
      await renderWithProviders(<TallyBoard state={init(mixed)} side={326} onCell={() => {}} />);
      expect(flat('tally-board').borderColor).toBe(wall);
      // the wall right of square 0 (24× cage) against square 1 (12× cage)
      const w = flat('tally-wall-r0');
      expect(w.backgroundColor).toBe(wall);
      expect(w.width).toBe(4);
      expect(styleOf(kids('tally-lines')[0]!).backgroundColor).toBe(soft);
    });
  });

  describe('WHEN its cages have every sign', () => {
    it('THEN each clue draws its sign beside a larger number, and the label still says it', async () => {
      await renderWithProviders(<TallyBoard state={init(mixed)} side={326} onCell={() => {}} />);
      for (const s of ['add', 'sub', 'mul', 'div']) {
        expect(screen.getAllByTestId(`tally-sign-${s}`).length).toBeGreaterThan(0);
      }
      expect(screen.queryByText('÷')).toBeNull();
      expect(screen.getByTestId('tally-cell-11')).toHaveAccessibleName(
        'Row 3, column 4, empty, cage 2÷',
      );
      expect(styleOf(kids('tally-clue-11')[0]!).fontSize).toBe(18);
    });
  });
});
