import { LAB_TYPES, labPlayed, labSaveKey } from '@noodle/core';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { LabFeedItem } from '@/shared/feed';
import { useFreshFinish } from '@/shared/finish-sheet';
import { LabFinishSheet, LabStartCard, nextTrial, useLabTrials } from '@/shared/lab';
import { openPuzzle } from '@/shared/played';
import { usePlayerExit } from '@/shared/shell';
import { PuzzleBar } from '@/shared/start-card';
import { useStoredDocs } from '@/shared/storage';
import { FONT, usePuzzleTokens } from '@/shared/theme';
import { pressable } from '@/shared/ui';

import type { PuzzleFile } from '../../types';
import { useRuleGame } from '../hooks/useRuleGame';
import {
  COLS,
  paint as paintOf,
  RC,
  ruleNumber,
  SAVE_KEY,
  SHAPES,
  text,
  type RuleData,
  type Tile,
} from '../model';

/** The page's open-page line (the site's tools/standfirst.js) and How to play (engines/house.js). */
export const RULE_LINE = 'A hidden rule lights up some tiles. Test them, then name the rule.';
export const RULE_HOW = [
  'A hidden rule lights up some of the sixteen tiles. Test tiles to see which light, then pick the rule.',
  'Tap a tile to test it: it lights up if it follows the rule. Each test counts 1.',
  'Six rules are offered and one is right. Cross out rules with ✕ as you rule them out (that’s free), then pick one and Lock in. A wrong rule counts 2. Par is the fewest tests that make sure of the answer, whatever the tiles show.',
];

type Save = { done?: Record<string, unknown> } | null;
const LAB_KEYS = LAB_TYPES.map(labSaveKey);
const LIT_BG = '#FFD54A';

function openTrial(it: LabFeedItem) {
  openPuzzle({ type: it.type, name: it.headline, path: it.path }, (href) => router.replace(href));
}

/** A tile's shapes (the engine's tileSVG), drawn in a box `size` across. */
function TileArt({ t, size }: { t: Tile; size: number }) {
  const k = size / 100;
  const pos = (
    {
      1: [[50, 50]],
      2: [
        [30, 50],
        [70, 50],
      ],
      3: [
        [30, 32],
        [70, 32],
        [50, 72],
      ],
    } as Record<number, number[][]>
  )[t.n]!;
  const r = (t.n === 1 ? 22 : 15) * k;
  const c = RC[t.k]!;
  return (
    <View style={{ width: size, height: size }}>
      {pos.map(([x, y], i) => {
        const cx = x! * k;
        const cy = y! * k;
        if (t.s === 0)
          return (
            <View
              key={i}
              style={[
                styles.abs,
                {
                  left: cx - r,
                  top: cy - r,
                  width: 2 * r,
                  height: 2 * r,
                  borderRadius: r,
                  backgroundColor: c,
                },
              ]}
            />
          );
        if (t.s === 1)
          return (
            <View
              key={i}
              style={[
                styles.abs,
                {
                  left: cx - r * 0.9,
                  top: cy - r * 0.9,
                  width: r * 1.8,
                  height: r * 1.8,
                  borderRadius: 3 * k,
                  backgroundColor: c,
                },
              ]}
            />
          );
        return (
          <View
            key={i}
            style={[
              styles.abs,
              {
                left: cx - r * 1.08,
                top: cy - r,
                width: 0,
                height: 0,
                borderLeftWidth: r * 1.08,
                borderRightWidth: r * 1.08,
                borderBottomWidth: r * 1.86,
                borderLeftColor: 'transparent',
                borderRightColor: 'transparent',
                borderBottomColor: c,
              },
            ]}
          />
        );
      })}
    </View>
  );
}

const desc = (t: Tile) => `${t.n} ${COLS[t.k]} ${SHAPES[t.s]}${t.n > 1 ? 's' : ''}`;

/** Rule, played natively (Lab, Dec 2026): the Lab start card, the tiles and rules, the Lab finish. */
export function RuleScreen({ file }: { file: PuzzleFile<RuleData> }) {
  const { back } = usePlayerExit();
  const pt = usePuzzleTokens();
  const game = useRuleGame(file);
  const fresh = useFreshFinish(game.phase === 'finished');
  const n = ruleNumber(file.data.id);
  const { state, dispatch } = game;
  const docs = useStoredDocs(LAB_KEYS);
  const played = Object.keys((docs[SAVE_KEY] as Save)?.done ?? {}).length;
  const { current } = useLabTrials();
  const next = useMemo(
    () =>
      nextTrial(
        current,
        'rule',
        (it) => !!labPlayed(it.id, docs[labSaveKey(it.type)] as never)?.done,
      ),
    [current, docs],
  );
  const painted = useMemo(() => paintOf(state), [state]);

  const tile = (t: Tile, i: number, cls: '' | 'lit' | 'off', size: number, press?: () => void) => (
    <Pressable
      key={i}
      accessibilityRole="button"
      accessibilityLabel={`${desc(t)}${cls === 'lit' ? ', lit' : cls === 'off' ? ', not lit' : ', untested'}`}
      disabled={!press}
      onPress={press}
      style={[
        styles.tile,
        { width: size, height: size, borderColor: pt.lineSoft, backgroundColor: pt.card },
        cls === 'lit' && { backgroundColor: LIT_BG, borderColor: '#E0B400' },
        cls === 'off' && { opacity: 0.4 },
      ]}
      testID={`rule-tile-${i}`}>
      <TileArt t={t} size={size - 12} />
    </Pressable>
  );

  if (game.phase === 'start')
    return (
      <LabStartCard
        type="rule"
        n={n}
        date={file.date}
        line={RULE_LINE}
        how={RULE_HOW}
        played={played}
        onPlay={game.play}
        onBack={back}
      />
    );

  if (game.phase === 'finished' && game.info)
    return (
      <LabFinishSheet
        type="rule"
        n={n}
        date={file.date}
        path={file.path}
        title="Solved"
        hero={game.info.hero}
        note={game.info.note}
        share={game.info.share}
        recap={{
          title: 'The rule',
          sub: 'Lit tiles are bright; the rest are faded.',
          node: (
            <View style={styles.recap}>
              <Text style={[styles.recapLine, { color: pt.ink }]}>
                A tile lights if it{' '}
                <Text style={{ fontFamily: FONT.sansSemi }}>
                  {text(file.data.options[file.data.a]!)}
                </Text>
                .
              </Text>
              <View style={styles.grid}>
                {file.data.tiles.map((t, i) => tile(t, i, state.lit[i] ? 'lit' : 'off', 56))}
              </View>
            </View>
          ),
        }}
        next={next}
        celebrate={fresh}
        onBack={back}
        onNext={openTrial}
      />
    );

  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: pt.paper }]} testID="rule-screen">
      <View style={styles.in}>
        <PuzzleBar name={`Rule ${n}`} sub="Lab" streak={0} clock={game.clock} onBack={back} />
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.grid}>
            {file.data.tiles.map((t, i) =>
              tile(t, i, painted.tiles[i]!, TILE, () => dispatch({ t: 'tile', i })),
            )}
          </View>
          <View style={styles.counts}>
            <Text style={[styles.countN, { color: pt.ink }]} testID="rule-tests">
              {painted.tests}
            </Text>
            <Text style={[styles.countL, { color: pt.inkSoft }]}>{painted.parline}</Text>
          </View>
          <Text
            style={[styles.msg, { color: state.bad ? pt.bad : pt.inkSoft }]}
            accessibilityLiveRegion="polite"
            testID="rule-msg">
            {state.msg}
          </Text>
          <Text style={[styles.lead, { color: pt.inkSoft }]}>A tile lights if it…</Text>
          <View style={styles.opts}>
            {file.data.options.map((o, i) => {
              const { cls, xb } = painted.opts[i]!;
              const struck = cls === 'crossed' || cls === 'wrong';
              return (
                <View key={i} style={styles.opt}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: cls === 'sel', disabled: cls === 'wrong' }}
                    disabled={cls === 'wrong'}
                    onPress={() => dispatch({ t: 'opt', i })}
                    style={pressable([
                      styles.txt,
                      {
                        backgroundColor: struck ? 'transparent' : pt.card,
                        borderColor: pt.lineSoft,
                      },
                      cls === 'sel' && { borderColor: pt.brand, borderWidth: 3 },
                      cls === 'right' && {
                        backgroundColor: 'rgba(31,158,107,0.14)',
                        borderColor: pt.good,
                      },
                    ])}
                    testID={`rule-opt-${i}`}>
                    <Text
                      style={[
                        styles.optText,
                        { color: struck ? pt.inkSoft : pt.ink },
                        struck && { textDecorationLine: 'line-through' },
                        cls === 'right' && { fontFamily: FONT.sansSemi },
                      ]}>
                      {text(o)}
                    </Text>
                    {cls === 'wrong' && (
                      <Text style={[styles.small, { color: pt.bad }]}>wrong guess</Text>
                    )}
                  </Pressable>
                  {xb !== null && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`${xb ? 'Bring back' : 'Cross out'}: ${text(o)}`}
                      accessibilityState={{ checked: xb }}
                      onPress={() => dispatch({ t: 'x', i })}
                      style={pressable([
                        styles.xb,
                        xb
                          ? { backgroundColor: pt.ink, borderColor: pt.ink }
                          : { backgroundColor: pt.card, borderColor: pt.lineSoft },
                      ])}
                      testID={`rule-x-${i}`}>
                      <Text style={{ color: xb ? pt.paper : pt.inkSoft, fontSize: 16 }}>✕</Text>
                    </Pressable>
                  )}
                </View>
              );
            })}
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => dispatch({ t: 'lock' })}
            style={pressable(styles.lock)}
            testID="rule-lock">
            <Text style={styles.lockText}>Lock in</Text>
          </Pressable>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

/** A tile's side: 21 Dec 2026 (Alec), smaller so the tiles, rules and Lock in fit a phone without scrolling (was 72). */
const TILE = 62;

const styles = StyleSheet.create({
  fill: { flex: 1 },
  abs: { position: 'absolute' },
  in: { flex: 1, paddingHorizontal: 12, maxWidth: 560, width: '100%', alignSelf: 'center' },
  scroll: { gap: 8, paddingBottom: 16, alignItems: 'center' },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'center',
    maxWidth: 4 * TILE + 3 * 6,
  },
  tile: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counts: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  countN: { fontSize: 24, fontFamily: FONT.display, fontVariant: ['tabular-nums'] },
  countL: { fontSize: 13, fontFamily: FONT.sans },
  msg: {
    fontFamily: FONT.sans,
    fontSize: 14,
    lineHeight: 19,
    textAlign: 'center',
    minHeight: 19,
    maxWidth: 340,
  },
  lead: { alignSelf: 'flex-start', fontSize: 14, fontFamily: FONT.sansSemi },
  opts: { gap: 4, width: '100%' },
  opt: { flexDirection: 'row', gap: 6 },
  txt: { flex: 1, paddingVertical: 8, paddingHorizontal: 13, borderRadius: 12, borderWidth: 1 },
  optText: { fontSize: 14, lineHeight: 19, fontFamily: FONT.sans },
  small: { fontSize: 12, fontFamily: FONT.sans },
  xb: {
    width: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lock: {
    minHeight: 46,
    paddingHorizontal: 26,
    borderRadius: 14,
    backgroundColor: '#0E7A4B',
    justifyContent: 'center',
  },
  lockText: { color: '#fff', fontSize: 15, fontFamily: FONT.sansSemi },
  recap: { gap: 10, alignItems: 'center' },
  recapLine: { fontSize: 15, fontFamily: FONT.sans, textAlign: 'center' },
});
