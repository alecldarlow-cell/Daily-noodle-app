import { useRef, type ReactNode } from 'react';
import {
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useOnRetap } from '@/shared/retap';
import { FONT, useTokens, type Tokens } from '@/shared/theme';

import { SantaHat } from '../SantaHat/SantaHat';

interface ScreenProps {
  /** The page's name, set as the masthead's kicker ("Today", "Archive"). */
  title: string;
  /** A second kicker line under the title (Today's date). */
  subtitle?: string;
  /** In place of the title, a control as the kicker (Leagues: the league picker). */
  kicker?: ReactNode;
  /** Pull-to-refresh. */
  onRefresh?: () => void;
  refreshing?: boolean;
  /**
   * False when the page brings its own scrolling (Archive's SectionList, a Leagues board):
   * the children then fill the space under the masthead.
   */
  scroll?: boolean;
  /** A Santa hat on the noodle mark (Today, on Christmas Day; see SantaHat). */
  hat?: boolean;
  children?: ReactNode;
  testID?: string;
}

/** The launcher icon's noodle "n" on its green tile (scripts/make-icons.js draws it). */
const MARK = require('../../../../assets/images/masthead-mark.png') as number;

/**
 * Largest text sizes for the masthead, which is a logo more than text: the mark is an image
 * fixed at 30 pt and never grows, the wordmark grows a little, the
 * kicker a little more. If the row still doesn't fit (large text, a narrow phone) the kicker
 * wraps under the wordmark, right-aligned, rather than running off the screen.
 */
export const MAST_MAX_SCALE = { mono: 1, word: 1.2, kick: 1.5 } as const;

/** The pull-to-refresh spinner in the house colours (Android draws a white disc otherwise). */
export function refreshColors(t: Tokens) {
  return { colors: [t.accent], progressBackgroundColor: t.paper, tintColor: t.muted };
}

/**
 * The masthead: the Daily Noodle mark (the launcher icon's noodle "n", Alec, 7 Nov 2026) and
 * the Daily Noodle wordmark, with the page's name as the kicker on the right, over a 2 pt
 * ink rule (the site's front.css `.mast` layout).
 */
function Masthead({
  title,
  subtitle,
  kicker,
  hat = false,
}: {
  title: string;
  subtitle?: string;
  kicker?: ReactNode;
  hat?: boolean;
}) {
  const t = useTokens();
  return (
    <View style={[styles.mast, { borderBottomColor: t.ink }]} testID="masthead">
      <View style={styles.brand}>
        <View>
          <Image
            source={MARK}
            style={styles.mono}
            accessible={false}
            resizeMode="contain"
            testID="masthead-mark"
          />
          {hat ? <SantaHat place="mark" testID="masthead-hat" /> : null}
        </View>
        <Text
          maxFontSizeMultiplier={MAST_MAX_SCALE.word}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          style={[styles.word, { color: t.ink }]}
          accessible={false}
          testID="masthead-word">
          Daily <Text style={{ color: t.accent }}>Noodle</Text>
        </Text>
      </View>
      <View style={styles.kick} testID="masthead-kicker">
        {kicker ?? (
          <Text
            accessibilityRole="header"
            maxFontSizeMultiplier={MAST_MAX_SCALE.kick}
            style={[styles.kickText, { color: t.faint }]}>
            {title}
          </Text>
        )}
        {subtitle ? (
          <Text
            maxFontSizeMultiplier={MAST_MAX_SCALE.kick}
            style={[styles.kickText, { color: t.faint }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

/** A page on the house canvas, inside the safe area, under the site's masthead. */
export function Screen({
  title,
  subtitle,
  kicker,
  onRefresh,
  refreshing = false,
  scroll = true,
  hat = false,
  children,
  testID,
}: ScreenProps) {
  const t = useTokens();
  // A tap on the page's tab while it shows takes the page back to the top (Alec, 21 Dec 2026).
  const page = useRef<ScrollViewInstance>(null);
  useOnRetap(() => page.current?.scrollTo({ y: 0, animated: true }));
  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: t.canvas }]}
      edges={['top', 'left', 'right']}
      testID={testID}>
      {/* Frozen on every tab (Alec, 8 Nov 2026): the masthead stays put; the page scrolls under it. */}
      <View style={styles.head}>
        <Masthead title={title} subtitle={subtitle} kicker={kicker} hat={hat} />
      </View>
      {scroll ? (
        <ScrollView
          ref={page}
          style={styles.fill}
          contentContainerStyle={styles.content}
          // A tap on a button while the keyboard is up acts at once, rather than only
          // closing the keyboard; on iOS the content moves up clear of the keyboard.
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          testID={testID ? `${testID}-scroll` : undefined}
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                testID={testID ? `${testID}-refresh` : undefined}
                {...refreshColors(t)}
              />
            ) : undefined
          }>
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, styles.fill]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  head: { paddingHorizontal: 16 },
  content: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 72 },
  fill: { flex: 1, paddingBottom: 0 },
  mast: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 11,
    rowGap: 4,
    paddingTop: 14,
    paddingBottom: 10,
    borderBottomWidth: 2,
  },
  // The monogram and wordmark keep together; the wordmark shrinks before it would overflow.
  brand: { flexDirection: 'row', alignItems: 'center', gap: 11, flexShrink: 1, maxWidth: '100%' },
  mono: { width: 30, height: 30, borderRadius: 4 },
  word: { fontFamily: FONT.displayHeavy, fontSize: 21, letterSpacing: -0.42, flexShrink: 1 },
  kick: { marginLeft: 'auto', alignItems: 'flex-end', flexShrink: 0 },
  kickText: {
    fontFamily: FONT.bodySemi,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 0.88,
    textTransform: 'uppercase',
  },
});
