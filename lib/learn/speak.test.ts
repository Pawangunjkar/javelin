import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ANIMS } from './anims';
import { SENIOR } from './senior';
import { pickVoice, speak, speakable, speechChunks, voiceGroups, voiceLabel } from './speak';

const captions = [...Object.values(ANIMS), ...Object.values(SENIOR)].flatMap((topic) =>
  Object.values(topic).flatMap((anims) => anims.flatMap((anim) => anim.steps.map((s) => s.say)))
);

describe('speakable', () => {
  it.each([
    ['One pass is enough: O(n). Not O(n²).', 'One pass is enough: O of n. Not O of n squared.'],
    ['7 % 3 = 1, that is 98%.', '7 modulo 3 equals 1, that is 98 percent.'],
    ['dp[x] is 0.', 'd p of x is 0.'],
    ['The order is: FROM → WHERE.', 'The order is: FROM, then WHERE.'],
    ['r = read, w = write.', 'r means read, w means write.'],
    ['dept = NULL', 'dept equals NULL'],
    ['GET /users/5: one user.', 'GET slash users slash 5: one user.'],
    ['For example /usr/bin/java.', 'For example slash user slash bin slash java.'],
    ['"tail -f" and "cd -"', 'tail dash f and cd dash'],
    ['Origin: https://shop.com.', 'Origin: shop.com.'],
    ['COUNT(*) counts the rows.', 'COUNT star counts the rows.'],
    ['…and it works.', 'and it works.'],
  ])('%s', (text, spoken) => expect(speakable(text)).toBe(spoken));

  it('leaves no sign in any caption that a voice would stumble over', () => {
    expect(captions.map(speakable).filter((t) => !t || /[^\p{L}\d .,'?!:;()–-]/u.test(t))).toEqual([]);
  });

  it('keeps every piece short enough for Chrome', () => {
    for (const text of captions) {
      const chunks = speechChunks(text);
      expect(chunks.join(' ')).toBe(speakable(text));
      expect(Math.max(...chunks.map((c) => c.length)), text).toBeLessThan(170);
    }
  });
});

describe('pickVoice', () => {
  const v = (name: string, lang: string, localService = true) => ({ name, lang, localService, default: false, voiceURI: name });

  it('takes a soft natural voice first, and a local one when offline', () => {
    const edge = [
      v('Hemant', 'hi-IN'),
      v('Microsoft David', 'en-US'),
      v('Microsoft Zira', 'en-US'),
      v('Microsoft Ryan Online (Natural)', 'en-GB', false),
      v('Microsoft Neerja Online (Natural)', 'en-IN', false),
    ];
    expect(pickVoice(edge)?.name).toBe('Microsoft Neerja Online (Natural)');
    expect(pickVoice(edge, false)?.name).toBe('Microsoft Zira');
    expect(pickVoice([edge[0]])).toBeUndefined();
  });

  it('takes the soft Google voice in Chrome', () => {
    const chrome = [
      { ...v('Microsoft David', 'en-US'), default: true },
      v('Google US English', 'en-US', false),
      v('Google UK English Male', 'en-GB', false),
      v('Google UK English Female', 'en-GB', false),
    ];
    expect(pickVoice(chrome)?.name).toBe('Google UK English Female');
  });

  it('takes the chosen voice, but not an online one without internet', () => {
    const voices = [v('Neerja Online (Natural)', 'en-IN', false), v('Ryan Online (Natural)', 'en-GB', false), v('Zira', 'en-US')];
    expect(pickVoice(voices, true, 'Ryan Online (Natural)')?.name).toBe('Ryan Online (Natural)');
    expect(pickVoice(voices, false, 'Ryan Online (Natural)')?.name).toBe('Zira');
    expect(pickVoice(voices, true, 'gone')?.name).toBe('Neerja Online (Natural)');
  });

  it('lists good voices by country with short names', () => {
    const voices = [
      v('Microsoft David - English (United States)', 'en-US'),
      v('Microsoft Ava Online (Natural) - English (United States)', 'en-US', false),
      v('Microsoft Prabhat Online (Natural) - English (India)', 'en-IN', false),
      v('Microsoft Neerja Online (Natural) - English (India)', 'en-IN', false),
      v('Microsoft Swara Online (Natural) - Hindi (India)', 'hi-IN', false),
      v('Zarvox', 'en-US'),
    ];
    expect(voiceGroups(voices).map((g) => [g.country, g.voices.map((o) => o.label)])).toEqual([
      ['India', ['Prabhat', 'Neerja']],
      ['United States', ['Ava']],
    ]);
    expect(voiceLabel('Google UK English Male')).toBe('Google UK Male');
    expect(voiceLabel('Google US English')).toBe('Google US');
    // Metallic voices are better than an empty list.
    expect(voiceGroups([voices[0]])[0].voices[0].label).toBe('David');
  });

  it('gives voices with the same name a number', () => {
    const twins = ['a', 'b'].map((id) => ({ ...v('English India', 'en_IN'), voiceURI: id }));
    expect(voiceGroups(twins)[0].voices.map((o) => o.label)).toEqual(['English India', 'English India (2)']);
  });
});

describe('speak', () => {
  class Utterance {
    onstart?: () => void;
    onend?: () => void;
    onerror?: () => void;
    constructor(public text: string) {}
  }
  let queue: Utterance[];
  const callbacks = () => ({ onChunk: vi.fn(), onSpoken: vi.fn(), onDone: vi.fn(), onStolen: vi.fn() });

  beforeEach(() => {
    vi.useFakeTimers();
    queue = [];
    const speechSynthesis = {
      speaking: false,
      pending: false,
      getVoices: () => [],
      resume: () => {},
      cancel: () => queue.at(-1)?.onerror?.(),
      speak: (u: Utterance) => queue.push(u),
    };
    vi.stubGlobal('window', { speechSynthesis });
    vi.stubGlobal('navigator', { language: 'en-US', onLine: true });
    vi.stubGlobal('SpeechSynthesisUtterance', Utterance);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('says the pieces one after another, from the given one', () => {
    const cb = callbacks();
    speak({ chunks: ['a', 'b', 'c'], from: 1, rate: 1, ...cb });
    for (let i = 0; i < 2; i += 1) {
      queue[i].onstart!();
      queue[i].onend!();
    }
    expect(queue.map((u) => u.text)).toEqual(['b', 'c']);
    expect(cb.onChunk.mock.calls).toEqual([[1], [2]]);
    expect(cb.onDone.mock.calls).toEqual([[true]]);
  });

  it('gives up when no voice starts, and goes on when the end is never reported', () => {
    const silent = callbacks();
    speak({ chunks: ['a'], from: 0, rate: 1, ...silent });
    vi.advanceTimersByTime(4000);
    expect(silent.onDone.mock.calls).toEqual([[false]]);

    const endless = callbacks();
    speak({ chunks: ['a'], from: 0, rate: 1, ...endless });
    queue.at(-1)!.onstart!();
    vi.advanceTimersByTime(6000);
    expect(endless.onDone.mock.calls).toEqual([[true]]);
  });

  it('is quiet after stop, and tells the other animation when it takes over', () => {
    const first = callbacks();
    const second = callbacks();
    speak({ chunks: ['a'], from: 0, rate: 1, ...first });
    const stop = speak({ chunks: ['b'], from: 0, rate: 1, ...second });
    expect(first.onStolen).toHaveBeenCalledOnce();
    stop();
    vi.advanceTimersByTime(60_000);
    expect(first.onDone).not.toHaveBeenCalled();
    expect(second.onDone).not.toHaveBeenCalled();
  });
});
