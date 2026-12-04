import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useReduceMotion } from '@/shared/motion';
import { FONT } from '@/shared/theme';
import { PuzzleBar } from '@/shared/start-card';
import { ControlStrip, pressable, PRIMARY_H, SECONDARY_H } from '@/shared/ui';

import { useAnnounce } from '../../link/hooks/announce';
import { quizView, type BordersState, type Move } from '../model';
import type { BordersColors } from './colors';
import { bigMapHtml, mapHtml, mapUpdate } from './drawing';
import { Picture } from './Picture';

interface Props {
  state: BordersState;
  c: BordersColors;
  dispatch: (m: Move) => void;
  /** "Borders 41", for the bar. */
  name: string;
  streak: number;
  /** Back: keeps the round where it is (the pause sheet's Back to start) and leaves. */
  onBack: () => void;
}

/** Text grows with the phone's text size up to these multiples, so Next always fits. */
const CAP = 1.3;
const CAP_BIG = 1.15;

/** What a screen reader hears once a question is answered: right or wrong, and the plate. */
export function verdictOf(state: BordersState): string {
  const a = state.cur?.ans[state.cur.ans.length - 1];
  if (!state.locked || !state.plate || !a) return '';
  return `${a.ok ? 'Right' : 'Wrong'}: ${state.plate.name}. ${state.plate.line}`;
}

/**
 * A question: the bar (back, name, streak, score), the progress ticks and the outline above
 * the shared control strip (#240), which holds the four names and, as its action, Show on
 * map or Next. The column above the strip scrolls when it can't fit (a short phone at a
 * large text size), the map giving way first; the strip stays put, so Next is always reachable.
 */
export function BordersQuiz({ state, c, dispatch, name, streak, onBack }: Props) {
  const v = quizView(state);
  const verdict = verdictOf(state);
  useAnnounce(verdict, `${state.cur?.i ?? 0}|${verdict}`);
  const big = useBigMap(state);
  const qi = state.cur?.i ?? -1;
  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: c.bg }]} testID="borders-quiz">
      <ScrollView
        style={styles.fill}
        contentContainerStyle={styles.wrap}
        bounces={false}
        testID="borders-scroll">
        <PuzzleBar
          name={name}
          streak={streak}
          score={v.pts}
          colors={{ ink: c.ink, inkSoft: c.ink2, card: c.paper, line: c.edge }}
          onBack={onBack}
        />
        <View style={styles.qtop}>
          <View
            style={styles.ticks}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants">
            {v.ticks.map((t, i) => (
              <View
                key={i}
                style={[
                  styles.tick,
                  { borderColor: c.ink },
                  t === 'ok' && { backgroundColor: c.ok, borderColor: c.ok },
                  t === 'bad' && { backgroundColor: c.pin, borderColor: c.pin },
                  t === 'cur' && { backgroundColor: c.ink },
                ]}
              />
            ))}
          </View>
        </View>
        <View style={[styles.sheet, { backgroundColor: c.sea, borderColor: c.edge }]}>
          <Picture
            // One page for the whole round (#190): questions and the inset redraw into it.
            key={c.bg}
            html={mapHtml(v.q, v.inset, c)}
            update={mapUpdate(v.q, v.inset)}
            style={styles.map}
            label="Country outline"
            testID="borders-map"
          />
          {v.inset && !big.open ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open the map large"
              testID="borders-inset"
              onPress={() => big.show(false)}
              style={styles.insetHit}
            />
          ) : null}
          {v.plate ? (
            <View
              style={[styles.nameplate, { backgroundColor: c.veil }]}
              testID="borders-plate"
              accessibilityLiveRegion="polite">
              <Text maxFontSizeMultiplier={CAP_BIG} style={[styles.plateName, { color: c.ink }]}>
                {v.plate.name}
              </Text>
              <Text maxFontSizeMultiplier={CAP} style={[styles.plateLine, { color: c.ink2 }]}>
                {v.plate.line}
              </Text>
            </View>
          ) : null}
          {!v.coachOff ? (
            <Text
              maxFontSizeMultiplier={CAP}
              style={[styles.coach, { backgroundColor: c.paper, color: c.ink }]}>
              Which country is this? “Show on map” helps, for half points.
            </Text>
          ) : null}
        </View>
      </ScrollView>
      <ControlStrip
        testID="borders-strip"
        style={styles.strip}
        action={
          <View style={styles.acts}>
            {!v.hintHidden ? (
              <Pressable
                accessibilityRole="button"
                testID="borders-hint"
                disabled={v.hintDisabled}
                onPress={() => dispatch({ t: 'hint' })}
                style={pressable([
                  styles.btn,
                  styles.second,
                  { borderColor: c.ink2 },
                  v.hintDisabled && styles.dim,
                ])}>
                <Text maxFontSizeMultiplier={CAP} style={[styles.btnText, { color: c.ink }]}>
                  Show on map (half points)
                </Text>
              </Pressable>
            ) : null}
            {!v.nextHidden ? (
              <Pressable
                accessibilityRole="button"
                testID="borders-next"
                onPress={() => dispatch({ t: 'next' })}
                style={pressable([
                  styles.btn,
                  styles.primary,
                  { backgroundColor: c.ink, borderColor: c.ink },
                ])}>
                <Text maxFontSizeMultiplier={CAP} style={[styles.btnText, { color: c.paper }]}>
                  {v.nextLabel}
                </Text>
              </Pressable>
            ) : null}
          </View>
        }>
        <View style={styles.opts}>
          {v.options.map((o, k) => (
            <Pressable
              key={o.name}
              accessibilityRole="button"
              accessibilityState={{
                disabled: state.locked,
                selected: o.mark === 'wrong' || o.mark === 'right',
              }}
              testID={`borders-opt-${k}`}
              onPress={() => dispatch({ t: 'answer', k })}
              style={pressable(
                [
                  styles.opt,
                  { borderColor: c.edge, backgroundColor: c.paper },
                  o.mark === 'right' && { backgroundColor: c.okT, borderColor: c.ok },
                  o.mark === 'wrong' && { backgroundColor: c.pinT, borderColor: c.pin },
                  o.mark === 'dim' && styles.dim,
                ],
                state.locked ? null : undefined,
              )}>
              <Text
                maxFontSizeMultiplier={CAP}
                style={[
                  styles.optText,
                  {
                    color: o.mark === 'right' ? c.onRight : o.mark === 'wrong' ? c.onWrong : c.ink,
                  },
                ]}>
                {o.name}
              </Text>
            </Pressable>
          ))}
        </View>
      </ControlStrip>
      {big.open && !state.paused && qi >= 0 ? (
        <Pressable
          accessibilityViewIsModal
          accessibilityRole="button"
          accessibilityLabel={
            big.goesOn ? `${big.caption}. ${v.nextLabel}` : `${big.caption}. Close`
          }
          testID="borders-bigmap"
          onPress={() => (big.goesOn ? dispatch({ t: 'next' }) : big.close())}
          style={[styles.ov, styles.bigOv]}>
          <View style={[styles.bmCard, { backgroundColor: c.paper, borderColor: c.edge }]}>
            <Picture
              key={`${qi}-${big.named ? 1 : 0}-${c.bg}`}
              html={bigMapHtml(v.q, big.named, c)}
              style={[styles.bmMap, { backgroundColor: c.sea }]}
              testID="borders-bigmap-picture"
            />
            <Text maxFontSizeMultiplier={CAP} style={[styles.bmCap, { color: c.ink2 }]}>
              {big.caption}
            </Text>
            <View
              style={[styles.btn, { backgroundColor: c.ink, borderColor: c.ink }]}
              testID="borders-bigmap-go">
              <Text maxFontSizeMultiplier={CAP} style={[styles.btnText, { color: c.paper }]}>
                {big.goesOn ? v.nextLabel : 'Close'}
              </Text>
            </View>
          </View>
        </Pressable>
      ) : null}
      {state.paused ? (
        <View
          style={[styles.ov, { backgroundColor: 'rgba(31,58,74,0.45)' }]}
          accessibilityViewIsModal
          testID="borders-paused">
          <View style={[styles.dialog, { backgroundColor: c.paper, borderColor: c.edge }]}>
            <Text
              accessibilityRole="header"
              maxFontSizeMultiplier={CAP_BIG}
              style={[styles.h2, { color: c.ink }]}>
              Paused
            </Text>
            <Pressable
              accessibilityRole="button"
              testID="borders-resume"
              onPress={() => dispatch({ t: 'resume' })}
              style={pressable([styles.btn, { backgroundColor: c.ink, borderColor: c.ink }])}>
              <Text maxFontSizeMultiplier={CAP} style={[styles.btnText, { color: c.paper }]}>
                Resume
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              testID="borders-quit"
              onPress={() => dispatch({ t: 'quit' })}
              style={pressable([styles.btn, { borderColor: c.ink2 }])}>
              <Text maxFontSizeMultiplier={CAP} style={[styles.btnText, { color: c.ink }]}>
                Back to start
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

/** How long after a wrong answer the big map opens (the page's 700 ms; at once with reduced motion). */
export const BIG_MAP_MS = 700;

/**
 * The big locator map (engines/borders.js bigMap, AF-016): opened by itself after a wrong
 * answer, named, and a tap goes on to the next question; or opened from the small map
 * whenever it shows, with Close (named only once the question is answered). Closed when
 * the question changes. Screen-only: the model, scores and saves never see it.
 */
function useBigMap(state: BordersState) {
  const reduced = useReduceMotion();
  const [open, setOpen] = useState<{ i: number; goesOn: boolean } | null>(null);
  const i = state.cur?.i ?? -1;
  const last = state.cur?.ans[state.cur.ans.length - 1];
  const wrong = state.locked && !!last && !last.ok && state.cur?.ans.length === i + 1;
  useEffect(() => {
    if (!wrong || state.paused) return;
    const t = setTimeout(() => setOpen({ i, goesOn: true }), reduced ? 0 : BIG_MAP_MS);
    return () => clearTimeout(t);
  }, [wrong, i, reduced, state.paused]);
  const shown = open && open.i === i ? open : null;
  const name = state.cur ? state.plate?.name : undefined;
  const named = state.locked;
  return {
    open: !!shown,
    goesOn: !!shown?.goesOn,
    named,
    caption: named && name ? `Where ${name} is` : 'Where today’s country is',
    show: (goesOn: boolean) => setOpen({ i, goesOn }),
    close: () => setOpen(null),
  };
}

const styles = StyleSheet.create({
  // The small map's place in the outline (drawing.ts #inset: right 10, top 10, 46% wide, 600 × 270).
  insetHit: { position: 'absolute', right: 10, top: 10, width: '46%', aspectRatio: 600 / 270 },
  bigOv: { backgroundColor: 'rgba(31,58,74,0.45)', padding: 12 },
  bmCard: { width: '100%', maxWidth: 640, borderRadius: 6, borderWidth: 1.5, padding: 8, gap: 10 },
  bmMap: { width: '100%', aspectRatio: 1 / 0.66, borderRadius: 3 },
  bmCap: { fontSize: 15, fontFamily: FONT.sans, marginHorizontal: 4 },
  fill: { flex: 1 },
  wrap: {
    flexGrow: 1,
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
    padding: 14,
    gap: 12,
  },
  qtop: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 20 },
  ticks: { flex: 1, flexDirection: 'row', gap: 4 },
  tick: { flex: 1, height: 8, borderWidth: 1.25, borderRadius: 2 },
  // The map fills what the column leaves; past its floor the column scrolls instead.
  sheet: { flex: 1, borderWidth: 1.5, borderRadius: 3, overflow: 'hidden', minHeight: 150 },
  map: { ...StyleSheet.absoluteFill },
  nameplate: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 12 },
  plateName: { fontFamily: FONT.serif, fontSize: 28 },
  plateLine: { fontFamily: FONT.sans, fontSize: 14 },
  coach: {
    position: 'absolute',
    left: 10,
    bottom: 10,
    right: 10,
    padding: 10,
    borderRadius: 8,
    fontFamily: FONT.sans,
    fontSize: 14,
  },
  opts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  // 44 tall, the secondary size, so the answers and the action fit the shared strip (Alec, 4 Dec 2026, #240).
  opt: {
    width: '48.5%',
    minHeight: SECONDARY_H,
    borderWidth: 1.5,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  optText: { fontSize: 16, fontFamily: FONT.sansSemi, textAlign: 'center' },
  dim: { opacity: 0.45 },
  strip: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 14 },
  acts: { gap: 8 },
  btn: {
    minHeight: 48,
    borderWidth: 1.5,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  primary: { minHeight: PRIMARY_H },
  second: { minHeight: SECONDARY_H },
  btnText: { fontSize: 16, fontFamily: FONT.sansSemi },
  ov: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', padding: 20 },
  dialog: { width: '100%', maxWidth: 360, borderRadius: 6, borderWidth: 1.5, padding: 22, gap: 12 },
  h2: { fontSize: 32, fontFamily: FONT.serif },
});
