import { useSyncExternalStore } from 'react';

/**
 * Per-series download progress, from the background series download in the cornerstone
 * extension (utils/seriesDownloadOrder.ts, PROGRESS_EVENT). Kept at module level so a tile
 * that mounts later (strip collapsed and reopened) still shows where its series is.
 */
export const PROGRESS_EVENT = 'axialscope:series-download-progress';

export type SeriesProgress = { done: number; total: number };

const progress = new Map<string, SeriesProgress>();
const listeners = new Set<() => void>();

export function applyProgress(detail: Record<string, SeriesProgress>): void {
  Object.entries(detail ?? {}).forEach(([uid, value]) => progress.set(uid, value));
  listeners.forEach(listener => listener());
}

if (typeof window !== 'undefined') {
  window.addEventListener(PROGRESS_EVENT, (event: Event) =>
    applyProgress((event as CustomEvent).detail)
  );
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** 0..1 share of the series downloaded, or undefined while unknown. */
export function seriesFraction(uid: string): number | undefined {
  const value = progress.get(uid);
  return value?.total ? Math.min(1, value.done / value.total) : undefined;
}

export function useSeriesFraction(uid: string): number | undefined {
  return useSyncExternalStore(subscribe, () => seriesFraction(uid));
}
