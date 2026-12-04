import { useEffect, useState } from 'react';
import {
  PixelRatio,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';

import { useReduceMotion } from '@/shared/motion';

import { FONT, usePuzzleTokens } from '@/shared/theme';
import { ControlStrip, pressable, PRIMARY_H, SECONDARY_H } from '@/shared/ui';

import { disabled, MAX_MISTAKES, shownMsg, type LinkState } from '../model';
import { useAnnounce } from '../hooks/announce';
import type { ScreenMove } from '../hooks/useLinkGame';
import {
  boardFont,
  textScale,
  TILE_PAD,
  TILE_SPACING,
  tileFace,
  tileLines,
  tileSize,
  type TileFace,
} from '../tileFit';
import { useBoardColors } from './LinkParts';
import { Landing, LostPip, MISS_MS, SettleTile, Wobble } from './LinkMotion';

// The tile fitting (#254) lives in ../tileFit; these stay importable from here.
export { boardFont, TILE_PAD, tileLines };

/** A chosen or wrong tile's ring, drawn inside its edge. */
const RING = 2.5;

interface LinkBoardProps {
  state: LinkState;
  dispatch: (m: ScreenMove) => void;
  /** An archive Link (its day before today's): words the message line differently. */
  past?: boolean;
}

/**
 * The board as engines/link.js renders it on a phone: solved groups as bands in the
 * order found, the tiles still in play four to a row, the four mistake pips, the
 * message line and Shuffle / Deselect / Submit. A right four turns its group's
 * colour while it settles.
 */
export function LinkBoard({ state, dispatch, past = false }: LinkBoardProps) {
  const pt = usePuzzleTokens();
  const colors = useBoardColors();
  const msg = shownMsg(state, past);
  const near = msg.tone === 'near';
  const verdict = near || msg.tone === 'bad';
  const line = (
    <Text
      maxFontSizeMultiplier={1.3}
      accessibilityLiveRegion="polite"
      style={[
        styles.msg,
        { color: near ? pt.near : msg.tone === 'bad' ? pt.bad : pt.inkSoft },
        verdict && styles.msgBad,
      ]}
      testID="link-msg">
      {verdict ? msg.text.toUpperCase() : msg.text}
    </Text>
  );
  useAnnounce(msg.text, `${state.guesses.length}|${state.mistakes}|${msg.text}`);
  const off = disabled(state);
  const motion = useReduceMotion() === false;
  const rows: string[][] = [];
  for (let r = 0; r < state.live.length / 4; r++) rows.push(state.live.slice(r * 4, r * 4 + 4));
  const hit = state.settling;
  const hitRank = hit ? state.p.groups[hit.group]!.rank : 0;

  // What just happened, read off the move that made this state (the page's classes do it):
  // a wrong four (or a repeat) wobbles, a spent pip flashes, a new band lands.
  const [last, setLast] = useState(state);
  const [miss, setMiss] = useState<{ n: number; tiles: string[]; pip: number } | null>(null);
  const [landed, setLanded] = useState<number | null>(null);
  if (last !== state) {
    setLast(state);
    if (motion) {
      const lost = state.mistakes > last.mistakes;
      const again = state.msg.text === 'Already tried that one' && last.msg.text !== state.msg.text;
      if (lost || again)
        setMiss({ n: (miss?.n ?? 0) + 1, tiles: state.sel, pip: lost ? state.mistakes - 1 : -1 });
      // Tiles that move (a right four settling, the rows closing up, Shuffle) are drawn
      // afresh, and a wobble still marked would play again on them (Alec, 9 Nov 2026).
      else if (miss && (state.live !== last.live || state.settling !== last.settling))
        setMiss(null);
      if (state.solved.length === last.solved.length + 1) setLanded(state.solved.at(-1)!);
    }
  }
  // The wobble plays once: after it the four are forgotten, so nothing redrawn replays it.
  useEffect(() => {
    if (!miss) return;
    const h = setTimeout(() => setMiss(null), MISS_MS);
    return () => clearTimeout(h);
  }, [miss]);
  // The board's geometry, for the right four's flight to the band's row.
  const [geo, setGeo] = useState({ h: 0, w: 0 });
  const measure = (e: LayoutChangeEvent) => {
    const { height, width } = e.nativeEvent.layout;
    if (height !== geo.h || width !== geo.w) setGeo({ h: height, w: width });
  };
  const tileW = (geo.w - 3 * 8) / 4;
  // The tile words are drawn at the board's size times the phone's text size (up to
  // TILE_SCALE), in whole pixels, by the board itself and not scaled again by the phone:
  // so the size, letter spacing and line breaks measured in ../tileFit are the ones drawn
  // (#254).
  const scale = textScale(PixelRatio.getFontScale());
  const tf = tileSize(state.live, tileW, scale, PixelRatio.get());
  const spacing = TILE_SPACING * scale;
  const fitted = (w: string): TileFace =>
    tileW > 2 * TILE_PAD
      ? tileFace(w, tf, tileW, spacing)
      : { text: w, lines: tileLines(w), spacing, pad: TILE_PAD };

  const face = (w: string, look: 'plain' | 'sel' | 'miss' | 'turned') => {
    const f = fitted(w);
    return (
      <View
        style={[
          styles.tile,
          styles.face,
          { backgroundColor: pt.card },
          look === 'sel' && {
            backgroundColor: pt.activeWord,
            borderColor: pt.active,
            borderWidth: RING,
          },
          look === 'miss' && {
            backgroundColor: colors.missBg,
            borderColor: pt.bad,
            borderWidth: RING,
          },
          // The ring is drawn inside the tile: the word keeps its room and doesn't reflow.
          { paddingHorizontal: look === 'sel' || look === 'miss' ? f.pad - RING : f.pad },
          look === 'turned' && { backgroundColor: colors.fill[hitRank] },
        ]}>
        <Text
          allowFontScaling={false}
          style={[
            styles.tt,
            { fontSize: tf, letterSpacing: f.spacing },
            {
              color: look === 'turned' ? colors.on[hitRank] : look === 'miss' ? pt.bad : pt.ink,
            },
          ]}
          numberOfLines={f.lines}
          // Only a guard: every word was measured to fit, so this shrinks nothing.
          adjustsFontSizeToFit>
          {f.text}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.wrap} testID="link-board">
      <View style={styles.board}>
        {state.solved.map((i) => {
          const g = state.p.groups[i]!;
          const words = (
            <>
              <Text
                maxFontSizeMultiplier={1.3}
                style={[styles.bname, { color: colors.on[g.rank] }]}>
                {g.name.toUpperCase()}
              </Text>
              <Text
                maxFontSizeMultiplier={1.3}
                style={[styles.bmem, { color: colors.on[g.rank] }]}
                numberOfLines={1}
                adjustsFontSizeToFit>
                {g.members.join(' · ')}
              </Text>
            </>
          );
          const style = [styles.band, { backgroundColor: colors.fill[g.rank] }];
          const a11y = {
            accessible: true,
            accessibilityLabel: `${g.name}: ${g.members.join(', ')}`,
            testID: `band-${g.rank}`,
          };
          return motion && landed === i ? (
            <View key={g.rank} style={styles.bandSlot} {...a11y}>
              <Landing style={style}>{words}</Landing>
            </View>
          ) : (
            <View key={g.rank} style={style} {...a11y}>
              {words}
            </View>
          );
        })}
        {rows.map((row, r) => (
          <View
            key={r}
            style={styles.row}
            testID={`link-row-${r}`}
            onLayout={r === 0 ? measure : undefined}>
            {row.map((w, c) => {
              const sel = state.sel.includes(w);
              const turned = !!hit && hit.tiles.includes(w);
              const missed = !!miss && miss.tiles.includes(w);
              const look = turned ? 'turned' : sel ? 'sel' : 'plain';
              let body = face(w, look);
              if (motion && turned)
                body = (
                  <SettleTile
                    k={hit.tiles.indexOf(w)}
                    rise={r * (geo.h + 7)}
                    shift={(1.5 - c) * (tileW + 8)}
                    plain={face(w, 'sel')}
                    turned={face(w, 'turned')}
                  />
                );
              else if (motion && missed)
                body = <Wobble key={`m${miss.n}`}>{(red) => face(w, red ? 'miss' : look)}</Wobble>;
              return (
                <Pressable
                  key={w}
                  accessibilityRole="button"
                  accessibilityState={{ selected: sel }}
                  accessibilityLabel={w}
                  testID={`tile-${w}`}
                  onPress={() => dispatch({ t: 'tile', w })}
                  style={pressable([styles.tile, turned && styles.lift])}>
                  {body}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      {/* The shared control strip (#245): mistakes left and the message on top, then
          Shuffle, Deselect and Submit as its action row (Submit the 52 primary). */}
      <ControlStrip
        testID="link-strip"
        action={
          <View style={styles.controls}>
            {(
              [
                ['shuffle', 'Shuffle', off.shuffle],
                ['deselect', 'Deselect', off.clear],
                ['submit', 'Submit', off.submit],
              ] as const
            ).map(([t, label, dis]) => (
              <Pressable
                key={t}
                accessibilityRole="button"
                accessibilityState={{ disabled: dis }}
                disabled={dis}
                onPress={() => dispatch({ t })}
                testID={`link-${t}`}
                style={pressable([
                  styles.btn,
                  t === 'submit' ? styles.primary : styles.second,
                  { borderColor: pt.lineSoft, backgroundColor: pt.card },
                  t === 'submit' && !dis && { backgroundColor: pt.brand, borderColor: pt.brand },
                ])}>
                <Text
                  maxFontSizeMultiplier={1.3}
                  style={[
                    styles.btnText,
                    { color: dis ? pt.inkSoft : t === 'submit' ? '#FFFFFF' : pt.ink },
                  ]}>
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>
        }>
        <View
          style={styles.lives}
          accessible
          accessibilityRole="text"
          testID="link-lives"
          accessibilityLabel={`${MAX_MISTAKES - state.mistakes} mistake${MAX_MISTAKES - state.mistakes === 1 ? '' : 's'} left`}>
          <Text maxFontSizeMultiplier={1.3} style={[styles.livesText, { color: pt.inkSoft }]}>
            MISTAKES LEFT
          </Text>
          {Array.from({ length: MAX_MISTAKES }, (_, i) =>
            motion && miss && miss.pip === i ? (
              <LostPip key={`p${miss.n}`} style={styles.pip} red={pt.bad} ring={pt.lineSoft} />
            ) : (
              <View
                key={i}
                testID={i < state.mistakes ? 'pip-gone' : 'pip'}
                style={[
                  styles.pip,
                  i < state.mistakes
                    ? { borderColor: pt.lineSoft, borderWidth: 1.5 }
                    : { backgroundColor: pt.ink },
                ]}
              />
            ),
          )}
        </View>
        {verdict ? (
          // "One away" amber, "Not a group" red, each in its pill (link.css, 20 Nov 2026);
          // the pill's padding is taken back by its margins, so nothing below moves.
          <View style={[styles.verdict, { backgroundColor: near ? pt.nearTint : pt.badTint }]}>
            {line}
          </View>
        ) : (
          line
        )}
      </ControlStrip>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  // Rows sit at the bottom of the spare height, by the controls (AF-032).
  board: { flex: 1, gap: 7, justifyContent: 'flex-end' },
  row: { flexDirection: 'row', gap: 8, flex: 1, maxHeight: 96 },
  tile: { flex: 1, minHeight: 56 },
  face: {
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lift: { zIndex: 2 },
  bandSlot: { flex: 1, maxHeight: 96, minHeight: 56 },
  tt: { fontSize: 15, fontFamily: FONT.display, textAlign: 'center', letterSpacing: 0.3 },
  band: {
    flex: 1,
    maxHeight: 96,
    minHeight: 56,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  bname: { fontSize: 11, fontFamily: FONT.display, letterSpacing: 1.5, opacity: 0.8 },
  bmem: { fontSize: 17, fontFamily: FONT.display, marginTop: 4 },
  lives: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  livesText: { fontFamily: FONT.sans, fontSize: 10, letterSpacing: 1.6, marginRight: 4 },
  pip: { width: 9, height: 9, borderRadius: 5 },
  msg: { minHeight: 20, textAlign: 'center', marginTop: 10, fontFamily: FONT.sans, fontSize: 13 },
  msgBad: { fontFamily: FONT.display, letterSpacing: 1.2, marginTop: 0 },
  verdict: {
    alignSelf: 'center',
    marginTop: 7,
    marginBottom: -3,
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: 999,
  },
  controls: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  btn: {
    flex: 1,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { minHeight: PRIMARY_H },
  second: { minHeight: SECONDARY_H },
  btnText: { fontSize: 14, fontFamily: FONT.sansSemi },
});
