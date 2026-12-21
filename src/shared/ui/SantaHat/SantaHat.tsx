import { Image, StyleSheet, useColorScheme, type ImageStyle, type StyleProp } from 'react-native';

/**
 * Christmas Day hats (21 Dec 2026, Alec's pick of mock B, as the site's SITE.md › Christmas Day
 * hats): on 25 December, London time, the Today masthead's noodle mark and every daily puzzle
 * card's tile wear a Santa hat. The picture is the site's assets/santa-hat.svg drawn to PNG
 * (bobble at the back; the white fur edged grey in light mode). Decoration only.
 */
const HAT = {
  light: require('../../../../assets/images/santa-hat-light.png') as number,
  dark: require('../../../../assets/images/santa-hat-dark.png') as number,
};

/** True on Christmas Day for a London day `YYYY-MM-DD` (see useLondonDay). */
export function isChristmas(day: string): boolean {
  return day.slice(5) === '12-25';
}

/** Where each hat sits, as on the site: over the 30 pt mark and over the 96 pt tile's corner. */
export const HAT_PLACES = {
  mark: { width: 34, height: 31, left: 3, top: -21, rotate: '-12deg' },
  tile: { width: 44, height: 40, left: 3, top: -22, rotate: '-14deg' },
} as const;

export function SantaHat({
  place,
  style,
  testID,
}: {
  place: keyof typeof HAT_PLACES;
  style?: StyleProp<ImageStyle>;
  testID?: string;
}) {
  const scheme = useColorScheme();
  const p = HAT_PLACES[place];
  return (
    <Image
      source={scheme === 'dark' ? HAT.dark : HAT.light}
      accessible={false}
      pointerEvents="none"
      resizeMode="contain"
      testID={testID}
      style={[
        styles.hat,
        {
          width: p.width,
          height: p.height,
          left: p.left,
          top: p.top,
          transform: [{ rotate: p.rotate }],
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  hat: { position: 'absolute', zIndex: 2 },
});
