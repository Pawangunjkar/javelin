'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { canSpeak, pickVoice, voiceGroups, voiceLabel, type VoiceGroup } from './speak';

const KEY = 'javelin:learn-voice';
const CHOICE_KEY = 'javelin:learn-voice-name';
const EVENT = 'javelin-learn-voice';

/** Keeps the choice for this visit if the browser blocks storage. */
let memory: 'on' | 'off' = 'on';
let choiceMemory = '';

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

function readChoice(): string {
  try {
    return window.localStorage.getItem(CHOICE_KEY) ?? choiceMemory;
  } catch {
    return choiceMemory;
  }
}

interface VoiceList {
  /** Name of the voice that speaks if nothing is chosen. */
  best: string;
  groups: VoiceGroup[];
}

const NO_VOICES: VoiceList = { best: '', groups: [] };
/** Shared by all animations on the page. */
let list = NO_VOICES;

function readList(): VoiceList {
  if (list === NO_VOICES && canSpeak()) {
    const voices = window.speechSynthesis.getVoices();
    const best = pickVoice(voices);
    if (best) list = { best: voiceLabel(best.name), groups: voiceGroups(voices) };
  }
  return list;
}

function subscribeList(cb: () => void) {
  if (!canSpeak()) return () => {};
  const synth = window.speechSynthesis;
  const changed = () => {
    list = NO_VOICES;
    cb();
  };
  // Old Safari has no such event; there the list is ready at once.
  synth.addEventListener?.('voiceschanged', changed);
  return () => synth.removeEventListener?.('voiceschanged', changed);
}

const never = () => () => {};

/** Voice on or off and which one, the same for all lessons and remembered in this browser. */
export function useVoice() {
  const available = useSyncExternalStore(never, canSpeak, () => true);
  const wanted = useSyncExternalStore(subscribe, read, () => true);
  const { best, groups } = useSyncExternalStore(subscribeList, readList, () => NO_VOICES);
  const stored = useSyncExternalStore(subscribe, readChoice, () => '');
  // A voice that is gone from this device counts as "best voice".
  const choice = groups.some((g) => g.voices.some((v) => v.id === stored)) ? stored : '';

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

  const choose = useCallback((id: string) => {
    choiceMemory = id;
    try {
      window.localStorage.setItem(CHOICE_KEY, id);
    } catch {
      // storage blocked: the choice lasts until the page is closed
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return { available, voice: available && wanted, toggle, best, groups, choice, choose };
}
