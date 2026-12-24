// A tiny music box. Every sound is synthesised, so there is nothing to download.
let ctx: AudioContext | undefined;
let out: GainNode;
let timer = 0;

function pluck(midi: number, at: number, gain = 0.16, length = 1.6) {
  const f = 440 * 2 ** ((midi - 69) / 12);
  for (const [ratio, level] of [[1, 1], [3.01, 0.22], [6.2, 0.06]]) {
    const o = ctx!.createOscillator(), g = ctx!.createGain();
    o.frequency.value = f * ratio;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(gain * level, at + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, at + length / ratio ** 0.5);
    o.connect(g).connect(out);
    o.start(at);
    o.stop(at + length);
  }
}

// [note, beats] — "Jingle Bells" then "Deck the Halls", both long out of copyright.
const TUNE: [number, number][] = [
  [76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2], [76, 1], [79, 1], [72, 1.5], [74, 0.5], [76, 4],
  [77, 1], [77, 1], [77, 1.5], [77, 0.5], [77, 1], [76, 1], [76, 1], [76, 0.5], [76, 0.5], [76, 1], [74, 1], [74, 1], [76, 1], [74, 2], [79, 2],
  [76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2], [76, 1], [79, 1], [72, 1.5], [74, 0.5], [76, 4],
  [77, 1], [77, 1], [77, 1.5], [77, 0.5], [77, 1], [76, 1], [76, 1], [76, 0.5], [76, 0.5], [79, 1], [79, 1], [77, 1], [74, 1], [72, 4],
  [79, 1.5], [77, 0.5], [76, 1], [74, 1], [72, 1], [74, 1], [76, 1], [72, 1], [74, 0.5], [76, 0.5], [77, 0.5], [74, 0.5], [76, 1.5], [74, 0.5], [72, 1], [71, 1], [72, 2],
  [79, 1.5], [77, 0.5], [76, 1], [74, 1], [72, 1], [74, 1], [76, 1], [72, 1], [74, 0.5], [76, 0.5], [77, 0.5], [74, 0.5], [76, 1.5], [74, 0.5], [72, 1], [71, 1], [72, 4],
];

function play() {
  const beat = 0.42;
  let at = ctx!.currentTime + 0.15, along = 0;
  for (const [note, beats] of TUNE) {
    pluck(note, at, 0.11);
    if (along % 2 === 0) pluck(note - (along % 4 ? 16 : 12), at, 0.045, 2.2);
    at += beats * beat;
    along += beats;
  }
  timer = window.setTimeout(play, (at - ctx!.currentTime + 1.2) * 1000);
}

export function toggleMusic() {
  if (ctx) {
    clearTimeout(timer);
    void ctx.close();
    ctx = undefined;
    return false;
  }
  ctx = new AudioContext();
  out = ctx.createGain();
  out.gain.value = 0.7;
  out.connect(ctx.destination);
  play();
  return true;
}

/** Short effects, heard only while the music is on. */
const EFFECTS = {
  gift: [84, 88, 91], open: [79, 84, 88, 91, 96], lights: [60, 67, 72, 76, 79, 84, 88, 91, 96],
  shake: [96, 91, 98, 89, 100, 93, 101, 96], poke: [88, 95], bell: [72, 84, 79], tweet: [100, 103, 100, 105], meow: [76, 81, 79, 74], tree: [72, 79, 84], howl: [57, 64, 67, 69, 69, 68, 64],
};
export function chime(kind: keyof typeof EFFECTS) {
  if (!ctx) return;
  EFFECTS[kind].forEach((n, i) => pluck(n, ctx!.currentTime + i * 0.09, 0.2, 2.2));
}
