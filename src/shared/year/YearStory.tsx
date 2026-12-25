import {
  clock,
  monthName,
  WEEKDAYS,
  yearShare,
  type PuzzleType,
  type YearCard,
} from '@noodle/core';
import { StatusBar } from 'expo-status-bar';
import { useState, type ReactNode } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type GestureResponderEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { shareSheet } from '@/shared/share';
import { appStorage, type CachedStorage } from '@/shared/storage';
import { FONT, tokensFor } from '@/shared/theme';
import { PuzzleTile, TAP } from '@/shared/ui';

import { GROUND, nemesisName, yearSlides, type Slide } from './slides';
import { useYear } from './useYear';

const MARK = require('../../../assets/images/masthead-mark.png') as number;
/** The intro's noodle line (the website's inline SVG, drawn to PNG at 1x, 2x and 3x). */
const NOODLE = require('../../../assets/images/year-noodle.png') as number;
const GOLD = '#FFD54A';
const INK = '#15171C';
const fmt = (n: number) => n.toLocaleString('en-GB');
const s = (n: number) => (n === 1 ? '' : 's');
/** Text here is display type on a fixed card: it grows a little with the phone's text size. */
const MAX_SCALE = 1.2;

/** One line of a card, in the card's colour unless told otherwise. */
function T({
  style,
  color,
  children,
  header,
}: {
  style: object | object[];
  color: string;
  children: ReactNode;
  header?: boolean;
}) {
  return (
    <Text
      accessibilityRole={header ? 'header' : undefined}
      maxFontSizeMultiplier={MAX_SCALE}
      style={[style, { color }]}>
      {children}
    </Text>
  );
}

/** A type's icon on a white tile, whatever the phone's scheme (the cards keep their colours). */
function Tile({ type, box, size }: { type: PuzzleType; box: number; size: number }) {
  return (
    <View
      style={[styles.tile, { width: box, height: box, borderRadius: Math.round(box * 0.21) }]}
      accessible={false}>
      <PuzzleTile type={type} size={size} />
    </View>
  );
}

function Bars({
  counts,
  on,
  labels,
  height,
  tone,
  label,
}: {
  counts: number[];
  on: number;
  labels: string[];
  height: number;
  tone: 'gold' | 'paper';
  label: string;
}) {
  const max = Math.max(1, ...counts);
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      style={[styles.bars, { height, gap: counts.length > 7 ? 6 : 10 }]}
      testID="year-bars">
      {counts.map((n, i) => {
        const fill =
          tone === 'gold'
            ? i === on
              ? INK
              : '#FFFFFF'
            : i === on
              ? tokensFor('light').brand
              : n
                ? GOLD
                : '#DCDBD5';
        return (
          <View key={i} style={styles.barCol}>
            <View
              style={[
                styles.bar,
                {
                  height: Math.max(3, Math.round((n / max) * (height - 26))),
                  backgroundColor: fill,
                },
              ]}
            />
            <Text
              maxFontSizeMultiplier={1}
              style={[
                styles.barLabel,
                { color: tone === 'paper' && i !== on ? '#5F636B' : INK },
                i === on ? { fontFamily: FONT.displayHeavy } : null,
              ]}>
              {labels[i]}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

function Card({ slide, y, fg, short }: { slide: Slide; y: YearCard; fg: string; short: boolean }) {
  const big = short ? 104 : 140;
  switch (slide.kind) {
    case 'intro':
      return (
        <>
          <T style={styles.lead} color={fg} header>
            Your year in Noodle
          </T>
          <T style={[styles.serif, { fontSize: big + 10, lineHeight: big + 6 }]} color={fg}>
            {y.year}
          </T>
          <Image
            source={NOODLE}
            style={styles.wave}
            resizeMode="contain"
            accessible={false}
            testID="year-noodle"
          />
          <T style={styles.body} color={fg}>
            Puzzles every day, one noodle-shaped year. Here’s how yours went.
          </T>
        </>
      );
    case 'finished':
      return (
        <>
          <T style={styles.lead} color={fg} header>
            You finished
          </T>
          <T style={[styles.num, { fontSize: big, lineHeight: big + 4 }]} color={fg}>
            {fmt(y.finished)}
          </T>
          <T style={styles.word} color={fg}>
            puzzle{s(y.finished)}
          </T>
          <View style={[styles.rule, { borderTopColor: fg }]}>
            <T style={styles.ruleNum} color={fg}>
              {fmt(y.days)}
            </T>
            <T style={styles.ruleText} color={fg}>
              day{s(y.days)} with at least one
            </T>
          </View>
        </>
      );
    case 'run':
      return (
        <>
          <T style={styles.lead} color={fg} header>
            Your longest run
          </T>
          <View style={styles.baseline}>
            <T style={[styles.num, { fontSize: big, lineHeight: big + 4 }]} color={fg}>
              {fmt(y.longest)}
            </T>
            <T style={styles.word} color={fg}>
              days
            </T>
          </View>
          <View style={styles.dots} accessible={false} testID="year-dots">
            {Array.from({ length: Math.min(y.longest, short ? 48 : 84) }, (_, i) => (
              <View key={i} style={styles.dot} />
            ))}
          </View>
          <T style={styles.body} color={fg}>
            At least one puzzle, every day, {fmt(y.longest)} days running.
          </T>
        </>
      );
    case 'favourite': {
      const f = y.favourite!;
      return (
        <>
          <T style={styles.lead} color={fg} header>
            Your favourite
          </T>
          <View style={styles.gapTile}>
            <Tile type={f.type} box={short ? 120 : 168} size={short ? 88 : 124} />
          </View>
          <T style={styles.name} color={fg}>
            {f.label}
          </T>
          <T style={styles.body} color={fg}>
            {fmt(f.n)} finished, more than any other puzzle.
          </T>
        </>
      );
    }
    case 'weekday': {
      const w = y.weekday;
      const name = WEEKDAYS[w.day]!;
      return (
        <>
          <T style={styles.lead} color={fg} header>
            You’re a
          </T>
          <T style={[styles.serif, styles.day]} color={fg}>
            {name}
          </T>
          <T style={styles.person} color={fg}>
            person
          </T>
          <T style={styles.body} color={fg}>
            {fmt(w.n)} puzzle{s(w.n)} on {name}s, more than any other day.
          </T>
          <Bars
            counts={w.counts}
            on={w.day}
            labels={WEEKDAYS.map((d) => d.charAt(0))}
            height={short ? 130 : 200}
            tone="gold"
            label={`Puzzles by weekday, Monday to Sunday: ${w.counts.join(', ')}`}
          />
        </>
      );
    }
    case 'month': {
      const bi = +y.busiest!.slice(5, 7) - 1;
      const n = y.months[bi] ?? 0;
      return (
        <>
          <T style={styles.lead} color={fg} header>
            Your busiest month
          </T>
          <T style={[styles.serif, styles.month]} color={fg}>
            {monthName(y.busiest!)}
          </T>
          <T style={styles.body} color={fg}>
            {fmt(n)} puzzle{s(n)}, your most in any month.
          </T>
          <Bars
            counts={y.months}
            on={bi}
            labels={[...'JFMAMJJASOND']}
            height={short ? 130 : 200}
            tone="paper"
            label={`Puzzles by month, January to December: ${y.months.join(', ')}`}
          />
        </>
      );
    }
    case 'bests':
      return (
        <>
          <T style={styles.lead} color={fg} header>
            Your bests of the year
          </T>
          <T style={styles.sub} color={fg}>
            Fastest times, top scores
          </T>
          {y.bests.map((b) => (
            <View key={b.type} style={styles.best} testID={`year-best-${b.type}`}>
              <Tile type={b.type} box={34} size={26} />
              <T style={styles.bestName} color={fg}>
                {b.label}
              </T>
              <T style={styles.bestValue} color={GOLD}>
                {b.secs != null ? clock(b.secs) : `${fmt(b.score ?? 0)} pts`}
              </T>
            </View>
          ))}
        </>
      );
    case 'nemesis': {
      const n = y.nemesis;
      return (
        <>
          {n ? (
            <>
              <T style={styles.lead} color={fg} header>
                Your nemesis
              </T>
              <View style={styles.nem}>
                <Tile type={n.type} box={short ? 68 : 88} size={short ? 50 : 66} />
                <View style={styles.nemText}>
                  <T style={styles.nemName} color={fg}>
                    {nemesisName(n)}
                  </T>
                  <T style={styles.nemDate} color={fg}>
                    {+n.day.slice(8, 10)} {monthName(n.day)}
                  </T>
                </View>
              </View>
              <T
                style={[styles.num, { fontSize: short ? 84 : 116, lineHeight: short ? 88 : 120 }]}
                color={fg}>
                {clock(n.secs)}
              </T>
              <T style={styles.quip} color={fg}>
                Your longest solve of the year. You finished it anyway.
              </T>
            </>
          ) : null}
          {y.booms || y.slips ? (
            <View style={n ? styles.bumps : styles.bumpsSolo} testID="year-bumps">
              <T style={styles.cap} color={fg} header={!n}>
                Bumps along the way
              </T>
              {y.booms ? (
                <View style={styles.bump}>
                  <T style={styles.bumpNum} color={fg}>
                    {fmt(y.booms)}
                  </T>
                  <T style={styles.bumpText} color={fg}>
                    time{s(y.booms)} blown up in Sweep. You came back every time.
                  </T>
                </View>
              ) : null}
              {y.slips ? (
                <View style={styles.bump}>
                  <T style={styles.bumpNum} color={fg}>
                    {fmt(y.slips)}
                  </T>
                  <T style={styles.bumpText} color={fg}>
                    wrong guess{y.slips === 1 ? '' : 'es'} in Link. All forgiven.
                  </T>
                </View>
              ) : null}
            </View>
          ) : null}
        </>
      );
    }
    case 'share':
      return (
        <View style={styles.shareCard} testID="year-share-card">
          <View style={styles.shareTop}>
            <T style={[styles.serif, styles.shareTitle]} color={INK} header>
              My {y.year}
              {'\n'}in Noodle
            </T>
            <Image source={MARK} style={styles.shareMark} accessible={false} />
          </View>
          <View style={styles.shareGrid}>
            {(
              [
                [fmt(y.finished), `puzzle${s(y.finished)}`],
                [fmt(y.days), `day${s(y.days)}`],
                y.longest >= 2 ? [fmt(y.longest), 'day best run'] : null,
                y.favourite ? [y.favourite.label, 'played most'] : null,
              ].filter(Boolean) as [string, string][]
            ).map(([v, l]) => (
              <View key={l} style={styles.shareCell}>
                <T style={styles.shareValue} color={INK}>
                  {v}
                </T>
                <T style={styles.shareLabel} color="#5F636B">
                  {l}
                </T>
              </View>
            ))}
          </View>
        </View>
      );
  }
}

function Arrow({ dir, color }: { dir: 'left' | 'right'; color: string }) {
  return (
    <View
      style={[
        styles.arrow,
        { borderColor: color, transform: [{ rotate: dir === 'left' ? '45deg' : '-135deg' }] },
      ]}
    />
  );
}

/**
 * Your year in Noodle as a story (13 Dec 2026, Alec's pick from the mocks): full-screen cards
 * in the house colours, the same in light and dark. Tap the right two thirds (or the arrow)
 * to go on, the left third to go back; X and Done close. From this phone's saves only, as the
 * website's dn-year.js; Share sends the year card's one line, with no link, and records the
 * tap as dn-year.js does (`share_click` {type: 'year'}, no `share_done`) on `page`, the site
 * page this opening stands for (the year route passes the one its year_open used).
 */
export function YearStory({
  onClose,
  store = appStorage,
  today,
  page = 'board.html',
}: {
  onClose: () => void;
  store?: CachedStorage;
  today?: string;
  page?: string;
}) {
  const y = useYear(store, today);
  const [at, setAt] = useState(0);
  const { width, height } = useWindowDimensions();
  if (!y) {
    // Opened outside the window, or with too few results (an old link): nothing to show.
    return (
      <SafeAreaView
        style={[styles.screen, { backgroundColor: GROUND.green.bg }]}
        testID="year-none">
        <View style={styles.none}>
          <T style={styles.body} color="#FFFFFF">
            Your year in Noodle appears in December, once you’ve finished ten puzzles.
          </T>
          <Pressable
            accessibilityRole="button"
            onPress={onClose}
            style={styles.done}
            testID="year-none-close">
            <T style={styles.doneText} color="#FFFFFF">
              Back
            </T>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }
  const list = yearSlides(y);
  const i = Math.min(at, list.length - 1);
  const slide = list[i]!;
  const g = GROUND[slide.colour];
  const last = i === list.length - 1;
  const go = (d: number) => setAt(Math.max(0, Math.min(list.length - 1, i + d)));
  const tap = (e: GestureResponderEvent) => go(e.nativeEvent.pageX < width / 3 ? -1 : 1);
  const title = `Your ${y.year} in Noodle`;
  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: g.bg }]} testID="year-story">
      <StatusBar style={g.fg === '#FFFFFF' ? 'light' : 'dark'} />
      <View style={styles.inner}>
        <View style={styles.prog} accessible={false} testID="year-progress">
          {list.map((sl, k) => (
            <View key={sl.kind} style={[styles.seg, { backgroundColor: k <= i ? g.fg : g.dim }]} />
          ))}
        </View>
        <View style={styles.top}>
          <View style={styles.kick}>
            {/* The mark on every card, so a screenshot of any one carries it (Alec, 13 Dec 2026). */}
            <Image
              source={MARK}
              style={[styles.logo, slide.colour === 'green' ? styles.logoRing : null]}
              accessible={false}
              testID="year-logo"
            />
            <T style={styles.kicker} color={g.fg}>
              {title}
            </T>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={onClose}
            hitSlop={6}
            style={styles.icon}
            testID="year-close">
            <View
              style={[styles.xBar, { backgroundColor: g.fg, transform: [{ rotate: '45deg' }] }]}
            />
            <View
              style={[styles.xBar, { backgroundColor: g.fg, transform: [{ rotate: '-45deg' }] }]}
            />
          </Pressable>
        </View>
        <Pressable
          style={styles.stage}
          onPress={tap}
          accessible={false}
          testID="year-stage"
          android_disableSound>
          <ScrollView
            contentContainerStyle={styles.stageIn}
            showsVerticalScrollIndicator={false}
            bounces={false}>
            <View testID={`year-card-${slide.kind}`} accessibilityLiveRegion="polite">
              <Card slide={slide} y={y} fg={g.fg} short={height < 700} />
            </View>
          </ScrollView>
        </Pressable>
        {last ? (
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Share my year"
              onPress={() => {
                void shareSheet(yearShare(y), {
                  ev: 'share_click',
                  props: { type: 'year' },
                  path: page,
                });
              }}
              style={({ pressed }) => [styles.share, pressed ? styles.pressed : null]}
              testID="year-share">
              <Text maxFontSizeMultiplier={MAX_SCALE} style={styles.shareText}>
                Share my year
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Done"
              onPress={onClose}
              style={styles.done}
              testID="year-done">
              <T style={styles.doneText} color={g.fg}>
                Done
              </T>
            </Pressable>
          </View>
        ) : null}
        <View style={styles.nav}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Previous"
            accessibilityState={{ disabled: i === 0 }}
            disabled={i === 0}
            onPress={() => go(-1)}
            style={[styles.icon, i === 0 ? styles.off : null]}
            testID="year-prev">
            <Arrow dir="left" color={g.fg} />
          </Pressable>
          <T style={styles.count} color={g.fg}>
            {i + 1} of {list.length}
          </T>
          {last ? (
            <View style={styles.icon} />
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next"
              onPress={() => go(1)}
              style={styles.icon}
              testID="year-next">
              <Arrow dir="right" color={g.fg} />
            </Pressable>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  inner: { flex: 1, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 8 },
  none: { flex: 1, justifyContent: 'center', padding: 24, gap: 16 },
  prog: { flexDirection: 'row', gap: 4 },
  seg: { flex: 1, height: 3, borderRadius: 2 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  kicker: {
    fontFamily: FONT.display,
    fontSize: 12,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  kick: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 28, height: 28, borderRadius: 7 },
  logoRing: { borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.55)' },
  icon: { width: TAP, height: TAP, alignItems: 'center', justifyContent: 'center' },
  off: { opacity: 0.3 },
  xBar: { position: 'absolute', width: 20, height: 2.2, borderRadius: 2 },
  arrow: { width: 11, height: 11, borderLeftWidth: 2.2, borderBottomWidth: 2.2 },
  stage: { flex: 1 },
  stageIn: { flexGrow: 1, justifyContent: 'center', paddingVertical: 8 },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  count: { fontFamily: FONT.sansMedium, fontSize: 13, opacity: 0.85 },
  lead: { fontFamily: FONT.sansSemi, fontSize: 20, marginBottom: 6 },
  body: { fontFamily: FONT.sansMedium, fontSize: 19, lineHeight: 27, marginTop: 12 },
  serif: { fontFamily: FONT.serif },
  num: { fontFamily: FONT.displayHeavy, letterSpacing: -4, fontVariant: ['tabular-nums'] },
  word: { fontFamily: FONT.serifItalic, fontSize: 46, lineHeight: 50 },
  baseline: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  rule: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
    marginTop: 26,
    paddingTop: 14,
    borderTopWidth: 2,
  },
  ruleNum: { fontFamily: FONT.displayHeavy, fontSize: 44 },
  ruleText: { flex: 1, fontFamily: FONT.sansMedium, fontSize: 20 },
  wave: { width: 260, height: 104, marginTop: 10, marginLeft: -4 },
  dots: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 18 },
  dot: { width: 20, height: 20, borderRadius: 10, backgroundColor: GOLD },
  gapTile: { marginTop: 10, marginBottom: 10 },
  tile: { backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: FONT.displayHeavy, fontSize: 72, lineHeight: 76, letterSpacing: -2 },
  day: { fontSize: 92, lineHeight: 96 },
  month: { fontSize: 84, lineHeight: 90 },
  person: { fontFamily: FONT.displayHeavy, fontSize: 42, lineHeight: 44, letterSpacing: -1 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 24 },
  barCol: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'flex-end', gap: 8 },
  bar: { width: '100%', borderTopLeftRadius: 5, borderTopRightRadius: 5 },
  barLabel: { fontFamily: FONT.sansSemi, fontSize: 13, lineHeight: 18 },
  sub: { fontFamily: FONT.serifItalic, fontSize: 36, lineHeight: 40, marginBottom: 10 },
  best: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: '#2E3344',
  },
  bestName: { flex: 1, fontFamily: FONT.sansSemi, fontSize: 17 },
  bestValue: { fontFamily: FONT.displayHeavy, fontSize: 20, fontVariant: ['tabular-nums'] },
  nem: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 4 },
  nemText: { flex: 1, gap: 4 },
  nemName: { fontFamily: FONT.displayHeavy, fontSize: 36, lineHeight: 38, letterSpacing: -0.8 },
  nemDate: { fontFamily: FONT.sansMedium, fontSize: 16 },
  quip: { fontFamily: FONT.serifItalic, fontSize: 30, lineHeight: 33 },
  bumps: {
    marginTop: 20,
    paddingTop: 14,
    borderTopWidth: 2,
    borderTopColor: 'rgba(255,255,255,0.55)',
    gap: 10,
  },
  bumpsSolo: { gap: 10 },
  cap: { fontFamily: FONT.display, fontSize: 12, letterSpacing: 1.4, textTransform: 'uppercase' },
  bump: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  bumpNum: { minWidth: 52, fontFamily: FONT.displayHeavy, fontSize: 34 },
  bumpText: { flex: 1, fontFamily: FONT.sansMedium, fontSize: 17, lineHeight: 22 },
  shareCard: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 22 },
  shareTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  shareTitle: { fontSize: 42, lineHeight: 44 },
  shareMark: { width: 44, height: 44, borderRadius: 11 },
  shareGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 14,
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#DCDBD5',
  },
  shareCell: { width: '50%' },
  shareValue: { fontFamily: FONT.displayHeavy, fontSize: 30, lineHeight: 34 },
  shareLabel: { fontFamily: FONT.sansMedium, fontSize: 13 },
  actions: { gap: 4, marginBottom: 4 },
  share: {
    height: 54,
    borderRadius: 27,
    backgroundColor: GOLD,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.8 },
  shareText: { fontFamily: FONT.displayHeavy, fontSize: 17, color: INK },
  done: { height: TAP, alignItems: 'center', justifyContent: 'center' },
  doneText: { fontFamily: FONT.sansSemi, fontSize: 16 },
});
