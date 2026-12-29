import { beatStarts, motionMs, spokenStepMs, stepMs, TAIL_MS, type Anim } from './stage';
import { voicePace } from './speak';

/**
 * The clockwork of the animation player, without any React.
 *
 * Two clocks run in a step: `clock` is the time since it started, and `play`
 * is the movement. The movement waits at the start of each beat until the
 * voice (or the reader) has come far enough in the text, so picture and
 * words stay together.
 */

export const SPEEDS = [0.5, 1, 1.5, 2];
/** A voice at half or double speed is hard to follow, so it changes less. */
export const VOICE_RATE: Record<number, number> = { 0.5: 0.8, 1: 1, 1.5: 1.25, 2: 1.5 };
/** Reading without voice, ms per letter. */
const READ_PACE = 48;
/** After the last thing in a story picture, before the next picture. */
const STORY_TAIL_MS = 1100;

export interface PlayerState {
  step: number;
  /** ms since the step started. */
  clock: number;
  /** ms of movement that were shown. */
  play: number;
  auto: boolean;
  speed: number;
  /** Counts every start of a step, so the voice knows when to begin again. */
  run: number;
  /** The voice may talk: after Play or a step button, not after loading or Pause. */
  talk: boolean;
  /** Has the caption of this run been read aloud? */
  heard: 'no' | 'yes' | 'failed';
  /** Last known place of the voice in the text (0–1), and when that was. */
  said: { part: number; clock: number } | null;
  /** Story: at which clock each mark of the text was reached. */
  hits: Array<number | null>;
}

export const startState: PlayerState = {
  step: 0,
  clock: 0,
  play: 0,
  auto: false,
  speed: 1,
  run: 0,
  talk: false,
  heard: 'no',
  said: null,
  hits: [],
};

export type PlayerAction =
  | { type: 'tick'; dt: number; voice: boolean }
  | { type: 'spoken'; run: number; part: number }
  | { type: 'heard'; run: number; ok: boolean }
  | { type: 'stop' }
  | { type: 'go'; step: number }
  | { type: 'toggle' }
  | { type: 'speed' };

const listening = (s: PlayerState, voice: boolean) => voice && s.talk && s.heard !== 'failed';

/** How much of the text is spoken or read by now, 0–1. */
export function textPart(s: PlayerState, letters: number, voice: boolean): number {
  if (!listening(s, voice)) return Math.min(1, s.clock / (letters * READ_PACE));
  if (s.heard === 'yes') return 1;
  if (!s.said) return 0;
  const ms = (letters * voicePace() * s.speed) / VOICE_RATE[s.speed];
  return Math.min(1, s.said.part + (s.clock - s.said.clock) / ms);
}

function storyDone(s: PlayerState, marks: number[]): boolean {
  const last = marks.length ? s.hits[marks.length - 1] : 0;
  return last !== null && last !== undefined && s.clock >= last + STORY_TAIL_MS;
}

/** Must the picture be drawn again and again right now? */
export function isMoving(anim: Anim, s: PlayerState, voice: boolean): boolean {
  if (s.auto) return true;
  if (!s.talk && s.run > 0) return false; // paused
  const step = anim.steps[s.step];
  if (anim.kind !== 'story') return s.play < motionMs(step) + TAIL_MS;
  return !storyDone(s, step.marks ?? []) || (listening(s, voice) && s.heard === 'no');
}

export function makeReducer(anim: Anim, still: boolean) {
  const { steps } = anim;
  const isStory = anim.kind === 'story';
  const motion = steps.map((step) => motionMs(step) + TAIL_MS);
  const starts = steps.map(beatStarts);

  const start = (state: PlayerState, step: number, auto: boolean): PlayerState => ({
    ...state,
    step,
    clock: 0,
    // Without movement: show the finished picture at once.
    play: still ? motion[step] : 0,
    hits: (steps[step].marks ?? []).map(() => (still ? -5000 : null)),
    auto,
    run: state.run + 1,
    talk: true,
    heard: 'no',
    said: null,
  });

  /** Moves the picture on, but not past a beat that the text has not reached. */
  const move = (s: PlayerState, dt: number, part: number): number => {
    const end = Math.min(motion[s.step], s.play + dt);
    const beats = starts[s.step];
    for (let i = 1; i < beats.length; i += 1) {
      if (s.play <= beats[i] && end > beats[i] && part < (i / beats.length) * 0.85) return beats[i];
    }
    return end;
  };

  return (state: PlayerState, action: PlayerAction): PlayerState => {
    const step = steps[state.step];
    switch (action.type) {
      case 'tick': {
        const dt = action.dt * state.speed;
        const next = { ...state, clock: state.clock + dt };
        const part = textPart(next, step.say.length, action.voice);
        next.play = move(state, dt, part);
        if (step.marks) {
          next.hits = step.marks.map((mark, i) => state.hits[i] ?? (still ? -5000 : part >= mark ? next.clock : null));
        }
        if (!state.auto) return next;
        const spoken = listening(state, action.voice);
        const moved = isStory ? storyDone(next, step.marks ?? []) : next.play >= motion[state.step];
        const read = spoken
          ? state.heard === 'yes' && next.clock >= (isStory ? 0 : spokenStepMs(step))
          : next.clock >= (isStory ? step.say.length * READ_PACE + 1300 : stepMs(step));
        if (!moved || !read) return next;
        if (state.step === steps.length - 1) return { ...next, auto: false };
        return start(next, state.step + 1, true);
      }
      case 'spoken':
        return action.run === state.run ? { ...state, said: { part: action.part, clock: state.clock } } : state;
      case 'heard':
        return action.run === state.run ? { ...state, heard: action.ok ? 'yes' : 'failed' } : state;
      case 'stop':
        return state.auto || state.talk ? { ...state, auto: false, talk: false } : state;
      case 'go':
        return start(state, Math.max(0, Math.min(steps.length - 1, action.step)), false);
      case 'toggle': {
        if (state.auto) return { ...state, auto: false, talk: false };
        // The first Play begins the picture again, together with the voice.
        if (state.run === 0) return start(state, 0, true);
        const ended =
          state.step === steps.length - 1 &&
          (isStory ? storyDone(state, step.marks ?? []) : state.play >= motion[state.step]);
        if (ended && state.talk) return start(state, 0, true);
        return { ...state, auto: true, talk: true };
      }
      case 'speed':
        return { ...state, speed: SPEEDS[(SPEEDS.indexOf(state.speed) + 1) % SPEEDS.length] };
    }
  };
}
