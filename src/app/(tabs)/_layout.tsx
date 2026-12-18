import { NativeTabs } from 'expo-router/native-tabs';
import { useColorScheme } from 'react-native';

import { useFeatures } from '@/shared/features';
import { tabBarProps } from '@/shared/shell';
import { tokensFor } from '@/shared/theme';

/**
 * The noodle-line tab icons (#199, Alec, 27 Nov 2026), drawn by scripts/make-tab-icons.js:
 * one rounded line plus a dot each. Unchosen, the white icon is tinted grey by the tab bar;
 * chosen, it is drawn as is with the accent line and a marigold dot (#206, Option A; 0.6.0,
 * expo-router 58.1's renderingMode), one PNG per colour scheme.
 */
const TAB_ICONS = {
  today: {
    plain: require('../../../assets/images/tabs/today.png') as number,
    light: require('../../../assets/images/tabs/today-on-light.png') as number,
    dark: require('../../../assets/images/tabs/today-on-dark.png') as number,
  },
  leagues: {
    plain: require('../../../assets/images/tabs/leagues.png') as number,
    light: require('../../../assets/images/tabs/leagues-on-light.png') as number,
    dark: require('../../../assets/images/tabs/leagues-on-dark.png') as number,
  },
  archive: {
    plain: require('../../../assets/images/tabs/archive.png') as number,
    light: require('../../../assets/images/tabs/archive-on-light.png') as number,
    dark: require('../../../assets/images/tabs/archive-on-dark.png') as number,
  },
  account: {
    plain: require('../../../assets/images/tabs/account.png') as number,
    light: require('../../../assets/images/tabs/account-on-light.png') as number,
    dark: require('../../../assets/images/tabs/account-on-dark.png') as number,
  },
};

/** Tinted grey when unchosen; the drawn accent-and-marigold icon when chosen. */
const RENDERING = { default: 'template', selected: 'original' } as const;
export function tabIcon(name: keyof typeof TAB_ICONS, scheme: string | null | undefined) {
  const set = TAB_ICONS[name];
  return { default: set.plain, selected: scheme === 'dark' ? set.dark : set.light };
}

export default function TabsLayout() {
  const scheme = useColorScheme();
  const t = tokensFor(scheme);
  // Tab order by use (Alec, 7 Nov 2026): Today, Leagues, Archive, Account; Stats, when on,
  // sits by the Archive.
  // features.json's stats switch (Alec, 6 Nov 2026): off hides the tab, with no app update.
  const features = useFeatures();
  return (
    <NativeTabs {...tabBarProps(t)}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Today</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={tabIcon('today', scheme)} renderingMode={RENDERING} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="leagues">
        <NativeTabs.Trigger.Label>Leagues</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={tabIcon('leagues', scheme)} renderingMode={RENDERING} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="archive">
        <NativeTabs.Trigger.Label>Archive</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={tabIcon('archive', scheme)} renderingMode={RENDERING} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="stats" hidden={!features.stats}>
        <NativeTabs.Trigger.Label>Stats</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="chart.bar" md="bar_chart" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="account">
        <NativeTabs.Trigger.Label>Account</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={tabIcon('account', scheme)} renderingMode={RENDERING} />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
