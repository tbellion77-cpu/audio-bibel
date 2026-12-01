import { Platform } from 'react-native';

/** Web: Home-Bildschirm-Installation (iPhone/Android) und Offline-Cache aktivieren. */
export function setupPwa() {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const base = (process.env.EXPO_PUBLIC_BASE_URL ?? '').replace(/\/$/, '');
  const add = (tag: string, attrs: Record<string, string>) => {
    const el = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    document.head.appendChild(el);
  };
  add('link', { rel: 'manifest', href: `${base}/manifest.json` });
  add('link', { rel: 'apple-touch-icon', href: `${base}/apple-touch-icon.png` });
  add('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' });
  add('meta', { name: 'mobile-web-app-capable', content: 'yes' });
  add('meta', { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' });
  add('meta', { name: 'apple-mobile-web-app-title', content: 'Audio-Bibel' });
  if ('serviceWorker' in navigator && !__DEV__) navigator.serviceWorker.register(`${base}/sw.js`).catch(() => {});
}
