# ADR-011: Expo SDK 58.1 patch line for the 0.6.0 store build

- Status: accepted, 18 Dec 2026 (Alec: "can we do the play build now", after the 2027
  longevity review in chat the same morning)
- Changes: versions only. No package added or removed.

## Context

Alec wants the app to run through 2027 with as little upkeep as possible. One store build
early on, then a freeze on SDK 58, is cheaper than drifting. The 0.5.0 build (10 Nov 2026) sat
on SDK 58.0 with 27 advisories (1 critical, 4 high) in build tooling, and three changes were
parked until a store build: the marigold tab dot (#206, needs expo-router's `renderingMode`
on Android, 58.0.33+ with react-native-screens 4.30.1+), the splash colour (#291) and the
iPhone universal links key (#221/#213), each of which moves the native fingerprint.

## Decision

- `expo` 58.0.19 → 58.1.4, and every SDK package to the newest version inside the range
  `expo@58.1.4`'s `bundledNativeModules.json` gives (pinned exactly, as `npx expo install`
  can't reach Expo's version API from Claude's cloud workspace): expo-router 58.1.1,
  react-native 0.88.2, react-native-screens 4.31.0, react-native-safe-area-context 5.11.1,
  react-native-worklets 0.13.3, expo-updates 58.0.24, jest-expo 58.0.17 and the other expo-\*
  patch releases. `jest` 30.2.0 → 30.5.2 (dev). Then `npm audit fix` (no `--force`).
- Stay on SDK 58 for 2027 unless Google Play's target-API rule forces a move: SDK 58 targets
  API 36, which keeps the listing available; a store upload after Google's late-August 2027
  deadline will likely need the next target and so a newer SDK.

## Consequences

- Audit after: 0 high or critical in runtime dependencies (20 moderate, all in Expo's CLI
  tooling). The one critical left is `handlebars` under `eslint-plugin-boundaries` 5 (lint
  only); its fix is a major ESLint-plugin upgrade, which Alec put off on 29 Nov 2026.
- The Android fingerprint changes, so production over-the-air updates reach 0.6.0 phones only
  once `store/runtime.json` records 0.6.0's runtime (done after Alec's Play upload).
