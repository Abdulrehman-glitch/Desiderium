import { invoke, isTauri } from '@tauri-apps/api/core';

import type { PoemRecord } from './poems';

export interface PoetrySourceBridge {
  isTauri(): boolean;
  invoke<T>(command: string, args: Record<string, string>): Promise<T>;
  openWindow(url: string): void;
}

export type PoetrySourceOpener = (poem: PoemRecord) => Promise<void>;

export function createPoetrySourceOpener(bridge: PoetrySourceBridge): PoetrySourceOpener {
  return async (poem) => {
    if (bridge.isTauri()) {
      await bridge.invoke<null>('open_poetry_source', { poemId: poem.id });
      return;
    }

    bridge.openWindow(poem.source.url);
  };
}

export const desktopPoetrySourceOpener = createPoetrySourceOpener({
  isTauri,
  invoke,
  openWindow(url) {
    window.open(url, '_blank', 'noopener,noreferrer');
  },
});
