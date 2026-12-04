import { useRef, type ComponentRef } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FinishSheet, useFreshFinish } from '@/shared/finish-sheet';
import { PATH_BURSTS, useWinBursts } from '@/shared/motion';
import { houseLine, PuzzleBar, ruleFor, StartCard, useStartStats } from '@/shared/start-card';
import { FONT, usePuzzleTokens } from '@/shared/theme';
import {
  BOARD_SLOT,
  ControlStrip,
  fitBoard,
  pressable,
  SECONDARY_H,
  useBoardFit,
} from '@/shared/ui';
import { usePlayerExit } from '@/shared/shell';

import type { PuzzleFile } from '../../types';
import { usePathGame } from '../hooks/usePathGame';
import type { PathData } from '../model';
import { pathNumber } from '../simulate';
import { PathBoard, PathRecap } from './PathBoard';

/** Path, played natively: start card, board, Undo and Hint, finish sheet. */
export function PathScreen({ file }: { file: PuzzleFile<PathData> }) {
  const { back, next: openNext } = usePlayerExit();
  const pt = usePuzzleTokens();
  const win = useWindowDimensions();
  const game = usePathGame(file);
  const fresh = useFreshFinish(game.phase === 'finished');
  // A fresh win, between the last move and the sheet: the board's wave and the confetti.
  const winning = game.phase === 'play' && !!game.info;
  const boardRef = useRef<ComponentRef<typeof View>>(null);
  useWinBursts(winning, PATH_BURSTS, boardRef);
  const stats = useStartStats('path');
  const fit = useBoardFit(fitBoard(win, 300, 460), 460);
  const n = pathNumber(file.data.id);
  const { state, dispatch } = game;

  if (game.phase === 'start') {
    return (
      <StartCard
        type="path"
        n={n}
        date={file.date}
        line={houseLine('path')}
        rule={ruleFor('path', {})}
        stats={stats}
        onPlay={game.play}
        onBack={back}
      />
    );
  }

  if (game.phase === 'finished' && game.info)
    return (
      <FinishSheet
        celebrate={fresh}
        type="path"
        path={file.path}
        id={file.id}
        n={n}
        date={file.date}
        title="Path complete"
        hero={game.info.hero}
        note={game.info.note}
        share={game.info.share}
        stats={[
          { value: game.info.streak, label: 'day streak' },
          { value: game.info.best, label: 'best streak' },
          { value: game.info.played, label: 'Paths played' },
        ]}
        recap={{
          title: 'The path',
          sub: 'The given numbers are shaded.',
          node: <PathRecap state={state} />,
        }}
        onBack={back}
        onNext={openNext}
      />
    );

  const btn = pressable([styles.btn, { borderColor: pt.ink, backgroundColor: pt.card }]);
  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: pt.paper }]} testID="path-screen">
      <View style={styles.in}>
        <PuzzleBar
          name={`Path ${n}`}
          sub={file.data.band}
          streak={game.streak}
          clock={game.clock}
          onBack={back}
        />
        <View
          ref={boardRef}
          collapsable={false}
          style={styles.board}
          onLayout={fit.onLayout}
          testID="board-slot">
          <PathBoard
            celebrating={winning}
            state={state}
            side={fit.side}
            onCell={(r, c) => dispatch({ t: 'cell', r, c })}
          />
        </View>
        {/* The shared control strip (#244): Path finishes itself, so the message and Undo
            fill the whole strip. */}
        <ControlStrip testID="path-strip" style={styles.strip}>
          <Text
            style={[styles.msg, { color: pt.inkSoft }]}
            accessibilityLiveRegion="polite"
            testID="path-msg">
            {state.msg}
          </Text>
          <View style={styles.controls}>
            <Pressable
              accessibilityRole="button"
              testID="path-undo"
              onPress={() => dispatch({ t: 'undo' })}
              style={btn}>
              <Text style={[styles.btnText, { color: pt.ink }]}>Undo</Text>
            </Pressable>
          </View>
        </ControlStrip>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  in: {
    flex: 1,
    paddingHorizontal: 12,
    gap: 10,
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
  board: BOARD_SLOT,
  strip: { gap: 10 },
  msg: { fontFamily: FONT.sans, fontSize: 14, lineHeight: 19, textAlign: 'center', minHeight: 38 },
  controls: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  btn: {
    minHeight: SECONDARY_H,
    minWidth: 96,
    borderWidth: 1.5,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  btnText: { fontSize: 14, fontFamily: FONT.sansMedium },
});
