import { useState, type ReactNode } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FONT, useCardShadow, usePuzzleTokens, useTokens } from '@/shared/theme';
import { Chevron, pressable, PRIMARY_H } from '@/shared/ui';

import { useStartFit } from './useStartFit';

/** The gold coin (assets/images/gold-coin.png, the site's coin): one design everywhere. */
const GOLD_COIN = require('../../../assets/images/gold-coin.png') as number;

/** The art's size on the card (house.css), and on a short phone's compact card (#253). */
export const ART_SIZE = 132;
export const ART_SIZE_SHORT = 72;

/** The colours a type can bring (Borders and Reckon keep their own pages' palettes). */
export interface StartColors {
  bg: string;
  card: string;
  ink: string;
  inkSoft: string;
  line: string;
  pill: string;
  onPill: string;
}

export interface StartLayoutProps {
  testID: string;
  /** The type's name, drawn large: "Mini". */
  title: string;
  /** Drawn under the name (Borders' map scale bar). */
  titleAccent?: ReactNode;
  /** "No. 105, Saturday 24 October". */
  dateLine: string;
  /** A small picture of the board, drawn at the size given (smaller on a short phone). */
  art?: (size: number) => ReactNode;
  /** The card's heading: "Ready to play", "Round paused". */
  head: string;
  status: string;
  statusTestID?: string;
  /** One teaching line under the status (#288, copy.ts TEACH); leave out for a type with none. */
  teach?: string;
  button: { label: string; onPress: () => void; testID?: string };
  stats: readonly (readonly [string | number, string])[];
  how: readonly string[];
  /**
   * What earns a gold star ("under 0:20", @noodle/core goldTarget), shown under the numbers with
   * the coin (4 Dec 2026, Alec: option C, the rule only). Leave out for a type with none (the Lab).
   */
  gold?: string;
  colors?: StartColors;
  onBack: () => void;
}

/**
 * The page before a puzzle (engines/house.js's start card, approved 18 Oct 2026), shared by
 * all nine: back, the name in Instrument Serif with its number and date in
 * italic, a card with the board's picture, the day's line and one pill, three numbers
 * between hairlines, and How to play folded away.
 *
 * On a short phone the card draws compact (useStartFit, #253): a smaller name and picture
 * and tighter spacing, so Play stays on screen. The name, the day's line, Play's size and the
 * numbers stay as they are.
 */
export function StartLayout(props: StartLayoutProps) {
  const { testID, title, titleAccent, dateLine, art, head, status, statusTestID } = props;
  const { teach, button, stats, how: paras, gold, onBack } = props;
  const pt = usePuzzleTokens();
  const t = useTokens();
  // light depth (Alec, 29 Nov 2026, #194): the card lifts off the canvas in light mode
  const shadow = useCardShadow();
  const c: StartColors = props.colors ?? {
    bg: pt.paper,
    card: pt.sheet,
    ink: pt.ink,
    inkSoft: pt.inkSoft,
    line: pt.lineSoft,
    pill: t.accent,
    onPill: t.onAccent,
  };
  const [how, setHow] = useState(false);
  const { compact, onRoom, onCard } = useStartFit();
  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: c.bg }]} testID={testID}>
      <ScrollView contentContainerStyle={styles.in} onLayout={onRoom} testID={`${testID}-scroll`}>
        <View style={[styles.top, compact && short.top]}>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Back to Puzzles"
            onPress={onBack}
            hitSlop={8}
            style={pressable(styles.back)}>
            <Text style={[styles.backText, { color: c.inkSoft }]}>← Puzzles</Text>
          </Pressable>
        </View>
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={1.4}
          adjustsFontSizeToFit
          numberOfLines={1}
          style={[styles.title, compact && short.title, { color: c.ink }]}>
          {title}
        </Text>
        {titleAccent}
        <Text style={[styles.date, compact && short.date, { color: c.inkSoft }]}>{dateLine}</Text>
        <View
          style={[styles.card, compact && short.card, { backgroundColor: c.card }, shadow]}
          onLayout={onCard}
          testID={`${testID}-card`}>
          {art ? (
            <View style={[styles.art, compact && short.art]} testID={`${testID}-art`}>
              {art(compact ? ART_SIZE_SHORT : ART_SIZE)}
            </View>
          ) : null}
          <View>
            <Text
              maxFontSizeMultiplier={1.4}
              style={[styles.h2, compact && short.h2, { color: c.ink }]}>
              {head}
            </Text>
            <Text style={[styles.rule, { color: c.inkSoft }]} testID={statusTestID}>
              {status}
            </Text>
            {teach ? (
              <Text style={[styles.rule, { color: c.inkSoft }]} testID={`${testID}-teach`}>
                {teach}
              </Text>
            ) : null}
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={button.onPress}
            testID={button.testID}
            style={pressable([styles.pill, { backgroundColor: c.pill }])}>
            <Text style={[styles.pillText, { color: c.onPill }]}>{button.label}</Text>
          </Pressable>
        </View>
        <View style={[styles.stats, compact && short.stats, { borderColor: c.line }]}>
          {stats.map(([v, label], i) => (
            <View
              key={label}
              style={[styles.stat, i > 0 && [styles.statNext, { borderColor: c.line }]]}
              accessible
              accessibilityLabel={`${v} ${label}`}>
              <Text
                maxFontSizeMultiplier={1.5}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.6}
                style={[styles.statVal, { color: c.ink }]}>
                {String(v)}
              </Text>
              <Text style={[styles.small, { color: c.inkSoft }]}>{label}</Text>
            </View>
          ))}
        </View>
        {gold ? (
          <View
            style={[styles.gold, { borderColor: c.line }]}
            accessible
            accessibilityLabel={`Gold star: ${gold}`}
            testID={`${testID}-gold`}>
            <Image source={GOLD_COIN} accessible={false} style={styles.goldCoin} />
            <Text maxFontSizeMultiplier={1.5} style={[styles.goldText, { color: c.ink }]}>
              <Text style={styles.goldWord}>Gold star</Text>
              {` · ${gold}`}
            </Text>
          </View>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: how }}
          onPress={() => setHow((x) => !x)}
          style={pressable(styles.howBar)}>
          <Text style={[styles.howTitle, { color: c.ink }]}>How to play</Text>
          <Chevron color={c.inkSoft} dir={how ? 'up' : 'down'} />
        </Pressable>
        <View style={[styles.howBody, { borderColor: c.line }]}>
          {how
            ? paras.map((p) => (
                <Text key={p} style={[styles.howText, { color: c.inkSoft }]}>
                  {p}
                </Text>
              ))
            : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// house.css, value for value.
const styles = StyleSheet.create({
  fill: { flex: 1 },
  in: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
  },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 52,
  },
  back: { minHeight: 44, justifyContent: 'center' },
  backText: { fontSize: 15, fontFamily: FONT.sans },
  small: { fontSize: 13, fontFamily: FONT.sans, marginTop: 4 },
  title: {
    fontSize: 72,
    lineHeight: 76,
    fontFamily: FONT.serif,
    letterSpacing: -1.4,
    marginTop: 14,
  },
  date: { fontSize: 20, lineHeight: 26, fontFamily: FONT.serifItalic, marginTop: 2 },
  card: {
    marginTop: 22,
    borderRadius: 18,
    paddingTop: 22,
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 16,
  },
  art: { alignItems: 'center', paddingVertical: 6 },
  h2: { fontSize: 32, lineHeight: 36, fontFamily: FONT.serif },
  rule: { fontSize: 16, lineHeight: 23, marginTop: 6, fontFamily: FONT.sans },
  pill: {
    minHeight: PRIMARY_H,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 26,
    paddingHorizontal: 22,
  },
  pillText: { fontSize: 17, fontFamily: FONT.sansSemi },
  stats: { flexDirection: 'row', marginTop: 18, borderTopWidth: 1, borderBottomWidth: 1 },
  stat: { flex: 1, minWidth: 0, paddingVertical: 10 },
  statNext: { borderLeftWidth: 1, paddingLeft: 14 },
  statVal: { fontSize: 28, lineHeight: 32, fontFamily: FONT.serif },
  gold: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  goldCoin: { width: 26, height: 26 },
  goldText: { flex: 1, fontSize: 15, lineHeight: 20, fontFamily: FONT.sans },
  goldWord: { fontFamily: FONT.sansSemi },
  howBar: {
    marginTop: 6,
    minHeight: 52,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingRight: 4,
  },
  howTitle: { fontSize: 16, fontFamily: FONT.sansSemi },
  howBody: { borderBottomWidth: 1 },
  howText: { fontSize: 15, lineHeight: 22, marginBottom: 12, fontFamily: FONT.sans },
});

// The compact card on a short phone (#253): about 150 pt less above Play at 320 × 568.
const short = StyleSheet.create({
  top: { minHeight: 44 },
  title: { fontSize: 52, lineHeight: 56, marginTop: 2 },
  date: { fontSize: 17, lineHeight: 22 },
  card: { marginTop: 12, paddingTop: 14, paddingBottom: 14, gap: 10 },
  art: { paddingVertical: 0 },
  h2: { fontSize: 26, lineHeight: 30 },
  stats: { marginTop: 12 },
});
