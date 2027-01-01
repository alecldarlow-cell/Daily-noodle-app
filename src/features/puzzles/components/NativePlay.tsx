import { Stack } from 'expo-router';
import { useMemo, type ReactElement } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { isConnectionError } from '@/shared/net';
import { usePuzzleTokens } from '@/shared/theme';
import { Note } from '@/shared/ui';

import { usePuzzleData } from '../api/usePuzzleData';
import { enabled as bordersEnabled } from '../borders';
import { BordersScreen } from '../borders/components/BordersScreen';
import { validate as validateBorders, type BordersData } from '../borders/model';
import { DokuScreen } from '../doku/components/DokuScreen';
import { enabled as crypticEnabled } from '../cryptic';
import { CrypticScreen } from '../cryptic/components/CrypticScreen';
import { validate as validateCryptic, type CrypticData } from '../cryptic/model';
import { enabled as dokuEnabled } from '../doku';
import { validate as validateDoku, type DokuData } from '../doku/model';
import { enabled as linkEnabled } from '../link';
import { LinkScreen } from '../link/components/LinkScreen';
import { validate as validateLink, type LinkData } from '../link/model';
import { MiniScreen } from '../mini/components/MiniScreen';
import { enabled as miniEnabled } from '../mini';
import { validate as validateMini, type MiniData } from '../mini/model';
import { enabled as pathEnabled } from '../path';
import { enabled as prismEnabled } from '../prism';
import { enabled as queueEnabled } from '../queue';
import { enabled as ruleEnabled } from '../rule';
import { RuleScreen } from '../rule/components/RuleScreen';
import { validate as validateRule, type RuleData } from '../rule/model';
import { QueueScreen } from '../queue/components/QueueScreen';
import { validate as validateQueue, type QueueData } from '../queue/model';
import { PrismScreen } from '../prism/components/PrismScreen';
import { validate as validatePrism, type PrismData } from '../prism/model';
import { PathScreen } from '../path/components/PathScreen';
import { validate as validatePath, type PathData } from '../path/model';
import { enabled as sweepEnabled } from '../sweep';
import { SweepScreen } from '../sweep/components/SweepScreen';
import { validate as validateSweep, type SweepData } from '../sweep/model';
import { enabled as reckonEnabled } from '../reckon';
import { enabled as redactEnabled } from '../redact';
import { RedactScreen } from '../redact/components/RedactScreen';
import { validate as validateRedact, type RedactData } from '../redact/model';
import { ReckonScreen } from '../reckon/components/ReckonScreen';
import { validate as validateReckon, type ReckonData } from '../reckon/model';
import { enabled as tallyEnabled } from '../tally';
import { TallyScreen } from '../tally/components/TallyScreen';
import { validate as validateTally, type TallyData } from '../tally/model';
import { enabled as tangleEnabled } from '../tangle';
import { enabled as tiltEnabled } from '../tilt';
import { TiltScreen } from '../tilt/components/TiltScreen';
import { validate as validateTilt, type TiltData } from '../tilt/model';
import { TangleScreen } from '../tangle/components/TangleScreen';
import { validate as validateTangle, type TangleData } from '../tangle/model';
import { enabled as tumblerEnabled } from '../tumbler';
import { TumblerScreen } from '../tumbler/components/TumblerScreen';
import { validate as validateTumbler, type TumblerData } from '../tumbler/model';
import type { PuzzleFile } from '../types';

/** Which types have a native player switched on: each once its replay passed on every puzzle. */
export const NATIVE: Record<string, boolean> = {
  mini: miniEnabled,
  link: linkEnabled,
  tangle: tangleEnabled,
  doku: dokuEnabled,
  sweep: sweepEnabled,
  path: pathEnabled,
  reckon: reckonEnabled,
  borders: bordersEnabled,
  tally: tallyEnabled,
  // A Lab trial (11 Nov 2026): its own screen, start card and finish (src/shared/lab).
  redact: redactEnabled,
  tumbler: tumblerEnabled,
  tilt: tiltEnabled,
  cryptic: crypticEnabled,
  prism: prismEnabled,
  queue: queueEnabled,
  rule: ruleEnabled,
};

/**
 * Each type's ship gate: would its page play this data to a finish? Tangle's, Reckon's
 * and Borders' also check the page's dn:date against the puzzle's: the data file's date.
 */
const VALIDATE: Record<string, (f: PuzzleFile) => boolean> = {
  mini: (f) => validateMini(f.data).ok,
  link: (f) => validateLink(f.data).ok,
  tangle: (f) => validateTangle(f.data, f.date).ok,
  doku: (f) => validateDoku(f.data).ok,
  sweep: (f) => validateSweep(f.data).ok,
  path: (f) => validatePath(f.data).ok,
  reckon: (f) => validateReckon(f.data, f.date).ok,
  borders: (f) => validateBorders(f.data, f.date).ok,
  tally: (f) => validateTally(f.data).ok,
  redact: (f) => validateRedact(f.data).ok,
  tumbler: (f) => validateTumbler(f.data).ok,
  tilt: (f) => validateTilt(f.data).ok,
  cryptic: (f) => validateCryptic(f.data).ok,
  prism: (f) => validatePrism(f.data).ok,
  queue: (f) => validateQueue(f.data).ok,
  rule: (f) => validateRule(f.data).ok,
};

/** Puzzle types with a native player, each on once its replay has passed on every puzzle. */
export function hasNativePlayer(type: unknown): boolean {
  return typeof type === 'string' && NATIVE[type] === true;
}

interface NativePlayProps {
  type: string;
  file: string;
  /** What to show when the puzzle can't play natively: the WebView bridge. */
  fallback: ReactElement;
}

/**
 * A puzzle with a native player: its data from reports/<file>.json (kept for offline),
 * checked by the model's validate, then the native screen. A page without a data file
 * (the oldest few) or data the model refuses: the bridge instead. No connection and no
 * kept copy: "No connection" with Try again, which asks for the data again (R7); the
 * bridge's own retry would only reload the web page, never the native data.
 */
export function NativePlay({ type, file, fallback }: NativePlayProps) {
  const pt = usePuzzleTokens();
  const q = usePuzzleData(file);
  const data = q.data;
  // Sweep's gate counts every mine placement (~50 ms): check each file once.
  const ok = useMemo(
    () => !!data && data.type === type && Object.hasOwn(VALIDATE, type) && VALIDATE[type]!(data),
    [data, type],
  );
  if (!data && q.isPending)
    return (
      <View style={[styles.fill, { backgroundColor: pt.paper }]} testID="native-loading">
        <Stack.Screen options={{ headerShown: false }} />
        <ActivityIndicator style={styles.spin} color={pt.inkSoft} />
      </View>
    );
  if (!data && q.isError && isConnectionError(q.error))
    return (
      <View
        style={[styles.fill, styles.pad, { backgroundColor: pt.paper }]}
        testID="native-offline">
        <Note
          title="No connection"
          body="This puzzle will open as soon as you’re back online. After that it plays offline too."
          // A second press while it's still asking joins that request, never restarts it.
          action={{ label: 'Try again', onPress: () => void q.refetch({ cancelRefetch: false }) }}
        />
      </View>
    );
  if (!ok || !data) return fallback;
  const screen =
    type === 'mini' ? (
      <MiniScreen key={file} file={data as PuzzleFile<MiniData>} />
    ) : type === 'link' ? (
      <LinkScreen key={file} file={data as PuzzleFile<LinkData>} />
    ) : type === 'tangle' ? (
      <TangleScreen key={file} file={data as PuzzleFile<TangleData>} />
    ) : type === 'doku' ? (
      <DokuScreen key={file} file={data as PuzzleFile<DokuData>} />
    ) : type === 'sweep' ? (
      <SweepScreen key={file} file={data as PuzzleFile<SweepData>} />
    ) : type === 'path' ? (
      <PathScreen key={file} file={data as PuzzleFile<PathData>} />
    ) : type === 'reckon' ? (
      <ReckonScreen key={file} file={data as PuzzleFile<ReckonData>} />
    ) : type === 'tally' ? (
      <TallyScreen key={file} file={data as PuzzleFile<TallyData>} />
    ) : type === 'redact' ? (
      <RedactScreen key={file} file={data as PuzzleFile<RedactData>} />
    ) : type === 'tumbler' ? (
      <TumblerScreen key={file} file={data as PuzzleFile<TumblerData>} />
    ) : type === 'tilt' ? (
      <TiltScreen key={file} file={data as PuzzleFile<TiltData>} />
    ) : type === 'cryptic' ? (
      <CrypticScreen key={file} file={data as PuzzleFile<CrypticData>} />
    ) : type === 'prism' ? (
      <PrismScreen key={file} file={data as PuzzleFile<PrismData>} />
    ) : type === 'queue' ? (
      <QueueScreen key={file} file={data as PuzzleFile<QueueData>} />
    ) : type === 'rule' ? (
      <RuleScreen key={file} file={data as PuzzleFile<RuleData>} />
    ) : (
      <BordersScreen key={file} file={data as PuzzleFile<BordersData>} />
    );
  // From iOS 26 a swipe right anywhere on a screen goes back, so dragging across Tangle's
  // letters or Reckon's slider left the puzzle (TestFlight, 27 Dec 2026; Alec, 1 Jan 2027).
  // Off for the players only: each has its own way back on every page, which the loading and
  // no-connection pages here don't.
  return (
    <>
      <Stack.Screen options={{ headerShown: false, gestureEnabled: false }} />
      {screen}
    </>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  spin: { marginTop: 120 },
  pad: { paddingHorizontal: 16, paddingTop: 24 },
});
