import { lazy, type ComponentType } from 'react';

const RELOAD_KEY = 'cinevault_chunk_reload_at';
const RELOAD_COOLDOWN_MS = 15_000;

export const isChunkLoadError = (error: unknown): boolean => {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : '';
  return (
    message.includes('Failed to fetch dynamically imported module') ||
    message.includes('Importing a module script failed') ||
    message.includes('error loading dynamically imported module') ||
    /Loading chunk [\w-]+ failed/i.test(message) ||
    /Loading CSS chunk [\w-]+ failed/i.test(message)
  );
};

export const tryRecoverFromChunkError = (error: unknown): boolean => {
  if (typeof window === 'undefined' || !isChunkLoadError(error)) return false;

  try {
    const lastReload = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
    if (Date.now() - lastReload > RELOAD_COOLDOWN_MS) {
      sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
      window.location.reload();
      return true;
    }
  } catch {
    // sessionStorage unavailable; fall through to ErrorBoundary UI
  }
  return false;
};

export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    try {
      const mod = await importer();
      try {
        sessionStorage.removeItem(RELOAD_KEY);
      } catch {
        // ignore
      }
      return mod;
    } catch (error) {
      if (tryRecoverFromChunkError(error)) {
        // Keep suspense pending while the browser reloads fresh assets
        return new Promise<{ default: T }>(() => {});
      }
      throw error;
    }
  });
}
