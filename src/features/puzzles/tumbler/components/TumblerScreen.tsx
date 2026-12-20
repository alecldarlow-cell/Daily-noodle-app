import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FinishSheet, useFreshFinish } from '@/shared/finish-sheet';
import { usePlayerExit } from '@/shared/shell';
import { houseLine, PuzzleBar, ruleFor, StartCard, useStartStats } from '@/shared/start-card';
import { FONT, usePuzzleTokens, useTokens } from '@/shared/theme';
import { pressable } from '@/shared/ui';

import type { PuzzleFile } from '../../types';
import { useTumblerGame } from '../hooks/useTumblerGame';
import { tumblerNumber, type TumblerData } from '../model';
import { TryRow, TumblerBoard, TumblerRecap } from './TumblerBoard';

/** The open page's line (the site's tools/standfirst.js). */
export const HOUSE_LINE = houseLine('tumbler');

/**
 * Tumbler, played natively: a daily from 21 Dec 2026 (Alec, 20 Dec: promoted from the Lab), so the
 * house start card and finish sheet, its streak and its league, as Tally.
 */
export function TumblerScreen({ file }: { file: PuzzleFile<TumblerData> }) {
  const { back, next: openNext } = usePlayerExit();
  const pt = usePuzzleTokens();
  const t = useTokens();
  const win = useWindowDimensions();
  const game = useTumblerGame(file);
  const fresh = useFreshFinish(game.phase === 'finished');
  const stats = useStartStats('tumbler');
  const n = tumblerNumber(file.data.id);
  const { state, dispatch } = game;
  const onTurn = useCallback((k: number) => dispatch({ t: 'turn', k }), [dispatch]);
  const onPick = useCallback((k: number, i: number) => dispatch({ t: 'pick', k, i }), [dispatch]);
  /** The body's height, measured, so the tiles shrink until the latest submit is in view. */
  const [bodyH, setBodyH] = useState<number | undefined>(undefined);

  if (game.phase === 'start')
    return (
      <StartCard
        type="tumbler"
        n={n}
        date={file.date}
        line={HOUSE_LINE}
        rule={ruleFor('tumbler', {})}
        stats={stats}
        resume={
          game.resumed
            ? { head: 'Part-played', status: 'Carrying on where you left off.' }
            : undefined
        }
        onPlay={game.play}
        onBack={back}
      />
    );

  if (game.phase === 'finished' && game.info)
    return (
      <FinishSheet
        celebrate={fresh}
        type="tumbler"
        path={file.path}
        id={file.id}
        n={n}
        date={file.date}
        title="Solved"
        hero={game.info.hero}
        note={game.info.note}
        share={game.info.share}
        stats={[
          { value: game.info.streak, label: 'day streak' },
          { value: game.info.best, label: 'best streak' },
          { value: game.info.played, label: 'words found' },
        ]}
        recap={{
          title: 'The word',
          sub: 'And the submits that found it.',
          node: <TumblerRecap secret={file.data.secret} tries={game.info.tries} />,
        }}
        onBack={back}
        onNext={openNext}
      />
    );

  const msg = game.info ? `Solved in ${game.info.hero}.` : state.msg;
  const width = Math.min(win.width, 520) - 24;
  const total = state.tries.length;
  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: pt.paper }]} testID="tumbler-screen">
      <View style={styles.in}>
        <PuzzleBar
          name={`Tumbler ${n}`}
          sub="Medium"
          streak={stats.streak}
          clock={game.clock}
          onBack={back}
        />
        <ScrollView
          contentContainerStyle={styles.body}
          onLayout={(e) => setBodyH(Math.round(e.nativeEvent.layout.height))}>
          <TumblerBoard
            state={state}
            width={width}
            height={bodyH}
            won={state.solved}
            onTurn={onTurn}
            onPick={onPick}
          />
          <Pressable
            accessibilityRole="button"
            disabled={state.solved}
            onPress={() => dispatch({ t: 'submit' })}
            style={pressable([styles.submit, { backgroundColor: t.accent }])}
            testID="tumbler-submit">
            <Text style={[styles.submitText, { color: t.onAccent }]}>Submit</Text>
          </Pressable>
          <Text
            style={[styles.msg, { color: pt.inkSoft }]}
            accessibilityLiveRegion="polite"
            testID="tumbler-msg">
            {msg}
          </Text>
          <View style={styles.tries} testID="tumbler-tries">
            {state.tries
              .slice()
              .reverse()
              .map((w, j) => (
                <TryRow key={w} word={w} secret={file.data.secret} label={`submit ${total - j}`} />
              ))}
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  in: { flex: 1, paddingHorizontal: 12, maxWidth: 520, width: '100%', alignSelf: 'center' },
  body: { gap: 12, paddingTop: 8, paddingBottom: 24, alignItems: 'stretch' },
  submit: {
    minHeight: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    paddingHorizontal: 40,
  },
  submitText: { fontFamily: FONT.sansSemi, fontSize: 16 },
  msg: { fontFamily: FONT.sans, fontSize: 14, lineHeight: 19, textAlign: 'center', minHeight: 20 },
  tries: { gap: 6 },
});
