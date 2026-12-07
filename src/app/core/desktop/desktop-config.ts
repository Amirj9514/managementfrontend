import { environment } from '../../../environments/environment';

/** API exposed by electron/preload.js (only present inside the Windows desktop app). */
interface DesktopBridge {
  getApiUrl(): Promise<string>;
  setApiUrl(url: string): Promise<string>;
}

declare global {
  interface Window {
    desktop?: DesktopBridge;
  }
}

/** True inside the Electron window, false in a normal browser (`ng serve`, nginx). */
export const isDesktop = (): boolean => typeof window !== 'undefined' && !!window.desktop;

/** Desktop only: replace the build-time `apiUrl` with the one saved by the Electron shell. */
export async function loadDesktopConfig(): Promise<void> {
  if (!window.desktop) return;
  try {
    environment.apiUrl = await window.desktop.getApiUrl();
  } catch (e) {
    console.error('Could not read desktop config, using default API URL', e);
  }
}

/** Validates + persists a new backend URL, then applies it immediately. */
export async function saveApiUrl(url: string): Promise<string> {
  if (!window.desktop) {
    environment.apiUrl = url.trim().replace(/\/+$/, '');
    return environment.apiUrl;
  }
  const saved = await window.desktop.setApiUrl(url);
  environment.apiUrl = saved;
  return saved;
}
