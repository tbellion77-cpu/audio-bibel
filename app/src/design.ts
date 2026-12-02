import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { Easing } from 'react-native-reanimated';

/** Lumen-Glass-Designsystem: alle Maße und Bewegungen an einer Stelle. */

/** 4er-Raster für Abstände. */
export const SPACE = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 } as const;

/** Radien: Kapseln sind rund, Flächen bleiben zurückhaltend. */
export const RADIUS = { chip: 12, card: 16, sheet: 36, pill: 999 } as const;

/** Mindestgröße für Touch-Ziele (Android 48 dp, Apple 44 pt). */
export const TOUCH = 44;

/** Schriftskala (px). Kleinste Größe 11 – darunter wird es auf dem S25 unleserlich. */
export const TYPE = { micro: 11, caption: 12, label: 13, body: 15, lead: 19, title: 24, display: 38 } as const;

/**
 * Bewegung: kurze, entschiedene Ease-out-Kurven für Rückmeldung,
 * Federn ohne Nachschwingen für alles, was der Finger direkt bewegt.
 */
export const MOTION = {
  fast: 160,
  base: 240,
  slow: 420,
  easeOut: Easing.bezier(0.23, 1, 0.32, 1),
  easeInOut: Easing.bezier(0.77, 0, 0.175, 1),
  spring: { damping: 22, stiffness: 260, mass: 0.9 },
  softSpring: { damping: 18, stiffness: 160, mass: 1 },
  pressScale: 0.96,
} as const;

/** Haptik mit Bedeutung: tippen, starten/stoppen, bestätigen. */
export const haptic = {
  tap: () => { if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {}); },
  action: () => { if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); },
  success: () => { if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); },
  soft: () => { if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(() => {}); },
};
