import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { appStorage, type CachedStorage } from '@/shared/storage';
import { FONT } from '@/shared/theme';
import { TAP } from '@/shared/ui';

import { useYear, useYearBanner } from './useYear';

const MARK = require('../../../assets/images/masthead-mark.png') as number;
const INK = '#15171C';

/**
 * The Leagues banner (13 Dec 2026, Alec): "Your 2026 in Noodle", marigold in both schemes,
 * from 1 Dec to 31 Jan for players with 10 or more results in the year. Its X hides it on
 * this phone for that year; Account keeps a row for the whole window.
 */
export function YearBanner({
  onOpen,
  store = appStorage,
  today,
}: {
  onOpen: () => void;
  store?: CachedStorage;
  today?: string;
}) {
  const y = useYear(store, today);
  const banner = useYearBanner(y?.year, store);
  if (!y || banner.hidden) return null;
  const title = `Your ${y.year} in Noodle`;
  return (
    <View style={styles.box} testID="year-banner">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityHint="Opens your year, card by card"
        onPress={onOpen}
        style={({ pressed }) => [styles.go, pressed ? styles.pressed : null]}
        testID="year-banner-open">
        <Image source={MARK} style={styles.mark} accessible={false} resizeMode="contain" />
        <View style={styles.text}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.sub}>Tap to see your year</Text>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Hide ${title}`}
        onPress={banner.hide}
        hitSlop={4}
        style={({ pressed }) => [styles.x, pressed ? styles.pressed : null]}
        testID="year-banner-hide">
        <View style={[styles.bar, { transform: [{ rotate: '45deg' }] }]} />
        <View style={[styles.bar, { transform: [{ rotate: '-45deg' }] }]} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderRadius: 16,
    backgroundColor: '#FFD54A',
    overflow: 'hidden',
    marginBottom: 14,
  },
  go: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 72,
    paddingVertical: 12,
    paddingLeft: 14,
  },
  pressed: { opacity: 0.7 },
  mark: { width: 46, height: 46, borderRadius: 12 },
  text: { flex: 1, gap: 2 },
  title: { fontFamily: FONT.displayHeavy, fontSize: 17, color: INK },
  sub: { fontFamily: FONT.sansMedium, fontSize: 13, color: INK },
  x: { width: TAP, minHeight: TAP, alignItems: 'center', justifyContent: 'center' },
  bar: { position: 'absolute', width: 18, height: 2.2, borderRadius: 2, backgroundColor: INK },
});
