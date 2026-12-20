import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { FinishLink } from '@/shared/finish-sheet';

import { FONT, usePuzzleTokens, type PuzzleTokens } from '@/shared/theme';
import { Chevron } from '@/shared/ui';

import type { recap } from '../model';

/** Yarn: Tangle's game in Noodle Games, as Ballpark is Reckon's and Borderline Borders' (tangle.js). */
export const YARN = 'https://dailynoodle.co.uk/reports/2026-10-24-quiz-yarn.html';

/**
 * The sheet's recap (finish.css's Tangle word bank): the meter, a key, every common word
 * by length as chips (found filled, missed outlined, the longest ringed in gold), and the
 * rarer words behind a fold. Under the key, the day's board (20 Dec 2026, Alec: players want
 * to see it at the end); tapping a word traces it on a board opened under that word's group,
 * so the trace shows beside the word however far down the list it is. Tap again to close.
 */
export function TangleRecap({ r }: { r: ReturnType<typeof recap> }) {
  const pt = usePuzzleTokens();
  const [open, setOpen] = useState<Record<number, boolean>>({});
  const [rare, setRare] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  return (
    <View style={styles.wrap} testID="tangle-recap">
      <View>
        <View style={styles.meter}>
          <Text style={[styles.small, { color: pt.inkSoft }]}>{r.meter}</Text>
          <Text style={[styles.small, { color: pt.inkSoft }]}>{r.points}</Text>
        </View>
        <View style={[styles.bar, { backgroundColor: pt.hair }]}>
          <View style={[styles.fill, { width: `${r.pct}%`, backgroundColor: pt.brand }]} />
        </View>
      </View>
      <View style={styles.key}>
        <View style={styles.keyItem}>
          <View style={[styles.swatch, { backgroundColor: pt.brandTint }]} />
          <Text style={[styles.keyText, { color: pt.inkSoft }]}>Found</Text>
        </View>
        <View style={styles.keyItem}>
          <View style={[styles.swatch, { borderWidth: 1.5, borderColor: pt.rule }]} />
          <Text style={[styles.keyText, { color: pt.inkSoft }]}>Missed</Text>
        </View>
        <View style={styles.keyItem}>
          <View style={[styles.swatch, { borderWidth: 2, borderColor: pt.gold }]} />
          <Text style={[styles.keyText, { color: pt.inkSoft }]}>Longest word, double points</Text>
        </View>
      </View>
      <View style={styles.boardBox}>
        <MiniBoard tiles={r.board} path={[]} pt={pt} testID="tangle-recap-board" />
        <Text style={[styles.cap, { color: pt.inkSoft }]}>Tap a word to see it on the board.</Text>
      </View>
      {r.lists.map((g) => {
        const all = !!open[g.len];
        const picked = g.words.find((w) => w.w === sel);
        return (
          <View key={g.len} style={styles.wl}>
            <View style={styles.meter}>
              <Text style={[styles.h4, { color: pt.ink }]}>{g.label}</Text>
              <Text style={[styles.small, { color: pt.inkSoft }]}>{g.count}</Text>
            </View>
            <View style={styles.ws}>
              {(all ? g.words : g.words.slice(0, 12)).map((w) => (
                <Pressable
                  key={w.w}
                  testID={`tangle-recap-word-${w.w}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: sel === w.w }}
                  accessibilityLabel={`${w.w}, ${w.pts} points, ${w.got ? 'found' : 'missed'}`}
                  accessibilityHint="Shows the word on the board"
                  onPress={() => setSel((x) => (x === w.w ? null : w.w))}
                  style={[
                    styles.w,
                    w.got && { backgroundColor: w.star ? pt.goldTint : pt.brandTint },
                    // every chip keeps a 2 pt edge (transparent when found), so found, missed and
                    // starred chips are one size, as the site's inset rings
                    { borderColor: w.star ? pt.gold : w.got ? 'transparent' : pt.rule },
                    sel === w.w && { borderColor: pt.brand },
                  ]}>
                  {w.star ? <Text style={[styles.star, { color: pt.gold }]}>★</Text> : null}
                  <Text
                    style={[
                      styles.wText,
                      { color: w.star ? pt.goldInk : w.got ? pt.ink : pt.inkSoft },
                      !w.got && styles.wMiss,
                    ]}>
                    {w.w.toUpperCase()}
                  </Text>
                  <Text
                    style={[
                      styles.sup,
                      { color: w.star && !w.got ? pt.goldInk : w.got ? pt.actInk : pt.sheetSoft },
                    ]}>
                    {String(w.pts)}
                  </Text>
                </Pressable>
              ))}
            </View>
            {picked ? (
              <View style={styles.boardBox} testID="tangle-recap-trace">
                <MiniBoard tiles={r.board} path={picked.path} pt={pt} />
                <Text style={[styles.cap, { color: pt.inkSoft }]}>
                  {`${picked.w.toUpperCase()}, ${picked.pts} ${picked.pts === 1 ? 'point' : 'points'}, ${picked.got ? 'found' : 'missed'}. Tap again to close.`}
                </Text>
              </View>
            ) : null}
            {g.words.length > 12 && !all ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => setOpen((o) => ({ ...o, [g.len]: true }))}
                style={styles.moreBtn}>
                <Text style={[styles.more, { color: pt.actInk }]}>
                  {`Show ${g.words.length - 12} more`}
                </Text>
              </Pressable>
            ) : null}
          </View>
        );
      })}
      <View style={[styles.rare, { borderColor: pt.hair }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: rare }}
          onPress={() => setRare((x) => !x)}
          style={styles.rareBar}>
          <Text style={[styles.rareTitle, { color: pt.ink }]}>{r.rare}</Text>
          <Chevron color={pt.inkSoft} dir={rare ? 'up' : 'down'} />
        </Pressable>
        {rare ? (
          <Text style={[styles.rareList, { color: pt.inkSoft }]}>{r.rareList.toUpperCase()}</Text>
        ) : null}
      </View>
      <FinishLink
        role="link"
        label="Play more boards in Yarn"
        onPress={() => void Linking.openURL(YARN)}
      />
    </View>
  );
}

/** The day's 4×4 board, small; the tiles of `path` tinted in order, the first solid, each numbered. */
export function MiniBoard({
  tiles,
  path,
  pt,
  testID,
}: {
  tiles: string[];
  path: number[];
  pt: PuzzleTokens;
  testID?: string;
}) {
  const word = path.map((i) => tiles[i]).join('');
  return (
    <View
      style={styles.grid}
      testID={testID}
      accessible
      accessibilityRole="image"
      accessibilityLabel={
        word
          ? `The board, with ${word} traced`
          : `Today's board: ${[0, 1, 2, 3].map((r) => tiles.slice(r * 4, r * 4 + 4).join(' ')).join(', ')}`
      }>
      {tiles.map((t, i) => {
        const k = path.indexOf(i);
        const first = k === 0;
        return (
          <View
            key={i}
            testID={k >= 0 ? `tangle-recap-on-${i}` : undefined}
            style={[
              styles.cell,
              { backgroundColor: pt.card, borderColor: pt.rule },
              k >= 0 && { backgroundColor: first ? pt.brand : pt.brandTint, borderColor: pt.brand },
            ]}>
            <Text
              style={[
                styles.cellText,
                t.length > 1 && styles.cellQu,
                { color: first ? pt.onBrand : pt.ink },
              ]}>
              {t}
            </Text>
            {k >= 0 ? (
              <Text style={[styles.step, { color: first ? pt.onBrand : pt.actInk }]}>
                {String(k + 1)}
              </Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  boardBox: { alignItems: 'center', gap: 8 },
  grid: { width: 224, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cell: {
    width: 51.5,
    height: 51.5,
    borderRadius: 9,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellText: { fontSize: 23, lineHeight: 27, fontFamily: FONT.sansSemi },
  cellQu: { fontSize: 18 },
  step: {
    position: 'absolute',
    top: 2,
    right: 5,
    fontSize: 10,
    lineHeight: 12,
    fontFamily: FONT.sansSemi,
  },
  cap: { fontSize: 13, lineHeight: 18, fontFamily: FONT.sans, textAlign: 'center' },
  wrap: { gap: 16 },
  meter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 },
  small: { fontSize: 14, fontFamily: FONT.sans },
  bar: { height: 6, borderRadius: 3, overflow: 'hidden', marginTop: 8 },
  fill: { height: 6, borderRadius: 3 },
  key: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 6 },
  keyItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 18, height: 14, borderRadius: 4 },
  keyText: { fontSize: 13, fontFamily: FONT.sans },
  wl: { gap: 8 },
  h4: { fontSize: 14, fontFamily: FONT.sansSemi },
  ws: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  w: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 2,
  },
  wText: { fontSize: 15, lineHeight: 17, fontFamily: FONT.sansSemi, letterSpacing: 0.5 },
  wMiss: { fontFamily: FONT.sansMedium },
  star: { fontSize: 12, lineHeight: 15 },
  sup: { fontSize: 11, lineHeight: 13, fontFamily: FONT.sansSemi, alignSelf: 'flex-start' },
  moreBtn: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  more: { fontSize: 14, fontFamily: FONT.sansSemi },
  rare: { borderTopWidth: 1, marginTop: 2 },
  rareBar: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: 4,
  },
  rareTitle: { fontSize: 15, fontFamily: FONT.sansSemi },
  rareList: {
    fontSize: 14,
    lineHeight: 24,
    letterSpacing: 0.3,
    fontFamily: FONT.sans,
    marginBottom: 12,
  },
});
