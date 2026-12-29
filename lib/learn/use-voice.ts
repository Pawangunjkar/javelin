'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { canSpeak } from './speak';

const KEY = 'javelin:learn-voice';
const EVENT = 'javelin-learn-voice';

/** Keeps the choice for this visit if the browser blocks storage. */
let memory: 'on' | 'off' = 'on';

function subscribe(cb: () => void) {
  window.addEventListener('storage', cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener('storage', cb);
    window.removeEventListener(EVENT, cb);
  };
}

function read(): boolean {
  try {
    return (window.localStorage.getItem(KEY) ?? memory) !== 'off';
  } catch {
    return memory !== 'off';
  }
}

const never = () => () => {};

/** Voice on or off, the same for all lessons and remembered in this browser. */
export function useVoice() {
  const available = useSyncExternalStore(never, canSpeak, () => true);
  const wanted = useSyncExternalStore(subscribe, read, () => true);

  useEffect(() => {
    if (!canSpeak()) return;
    // The voice list loads in the background: ask early, so it is ready on Play.
    window.speechSynthesis.getVoices();
    // Without this, some browsers keep talking after a reload.
    const hush = () => window.speechSynthesis.cancel();
    window.addEventListener('pagehide', hush);
    return () => window.removeEventListener('pagehide', hush);
  }, []);

  const toggle = useCallback(() => {
    memory = read() ? 'off' : 'on';
    try {
      window.localStorage.setItem(KEY, memory);
    } catch {
      // storage blocked: the choice lasts until the page is closed
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return { available, voice: available && wanted, toggle };
}
