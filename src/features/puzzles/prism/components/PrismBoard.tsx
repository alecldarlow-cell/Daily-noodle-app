import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { FONT, usePuzzleTokens } from '@/shared/theme';

import {
  beamPts,
  boxUnits,
  CS,
  DEMOS,
  onPair,
  PAIRC,
  portXY,
  PR,
  prismPts,
  SOFT,
  stripBox,
  type Paint,
  type PzClass,
} from '../model';

/** engines/prism.css: the box's own palette, light and dark. */
export function prismColors(dark: boolean) {
  return dark
    ? {
        floor: '#1E2230',
        well: '#2A3044',
        glass: 'rgba(120,200,255,0.22)',
        glassEdge: '#7CC8F2',
        mine: 'rgba(110,139,255,0.2)',
        right: 'rgba(31,158,107,0.45)',
      }
    : {
        floor: '#FFFFFF',
        well: '#EDEEF2',
        glass: 'rgba(120,200,255,0.32)',
        glassEdge: '#4AA8DE',
        mine: 'rgba(46,91,255,0.14)',
        right: 'rgba(31,158,107,0.45)',
      };
}
export type PrismColors = ReturnType<typeof prismColors>;

/** A straight line from (x1, y1) to (x2, y2) in screen points: a bar turned to its angle. */
function Edge({
  x1,
  y1,
  x2,
  y2,
  w,
  color,
  dashed,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  w: number;
  color: string;
  dashed?: boolean;
}) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (!len) return null;
  const angle = Math.atan2(y2 - y1, x2 - x1);
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: (x1 + x2) / 2 - len / 2,
        top: (y1 + y2) / 2 - w / 2,
        width: len,
        height: 0,
        borderTopWidth: w,
        borderTopColor: color,
        borderStyle: dashed ? 'dashed' : 'solid',
        transform: [{ rotate: `${angle}rad` }],
      }}
    />
  );
}

/** A prism: its half-square filled (a bordered box's corner), then its three faces. */
function Prism({
  cell,
  o,
  cls,
  n,
  k,
  c,
  brand,
  bad,
  good,
  pr,
}: {
  pr: number;
  cell: number;
  o: number;
  cls: PzClass;
  n: number;
  k: number;
  c: PrismColors;
  brand: string;
  bad: string;
  good: string;
}) {
  const q = prismPts(pr + (cell % n) * CS, pr + Math.floor(cell / n) * CS, CS, o).map(
    ([x, y]) => [x * k, y * k] as [number, number],
  );
  const xs = q.map((p) => p[0]);
  const ys = q.map((p) => p[1]);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  const s = Math.max(...xs) - left;
  const fill =
    cls === 'pz-mine'
      ? c.mine
      : cls === 'pz-real'
        ? c.glass
        : cls === 'pz-right'
          ? c.right
          : 'transparent';
  const stroke =
    cls === 'pz-mine' ? brand : cls === 'pz-real' ? c.glassEdge : cls === 'pz-right' ? good : bad;
  const dashed = cls === 'pz-mine' || cls === 'pz-wrong';
  // o: 0 bottom-left, 1 top-left, 2 top-right, 3 bottom-right
  const corner: ViewStyle[] = [
    { borderLeftWidth: s, borderTopWidth: s, borderLeftColor: fill, borderTopColor: 'transparent' },
    {
      borderTopWidth: s,
      borderRightWidth: s,
      borderTopColor: fill,
      borderRightColor: 'transparent',
    },
    { borderTopWidth: s, borderLeftWidth: s, borderTopColor: fill, borderLeftColor: 'transparent' },
    {
      borderBottomWidth: s,
      borderLeftWidth: s,
      borderBottomColor: fill,
      borderLeftColor: 'transparent',
    },
  ];
  const w = Math.max(1.5, 2.5 * k);
  return (
    <>
      <View
        pointerEvents="none"
        style={[{ position: 'absolute', left, top, width: 0, height: 0 }, corner[o]]}
      />
      {[0, 1, 2].map((i) => {
        const a = q[i]!;
        const b = q[(i + 1) % 3]!;
        return (
          <Edge
            key={i}
            x1={a[0]}
            y1={a[1]}
            x2={b[0]}
            y2={b[1]}
            w={w}
            color={stroke}
            dashed={dashed}
          />
        );
      })}
    </>
  );
}

interface BoxProps {
  paint: Paint;
  n: number;
  side: number;
  colors: PrismColors;
  /** Taps: an edge arrow, a square. Leave out for a picture (the recap, the teaching boards). */
  onPort?: (port: string) => void;
  onCell?: (cell: number) => void;
  /** Wrong checks so far: the box shakes when it goes up. */
  shakes?: number;
  reduced?: boolean;
  thin?: boolean;
  /** The ring's depth in drawing units: the game's slim strips (PR), or a square's (the teaching boards). */
  pr?: number;
  testID?: string;
}

/** The box, its ports, and whatever paint() says is on it, at `side` points across. */
export function PrismBox({
  paint,
  n,
  side,
  colors: c,
  onPort,
  onCell,
  shakes = 0,
  reduced,
  thin,
  pr = PR,
  testID,
}: BoxProps) {
  const pt = usePuzzleTokens();
  const k = side / boxUnits(n, pr);
  const [shake] = useState(() => new Animated.Value(0));
  const seen = useRef(shakes);
  useEffect(() => {
    if (shakes === seen.current) return;
    seen.current = shakes;
    if (reduced) return;
    shake.setValue(0);
    Animated.sequence(
      [6, -6, 4, -4, 0].map((x) =>
        Animated.timing(shake, { toValue: x, duration: 60, useNativeDriver: true }),
      ),
    ).start();
  }, [shakes, reduced, shake]);
  const lines = [];
  for (let i = 1; i < n; i++) {
    const p = (pr + i * CS) * k;
    lines.push(
      <View
        key={`v${i}`}
        style={[
          styles.abs,
          { left: p, top: pr * k, width: 1, height: n * CS * k, backgroundColor: pt.lineSoft },
        ]}
      />,
      <View
        key={`h${i}`}
        style={[
          styles.abs,
          { top: p, left: pr * k, height: 1, width: n * CS * k, backgroundColor: pt.lineSoft },
        ]}
      />,
    );
  }
  const soft = (col: string) => (col === SOFT ? pt.inkSoft : col);
  const bw = (thin ? 2.5 : 3.5) * k;
  return (
    <Animated.View
      style={{ width: side, height: side, transform: [{ translateX: shake }] }}
      testID={testID}>
      <View
        style={[
          styles.abs,
          {
            left: pr * k,
            top: pr * k,
            width: n * CS * k,
            height: n * CS * k,
            borderRadius: 6 * k,
            backgroundColor: c.floor,
            borderWidth: 1,
            borderColor: pt.lineSoft,
          },
        ]}
      />
      {lines}
      {onCell &&
        Array.from({ length: n * n }, (_, id) => (
          <Pressable
            key={`c${id}`}
            accessibilityRole="button"
            accessibilityLabel={`Square row ${Math.floor(id / n) + 1}, column ${(id % n) + 1}`}
            onPress={() => onCell(id)}
            style={[
              styles.abs,
              {
                left: (pr + (id % n) * CS) * k,
                top: (pr + Math.floor(id / n) * CS) * k,
                width: CS * k,
                height: CS * k,
              },
            ]}
            testID={`prism-cell-${id}`}
          />
        ))}
      {paint.prisms.map((z, i) => (
        <Prism
          key={`p${i}`}
          {...z}
          n={n}
          pr={pr}
          k={k}
          c={c}
          brand={pt.brand}
          bad={pt.bad}
          good={pt.good}
        />
      ))}
      {paint.beams.map((b, i) =>
        b.pts.slice(1).map((q, j) => {
          const a = b.pts[j]!;
          return (
            <Edge
              key={`b${i}-${j}`}
              x1={a[0] * k}
              y1={a[1] * k}
              x2={q[0] * k}
              y2={q[1] * k}
              w={bw}
              color={soft(b.colour)}
            />
          );
        }),
      )}
      {paint.ports.map(({ port, mark, ring }) => {
        const [x, y] = portXY(port, CS, n, pr).map((v) => v * k) as [number, number];
        const side = port[0]!;
        const slim = pr < CS;
        // the game: a strip along the edge (the page's strip); the teaching boards: a dot
        const r = (mark === '' ? 11 : 14) * k;
        const sb = stripBox(port, CS, n, pr);
        const dot: ViewStyle = slim
          ? {
              left: sb.x * k,
              top: sb.y * k,
              width: sb.width * k,
              height: sb.height * k,
              borderRadius: 6 * k,
            }
          : { left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: r };
        const along = 'TB'.includes(side);
        const slop = slim
          ? {
              top: (along ? 3 : 0) * k,
              bottom: (along ? 3 : 0) * k,
              left: (along ? 0 : 3) * k,
              right: (along ? 0 : 3) * k,
            }
          : (CS * k) / 2 - r;
        return (
          <View key={port} pointerEvents="box-none" style={StyleSheet.absoluteFill}>
            {mark === '' ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Shine a beam in from ${({ T: 'the top', B: 'the bottom', L: 'the left', R: 'the right' } as const)[side as 'T']}, ${+port.slice(1) + 1}`}
                disabled={!onPort}
                onPress={() => onPort?.(port)}
                hitSlop={slop}
                style={[
                  styles.abs,
                  styles.center,
                  dot,
                  { backgroundColor: c.well, borderWidth: 1, borderColor: pt.lineSoft },
                ]}
                testID={`prism-port-${port}`}>
                <Text
                  style={{
                    color: pt.inkSoft,
                    fontSize: 12 * k * 1.1,
                    lineHeight: 14 * k * 1.1,
                    fontFamily: FONT.display,
                  }}>
                  {({ T: '↓', B: '↑', L: '→', R: '←' } as const)[side as 'T']}
                </Text>
              </Pressable>
            ) : (
              <View
                style={[
                  styles.abs,
                  styles.center,
                  dot,
                  mark === 'R'
                    ? { backgroundColor: pt.card, borderWidth: 2 * k, borderColor: pt.ink }
                    : { backgroundColor: PAIRC[(mark - 1) % 7] },
                ]}
                testID={`prism-mark-${port}`}>
                <Text
                  style={{
                    color: mark === 'R' ? pt.ink : onPair(mark - 1),
                    fontSize: 14 * k,
                    lineHeight: 17 * k,
                    fontFamily: FONT.display,
                  }}>
                  {mark}
                </Text>
              </View>
            )}
            {ring && (
              <View
                pointerEvents="none"
                style={[
                  styles.abs,
                  slim
                    ? {
                        left: (sb.x - 3) * k,
                        top: (sb.y - 3) * k,
                        width: (sb.width + 6) * k,
                        height: (sb.height + 6) * k,
                        borderRadius: 8 * k,
                      }
                    : {
                        left: x - 18 * k,
                        top: y - 18 * k,
                        width: 36 * k,
                        height: 36 * k,
                        borderRadius: 18 * k,
                      },
                  { borderWidth: 3 * k, borderStyle: 'dashed', borderColor: pt.bad },
                ]}
                testID={`prism-ring-${port}`}
              />
            )}
          </View>
        );
      })}
    </Animated.View>
  );
}

/** The four teaching boards (the page's demos), each a 4×4 box with one beam. */
export function PrismDemos({ colors, side }: { colors: PrismColors; side: number }) {
  const pt = usePuzzleTokens();
  return (
    <View style={styles.demos}>
      {DEMOS.map((d) => {
        const P = new Map(d.prisms);
        const path = beamPts(P, d.port, CS, 4);
        const last = path[path.length - 1]!;
        const exitPort = (() => {
          const [x, y] = last;
          const c = x / CS - 1.5;
          const r = y / CS - 1.5;
          return r < 0 ? `T${c}` : r >= 4 ? `B${c}` : c < 0 ? `L${r}` : `R${r}`;
        })();
        const back = exitPort === d.port;
        const paint: Paint = {
          prisms: d.prisms.map(([cell, o]) => ({ cell, o, cls: 'pz-real' })),
          beams: [{ port: d.port, colour: '#E53935', pts: path }],
          ports: back
            ? [{ port: d.port, mark: 'R', ring: false }]
            : [
                { port: d.port, mark: 1, ring: false },
                { port: exitPort, mark: 1, ring: false },
              ],
          score: 0,
          placed: '',
          off: true,
        };
        return (
          <View key={d.label} style={[styles.demo, { width: side }]}>
            <PrismBox paint={paint} n={4} side={side} colors={colors} thin pr={CS} />
            <Text style={{ color: pt.inkSoft, fontSize: 13, lineHeight: 17 }}>
              <Text style={{ color: pt.ink, fontFamily: FONT.display }}>{d.label}</Text> {d.text}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  abs: { position: 'absolute' },
  center: { alignItems: 'center', justifyContent: 'center' },
  demos: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' },
  demo: { gap: 4 },
});
