'use client';

import { useCallback, useSyncExternalStore } from 'react';

const KEY = 'javelin:learn-done:v1';
const EVENT = 'javelin-learn-changed';
const EMPTY: readonly string[] = [];

let cachedRaw: string | null = null;
let cachedValue: readonly string[] = EMPTY;

function read(): readonly string[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw === cachedRaw) return cachedValue;
    const parsed: unknown = raw ? JSON.parse(raw) : EMPTY;
    cachedRaw = raw;
    cachedValue = Array.isArray(parsed) ? parsed.filter((v) => typeof v === 'string') : EMPTY;
    return cachedValue;
  } catch {
    return EMPTY;
  }
}

function subscribe(cb: () => void) {
  window.addEventListener('storage', cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener('storage', cb);
    window.removeEventListener(EVENT, cb);
  };
}

/** Lessons marked as learned, kept in this browser. Keys look like "sql/where". */
export function useLearnProgress() {
  const done = useSyncExternalStore(subscribe, read, () => EMPTY);
  const toggle = useCallback((key: string) => {
    const now = read();
    const next = now.includes(key) ? now.filter((k) => k !== key) : [...now, key];
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // storage full or blocked: progress is not saved
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return { done, toggle };
}
