'use client';

import { useCallback, useSyncExternalStore } from 'react';

export type ProgressStatus = 'unseen' | 'known' | 'revise';

export interface QuestionProgressEntry {
  status: ProgressStatus;
  bookmarked: boolean;
  updatedAt: string;
}

export type QuestionProgressMap = Record<string, QuestionProgressEntry>;

const STORAGE_KEY = 'javelin:question-progress:v1';
const EMPTY_MAP: QuestionProgressMap = {};
const DEFAULT_ENTRY: QuestionProgressEntry = {
  status: 'unseen',
  bookmarked: false,
  updatedAt: '',
};

let cachedRaw: string | null = null;
let cachedParsed: QuestionProgressMap = EMPTY_MAP;

function getSnapshot(): QuestionProgressMap {
  if (typeof window === 'undefined') return EMPTY_MAP;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_MAP;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw) as QuestionProgressMap;
    cachedParsed = parsed && typeof parsed === 'object' ? parsed : EMPTY_MAP;
    return cachedParsed;
  } catch {
    return EMPTY_MAP;
  }
}

function getServerSnapshot(): QuestionProgressMap {
  return EMPTY_MAP;
}

function subscribe(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener('javelin-progress-changed', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('javelin-progress-changed', callback);
  };
}

function writeStorage(map: QuestionProgressMap) {
  if (typeof window === 'undefined') return;
  try {
    const raw = JSON.stringify(map);
    cachedRaw = raw;
    cachedParsed = map;
    window.localStorage.setItem(STORAGE_KEY, raw);
    window.dispatchEvent(new CustomEvent('javelin-progress-changed'));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Local-first progress hook backed by localStorage via useSyncExternalStore.
 * Interface is intentionally abstracted so it can swap to a `user_progress` DB table later.
 */
export function useQuestionProgress() {
  const progressMap = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );

  const setStatus = useCallback((questionId: string, status: ProgressStatus) => {
    const current = getSnapshot();
    const prev = current[questionId] ?? DEFAULT_ENTRY;
    writeStorage({
      ...current,
      [questionId]: {
        ...prev,
        status,
        updatedAt: new Date().toISOString(),
      },
    });
  }, []);

  const toggleBookmark = useCallback((questionId: string) => {
    const current = getSnapshot();
    const prev = current[questionId] ?? DEFAULT_ENTRY;
    writeStorage({
      ...current,
      [questionId]: {
        ...prev,
        bookmarked: !prev.bookmarked,
        updatedAt: new Date().toISOString(),
      },
    });
  }, []);

  const getEntry = useCallback(
    (questionId: string): QuestionProgressEntry =>
      progressMap[questionId] ?? DEFAULT_ENTRY,
    [progressMap]
  );

  return {
    hydrated,
    progressMap,
    getEntry,
    setStatus,
    toggleBookmark,
  };
}
