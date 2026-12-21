import { LAB_TYPES, labPlayed, labSaveKey } from '@noodle/core';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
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
import { useQueueGame } from '../hooks/useQueueGame';
import { clueText, COAT, queueNumber, SAVE_KEY, type QueueData } from '../model';

/** The page's open-page line (the site's tools/standfirst.js) and How to play (engines/house.js). */
export const QUEUE_LINE =
  'Six people at a bus stop, and a handful of clues. Put the queue in order.';
export const QUEUE_HOW = [
  'Six people are waiting at a bus stop. Use the clues to put the queue in order, front to back.',
  'Tap two people to swap them. Tap a clue to tick it off as you use it.',
  'Check the queue when every clue fits. A wrong check is counted but costs nothing else. Every queue can be worked out from the clues alone, so there is nothing to guess. The clock is the score.',
];

type Save = { done?: Record<string, unknown> } | null;
const LAB_KEYS = LAB_TYPES.map(labSaveKey);

function openTrial(it: LabFeedItem) {
  openPuzzle({ type: it.type, name: it.headline, path: it.path }, (href) => router.replace(href));
}

/** A person in the queue: their place, coat and name (the page's personHTML). */
function Person({
  p,
  pos,
  pt,
}: {
  p: { name: string; coat: string };
  pos: number;
  pt: ReturnType<typeof usePuzzleTokens>;
}) {
  return (
    <>
      <Text style={[styles.n, { color: pt.inkSoft }]}>{pos + 1}</Text>
      <View style={[styles.coat, { backgroundColor: COAT[p.coat] }]} />
      <Text style={[styles.nm, { color: pt.ink }]}>{p.name}</Text>
      <Text style={[styles.cn, { color: pt.inkSoft }]}>{p.coat} coat</Text>
    </>
  );
}

/** Queue, played natively (Lab, Dec 2026): the Lab start card, the queue and clues, the Lab finish. */
export function QueueScreen({ file }: { file: PuzzleFile<QueueData> }) {
  const { back } = usePlayerExit();
  const pt = usePuzzleTokens();
  const reduced = useReduceMotion() === true;
  const game = useQueueGame(file);
  const fresh = useFreshFinish(game.phase === 'finished');
  const n = queueNumber(file.data.id);
  const { state, dispatch } = game;
  const docs = useStoredDocs(LAB_KEYS);
  const played = Object.keys((docs[SAVE_KEY] as Save)?.done ?? {}).length;
  const { current } = useLabTrials();
  const next = useMemo(
    () =>
      nextTrial(
        current,
        'queue',
        (it) => !!labPlayed(it.id, docs[labSaveKey(it.type)] as never)?.done,
      ),
    [current, docs],
  );
  const [shake] = useState(() => new Animated.Value(0));
  const seen = useRef(state.shakes);
  useEffect(() => {
    if (state.shakes === seen.current) return;
    seen.current = state.shakes;
    if (reduced) return;
    shake.setValue(0);
    Animated.sequence(
      [6, -6, 4, -4, 0].map((x) =>
        Animated.timing(shake, { toValue: x, duration: 60, useNativeDriver: true }),
      ),
    ).start();
  }, [state.shakes, reduced, shake]);

  if (game.phase === 'start')
    return (
      <LabStartCard
        type="queue"
        n={n}
        date={file.date}
        line={QUEUE_LINE}
        how={QUEUE_HOW}
        played={played}
        onPlay={game.play}
        onBack={back}
      />
    );

  if (game.phase === 'finished' && game.info)
    return (
      <LabFinishSheet
        type="queue"
        n={n}
        date={file.date}
        path={file.path}
        title="Sorted"
        hero={game.info.hero}
        note={game.info.note}
        share={game.info.share}
        recap={{
          title: 'The queue',
          sub: 'Front to back.',
          node: (
            <View style={styles.recap}>
              {state.answer.map((i, pos) => (
                <View
                  key={i}
                  style={[styles.recapRow, { backgroundColor: pt.card, borderColor: pt.lineSoft }]}>
                  <Person p={file.data.people[i]!} pos={pos} pt={pt} />
                </View>
              ))}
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
    <SafeAreaView style={[styles.fill, { backgroundColor: pt.paper }]} testID="queue-screen">
      <View style={styles.in}>
        <PuzzleBar name={`Queue ${n}`} sub="Lab" streak={0} clock={game.clock} onBack={back} />
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={[styles.front, { color: pt.inkSoft }]}>Front · bus stop</Text>
          <Animated.View
            style={[styles.queue, { transform: [{ translateX: shake }] }]}
            testID="queue-list">
            {state.order.map((i, pos) => {
              const p = file.data.people[i]!;
              const sel = state.sel === pos;
              return (
                <Pressable
                  key={pos}
                  accessibilityRole="button"
                  accessibilityLabel={`${pos + 1}: ${p.name}, ${p.coat} coat${sel ? ', selected' : ''}`}
                  onPress={() => dispatch({ t: 'slot', i: pos })}
                  style={pressable([
                    styles.slot,
                    {
                      backgroundColor: sel ? pt.activeWord : pt.card,
                      borderColor: sel ? pt.active : pt.lineSoft,
                    },
                    sel && styles.slotSel,
                  ])}
                  testID={`queue-slot-${pos}`}>
                  <Person p={p} pos={pos} pt={pt} />
                </Pressable>
              );
            })}
          </Animated.View>
          <Text
            style={[styles.msg, { color: state.bad ? pt.bad : pt.inkSoft }]}
            accessibilityLiveRegion="polite"
            testID="queue-msg">
            {state.msg}
          </Text>
          <View style={styles.clues}>
            {file.data.clues.map((cl, i) => {
              const done = state.ticked.includes(i);
              return (
                <Pressable
                  key={i}
                  accessibilityRole="button"
                  accessibilityState={{ checked: done }}
                  onPress={() => dispatch({ t: 'clue', i })}
                  style={pressable([
                    styles.clue,
                    { backgroundColor: done ? 'transparent' : pt.card, borderColor: pt.lineSoft },
                  ])}
                  testID={`queue-clue-${i}`}>
                  <Text
                    style={[
                      styles.clueText,
                      { color: done ? pt.inkSoft : pt.ink },
                      done && { textDecorationLine: 'line-through' },
                    ]}>
                    {clueText(file.data, cl)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => dispatch({ t: 'check' })}
            style={pressable(styles.check)}
            testID="queue-check">
            <Text style={styles.checkText}>Check the queue</Text>
          </Pressable>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  in: { flex: 1, paddingHorizontal: 12, maxWidth: 560, width: '100%', alignSelf: 'center' },
  // 21 Dec 2026 (Alec): tighter, so the queue, clues and Check fit a phone without scrolling
  scroll: { gap: 8, paddingBottom: 16 },
  front: {
    fontSize: 12,
    fontFamily: FONT.sansSemi,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  queue: { gap: 4 },
  slot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  slotSel: { borderWidth: 3 },
  n: { width: 18, fontSize: 13, fontFamily: FONT.sansSemi },
  coat: {
    width: 22,
    height: 22,
    borderTopLeftRadius: 11,
    borderTopRightRadius: 11,
    borderBottomLeftRadius: 7,
    borderBottomRightRadius: 7,
  },
  nm: { fontSize: 16, fontFamily: FONT.sansSemi },
  cn: { marginLeft: 'auto', fontSize: 12, fontFamily: FONT.sans },
  msg: { fontFamily: FONT.sans, fontSize: 14, lineHeight: 19, textAlign: 'center', minHeight: 20 },
  clues: { gap: 4 },
  clue: { paddingVertical: 8, paddingHorizontal: 13, borderRadius: 12, borderWidth: 1 },
  clueText: { fontSize: 14, lineHeight: 19, fontFamily: FONT.sans },
  check: {
    alignSelf: 'center',
    minHeight: 46,
    paddingHorizontal: 22,
    borderRadius: 14,
    backgroundColor: '#0E7A4B',
    justifyContent: 'center',
  },
  checkText: { color: '#fff', fontSize: 15, fontFamily: FONT.sansSemi },
  recap: { gap: 4, width: '100%', maxWidth: 340 },
  recapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
});
