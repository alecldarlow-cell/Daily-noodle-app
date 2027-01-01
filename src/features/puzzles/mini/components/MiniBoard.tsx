import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useWinWave, WaveFlash, WaveScale } from '@/shared/motion';
import { FONT, usePuzzleTokens } from '@/shared/theme';

import { status, type MiniState } from '../model';

interface MiniBoardProps {
  state: MiniState;
  /** The board's width and height in points. */
  side: number;
  onCell: (r: number, c: number) => void;
  /** A fresh solve: play the win's wave across the squares. */
  celebrating?: boolean;
}

/**
 * A clue number's size on a square `cell` points wide: 17% of it, but never under 10 pt (the
 * page's own size off app mode), so it stays readable on a narrow phone; and never over 30%
 * of the square, so on the smallest boards it still clears the letter.
 */
export function clueNumSize(cell: number): number {
  return Math.min(cell * 0.3, Math.max(10, cell * 0.17));
}

/** The 5×5 grid: blocks, numbers, letters, the marigold cursor, the highlighted word, check marks. */
export function MiniBoard({ state, side, onCell, celebrating = false }: MiniBoardProps) {
  const pt = usePuzzleTokens();
  const wave = useWinWave(celebrating, 8);
  const { active } = status(state);
  const cell = side / 5;
  const inWord = (r: number, c: number) => !!active?.cells.some(([y, x]) => y === r && x === c);
  return (
    <View
      style={[
        styles.grid,
        { width: side + 6, height: side + 6, borderColor: pt.line, backgroundColor: pt.line },
      ]}
      testID="mini-board">
      {state.p.grid.map((row, r) => (
        <View key={r} style={styles.row}>
          {row.map((ch, c) => {
            if (ch === '#')
              return (
                <View
                  key={c}
                  style={[
                    styles.cell,
                    { width: cell, height: cell, backgroundColor: pt.block, borderColor: pt.block },
                  ]}
                />
              );
            const here = state.sel.r === r && state.sel.c === c;
            const word = inWord(r, c);
            const mark = state.checked[r]![c];
            const letter = state.entries[r]![c] || '';
            const num = state.p.nums[r]![c];
            // On the marigold cursor the letter stays dark ink, checked or not (house.css
            // .cell.active .ltr): green or red there would be unreadable. The red dot
            // still marks a wrong letter.
            const ink = here
              ? pt.onActive
              : mark === 'good'
                ? pt.good
                : mark === 'bad'
                  ? pt.bad
                  : word
                    ? pt.onWord
                    : pt.ink;
            return (
              <WaveScale key={c} wave={wave} at={r + c}>
                <Pressable
                  testID={`cell-${r}-${c}`}
                  accessibilityRole="button"
                  accessibilityLabel={`${num ? `${num}, ` : ''}row ${r + 1}, column ${c + 1}, ${letter || 'empty'}${mark === 'bad' ? ', wrong' : ''}`}
                  accessibilityState={{ selected: here }}
                  onPress={() => onCell(r, c)}
                  style={[
                    styles.cell,
                    {
                      width: cell,
                      height: cell,
                      borderColor: pt.cellEdge,
                      backgroundColor: here ? pt.active : word ? pt.activeWord : pt.card,
                    },
                  ]}>
                  <WaveFlash wave={wave} at={r + c} active={pt.active} word={pt.activeWord} />
                  {num ? (
                    <Text
                      maxFontSizeMultiplier={1.2}
                      style={[
                        styles.num,
                        {
                          color: here ? pt.onActive : pt.inkSoft,
                          fontSize: clueNumSize(cell),
                        },
                      ]}>
                      {num}
                    </Text>
                  ) : null}
                  {/* Nothing at all while the square is empty: on iPhone an empty Text is measured with a
                        stand-in "I", and a real "I" then reuses its zero width and never shows
                        (react-native #58798). */}
                  {letter ? (
                    <Text
                      maxFontSizeMultiplier={1.2}
                      style={[
                        styles.ltr,
                        {
                          fontSize: cell * 0.46,
                          color: ink,
                        },
                      ]}>
                      {letter}
                    </Text>
                  ) : null}
                  {mark === 'bad' ? (
                    <View style={[styles.dot, { backgroundColor: pt.bad }]} />
                  ) : null}
                </Pressable>
              </WaveScale>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { borderWidth: 3, borderRadius: 10, overflow: 'hidden', alignSelf: 'center' },
  row: { flexDirection: 'row' },
  cell: { borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  num: { position: 'absolute', top: 2, left: 4, fontFamily: FONT.sansMedium },
  ltr: { fontFamily: FONT.display },
  dot: { position: 'absolute', top: 4, right: 4, width: 6, height: 6, borderRadius: 3 },
});
