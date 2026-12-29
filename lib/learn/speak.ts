/**
 * Reads the animation captions aloud with the voice that is built into the
 * browser or phone (Web Speech API). No server, no key, no cost.
 */

/* ------------------------------------------------------------------ */
/* Text: symbols → words                                               */
/* ------------------------------------------------------------------ */

const RULES: Array<[RegExp, string]> = [
  [/https?:\/\//g, ''],
  [/\bMbit\/s\b/g, 'megabits per second'],
  [/\bMbit\b/g, 'megabits'],
  [/\bnginx\b/gi, 'engine x'],
  [/\buniq\b/g, 'unique'],
  [/\/etc\b/g, '/E T C'],
  [/\/usr\b/g, '/user'],
  [/\bHTTP\/(?=\d)/g, 'HTTP '],
  [/\byes\/no\b/g, 'yes or no'],
  [/\b([1-5])xx →/g, '$1 x x means'],
  [/\b([1-5])xx\b/g, '$1 x x'],
  // a sign in quotes is its name
  [/"!"/g, ' an exclamation mark '],
  [/"="/g, ' equals sign '],
  [/">=/g, '"greater or equal '],
  // brackets
  [/\[\[ ?\]\]/g, ' double square brackets '],
  [/"\["/g, ' an open square bracket '],
  [/"\]"/g, ' a closing square bracket '],
  [/"\{"/g, ' an open curly bracket '],
  [/"\}"/g, ' a closing curly bracket '],
  [/\[ \]/g, ' a pair of square brackets '],
  [/\{ \}/g, ' a pair of curly brackets '],
  [/\{\}/g, ' curly brackets '],
  [/\(\*\)/g, ' star'],
  [/\$\(…\)/g, ' dollar with round brackets '],
  [/\bO\(([^()]*)\)/g, 'O of $1'],
  [/\bdp\[/g, 'd p['],
  [/(\w)\[(\w+)\]/g, '$1 of $2'],
  [/\(\)/g, ''],
  [/[[\]{}]/g, ' '],
  // arrows, comparisons, redirection
  [/\s*→\s*/g, ', then '],
  [/2>&1/g, ' 2, greater than, and 1 '],
  [/>=/g, ' is at least '],
  [/<=/g, ' is at most '],
  [/>>/g, ' double greater than '],
  [/>/g, ' greater than '],
  [/</g, ' less than '],
  // arithmetic
  [/²/g, ' squared'],
  [/³/g, ' cubed'],
  [/∅/g, 'the empty set'],
  [/×/g, ' times '],
  [/−/g, ' minus '],
  [/\+/g, ' plus '],
  [/(\d)%/g, '$1 percent'],
  [/%/g, ' modulo '],
  [/\s\/\s(?=\d)/g, ' divided by '],
  [/\b(\d+)\s?[-–]\s?(\d+)\b/g, '$1 to $2'],
  // "r = read" explains a word, "x = 5" is a value
  [/ = (?!NULL\b|IT\b|d p\b)(?=(?:I|[A-Za-z]{2,})(?:[ ,.;:)]|$))/g, ' means '],
  // paths, web addresses, shell
  [/ -(?=["\s]|$)/g, ' dash'],
  [/~\/\./g, ' tilde slash dot '],
  [/(^|[\s"])\.\//g, '$1 dot slash '],
  [/(?<![/\w])([a-z]{2,}|TCP|ON|TLS)\/([a-z]{2,}|IP|OFF|SSL)\b(?!\/)/g, '$1 $2'],
  [/\?(?=\w+=)|(?<=\s)\?(?=\s)/g, ' question mark '],
  [/=/g, ' equals '],
  [/&/g, ' and '],
  [/\//g, ' slash '],
  [/\*/g, ' star '],
  [/\|/g, ' vertical bar '],
  [/~(?=\d)/g, 'about '],
  [/~/g, ' tilde '],
  [/@/g, ' at '],
  [/\$/g, ' dollar '],
  [/(^|[\s(])--?(?=[A-Za-z])/g, '$1dash '],
  [/_/g, ' '],
  // punctuation that voices read out or stumble over
  [/…/g, ', '],
  [/["“”`]/g, ''],
  [/\s+/g, ' '],
  [/ ([,.!?:;)])(?=\s|$)/g, '$1'],
  [/([,:;])[,:;]+/g, '$1'],
  [/,(?=[.!?])/g, ''],
  [/^[\s,:;]+/, ''],
];

/** "O(n²) → fast" becomes "O of n squared, then fast". */
export function speakable(text: string): string {
  return RULES.reduce((out, [from, to]) => out.replace(from, to), text).trim();
}

const MAX_CHUNK = 140;

/**
 * Whole sentences, joined to pieces of at most ~140 letters. Chrome cuts off
 * its online voices after 15 seconds, so one piece must stay shorter.
 */
export function speechChunks(text: string): string[] {
  const chunks: string[] = [];
  for (const sentence of speakable(text).split(/(?<=[.!?])\s+/)) {
    const last = chunks.length - 1;
    if (last >= 0 && chunks[last].length + sentence.length < MAX_CHUNK) chunks[last] += ` ${sentence}`;
    else chunks.push(sentence);
  }
  return chunks.filter(Boolean);
}

/* ------------------------------------------------------------------ */
/* Voice                                                               */
/* ------------------------------------------------------------------ */

type VoiceInfo = Pick<SpeechSynthesisVoice, 'name' | 'lang' | 'default' | 'localService' | 'voiceURI'>;

/** Soft voices, the same choice as in the owner's portfolio chat. */
const SOFT = /neerja|prabhat|aria|jenny|ava|emma|sonia|libby|samantha|female/i;
/** Old, metallic voices: only if there is nothing else. */
const ROBOTIC = /desktop|espeak|david|mark|ravi|heera/i;
/** Joke and robot voices that come with a Mac or iPhone. */
const NOVELTY =
  /^(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;
const NATURAL = /natural|neural/i;

/** All English voices on this device, the most natural first. */
function rankVoices<T extends VoiceInfo>(voices: T[], online: boolean): T[] {
  const score = (v: T) => {
    let n = /^en[-_]in/i.test(v.lang) ? 45 : 25;
    if (NATURAL.test(v.name)) n += 140;
    else if (/google/i.test(v.name) && !v.localService) n += 110;
    else if (/enhanced|premium|siri/i.test(v.name)) n += 95;
    else if (!v.localService) n += 65;
    if (SOFT.test(v.name)) n += 30;
    if (ROBOTIC.test(v.name)) n -= 85;
    if (v.default) n += 4;
    if (!online && !v.localService) n -= 500;
    return n;
  };
  return voices.filter((v) => /^en\b/i.test(v.lang.replace('_', '-'))).sort((a, b) => score(b) - score(a));
}

/** The voice the user chose, or else the most natural one. */
export function pickVoice<T extends VoiceInfo>(voices: T[], online = true, wanted = ''): T | undefined {
  const ranked = rankVoices(voices, online);
  // Without internet an online voice stays silent, so another one speaks.
  return ranked.find((v) => v.voiceURI === wanted && (online || v.localService)) ?? ranked[0];
}

export interface VoiceGroup {
  country: string;
  voices: Array<{ id: string; label: string }>;
}

function countryOf(lang: string): string {
  const code = /[-_]([a-z]{2})\b/i.exec(lang)?.[1];
  if (!code) return 'English';
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(code.toUpperCase()) ?? 'English';
  } catch {
    return 'English';
  }
}

/** "Microsoft Neerja Online (Natural) - English (India)" becomes "Neerja", "Google UK English Male" becomes "Google UK Male". */
export function voiceLabel(name: string): string {
  return name
    .replace(/^Microsoft\s+|\s+-\s+English.*$|\s+Online\b|\s*\(Natural\)/g, '')
    .replace(/^(Google .+?) English\b/, '$1')
    .trim();
}

/** The voices to choose from, by country. Metallic ones only if there is nothing else. */
export function voiceGroups(voices: VoiceInfo[]): VoiceGroup[] {
  const ranked = rankVoices(voices, true);
  const good = ranked.filter((v) => NATURAL.test(v.name) || !(ROBOTIC.test(v.name) || NOVELTY.test(v.name)));
  const groups: VoiceGroup[] = [];
  const ids = new Set<string>();
  for (const v of good.length ? good : ranked) {
    if (ids.has(v.voiceURI)) continue;
    ids.add(v.voiceURI);
    const country = countryOf(v.lang);
    let group = groups.find((g) => g.country === country);
    if (!group) groups.push((group = { country, voices: [] }));
    const label = voiceLabel(v.name);
    const same = group.voices.filter((o) => o.label === label || o.label.startsWith(`${label} (`)).length;
    group.voices.push({ id: v.voiceURI, label: same ? `${label} (${same + 1})` : label });
  }
  return groups;
}

export function canSpeak(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

/** How long to wait for a voice before the animation goes on without it. */
const START_LIMIT_MS = 4000;

/** Milliseconds per letter at normal speed; learned from the voice on this device. */
let pace = 78;
export const voicePace = () => pace;

interface SpeakOptions {
  chunks: string[];
  from: number;
  rate: number;
  /** voiceURI of the chosen voice; empty for the best one. */
  voiceId?: string;
  /** A piece starts; used to go on from here after a pause. */
  onChunk: (index: number) => void;
  /** Part 0–1 of the whole text that was spoken so far. */
  onSpoken: (part: number) => void;
  /** Everything was said (true), or this device could not speak (false). */
  onDone: (ok: boolean) => void;
  /** Another animation on the page took over the voice. */
  onStolen: () => void;
}

interface Talk {
  stop: () => void;
  onStolen: () => void;
}

let current: Talk | null = null;

/** Starts to speak and returns a function that stops it. */
export function speak({ chunks, from, rate, voiceId, onChunk, onSpoken, onDone, onStolen }: SpeakOptions): () => void {
  const synth = window.speechSynthesis;
  if (current) {
    const other = current;
    other.stop();
    other.onStolen();
  }

  const voice = pickVoice(synth.getVoices(), navigator.onLine, voiceId);
  const letters = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  let over = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  // Chrome can lose the "end" event if nobody holds the utterance.
  let utterance: SpeechSynthesisUtterance | null = null;

  const finish = () => {
    over = true;
    clearTimeout(timer);
    if (current === talk) current = null;
  };
  const talk: Talk = {
    onStolen,
    stop: () => {
      if (over) return;
      finish();
      synth.cancel();
    },
  };
  const fail = () => {
    if (over) return;
    talk.stop();
    onDone(false);
  };

  const say = (index: number) => {
    if (index >= chunks.length) {
      finish();
      onDone(true);
      return;
    }
    const before = chunks.slice(0, index).reduce((sum, chunk) => sum + chunk.length, 0);
    const size = chunks[index].length;
    let started = 0;
    let ended = false;
    const next = () => {
      if (over || ended) return;
      ended = true;
      clearTimeout(timer);
      const measured = ((performance.now() - started) * rate) / size;
      if (started && size > 30 && measured > 35 && measured < 160) pace = (pace + measured) / 2;
      say(index + 1);
    };
    const u = new SpeechSynthesisUtterance(chunks[index]);
    utterance = u;
    u.lang = voice?.lang ?? 'en-US';
    if (voice) u.voice = voice;
    // A little slower and higher sounds softer.
    u.rate = rate * 0.96;
    u.pitch = 1.02;
    u.onstart = () => {
      if (over || ended) return;
      clearTimeout(timer);
      started = performance.now();
      onSpoken(before / letters);
      // Some phones never report the end. Go on after a generous time.
      timer = setTimeout(next, 5000 + (chunks[index].length * 130) / rate);
    };
    // Not every voice reports its words. Then the pace is the guide.
    u.onboundary = (e) => {
      if (!over && !ended) onSpoken((before + e.charIndex) / letters);
    };
    u.onend = next;
    u.onerror = () => {
      if (!ended && utterance === u) fail();
    };
    onChunk(index);
    timer = setTimeout(fail, START_LIMIT_MS);
    synth.speak(u);
  };

  current = talk;
  if (synth.speaking || synth.pending) synth.cancel();
  synth.resume();
  say(from);
  return talk.stop;
}
