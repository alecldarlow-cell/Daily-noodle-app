import { useEffect } from 'react';
import {
  BackHandler,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Entrance, MOTION } from '@/shared/motion';
import { FONT, useTokens, type Tokens } from '@/shared/theme';
import { pressable, Press, PRIMARY_H, TAP } from '@/shared/ui';

/** The launcher icon's noodle "n" on its green tile, as the masthead draws it. */
const MARK = require('../../../../../assets/images/masthead-mark.png') as number;
const LEAGUES = require('../../../../../assets/images/tabs/leagues.png') as number;

/** The copy, as Alec's approved mock (Claude Design, #198, 29 Nov 2026). */
export const WELCOME_COPY = {
  kicker: 'Welcome to',
  title: 'Daily Noodle',
  standfirst:
    'A small, satisfying set of puzzles, new every morning. Play one with your coffee or all nine on the train.',
  points: [
    {
      key: 'nine',
      title: 'Nine puzzles a day',
      body: 'Words, logic, maps and numbers. One tap opens each one.',
    },
    {
      key: 'streak',
      title: 'Keep a streak going',
      body: 'Come back tomorrow and your run grows. Miss a day, start again, no fuss.',
    },
    {
      key: 'leagues',
      title: 'Leagues, if you like',
      body: 'Compare scores with family and friends. Entirely optional.',
    },
  ],
  start: 'Start playing',
  skip: 'Skip',
  note: 'Shown once. You’ll find it again in Account › How to play.',
} as const;

/** Below this height (dp) the welcome tightens up, so a 320 × 568 phone keeps Start playing in view. */
export const COMPACT_H = 700;

type PointKey = (typeof WELCOME_COPY.points)[number]['key'];

/** Nine small squares: the day's puzzles. Drawn from views (the app has no SVG library). */
function NineGlyph({ color }: { color: string }) {
  return (
    <View style={glyph.grid}>
      {[0, 1, 2].map((r) => (
        <View key={r} style={glyph.row}>
          {[0, 1, 2].map((c) => (
            <View key={c} style={[glyph.cell, { borderColor: color }]} />
          ))}
        </View>
      ))}
    </View>
  );
}

function PointIcon({ kind, t }: { kind: PointKey; t: Tokens }) {
  if (kind === 'nine')
    return (
      <View style={[styles.icon, { backgroundColor: t.accentSoft }]}>
        <NineGlyph color={t.accent} />
      </View>
    );
  if (kind === 'streak')
    return (
      // The site's streak flame (🔥 N-day streak), on a soft marigold.
      <View style={[styles.icon, { backgroundColor: `${t.play}40` }]}>
        <Text maxFontSizeMultiplier={1} style={styles.flame}>
          🔥
        </Text>
      </View>
    );
  return (
    <View style={[styles.icon, { backgroundColor: t.tileLock }]}>
      <Image source={LEAGUES} style={[styles.iconImg, { tintColor: t.ink }]} />
    </View>
  );
}

/**
 * The first-run welcome (#198): the mark, "Welcome to / Daily Noodle", the standfirst and
 * three points, then Start playing (the 52 pt marigold primary) and a note that it's kept in
 * Account › How to play; Skip at the top right. Android Back skips too. The page scrolls
 * under very large text; Start playing stays pinned in view. It arrives with the shared
 * entrance (MOTION.enter), and simply shows under reduced motion. TalkBack reads it top to
 * bottom: Skip, the heading, the standfirst, each point whole, Start playing, the note.
 */
export function WelcomeScreen({ onStart, onSkip }: { onStart: () => void; onSkip: () => void }) {
  const t = useTokens();
  const { height } = useWindowDimensions();
  const compact = height < COMPACT_H;

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onSkip();
      return true;
    });
    return () => sub.remove();
  }, [onSkip]);

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: t.canvas }]}
      edges={['top', 'bottom', 'left', 'right']}
      testID="welcome">
      <Entrance play duration={MOTION.enter} style={styles.fill} testID="welcome-entrance">
        <ScrollView
          style={styles.fill}
          contentContainerStyle={[styles.content, compact && short.content]}
          testID="welcome-scroll">
          <View style={styles.top}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={WELCOME_COPY.skip}
              onPress={onSkip}
              hitSlop={8}
              testID="welcome-skip"
              style={pressable(styles.skip)}>
              <Text style={[styles.skipText, { color: t.muted }]}>{WELCOME_COPY.skip}</Text>
            </Pressable>
          </View>
          <Image
            source={MARK}
            accessible={false}
            style={[styles.mark, compact && short.mark]}
            testID="welcome-mark"
          />
          <View
            accessible
            accessibilityRole="header"
            accessibilityLabel={`${WELCOME_COPY.kicker} ${WELCOME_COPY.title}`}
            style={[styles.head, compact && short.head]}>
            <Text maxFontSizeMultiplier={1.6} style={[styles.kicker, { color: t.muted }]}>
              {WELCOME_COPY.kicker}
            </Text>
            <Text
              maxFontSizeMultiplier={1.4}
              style={[styles.title, compact && short.title, { color: t.ink }]}>
              {WELCOME_COPY.title}
            </Text>
          </View>
          <Text style={[styles.standfirst, compact && short.standfirst, { color: t.ink }]}>
            {WELCOME_COPY.standfirst}
          </Text>
          <View style={[styles.points, compact && short.points]}>
            {WELCOME_COPY.points.map((p) => (
              <View
                key={p.key}
                accessible
                accessibilityLabel={`${p.title}. ${p.body}`}
                style={styles.point}
                testID={`welcome-point-${p.key}`}>
                <View
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  testID={`welcome-icon-${p.key}`}>
                  <PointIcon kind={p.key} t={t} />
                </View>
                <View style={styles.pointText}>
                  <Text style={[styles.pointTitle, { color: t.ink }]}>{p.title}</Text>
                  <Text style={[styles.pointBody, { color: t.muted }]}>{p.body}</Text>
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
        <View style={[styles.foot, compact && short.foot]} testID="welcome-foot">
          <Press
            accessibilityRole="button"
            accessibilityLabel={WELCOME_COPY.start}
            onPress={onStart}
            testID="welcome-start"
            style={[styles.start, { backgroundColor: t.play }]}>
            <Text style={[styles.startText, { color: t.onPlay }]}>{WELCOME_COPY.start}</Text>
          </Press>
          <Text style={[styles.note, { color: t.faint }]} testID="welcome-note">
            {WELCOME_COPY.note}
          </Text>
        </View>
      </Entrance>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  fill: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 28, paddingTop: 8, paddingBottom: 16 },
  top: { flexDirection: 'row', justifyContent: 'flex-end' },
  skip: { minHeight: TAP, minWidth: TAP, justifyContent: 'center', alignItems: 'flex-end' },
  skipText: { fontSize: 15, fontFamily: FONT.bodySemi },
  mark: { width: 72, height: 72, borderRadius: 18, marginTop: 4 },
  head: { marginTop: 28 },
  kicker: { fontSize: 20, lineHeight: 26, fontFamily: FONT.serifItalic },
  title: { fontSize: 46, lineHeight: 50, fontFamily: FONT.serif, marginTop: 2 },
  standfirst: { fontSize: 17, lineHeight: 25, fontFamily: FONT.body, marginTop: 14 },
  points: { gap: 18, marginTop: 34 },
  point: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconImg: { width: 24, height: 24 },
  flame: { fontSize: 18, lineHeight: 22 },
  pointText: { flex: 1, minWidth: 0 },
  pointTitle: { fontSize: 16, lineHeight: 21, fontFamily: FONT.display },
  pointBody: { fontSize: 14.5, lineHeight: 20, fontFamily: FONT.body, marginTop: 3 },
  foot: { paddingHorizontal: 28, paddingTop: 12, paddingBottom: 20 },
  start: {
    minHeight: PRIMARY_H,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: PRIMARY_H / 2,
    paddingHorizontal: 22,
  },
  startText: { fontSize: 17, fontFamily: FONT.sansSemi, textAlign: 'center' },
  note: { fontSize: 13, lineHeight: 18, fontFamily: FONT.body, textAlign: 'center', marginTop: 12 },
});

// A short phone (320 × 568): a smaller mark and heading, tighter spacing.
const short = StyleSheet.create({
  content: { paddingHorizontal: 20 },
  mark: { width: 52, height: 52, borderRadius: 13, marginTop: 0 },
  head: { marginTop: 14 },
  title: { fontSize: 36, lineHeight: 40 },
  standfirst: { fontSize: 16, lineHeight: 23, marginTop: 10 },
  points: { gap: 14, marginTop: 20 },
  foot: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 },
});

const glyph = StyleSheet.create({
  grid: { gap: 2 },
  row: { flexDirection: 'row', gap: 2 },
  cell: { width: 6, height: 6, borderRadius: 1.5, borderWidth: 1.5 },
});
