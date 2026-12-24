// Everything heard on the page, in two separate halves: the music, and the sounds of the forest.
// All of it is synthesised as it plays, so there is nothing to download.
let ctx: AudioContext | undefined;
let master: AudioNode, echo: AudioNode;
let music: GainNode | undefined, fx: GainNode | undefined;
let noise: AudioBuffer;
let timer = 0;

function wake() {
  if (!ctx) {
    ctx = new AudioContext();
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -14; limit.ratio.value = 6; limit.connect(ctx.destination);
    master = limit;
    const rate = ctx.sampleRate;
    noise = ctx.createBuffer(1, rate * 7, rate);
    const d = noise.getChannelData(0);
    // Pink noise: softer on top than white, closer to moving air.
    for (let i = 0, a = 0, b = 0, c = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; a = 0.997 * a + w * 0.03; b = 0.963 * b + w * 0.076; c = 0.57 * c + w * 0.27; d[i] = (a + b + c + w * 0.05) * 0.9; }
    // Fade the end into the start so the loop has no click.
    const fade = Math.round(rate * 0.4);
    for (let i = 0; i < fade; i++) { const k = i / fade; d[d.length - fade + i] = d[d.length - fade + i] * (1 - k) + d[i] * k; }
    noise = trim(noise, fade);
    // A snowy clearing's echo, for things that are far away.
    const room = ctx.createConvolver(), tail = ctx.createBuffer(2, rate * 2.4, rate);
    for (let ch = 0; ch < 2; ch++) { const t = tail.getChannelData(ch); for (let i = 0; i < t.length; i++) t[i] = (Math.random() * 2 - 1) * (1 - i / t.length) ** 3.2; }
    room.buffer = tail;
    const wet = ctx.createGain(); wet.gain.value = 0.35;
    room.connect(wet).connect(master);
    echo = room;
  }
  void ctx.resume();
  return ctx;
}
/** Drops the first `n` samples, which have been folded into the end. */
function trim(b: AudioBuffer, n: number) { const out = ctx!.createBuffer(1, b.length - n, b.sampleRate); out.copyToChannel(b.getChannelData(0).slice(n), 0); return out; }

function bus(level: number) { const g = ctx!.createGain(); g.gain.setValueAtTime(0, ctx!.currentTime); g.gain.linearRampToValueAtTime(level, ctx!.currentTime + 0.8); g.connect(master); return g; }
function hush(g: GainNode) { const t = ctx!.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.12); setTimeout(() => g.disconnect(), 900); }

/** Where a sound sits: left to right, how loud, and how much of the forest's echo it carries. */
function place(to: AudioNode, pan: number, level: number, far = 0) {
  const p = ctx!.createStereoPanner(), g = ctx!.createGain();
  p.pan.value = Math.max(-0.9, Math.min(0.9, pan)); g.gain.value = level;
  g.connect(p).connect(to);
  if (far) { const s = ctx!.createGain(); s.gain.value = far; p.connect(s).connect(echo); }
  return g;
}
/** One short breath of filtered noise. */
function puff(to: AudioNode, at: number, type: BiquadFilterType, freq: number, q: number, gain: number, attack: number, length: number, glide = freq) {
  const s = ctx!.createBufferSource(), f = ctx!.createBiquadFilter(), g = ctx!.createGain();
  s.buffer = noise; f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(freq, at); f.frequency.exponentialRampToValueAtTime(glide, at + length);
  g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(gain, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + length);
  s.connect(f).connect(g).connect(to);
  s.start(at, Math.random() * 5); s.stop(at + length + 0.02);
}
const hertz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
function tone(to: AudioNode, freq: number, at: number, gain: number, length: number, type: OscillatorType = "sine", attack = 0.005) {
  const o = ctx!.createOscillator(), g = ctx!.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(gain, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + length);
  o.connect(g).connect(to); o.start(at); o.stop(at + length + 0.02);
}
/** A struck celesta bar. */
const celesta = (to: AudioNode, midi: number, at: number, gain: number, length = 1.9) => { const f = hertz(midi); tone(to, f, at, gain, length); tone(to, f * 3.01, at, gain * 0.16, length * 0.5); tone(to, f * 6.2, at, gain * 0.04, length * 0.2); };

/* ---------- the music ---------- */
type Song = { beat: number; bar: number; chords: string; notes: [number, number][] };
const CHORDS: Record<string, number[]> = { C: [48, 55, 60, 64], F: [53, 57, 60, 65], G: [43, 55, 59, 62], Am: [45, 52, 57, 60], E: [40, 52, 56, 59] };
/** "Silent Night", "What Child Is This" and "Jingle Bells", all long out of copyright. */
const SONGS: Song[] = [
  { beat: 0.66, bar: 3, chords: "C C C C G G C C F F C C F F C C G G C C C G C C", notes: [
    [67, 1.5], [69, 0.5], [67, 1], [64, 3], [67, 1.5], [69, 0.5], [67, 1], [64, 3], [74, 2], [74, 1], [71, 3], [72, 2], [72, 1], [67, 3],
    [69, 2], [69, 1], [72, 1.5], [71, 0.5], [69, 1], [67, 1.5], [69, 0.5], [67, 1], [64, 3], [69, 2], [69, 1], [72, 1.5], [71, 0.5], [69, 1], [67, 1.5], [69, 0.5], [67, 1], [64, 3],
    [74, 2], [74, 1], [77, 1.5], [74, 0.5], [71, 1], [72, 3], [76, 3], [72, 1], [67, 1], [64, 1], [67, 1.5], [65, 0.5], [62, 1], [60, 6]] },
  { beat: 0.5, bar: 3, chords: "Am Am G G Am Am E E Am Am G G Am E Am Am C C G G Am Am E E C C G G Am E Am Am", notes: [
    [72, 2], [74, 1], [76, 1.5], [77, 0.5], [76, 1], [74, 2], [71, 1], [67, 1.5], [69, 0.5], [71, 1], [72, 2], [69, 1], [69, 1.5], [68, 0.5], [69, 1], [71, 2], [68, 1], [64, 2], [69, 1],
    [72, 2], [74, 1], [76, 1.5], [77, 0.5], [76, 1], [74, 2], [71, 1], [67, 1.5], [69, 0.5], [71, 1], [72, 1.5], [71, 0.5], [69, 1], [68, 1.5], [66, 0.5], [68, 1], [69, 6],
    [79, 3], [79, 1.5], [78, 0.5], [76, 1], [74, 2], [71, 1], [67, 1.5], [69, 0.5], [71, 1], [72, 2], [69, 1], [69, 1.5], [68, 0.5], [69, 1], [71, 2], [68, 1], [64, 3],
    [79, 3], [79, 1.5], [78, 0.5], [76, 1], [74, 2], [71, 1], [67, 1.5], [69, 0.5], [71, 1], [72, 1.5], [71, 0.5], [69, 1], [68, 1.5], [66, 0.5], [68, 1], [69, 6]] },
  { beat: 0.42, bar: 4, chords: "C C C C F C G G C C C C F C G C", notes: [
    [76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2], [76, 1], [79, 1], [72, 1.5], [74, 0.5], [76, 4],
    [77, 1], [77, 1], [77, 1.5], [77, 0.5], [77, 1], [76, 1], [76, 1], [76, 0.5], [76, 0.5], [76, 1], [74, 1], [74, 1], [76, 1], [74, 2], [79, 2],
    [76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2], [76, 1], [79, 1], [72, 1.5], [74, 0.5], [76, 4],
    [77, 1], [77, 1], [77, 1.5], [77, 0.5], [77, 1], [76, 1], [76, 1], [76, 0.5], [76, 0.5], [79, 1], [79, 1], [77, 1], [74, 1], [72, 4]] },
];

/** Celesta on top, a harp rippling through the chords, and a soft choir-like pad underneath. */
function perform() {
  const to = music!, soft = ctx!.createBiquadFilter();
  soft.type = "lowpass"; soft.frequency.value = 850; soft.connect(to); soft.connect(echo);
  const send = ctx!.createGain(); send.gain.value = 0.5; to.connect(send).connect(echo);
  let song = 0, bar = 0, next = ctx!.currentTime + 0.25;
  const write = () => {
    while (next < ctx!.currentTime + 2.5) {
      const s = SONGS[song], chords = s.chords.split(" "), chord = CHORDS[chords[bar]], long = s.bar * s.beat;
      for (const n of chord.slice(1)) for (const drift of [0.997, 1.003]) tone(soft, hertz(n) * drift, next, 0.016, long * 1.35, "triangle", long * 0.4);
      for (let i = 0; i < s.bar * 2; i++) tone(to, hertz(chord[[0, 1, 2, 3, 2, 1, 2, 3][i]]), next + (i * s.beat) / 2, i ? 0.034 : 0.06, 1.5, "triangle");
      let at = 0;
      for (const [note, beats] of s.notes) { if (at >= bar * s.bar && at < (bar + 1) * s.bar) celesta(to, note + 12, next + (at - bar * s.bar) * s.beat + Math.random() * 0.012, 0.1 + Math.random() * 0.015, 2.2); at += beats; }
      next += long;
      if (++bar === chords.length) { bar = 0; song = (song + 1) % SONGS.length; next += 1.6; }
    }
  };
  write();
  timer = window.setInterval(write, 250);
}
export function toggleMusic() {
  if (music) { clearInterval(timer); hush(music); music = undefined; return false; }
  wake();
  music = bus(0.8);
  perform();
  return true;
}

/* ---------- the forest ---------- */
let whoosh: { gain: GainNode; tune: BiquadFilterNode; source: AudioBufferSourceNode } | undefined;
let breeze: AudioScheduledSourceNode[] = [];

/** Endless noise through one filter. */
function air(type: BiquadFilterType, freq: number, q: number, level: number) {
  const source = ctx!.createBufferSource(), tune = ctx!.createBiquadFilter(), gain = ctx!.createGain();
  source.buffer = noise; source.loop = true; tune.type = type; tune.frequency.value = freq; tune.Q.value = q; gain.gain.value = level;
  source.connect(tune).connect(gain).connect(fx!);
  source.start(0, Math.random() * 5);
  return { source, tune, gain };
}
const sway = (rate: number, depth: number, param: AudioParam) => { const o = ctx!.createOscillator(), g = ctx!.createGain(); o.frequency.value = rate; g.gain.value = depth; o.connect(g).connect(param); o.start(); return o; };

export function toggleSound() {
  if (fx) { const old = [...breeze, whoosh!.source]; hush(fx); setTimeout(() => old.forEach((s) => s.stop()), 900); fx = whoosh = undefined; breeze = []; return false; }
  wake();
  fx = bus(1);
  // A very light breeze, only just there: one low body of air and one thin whistle, each rising and falling in its own time.
  const low = air("bandpass", 260, 0.5, 0.016), high = air("bandpass", 700, 2.5, 0.003);
  breeze = [low.source, high.source, sway(0.07, 90, low.tune.frequency), sway(0.11, 0.008, low.gain.gain), sway(0.053, 160, high.tune.frequency), sway(0.083, 0.002, high.gain.gain)];
  whoosh = air("bandpass", 300, 0.9, 0);
  return true;
}

/** The globe turning: `speed` in radians a second. The faster it goes, the louder and brighter the rush of air. */
export function spinning(speed: number) {
  if (!whoosh) return;
  const k = Math.min(1, Math.max(0, Math.abs(speed) - 0.35) / 5), t = ctx!.currentTime;
  whoosh.gain.gain.setTargetAtTime(k ** 0.8 * 0.6, t, 0.07);
  whoosh.tune.frequency.setTargetAtTime(280 + k * 950, t, 0.09);
}

/** Sleigh bells, once for each reindeer that lands. Small, high and a long way off. */
export function jingle(i: number, pan: number, near: number) {
  if (!fx) return;
  const t = ctx!.currentTime, to = place(fx, pan, near * (i % 2 ? 0.55 : 0.9), 0.5);
  for (let k = 0; k < 4; k++) { const f = 2350 * [1, 1.26, 1.52, 1.93][k] * (0.985 + Math.random() * 0.03) * (1 + (i % 4) * 0.025); tone(to, f, t + Math.random() * 0.022, 0.028, 0.16 + Math.random() * 0.2, "sine", 0.002); tone(to, f * 2.41, t + Math.random() * 0.022, 0.009, 0.1, "sine", 0.001); }
  puff(to, t, "highpass", 6500, 0.7, 0.05, 0.002, 0.07);
}

/** Feet sinking into deep snow: a soft, low "fmp" as the weight goes down, then a small dull creak as the snow packs.
    A deer comes down front feet then back; a wolf treads once, lighter. */
export function footfall(kind: "deer" | "wolf", pan: number, near: number) {
  if (!fx) return;
  const deer = kind === "deer", t = ctx!.currentTime, to = place(fx, pan, near * (deer ? 0.5 : 0.36), 0.08);
  for (const late of deer ? [0, 0.15] : [0]) {
    const at = t + late + Math.random() * 0.02, k = (late ? 0.7 : 1) * (0.85 + Math.random() * 0.3);
    puff(to, at, "lowpass", 480 + Math.random() * 120, 0.4, 0.3 * k, 0.028, 0.2, 170);
    puff(to, at + 0.045, "bandpass", 620 + Math.random() * 160, 1.6, 0.11 * k, 0.03, 0.13, 420);
    const o = ctx!.createOscillator(), g = ctx!.createGain();
    o.frequency.setValueAtTime(deer ? 82 : 70, at); o.frequency.exponentialRampToValueAtTime(42, at + 0.12);
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(0.2 * k, at + 0.018); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.15);
    o.connect(g).connect(to); o.start(at); o.stop(at + 0.17);
  }
}

/** Shake: a gust, then a flurry settling with tiny glints of ice in it. */
export function snowfall() {
  if (!fx) return;
  const t = ctx!.currentTime, to = place(fx, 0, 1, 0.25);
  puff(to, t, "bandpass", 420, 0.6, 0.5, 0.35, 2.4, 1300);
  puff(to, t + 0.2, "highpass", 3200, 0.5, 0.16, 0.7, 4.6, 5200);
  for (let i = 0; i < 46; i++) { const u = Math.random() ** 1.4, side = place(fx, Math.random() * 1.8 - 0.9, 1 - u * 0.7, 0.3); tone(side, hertz([96, 98, 100, 103, 105, 108, 110][Math.floor(Math.random() * 7)]), t + 0.15 + u * 4.2, 0.018, 0.35 + Math.random() * 0.4, "sine", 0.002); }
  for (let i = 0; i < 40; i++) puff(to, t + 0.3 + Math.random() * 3.8, "bandpass", 3500 + Math.random() * 3500, 3, 0.05, 0.003, 0.05);
}

const EFFECTS = {
  gift: [84, 88, 91], open: [79, 84, 88, 91, 96], lights: [60, 67, 72, 76, 79, 84, 88, 91, 96],
  poke: [88, 95], meow: [76, 81, 79, 74], tree: [72, 79, 84],
};
export function chime(kind: keyof typeof EFFECTS) {
  if (!fx) return;
  const to = place(fx, 0, 1, 0.3);
  EFFECTS[kind].forEach((n, i) => celesta(to, n, ctx!.currentTime + i * 0.09, 0.14, 2.2));
}

/** A cast bell swinging: the clapper strikes at the end of each swing, softer every time, and the metal rings on.
    The overtones are a real bell's, with the hum an octave below and the slightly sad third above. */
export function ring(which: number, pan: number) {
  if (!fx) return;
  const to = place(fx, pan, 0.8, 0.5), f = [784, 1046.5, 1318.5][which % 3];
  [[0.02, 1], [0.27, 0.6], [0.53, 0.36], [0.8, 0.18]].forEach(([late, hit]) => {
    const at = ctx!.currentTime + late;
    for (const [ratio, level, length] of [[0.5, 0.05, 3.4], [1, 0.1, 2.6], [1.19, 0.06, 2], [1.5, 0.03, 1.5], [2, 0.09, 1.7], [2.52, 0.03, 0.9], [3.01, 0.035, 0.7], [4.17, 0.022, 0.4], [5.43, 0.012, 0.22]]) {
      tone(to, f * ratio, at, level * hit, length, "sine", 0.002);
      // A hair out of tune with itself, which is what makes a bell shimmer.
      if (ratio <= 2) tone(to, f * ratio * 1.0025, at, level * hit * 0.5, length, "sine", 0.002);
    }
    puff(to, at, "bandpass", 5200, 1.5, 0.05 * hit, 0.001, 0.03);
  });
}

/** A long call that climbs, holds with a waver, and falls away. */
export function howl(pan: number) {
  if (!fx) return;
  const t = ctx!.currentTime, to = place(fx, pan, 0.8, 0.9), f = ctx!.createBiquadFilter();
  f.type = "lowpass"; f.frequency.value = 950; f.connect(to);
  for (const [late, pitch, level] of [[0, 1, 0.1], [0.5, 1.19, 0.055]]) {
    const o = ctx!.createOscillator(), g = ctx!.createGain(), at = t + late;
    o.type = "triangle";
    o.frequency.setValueAtTime(250 * pitch, at); o.frequency.exponentialRampToValueAtTime(465 * pitch, at + 0.55); o.frequency.setValueAtTime(465 * pitch, at + 1.3); o.frequency.exponentialRampToValueAtTime(290 * pitch, at + 2.3);
    const v = ctx!.createOscillator(), d = ctx!.createGain(); v.frequency.value = 5.2; d.gain.value = 6; v.connect(d).connect(o.frequency); v.start(at); v.stop(at + 2.4);
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(level, at + 0.4); g.gain.setValueAtTime(level, at + 1.4); g.gain.exponentialRampToValueAtTime(0.0001, at + 2.35);
    o.connect(g).connect(f); o.start(at); o.stop(at + 2.4);
  }
}
document.addEventListener("visibilitychange", () => { if (fx) fx.gain.setTargetAtTime(document.hidden ? 0 : 1, ctx!.currentTime, 0.2); });
