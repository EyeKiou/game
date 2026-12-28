/** TV sounds, made in the browser so there are no audio files to load or license. */

type Note = [start: number, frequency: number, length: number];

const G4 = 392;
const C5 = 523.25;
const E5 = 659.25;
const G5 = 783.99;
const C6 = 1046.5;

const fanfare: Note[] = [
  [0, G4, 0.12],
  [0.15, G4, 0.12],
  [0.3, G4, 0.12],
  [0.45, C5, 0.4],
  [0.9, G4, 0.2],
];
const finalChord: Note[] = [C5, E5, G5, C6].map((note) => [1.15, note, 2.2]);

/** A bright, brass-like tone. */
function playNote(
  context: BaseAudioContext,
  output: AudioNode,
  [start, frequency, length]: Note,
) {
  const from = context.currentTime + start;
  const until = from + length;
  const oscillator = context.createOscillator();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  oscillator.type = "sawtooth";
  oscillator.frequency.value = frequency;
  filter.type = "lowpass";
  filter.frequency.value = frequency * 4;
  gain.gain.setValueAtTime(0, from);
  gain.gain.linearRampToValueAtTime(0.14, from + 0.03);
  gain.gain.setValueAtTime(0.14, from + length * 0.6);
  gain.gain.linearRampToValueAtTime(0, until);
  oscillator.connect(filter).connect(gain).connect(output);
  oscillator.start(from);
  oscillator.stop(until);
}

/** Hundreds of short random claps that swell, then die away. */
function playApplause(
  context: BaseAudioContext,
  output: AudioNode,
  start: number,
  seconds: number,
) {
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, rate * seconds, rate);
  const samples = buffer.getChannelData(0);
  const clapLength = Math.floor(rate * 0.02);
  for (let clap = 0; clap < seconds * 220; clap++) {
    const at = Math.floor(Math.random() * (samples.length - clapLength));
    const volume = 0.1 + Math.random() * 0.25;
    for (let i = 0; i < clapLength; i++)
      samples[at + i]! +=
        (Math.random() * 2 - 1) * volume * Math.exp((-6 * i) / clapLength);
  }
  const from = context.currentTime + start;
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = buffer;
  filter.type = "bandpass";
  filter.frequency.value = 1500;
  filter.Q.value = 0.6;
  gain.gain.setValueAtTime(0, from);
  gain.gain.linearRampToValueAtTime(0.9, from + 0.8);
  gain.gain.setValueAtTime(0.9, from + seconds * 0.5);
  gain.gain.linearRampToValueAtTime(0, from + seconds);
  source.connect(filter).connect(gain).connect(output);
  source.start(from);
}

export function playFanfare(context: BaseAudioContext) {
  for (const note of fanfare) playNote(context, context.destination, note);
}

/** Two rising notes when someone answers correctly. */
export function playCorrect(context: BaseAudioContext) {
  for (const note of [
    [0, E5, 0.15],
    [0.15, C6, 0.4],
  ] as Note[])
    playNote(context, context.destination, note);
}

export function playBuzzer(context: BaseAudioContext) {
  playNote(context, context.destination, [0, 150, 0.6]);
}

/** Fanfare, a big final chord and a cheering crowd, for the winner. */
export function playCelebration(context: BaseAudioContext) {
  // Chord and crowd overlap, so the compressor keeps the peak from distorting.
  const output = context.createDynamicsCompressor();
  output.connect(context.destination);
  for (const note of [...fanfare, ...finalChord])
    playNote(context, output, note);
  playApplause(context, output, 1, 7);
}

/** Bell partials: a struck metal bar rings at these multiples of its note, each fading faster. */
const bellPartials: Array<[ratio: number, level: number, decay: number]> = [
  [1, 1, 1],
  [2.76, 0.45, 0.6],
  [5.4, 0.25, 0.35],
  [8.93, 0.12, 0.2],
];

function output(context: BaseAudioContext) {
  // A compressor keeps stacked tones from clipping.
  const node = context.createDynamicsCompressor();
  node.connect(context.destination);
  return node;
}

/** One sine tone with a quick attack and a natural fade. */
function playTone(
  context: BaseAudioContext,
  out: AudioNode,
  start: number,
  frequency: number,
  length: number,
  volume: number,
  type: OscillatorType = "sine",
) {
  const from = context.currentTime + start;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0, from);
  gain.gain.linearRampToValueAtTime(volume, from + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, from + length);
  oscillator.connect(gain).connect(out);
  oscillator.start(from);
  oscillator.stop(from + length);
}

/** A struck bell: a clear note with metallic overtones. */
function playBell(
  context: BaseAudioContext,
  out: AudioNode,
  start: number,
  frequency: number,
  volume: number,
  length = 1.6,
) {
  for (const [ratio, level, decay] of bellPartials)
    playTone(
      context,
      out,
      start,
      frequency * ratio,
      length * decay,
      volume * level,
    );
}

/** A short burst of noise through a filter: clicks, knocks and whooshes. */
function playNoise(
  context: BaseAudioContext,
  out: AudioNode,
  start: number,
  length: number,
  volume: number,
  filter: { from: number; to?: number; q?: number },
) {
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, Math.ceil(rate * length), rate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const from = context.currentTime + start;
  const source = context.createBufferSource();
  const band = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = buffer;
  band.type = "bandpass";
  band.Q.value = filter.q ?? 1;
  band.frequency.setValueAtTime(filter.from, from);
  if (filter.to)
    band.frequency.exponentialRampToValueAtTime(filter.to, from + length);
  gain.gain.setValueAtTime(0, from);
  gain.gain.linearRampToValueAtTime(volume, from + Math.min(0.005, length / 4));
  gain.gain.exponentialRampToValueAtTime(0.0001, from + length);
  source.connect(band).connect(gain).connect(out);
  source.start(from);
}

/** A tone whose pitch slides, like a tape slowing down or speeding up. */
function playGlide(
  context: BaseAudioContext,
  out: AudioNode,
  start: number,
  fromHz: number,
  toHz: number,
  length: number,
  volume: number,
) {
  const from = context.currentTime + start;
  const oscillator = context.createOscillator();
  const lowpass = context.createBiquadFilter();
  const gain = context.createGain();
  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(fromHz, from);
  oscillator.frequency.exponentialRampToValueAtTime(toHz, from + length);
  lowpass.type = "lowpass";
  lowpass.frequency.value = 1800;
  gain.gain.setValueAtTime(0, from);
  gain.gain.linearRampToValueAtTime(volume, from + 0.03);
  gain.gain.setValueAtTime(volume, from + length * 0.7);
  gain.gain.linearRampToValueAtTime(0, from + length);
  oscillator.connect(lowpass).connect(gain).connect(out);
  oscillator.start(from);
  oscillator.stop(from + length);
}

/** A muted, brassy note with an optional wobble, for the sad trombone. */
function playTrombone(
  context: BaseAudioContext,
  out: AudioNode,
  start: number,
  frequency: number,
  length: number,
  wobble = false,
) {
  const from = context.currentTime + start;
  const oscillator = context.createOscillator();
  const lowpass = context.createBiquadFilter();
  const gain = context.createGain();
  oscillator.type = "sawtooth";
  oscillator.frequency.setValueAtTime(frequency * 1.03, from);
  oscillator.frequency.exponentialRampToValueAtTime(frequency, from + 0.08);
  if (wobble) {
    const vibrato = context.createOscillator();
    const depth = context.createGain();
    vibrato.frequency.value = 6;
    depth.gain.setValueAtTime(0, from);
    depth.gain.linearRampToValueAtTime(frequency * 0.03, from + 0.3);
    vibrato.connect(depth).connect(oscillator.frequency);
    vibrato.start(from);
    vibrato.stop(from + length);
  }
  lowpass.type = "lowpass";
  lowpass.frequency.setValueAtTime(700, from);
  lowpass.frequency.linearRampToValueAtTime(1400, from + 0.1);
  lowpass.frequency.linearRampToValueAtTime(600, from + length);
  gain.gain.setValueAtTime(0, from);
  gain.gain.linearRampToValueAtTime(0.16, from + 0.04);
  gain.gain.setValueAtTime(0.16, from + length * 0.75);
  gain.gain.linearRampToValueAtTime(0, from + length);
  oscillator.connect(lowpass).connect(gain).connect(out);
  oscillator.start(from);
  oscillator.stop(from + length);
}

/** How a countdown second sounds: calm, closing in, or the final seconds. */
export type TickLevel = "calm" | "near" | "urgent";

/**
 * A clock: wooden tick and tock on alternate seconds. Closer to zero it gets
 * louder, and the last three seconds add a bright ping on top.
 */
export function playTick(
  context: BaseAudioContext,
  level: TickLevel,
  tock: boolean,
) {
  // Once a second, so straight to the speakers rather than a new compressor each time.
  const out = context.destination;
  const volume = { calm: 0.18, near: 0.32, urgent: 0.45 }[level];
  const pitch = tock ? 820 : 1150;
  playNoise(context, out, 0, 0.03, volume, { from: pitch * 1.6, q: 4 });
  playTone(context, out, 0, pitch, 0.06, volume * 0.6);
  if (level === "urgent")
    playTone(context, out, 0, 1760, 0.25, 0.14, "triangle");
}

/** A tape slowing to a stop: the clock is on hold. */
export function playPause(context: BaseAudioContext) {
  const out = output(context);
  playGlide(context, out, 0, 660, 160, 0.55, 0.22);
  playNoise(context, out, 0.5, 0.06, 0.15, { from: 300, q: 2 });
}

/** A tape spinning back up, landing on a bright chime: back in play. */
export function playResume(context: BaseAudioContext) {
  const out = output(context);
  playGlide(context, out, 0, 160, 660, 0.4, 0.2);
  playBell(context, out, 0.38, E5, 0.16, 1.2);
  playBell(context, out, 0.5, C6, 0.12, 1.4);
}

/** A whoosh past the screen into a single bell: on to the next game. */
export function playSkip(context: BaseAudioContext) {
  const out = output(context);
  playNoise(context, out, 0, 0.45, 0.35, { from: 300, to: 5000, q: 1.2 });
  playBell(context, out, 0.38, G5, 0.2, 1.4);
}

/** The game-show sad trombone, wah wah wah waaah: the game is stopped. */
export function playStop(context: BaseAudioContext) {
  const out = output(context);
  const notes = [293.66, 277.18, 261.63]; // D4, C#4, C4
  notes.forEach((note, i) => playTrombone(context, out, i * 0.42, note, 0.4));
  playTrombone(context, out, notes.length * 0.42, 246.94, 1.3, true); // B3, held and wobbling
}

/** A boxing-ring bell, ding ding ding: the round is over. */
export function playRoundEnd(context: BaseAudioContext) {
  const out = output(context);
  for (const start of [0, 0.32, 0.64])
    playBell(context, out, start, 1318.5, 0.22, 1.8);
}

/** A stadium horn over a cheering crowd: goal! */
export function playGoal(context: BaseAudioContext) {
  const out = output(context);
  for (const note of [G4, C5, E5]) playNote(context, out, [0, note, 0.9]);
  playApplause(context, out, 0.1, 3);
}

/** A quick slide down and a thud: one player is out. */
export function playOut(context: BaseAudioContext) {
  const out = output(context);
  playGlide(context, out, 0, 520, 130, 0.35, 0.22);
  playNoise(context, out, 0.33, 0.12, 0.35, { from: 160, q: 1 });
}

/** The fanfare with a short cheer, for the winner of one round. */
export function playWinner(context: BaseAudioContext) {
  const out = output(context);
  for (const note of fanfare) playNote(context, out, note);
  playApplause(context, out, 0.4, 3);
}

/** A spin through the air, a thud on the table and a bright chime: the bottle stands. */
export function playFlip(context: BaseAudioContext) {
  const out = output(context);
  playNoise(context, out, 0, 0.3, 0.3, { from: 400, to: 3000, q: 1.5 });
  playNoise(context, out, 0.3, 0.08, 0.4, { from: 220, q: 1 });
  playBell(context, out, 0.36, G5, 0.18, 1);
  playBell(context, out, 0.46, C6, 0.18, 1.2);
}

/** A short plastic knock and a ping: one more cup, ball or candy. */
export function playPoint(context: BaseAudioContext) {
  const out = output(context);
  playNoise(context, out, 0, 0.05, 0.35, { from: 900, q: 2 });
  playBell(context, out, 0.03, E5 * 2, 0.14, 0.6);
}
