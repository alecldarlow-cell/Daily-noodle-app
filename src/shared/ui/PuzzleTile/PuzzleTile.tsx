import type { AnyType } from '@noodle/core';
import { Image, StyleSheet, Text, useColorScheme, View } from 'react-native';

import { FONT, useTokens, type Tokens } from '@/shared/theme';

/** Cell kinds in a preview grid: block, pre-set, the start square, open. */
export type TileCell = 'b' | 'l' | 'a' | '';

/**
 * A card's grid preview from feed-lite's `mask`, as the site's front.js `puzzleTile`:
 * 16 = Link's 4×4 of chips, 25 = 5×5 Mini/Doku, 36 = 6×6 Sweep/Path. `#` block, `L`
 * pre-set, `o` Sweep's free opening, `.` open. The marigold start square is the opening
 * if there is one, otherwise the first open cell; Link has none. Null for any other length.
 */
export function tileCells(mask: string | undefined): { size: number; cells: TileCell[] } | null {
  if (!mask || ![16, 25, 36].includes(mask.length)) return null;
  const size = Math.sqrt(mask.length);
  const open = mask.indexOf('o');
  const start = mask.length === 16 ? -1 : open >= 0 ? open : mask.indexOf('.');
  const cells = [...mask].map(
    (c, i): TileCell => (c === '#' ? 'b' : c === 'L' ? 'l' : i === start ? 'a' : ''),
  );
  return { size, cells };
}

/** Each type's icon: the site's assets/<type>-thumb.svg, drawn to PNG in light and dark. */
const PICTURES: Partial<Record<AnyType, { light: number; dark: number }>> = {
  mini: {
    light: require('../../../../assets/images/tiles/mini-light.png') as number,
    dark: require('../../../../assets/images/tiles/mini-dark.png') as number,
  },
  doku: {
    light: require('../../../../assets/images/tiles/doku-light.png') as number,
    dark: require('../../../../assets/images/tiles/doku-dark.png') as number,
  },
  path: {
    light: require('../../../../assets/images/tiles/path-light.png') as number,
    dark: require('../../../../assets/images/tiles/path-dark.png') as number,
  },
  sweep: {
    light: require('../../../../assets/images/tiles/sweep-light.png') as number,
    dark: require('../../../../assets/images/tiles/sweep-dark.png') as number,
  },
  link: {
    light: require('../../../../assets/images/tiles/link-light.png') as number,
    dark: require('../../../../assets/images/tiles/link-dark.png') as number,
  },
  borders: {
    light: require('../../../../assets/images/tiles/borders-light.png') as number,
    dark: require('../../../../assets/images/tiles/borders-dark.png') as number,
  },
  reckon: {
    light: require('../../../../assets/images/tiles/reckon-light.png') as number,
    dark: require('../../../../assets/images/tiles/reckon-dark.png') as number,
  },
  tally: {
    light: require('../../../../assets/images/tiles/tally-light.png') as number,
    dark: require('../../../../assets/images/tiles/tally-dark.png') as number,
  },
  tangle: {
    light: require('../../../../assets/images/tiles/tangle-light.png') as number,
    dark: require('../../../../assets/images/tiles/tangle-dark.png') as number,
  },
  // The Lab's trials (11 Nov 2026), from the site's assets/<type>-thumb.svg.
  tilt: {
    light: require('../../../../assets/images/tiles/tilt-light.png') as number,
    dark: require('../../../../assets/images/tiles/tilt-dark.png') as number,
  },
  redact: {
    light: require('../../../../assets/images/tiles/redact-light.png') as number,
    dark: require('../../../../assets/images/tiles/redact-dark.png') as number,
  },
  tumbler: {
    light: require('../../../../assets/images/tiles/tumbler-light.png') as number,
    dark: require('../../../../assets/images/tiles/tumbler-dark.png') as number,
  },
  cryptic: {
    light: require('../../../../assets/images/tiles/cryptic-light.png') as number,
    dark: require('../../../../assets/images/tiles/cryptic-dark.png') as number,
  },
  prism: {
    light: require('../../../../assets/images/tiles/prism-light.png') as number,
    dark: require('../../../../assets/images/tiles/prism-dark.png') as number,
  },
  queue: {
    light: require('../../../../assets/images/tiles/queue-light.png') as number,
    dark: require('../../../../assets/images/tiles/queue-dark.png') as number,
  },
  rule: {
    light: require('../../../../assets/images/tiles/rule-light.png') as number,
    dark: require('../../../../assets/images/tiles/rule-dark.png') as number,
  },
};

const SIZE = 96;

function cellColour(t: Tokens, c: TileCell): string {
  return c === 'b' ? t.tileFrame : c === 'l' ? t.tileLock : c === 'a' ? t.play : t.tileCell;
}

interface PuzzleTileProps {
  type: AnyType;
  mask?: string;
  /** The picture's size: 96 on a card, larger on a start page, small on Play next. */
  size?: number;
  testID?: string;
}

/**
 * A card's 96 pt preview: the type's icon, as the site's cards (Alec, 4 Nov 2026). A type
 * with no icon yet falls back to its grid, then a plain "Play" tile.
 */
export function PuzzleTile({ type, mask, size = SIZE, testID }: PuzzleTileProps) {
  const t = useTokens();
  const scheme = useColorScheme();
  const picture = PICTURES[type];
  const grid = picture ? null : tileCells(mask);

  if (grid) {
    const gap = grid.size === 4 ? 2.5 : 1.5;
    const rows = Array.from({ length: grid.size }, (_, r) =>
      grid.cells.slice(r * grid.size, (r + 1) * grid.size),
    );
    return (
      <View
        testID={testID}
        accessible={false}
        style={[styles.tile, styles.grid, { backgroundColor: t.tileFrame, gap }]}>
        {rows.map((row, r) => (
          <View key={r} style={[styles.row, { gap }]}>
            {row.map((c, i) => (
              <View
                key={i}
                testID={c === 'a' ? `${testID ?? 'tile'}-start` : undefined}
                style={[styles.cell, { backgroundColor: cellColour(t, c) }]}
              />
            ))}
          </View>
        ))}
      </View>
    );
  }

  if (picture) {
    return (
      <Image
        testID={testID}
        accessible={false}
        source={scheme === 'dark' ? picture.dark : picture.light}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <View
      testID={testID}
      accessible={false}
      style={[styles.tile, styles.glyph, { backgroundColor: t.accentSoft, borderColor: t.hair }]}>
      <Text style={[styles.glyphText, { color: t.accent }]}>Play</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    width: SIZE,
    height: SIZE,
    borderRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  grid: { padding: 9, borderWidth: 0 },
  row: { flex: 1, flexDirection: 'row' },
  cell: { flex: 1 },
  glyph: { alignItems: 'center', justifyContent: 'center' },
  glyphText: {
    fontFamily: FONT.displayHeavy,
    fontSize: 11,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
});
