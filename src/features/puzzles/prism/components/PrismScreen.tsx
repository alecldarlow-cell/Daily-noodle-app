import { LAB_TYPES, labPlayed, labSaveKey } from '@noodle/core';
import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useColorScheme,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { LabFeedItem } from '@/shared/feed';
import { useFreshFinish } from '@/shared/finish-sheet';
import { LabFinishSheet, LabStartCard, nextTrial, useLabTrials } from '@/shared/lab';
import { useReduceMotion } from '@/shared/motion';
import { openPuzzle } from '@/shared/played';
import { usePlayerExit } from '@/shared/shell';
import { PuzzleBar } from '@/shared/start-card';
import { useStoredDocs } from '@/shared/storage';
import { FONT, usePuzzleTokens } from '@/shared/theme';
import { pressable } from '@/shared/ui';

import type { PuzzleFile } from '../../types';
import { usePrismGame } from '../hooks/usePrismGame';
import {
  DEMO_TEXT,
  done,
  paint as paintOf,
  prismNumber,
  recapPaint,
  SAVE_KEY,
  type PrismData,
} from '../model';
import { PrismBox, prismColors, PrismDemos } from './PrismBoard';

/** The page's open-page line (the site's tools/standfirst.js) and How to play (engines/house.js). */
export const PRISM_LINE =
  'Three prisms are hidden in the box. Shine beams of light in and work out where they are.';
export const PRISM_HOW = [
  'Three prisms are hidden in the box. Shine beams in from the edge, see where they come out, and place the prisms.',
  'Tap an arrow on the edge to shine a beam in. It comes out somewhere else (both ends get the same number and colour), or comes straight back (R).',
  'A prism’s long, slanted face turns a beam 90°; a flat face sends it straight back; a beam can turn off several prisms. Tap a square to place a prism and tap again to turn it, then Check. Score: beams shone, plus 5 for each wrong check or prism shown. Lowest wins.',
];

type Save = { done?: Record<string, unknown> } | null;

/**
 * The board's side. Prism's page scrolls (the teaching boards open under the box), so its
 * slot is only as tall as the board: useBoardFit, which reads the slot's height, shrank the
 * board 6 points on every layout until it was gone and the app fell over (Alec, 20 Dec 2026).
 * Here the side comes from the slot's width alone, capped by the window's height so the box
 * and its buttons still fit on a short phone, and never under 200 or over 520.
 */
export function prismSide(slotWidth: number, win: { width: number; height: number }) {
  return Math.floor(Math.min(520, slotWidth - 6, Math.max(200, win.height - 300)));
}
const LAB_KEYS = LAB_TYPES.map(labSaveKey);

/** Opens another Lab trial in this screen's place (it isn't a daily: no kept round to ask about). */
function openTrial(it: LabFeedItem) {
  openPuzzle({ type: it.type, name: it.headline, path: it.path }, (href) => router.replace(href));
}

/** Prism, played natively (Lab, Dec 2026): the Lab start card, the box, the Lab finish. */
export function PrismScreen({ file }: { file: PuzzleFile<PrismData> }) {
  const { back } = usePlayerExit();
  const pt = usePuzzleTokens();
  const colors = prismColors(useColorScheme() === 'dark');
  const reduced = useReduceMotion() === true;
  const win = useWindowDimensions();
  const game = usePrismGame(file);
  const fresh = useFreshFinish(game.phase === 'finished');
  const [slotW, setSlotW] = useState<number | null>(null);
  const onSlot = useCallback((e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    setSlotW((o) => (o === w ? o : w));
  }, []);
  const side = Math.max(0, prismSide(slotW ?? win.width - 24, win));
  const n = prismNumber(file.data.id);
  const { state, dispatch } = game;
  const [howOpen, setHowOpen] = useState(game.firstEver);
  const docs = useStoredDocs(LAB_KEYS);
  const played = Object.keys((docs[SAVE_KEY] as Save)?.done ?? {}).length;
  const { current } = useLabTrials();
  const next = useMemo(
    () =>
      nextTrial(
        current,
        'prism',
        (it) => !!labPlayed(it.id, docs[labSaveKey(it.type)] as never)?.done,
      ),
    [current, docs],
  );
  const painted = useMemo(() => paintOf(state), [state]);

  if (game.phase === 'start')
    return (
      <LabStartCard
        type="prism"
        n={n}
        date={file.date}
        line={PRISM_LINE}
        how={PRISM_HOW}
        played={played}
        onPlay={game.play}
        onBack={back}
      />
    );

  if (game.phase === 'finished' && game.info)
    return (
      <LabFinishSheet
        type="prism"
        n={n}
        date={file.date}
        path={file.path}
        title={game.info.title}
        hero={game.info.hero}
        note={`${game.info.note} Time ${game.info.time}.`}
        share={game.info.share}
        recap={{
          title: 'The prisms',
          sub: state.fired.length
            ? 'Every beam you shone, drawn through the box.'
            : 'Where the three prisms were.',
          node: (
            <PrismBox
              paint={recapPaint(state)}
              n={file.data.n}
              side={Math.min(320, win.width - 64)}
              colors={colors}
            />
          ),
        }}
        next={next}
        celebrate={fresh && !state.revealed}
        onBack={back}
        onNext={openTrial}
      />
    );

  const off = done(state);
  const btn = (label: string, small: string, onPress: () => void, go: boolean, testID: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: off }}
      disabled={off}
      onPress={onPress}
      style={pressable([
        styles.tool,
        go
          ? { backgroundColor: '#0E7A4B', borderColor: '#0E7A4B' }
          : { backgroundColor: pt.card, borderColor: pt.lineSoft },
        off && { opacity: 0.45 },
      ])}
      testID={testID}>
      <Text style={[styles.toolText, { color: go ? '#fff' : pt.ink }]}>
        {label}
        {small ? <Text style={{ color: pt.inkSoft, fontFamily: FONT.sans }}> {small}</Text> : null}
      </Text>
    </Pressable>
  );
  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: pt.paper }]} testID="prism-screen">
      <View style={styles.in}>
        <PuzzleBar name={`Prism ${n}`} sub="Lab" streak={0} clock={game.clock} onBack={back} />
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.spectrum} accessibilityElementsHidden importantForAccessibility="no">
            {['#E53935', '#FB8C00', '#FDD835', '#43A047', '#1E88E5', '#3949AB', '#8E24AA'].map(
              (c) => (
                <View key={c} style={[styles.band, { backgroundColor: c }]} />
              ),
            )}
          </View>
          <View style={styles.board} onLayout={onSlot} testID="board-slot">
            <PrismBox
              paint={painted}
              n={file.data.n}
              side={side}
              colors={colors}
              onPort={(port) => dispatch({ t: 'port', port })}
              onCell={(cell) => dispatch({ t: 'cell', cell })}
              shakes={state.shakes}
              reduced={reduced}
              testID="prism-box"
            />
          </View>
          <View style={styles.counts}>
            <View style={styles.count}>
              <Text style={[styles.countN, { color: pt.ink }]} testID="prism-score">
                {painted.score}
              </Text>
              <Text style={[styles.countL, { color: pt.inkSoft }]}>score</Text>
            </View>
            <View style={styles.count}>
              <Text style={[styles.countN, { color: pt.ink }]} testID="prism-placed">
                {painted.placed}
              </Text>
              <Text style={[styles.countL, { color: pt.inkSoft }]}>prisms placed</Text>
            </View>
          </View>
          <View style={styles.tools}>
            {btn('Show a prism', '+5', () => dispatch({ t: 'hint' }), false, 'prism-hint')}
            {btn('Check', '', () => dispatch({ t: 'check' }), true, 'prism-check')}
          </View>
          <Text
            style={[styles.msg, { color: state.bad ? pt.bad : pt.inkSoft }]}
            accessibilityLiveRegion="polite"
            testID="prism-msg">
            {state.msg}
          </Text>
          <View style={[styles.how, { backgroundColor: pt.card, borderColor: pt.lineSoft }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: howOpen }}
              onPress={() => setHowOpen((o) => !o)}
              style={styles.howHead}
              testID="prism-how">
              <Text style={[styles.howTitle, { color: pt.ink }]}>
                {howOpen ? '▾' : '▸'} How beams behave
              </Text>
            </Pressable>
            {howOpen && (
              <View style={styles.howBody}>
                <PrismDemos colors={colors} side={Math.max(100, Math.min(150, (side - 40) / 2))} />
                <Text style={{ color: pt.inkSoft, fontSize: 14, lineHeight: 19 }}>{DEMO_TEXT}</Text>
              </View>
            )}
          </View>
          {!off && (
            <Pressable
              accessibilityRole="button"
              onPress={() => dispatch({ t: 'reveal' })}
              style={pressable(styles.reveal)}
              testID="prism-reveal">
              <Text style={[styles.revealText, { color: pt.inkSoft }]}>
                {state.sure ? 'Tap again to reveal' : 'Reveal the answer'}
              </Text>
            </Pressable>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  in: { flex: 1, paddingHorizontal: 12, maxWidth: 560, width: '100%', alignSelf: 'center' },
  scroll: { gap: 10, paddingBottom: 24, alignItems: 'center' },
  spectrum: { flexDirection: 'row', height: 4, width: '100%', borderRadius: 2, overflow: 'hidden' },
  band: { flex: 1 },
  board: { alignItems: 'center', width: '100%' },
  counts: { flexDirection: 'row', gap: 36, justifyContent: 'center' },
  count: { alignItems: 'center' },
  countN: { fontSize: 24, fontFamily: FONT.display, fontVariant: ['tabular-nums'] },
  countL: { fontSize: 13, fontFamily: FONT.sans },
  tools: { flexDirection: 'row', gap: 10, justifyContent: 'center' },
  tool: {
    minHeight: 46,
    paddingHorizontal: 18,
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: 'center',
    minWidth: 110,
    alignItems: 'center',
  },
  toolText: { fontSize: 15, fontFamily: FONT.sansSemi },
  msg: {
    fontFamily: FONT.sans,
    fontSize: 14,
    lineHeight: 19,
    textAlign: 'center',
    minHeight: 38,
    maxWidth: 340,
  },
  how: { width: '100%', maxWidth: 420, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14 },
  howHead: { minHeight: 44, justifyContent: 'center' },
  howTitle: { fontSize: 14, fontFamily: FONT.sansSemi },
  howBody: { gap: 10, paddingBottom: 12 },
  reveal: { minHeight: 44, paddingHorizontal: 18, justifyContent: 'center' },
  revealText: { fontSize: 14, fontFamily: FONT.sans, textDecorationLine: 'underline' },
});
