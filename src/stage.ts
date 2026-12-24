// The snow globe: sky, glass, snow, the ring of gifts, and everything that moves.
import { spinning } from "./sound.ts";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { FULL_CIRCLE, RINGS, type GiftLook, type PublicGift, type TreeStyle } from "../shared/options.ts";
import { shadowWash } from "./painting.ts";
import { themeOf } from "./theme.ts";
import { bake, BULBS, LIGHTS, buildGift, buildTree, drumTexture, flat, INK, type GiftBuild, type TreeBuild } from "./build.ts";

const R = 3.6, CENTER = new THREE.Vector3(0, 2.3, 0);
/** How far out each ring of gifts sits, and how high. Each rests on the one before it. */
const HEAP = [[1.72, 0.1], [2.42, 0.07], [2.1, 0.52], [1.82, 0.96], [1.54, 1.4], [1.27, 1.84], [1.02, 2.28], [0.78, 2.72]];
const FRONT = new THREE.Vector3(0, 1.25, 5.4);
const calm = matchMedia("(prefers-reduced-motion: reduce)");

const ease = {
  out: (t: number) => 1 - (1 - t) ** 3,
  inOut: (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  back: (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2,
  bounce: (t: number) => {
    if (t < 0.55) return (t / 0.55) ** 2;
    if (t < 0.82) return 1 - 0.16 * (1 - ((t - 0.685) / 0.135) ** 2);
    return 1 - 0.035 * (1 - ((t - 0.91) / 0.09) ** 2);
  },
};

type Placed = GiftBuild & { opened: boolean; key: string };

/** How many flakes drift about when nobody is shaking. */
const CALM_FLAKES = 520;

export class Stage {
  onPick: (index: number) => void = () => {};
  /** The tree itself was touched. */
  onTree: (x: number, y: number) => void = () => {};
  /** A click that hit nothing in the globe, so it belongs to the scenery. */
  onMiss: (x: number, y: number) => void = () => {};
  isScenery: (x: number, y: number) => boolean = () => false;
  onNight: (k: number) => void = () => {};
  /** The phone took the 3D drawing away and has not given it back. */
  onLost: () => void = () => {};
  onAlign: (x: number, ground: number, middle: number, radius: number) => void = () => {};

  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(28, 1, 1, 80);
  private world = new THREE.Group();
  private tree?: TreeBuild;
  private gifts: Placed[] = [];
  private preview?: GiftBuild;
  private held?: { gift: Placed; index: number };
  private marks: THREE.Mesh[] = [];
  private halos: THREE.Points;
  private haloMat: THREE.ShaderMaterial;
  private bulbs: THREE.InstancedMesh;
  private flakes: THREE.Points;
  private speed = new Float32Array(0);
  private drum = flat("#ffffff");
  private confetti?: { points: THREE.Points; v: Float32Array; age: number };
  private warm = new THREE.PointLight("#ffc46b", 0, 14, 1.4);
  private moon = new THREE.DirectionalLight("#fff4ea", 2.1);
  private hemi = new THREE.HemisphereLight("#ffffff", "#c6d2ea", 1.5);
  private plaque: THREE.CanvasTexture;
  private focusEl: Element | null = null;
  private view = { x: 0, y: 0, d: 0 };
  private spin = 0.35;
  private turned = 0;
  private stir = 0;
  private lit = false;
  private count = -1;
  private night = 0;
  private bulbsOn = 0;
  private glow = 0;
  private tweens = new Set<(dt: number) => boolean>();
  private clock = 0;
  private glint = { value: 0 };

  constructor(private canvas: HTMLCanvasElement) {
    // Older and busier phones may refuse the best quality but manage a plainer one.
    try { this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
    catch { this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "low-power" }); }
    let gone = 0;
    canvas.addEventListener("webglcontextlost", () => { gone = window.setTimeout(() => { this.renderer.setAnimationLoop(null); this.onLost(); }, 3000); });
    canvas.addEventListener("webglcontextrestored", () => { clearTimeout(gone); this.shaded = 99; });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, matchMedia("(pointer: coarse)").matches ? 1.75 : 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.autoUpdate = false;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.42;
    pmrem.dispose();

    this.moon.position.set(-5, 9, 7);
    this.moon.castShadow = true;
    this.moon.shadow.mapSize.set(1024, 1024);
    this.moon.shadow.normalBias = 0.03;
    this.moon.shadow.radius = 5;
    Object.assign(this.moon.shadow.camera, { left: -4, right: 4, top: 6, bottom: -4, near: 1, far: 24 });
    this.warm.position.set(0, 2.4, 2.4);
    this.scene.add(this.moon, this.hemi, this.warm, this.world);

    this.plaque = this.buildStand();
    this.buildGround();
    this.buildGlass();

    // Fairy lights: a solid bulb each, plus a soft additive halo.
    this.bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.036, 10, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), BULBS);
    this.bulbs.frustumCulled = false;
    const hg = new THREE.BufferGeometry();
    hg.setAttribute("position", new THREE.BufferAttribute(new Float32Array((BULBS + 1) * 3), 3));
    hg.setAttribute("color", new THREE.BufferAttribute(new Float32Array((BULBS + 1) * 3), 3));
    hg.setAttribute("order", new THREE.BufferAttribute(Float32Array.from({ length: BULBS + 1 }, (_, i) => i), 1));
    this.haloMat = new THREE.ShaderMaterial({
      uniforms: { uOn: { value: 0 }, uGlow: { value: 0 }, uTime: { value: 0 }, uPx: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute vec3 color; attribute float order; varying vec3 vC; varying float vA;
        uniform float uOn, uGlow, uTime, uPx;
        void main(){
          bool top = order > ${BULBS - 0.5};
          float on = top ? uGlow : clamp(uOn - order, 0., 1.);
          float tw = top ? .9 + .1 * sin(uTime * 1.3) : .72 + .28 * sin(uTime * 2.2 + order * 2.4);
          vC = color; vA = on * tw * mix(.38, .8, uGlow);
          vec4 mv = modelViewMatrix * vec4(position, 1.);
          gl_PointSize = uPx * (top ? 1.3 : mix(.18, fract(order * .37) > .78 ? .42 : .22, uGlow)) / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vC; varying float vA;
        void main(){ vec2 p = abs(gl_PointCoord - .5) * 2.; float d = length(p);
          float a = pow(max(0., 1. - d), 2.6) * .8;
          a += max(0., 1. - p.x * 14.) * max(0., 1. - p.y) + max(0., 1. - p.y * 14.) * max(0., 1. - p.x);
          a += max(0., 1. - abs(p.x - p.y) * 12.) * max(0., .55 - d); gl_FragColor = vec4(vC * a * vA, 1.); }`,
      // Adds light without adding opacity, so the glow falls on the scenery behind too.
      transparent: true, depthWrite: false, premultipliedAlpha: true,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    });
    this.halos = new THREE.Points(hg, this.haloMat);
    this.halos.frustumCulled = false;
    this.halos.renderOrder = 4;
    this.world.add(this.bulbs, this.halos);

    this.flakes = this.buildSnow(innerWidth < 700 ? 1700 : 3200);
    this.scene.add(this.flakes);

    this.listen();
    // Resizing wipes the canvas, so draw again at once or the globe blinks. Phones resize whenever the address bar slides.
    new ResizeObserver(() => { this.resize(); this.frame(0); }).observe(canvas);
    this.resize();
    let last = performance.now();
    this.renderer.setAnimationLoop((t) => {
      const dt = Math.min((t - last) / 1000, 0.1);
      this.pace(t - last);
      last = t;
      this.frame(dt);
    });
  }

  private shaded = 9;
  private slow = { frames: 0, time: 0, level: 0, skip: 90 };
  /** Notices a device that can't keep up, and makes the picture lighter in two steps until it can. */
  private pace(ms: number) {
    const s = this.slow;
    if (s.level > 1 || ms > 400) return;
    if (s.skip > 0) return void s.skip--;
    s.time += ms;
    if (++s.frames < 45) return;
    const average = s.time / s.frames;
    s.frames = s.time = 0;
    if (average < 27) return;
    s.level++; s.skip = 30;
    document.body.classList.add("light");
    this.renderer.setPixelRatio(Math.min(this.renderer.getPixelRatio(), s.level === 1 ? 1.5 : 1));
    this.resize();
  }

  // ---------- public ----------

  setTree(style: TreeStyle, name: string) {
    this.drum.map?.dispose();
    this.drum.map = drumTexture((themeOf(style.color)).band);
    this.drum.needsUpdate = true;
    this.writePlaque(name);
    const old = this.tree;
    this.tree = buildTree(style);
    this.world.add(this.tree.group);
    this.renderer.shadowMap.needsUpdate = true;
    if (old) {
      this.world.remove(old.group);
      dispose(old.group);
      this.tween(0.45, ease.back, (k) => this.tree!.group.scale.set(1, 0.9 + 0.1 * k, 1));
    }
    const m = new THREE.Matrix4(), pos = this.halos.geometry.attributes.position, col = this.halos.geometry.attributes.color;
    this.tree.bulbs.forEach((b, i) => {
      this.bulbs.setMatrixAt(i, m.makeTranslation(b.position));
      pos.setXYZ(i, b.position.x, b.position.y, b.position.z);
      col.setXYZ(i, b.color.r, b.color.g, b.color.b);
    });
    pos.setXYZ(BULBS, 0, 5.24, 0);
    col.setXYZ(BULBS, 1, 0.62, 0.22);
    pos.needsUpdate = col.needsUpdate = this.bulbs.instanceMatrix.needsUpdate = true;
    // The light they throw on the tree and the snow is their colour too.
    this.warm.color.set(LIGHTS[style.lights][0]).lerp(new THREE.Color("#ffffff"), 0.25);
    this.paintBulbs();
    if (this.count >= 0) this.lightCandles(this.count, true);
  }

  /** Draws the globe, fully lit, onto another canvas. All in one go, so nothing flickers on screen. */
  portrait(g: CanvasRenderingContext2D, w: number, h: number, x: number, y: number) {
    if (!this.tree) return;
    const { renderer, camera, haloMat } = this, ratio = renderer.getPixelRatio(), turn = this.world.rotation.y, on = this.bulbsOn, marks = this.marks.map((m) => m.visible);
    const flames = this.tree.candles.map((c) => [c.flame.visible, c.halo.scale.x] as const), shown = this.preview?.group.visible;
    this.bulbsOn = BULBS; this.paintBulbs();
    this.world.rotation.y = 0;
    this.marks.forEach((m) => { m.visible = false; });
    if (this.preview) this.preview.group.visible = false;
    this.tree.candles.forEach((c) => { c.flame.visible = c.halo.visible = true; c.halo.scale.setScalar(0.44); });
    haloMat.uniforms.uOn.value = BULBS; haloMat.uniforms.uGlow.value = 1;
    this.warm.intensity = 5; this.tree.topperMat.emissiveIntensity = 0.5;
    const sharp = innerWidth < 800 ? 1.5 : 2;
    renderer.setPixelRatio(1);
    renderer.setSize(w * sharp, h * sharp, false);
    haloMat.uniforms.uPx.value = (h * sharp) / (2 * Math.tan(THREE.MathUtils.degToRad(14)));
    const d = 9.75 / (2 * Math.tan(THREE.MathUtils.degToRad(14))), tilt = 0.26;
    camera.aspect = w / h;
    camera.near = 1; camera.far = 80;
    camera.position.set(0, 1.85 + Math.sin(tilt) * d, Math.cos(tilt) * d);
    camera.lookAt(0, 1.85, 0);
    camera.setViewOffset(w, h, w / 2 - x, h / 2 - y, w, h);
    renderer.render(this.scene, camera);
    g.drawImage(renderer.domElement, 0, 0, w, h);

    this.tree.candles.forEach((c, i) => { c.flame.visible = c.halo.visible = flames[i][0]; c.halo.scale.setScalar(flames[i][1]); });
    this.marks.forEach((m, i) => { m.visible = marks[i]; });
    if (this.preview) this.preview.group.visible = shown!;
    this.world.rotation.y = turn;
    this.bulbsOn = on; this.paintBulbs();
    renderer.setPixelRatio(ratio);
    this.resize();
    this.frame(0);
  }

  writePlaque(name: string) {
    const c = this.plaque.image as HTMLCanvasElement, g = c.getContext("2d")!;
    const w = c.width, t = c.height;
    g.clearRect(0, 0, w, t);
    g.lineWidth = 7; g.strokeStyle = INK; g.lineJoin = "round";
    const shape = (color: string, points: number[][]) => { g.fillStyle = color; g.beginPath(); points.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill(); g.stroke(); };
    shape("#7d1520", [[6, 40], [120, 40], [120, 166], [6, 166], [44, 103]]);
    shape("#7d1520", [[w - 6, 40], [w - 120, 40], [w - 120, 166], [w - 6, 166], [w - 44, 103]]);
    shape("#f8efdc", [[78, 10], [w - 78, 10], [w - 78, 142], [78, 142]]);
    g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "middle";
    let size = 96;
    do g.font = `italic ${size}px Fondamento, cursive`; while (g.measureText(name).width > w - 210 && (size -= 4) > 28);
    g.lineWidth = 2.5;
    g.strokeText(name, w / 2, 80);
    g.fillText(name, w / 2, 80);
    this.plaque.needsUpdate = true;
  }

  /** Brings the globe in line with the server. New gifts drop in from above. */
  setGifts(list: PublicGift[], animate: boolean) {
    list.forEach((g, i) => {
      const key = JSON.stringify(g.look), have = this.gifts[i];
      if (have?.key === key) {
        if (g.opened && !have.opened) this.ajar(have);
        return;
      }
      if (have) { this.world.remove(have.group); dispose(have.group); }
      const placed = this.place(g.look, i);
      if (g.opened) this.ajar(placed);
      if (animate) this.drop(placed, (i % 8) * 0.12);
    });
    for (const extra of this.gifts.splice(list.length)) { this.world.remove(extra.group); dispose(extra.group); }
    this.updateMarks();
  }

  /** How the tree is lit: one twelfth per gift, everything once `full`. */
  setLight(count: number, full: boolean, instant = false) {
    const wasLit = this.lit, from = { on: this.bulbsOn, glow: this.glow, night: this.night };
    this.lit = full;
    const to = { on: full ? BULBS : (Math.min(count, FULL_CIRCLE) / FULL_CIRCLE) * BULBS, glow: full ? 1 : 0, night: full ? 1 : (Math.min(count, FULL_CIRCLE) / FULL_CIRCLE) * 0.3 };
    const apply = (k: number) => {
      this.bulbsOn = from.on + (to.on - from.on) * k;
      this.glow = from.glow + (to.glow - from.glow) * k;
      this.night = from.night + (to.night - from.night) * k;
      this.paintBulbs();
      this.onNight(this.night);
    };
    this.count = full ? FULL_CIRCLE : count;
    this.lightCandles(this.count, instant);
    if (instant) return void apply(1);
    if (full && !wasLit) this.stir = 1.6;
    void this.tween(full && !wasLit ? 2.6 : 0.9, ease.inOut, apply);
  }

  private lightCandles(count: number, instant: boolean) {
    let late = 0;
    this.tree?.candles.forEach((c, i) => {
      const on = i < count;
      if (on === c.flame.visible) return;
      c.flame.visible = c.halo.visible = on;
      if (!on) return;
      const size = 0.44 - (i > 5 ? 0.04 : 0) - (i > 9 ? 0.04 : 0);
      c.halo.userData.size = size;
      if (instant) return;
      c.halo.scale.setScalar(0.001);
      c.halo.userData.size = 0;
      void this.tween(0.6, ease.back, (k) => { c.halo.userData.size = size * Math.max(0.01, k); }, late++ * 0.12);
    });
  }

  /** A happy wobble when someone touches the tree. */
  jiggle() {
    this.stir = Math.max(this.stir, 0.5);
    const g = this.tree?.group;
    if (g) void this.tween(0.8, (t) => t, (k) => { const w = Math.sin(k * 22) * (1 - k); g.rotation.z = w * 0.05; g.scale.set(1 + w * 0.03, 1 - w * 0.04, 1 + w * 0.03); });
  }

  /** Where the gift being opened is on screen, for the card to leap out of. */
  heldPoint() {
    const p = FRONT.clone().setY(FRONT.y + 0.8).project(this.camera);
    return { x: ((p.x + 1) / 2) * this.canvas.clientWidth, y: ((1 - p.y) / 2) * this.canvas.clientHeight };
  }

  setPreview(look: GiftLook | null) {
    const turn = this.preview?.group.rotation.y ?? 0.5;
    if (this.preview) { this.scene.remove(this.preview.group); dispose(this.preview.group); this.preview = undefined; }
    if (!look) return;
    this.preview = buildGift(look);
    this.preview.group.position.copy(FRONT);
    this.preview.group.rotation.set(0.22, turn, 0);
    this.scene.add(this.preview.group);
    const g = this.preview.group;
    void this.tween(0.35, ease.back, (k) => g.scale.setScalar(2.3 * (0.86 + 0.14 * k)));
  }

  /** Flies the finished gift from the wrapping table to its place in the ring. */
  async deliver(look: GiftLook, index: number) {
    const from = this.preview;
    this.preview = undefined;
    if (this.gifts.length < index) return; // the next refresh will place it
    const placed = this.place(look, index);
    const target = placed.group.position.clone(), turn = placed.group.rotation.y;
    if (from) {
      this.world.updateMatrixWorld();
      placed.group.position.copy(this.world.worldToLocal(from.group.position.clone()));
      placed.group.rotation.y = from.group.rotation.y - this.world.rotation.y;
      this.scene.remove(from.group);
      dispose(from.group);
    }
    const start = placed.group.position.clone(), startTurn = placed.group.rotation.y;
    await this.tween(1.3, ease.inOut, (k) => {
      placed.group.position.lerpVectors(start, target, k);
      placed.group.position.y += Math.sin(k * Math.PI) * 1.6;
      placed.group.rotation.y = startTurn + (turn - startTurn) * k;
      placed.group.scale.setScalar(2.3 + (1 - 2.3) * k);
    });
    this.stir = Math.max(this.stir, 0.5);
    this.updateMarks();
  }

  /** Lifts a gift out of the globe, shakes it and pops the lid. */
  async open(index: number) {
    const gift = this.gifts[index];
    if (!gift || this.held) return;
    this.held = { gift, index };
    gift.glow.visible = false;
    gift.lid.position.y = lidRest(gift);
    gift.lid.rotation.set(0, 0, 0);
    this.scene.attach(gift.group);
    const p = gift.group.position.clone(), q = gift.group.quaternion.clone();
    const face = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3, 0.5, 0));
    await this.tween(0.95, ease.inOut, (k) => {
      gift.group.position.lerpVectors(p, FRONT, k);
      gift.group.position.y += Math.sin(k * Math.PI) * 1.2;
      gift.group.quaternion.slerpQuaternions(q, face, k);
      gift.group.scale.setScalar(1 + 1.4 * k);
    });
    await this.tween(0.6, (t) => t, (k) => { gift.group.rotation.z = Math.sin(k * 30) * 0.09 * (1 - k); });
    gift.glow.visible = true;
    this.burst(new THREE.Vector3(FRONT.x, FRONT.y + 1, FRONT.z));
    const y = gift.lid.position.y;
    await this.tween(0.7, ease.out, (k) => {
      gift.lid.position.set(0.4 * k, y + 0.75 * k, -0.2 * k);
      gift.lid.rotation.set(-0.6 * k, 0, -0.9 * k);
    });
    gift.opened = true;
  }

  async putBack() {
    if (!this.held) return;
    const { gift, index } = this.held;
    this.world.attach(gift.group);
    const { position, turn, tilt } = this.slot(index);
    const p = gift.group.position.clone(), q = gift.group.quaternion.clone(), s = gift.group.scale.x;
    const lp = gift.lid.position.clone(), lr = gift.lid.rotation.clone();
    const home = new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, turn, tilt * 0.8));
    await this.tween(0.8, ease.inOut, (k) => {
      gift.group.position.lerpVectors(p, position, k);
      gift.group.position.y += Math.sin(k * Math.PI) * 0.8;
      gift.group.quaternion.slerpQuaternions(q, home, k);
      gift.group.scale.setScalar(s + (1 - s) * k);
      gift.lid.position.lerpVectors(lp, new THREE.Vector3(0.09, lidRest(gift) + 0.05, 0), k);
      gift.lid.rotation.set(lr.x * (1 - k), 0, lr.z + (-0.22 - lr.z) * k);
    });
    this.held = undefined;
  }

  /** The globe centres itself inside this element. */
  focus(el: Element | null, jump = false) {
    this.focusEl = el;
    if (jump) this.aim(1);
  }

  /** Only the snow moves: the tree and the globe stay perfectly still. */
  shake() {
    this.stir = 3.4;
    // Everything lying on the ground goes up at once.
    const p = this.flakes.geometry.attributes.position.array as Float32Array;
    for (let i = CALM_FLAKES * 3; i < p.length; i += 3) { const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 2.5; p[i] = Math.cos(a) * r; p[i + 1] = 0.15 + Math.random() ** 2 * 1.6; p[i + 2] = Math.sin(a) * r; }
  }

  // ---------- pieces ----------

  private buildStand() {
    const stand = new THREE.Group();
    const drum = new THREE.Group(), gold = flat("#e9b949"), snow = flat("#f6f8fb");
    const mesh = (g: THREE.BufferGeometry, m: THREE.Material, y: number) => { const o = new THREE.Mesh(g, m); o.position.y = y; drum.add(o); };
    mesh(new THREE.CylinderGeometry(2.96, 2.96, 1.24, 96, 1, true), this.drum, -0.7);
    mesh(new THREE.CylinderGeometry(3.08, 3.08, 0.17, 96), snow, -0.02);
    mesh(new THREE.CylinderGeometry(3.14, 3.2, 0.2, 96), gold, -1.36);
    mesh(new THREE.CylinderGeometry(2.9, 2.9, 0.1, 96), gold, -1.3);
    stand.add(bake(drum));
    const canvas = document.createElement("canvas");
    canvas.width = 768; canvas.height = 176;
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const arc = 0.98;
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(3.24, 3.24, 0.72, 32, 1, true, -arc / 2, arc),
      new THREE.MeshBasicMaterial({ map, transparent: true }));
    plate.position.y = -0.7;
    stand.add(plate);
    const shade = new THREE.Mesh(new THREE.CircleGeometry(5.4, 48), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadowWash()), transparent: true, depthWrite: false, toneMapped: false }));
    shade.rotation.x = -Math.PI / 2;
    shade.position.y = -1.43;
    stand.add(shade);
    this.scene.add(stand);
    return map;
  }

  private buildGround() {
    const pts = [[2.86, -0.02], [2.8, 0.05], [2.3, 0.09], [1.2, 0.12], [0, 0.16]].map(([x, y]) => new THREE.Vector2(x, y));
    const snow = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(24), 64), flat("#f8fafc"));
    snow.receiveShadow = true;
    this.world.add(snow);
    // Twelve dents in the snow show where the first circle goes.
    for (let i = 0; i < FULL_CIRCLE; i++) {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.25, 32), new THREE.MeshBasicMaterial({ color: "#9fb2cc", transparent: true, opacity: 0.6 }));
      m.rotation.x = -Math.PI / 2;
      m.position.copy(this.slot(i).position).setY(0.125);
      this.marks.push(m);
      this.world.add(m);
    }
  }

  private buildGlass() {
    const glass = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 48, 0, Math.PI * 2, 0, Math.PI * 0.72), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uTime: this.glint },
      vertexShader: "varying vec3 vN, vV; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }",
      fragmentShader: /* glsl */ `
        varying vec3 vN, vV; uniform float uTime;
        float blob(vec3 n, vec3 d, float a, float b){ return smoothstep(a, b, dot(n, normalize(d))); }
        void main(){
          vec3 n = normalize(vN);
          float facing = max(0., dot(n, normalize(vV)));
          float shine = blob(n, vec3(-.62, .5, .6), .958, .964) * step(.1, distance(n, normalize(vec3(-.5, .4, .72)))+ .0) * (1. - blob(n, vec3(-.53, .4, .74), .955, .962));
          shine += blob(n, vec3(-.3, .78, .55), .996, .9975);
          shine += blob(n, vec3(.72, -.2, .6), .982, .986) * (1. - blob(n, vec3(.64, -.14, .7), .972, .978));
          shine = min(1., shine);
          // A clean white rim. It flares where the light catches it, and one glint travels slowly round.
          float rim = 1. - smoothstep(.1, .15, facing), halo = pow(1. - smoothstep(.0, .5, facing), 2.2);
          float turn = atan(n.y, n.x), catchLight = pow(max(0., cos(turn - 2.25)), 6.) + .55 * pow(max(0., cos(turn + .5)), 10.) + .9 * pow(max(0., cos(turn - uTime * .35)), 40.);
          
          vec3 c = mix(vec3(.82, .93, 1.), vec3(1.), shine);
          float a = max(shine * .92, .05 + halo * (.3 + .5 * min(1., catchLight)));
          gl_FragColor = vec4(mix(c, vec3(1.), max(rim, halo)), max(a, rim * (.86 + .14 * min(1., catchLight))));
        }`,
    }));
    glass.position.copy(CENTER);
    glass.renderOrder = 10;
    this.scene.add(glass);
  }

  private buildSnow(n: number) {
    const pos = new Float32Array(n * 3);
    this.speed = new Float32Array(n);
    const v = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      do v.randomDirection().multiplyScalar(R * 0.95 * Math.cbrt(Math.random())).add(CENTER); while (v.y < 0.15);
      v.toArray(pos, i * 3);
      this.speed[i] = 0.16 + Math.random() * 0.26;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const c = document.createElement("canvas");
    c.width = c.height = 32;
    const x = c.getContext("2d")!, grad = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, "#fff"); grad.addColorStop(0.45, "#ffffffdd"); grad.addColorStop(1, "#fff0");
    x.fillStyle = grad;
    x.fillRect(0, 0, 32, 32);
    const points = new THREE.Points(g, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: 0.11, transparent: true, depthWrite: false, toneMapped: false }));
    points.frustumCulled = false;
    points.renderOrder = 5;
    return points;
  }

  private slot(i: number) {
    let ring = 0, k = i;
    while (ring < RINGS.length - 1 && k >= RINGS[ring]) k -= RINGS[ring++];
    const a = Math.PI / 2 - (k / RINGS[ring]) * Math.PI * 2 - ring * 0.13, [r, y] = HEAP[ring], loose = ring > 1 ? 1 : 0;
    const jig = (n: number) => Math.sin(i * n) * loose;
    return {
      position: new THREE.Vector3(Math.cos(a) * (r + jig(7.3) * 0.05), y + jig(3.1) * 0.04, Math.sin(a) * (r + jig(7.3) * 0.05)),
      turn: Math.PI / 2 - a + Math.sin(i * 12.9) * (0.3 + loose * 0.25),
      tilt: jig(5.7) * 0.13,
    };
  }

  private place(look: GiftLook, i: number) {
    const placed: Placed = { ...buildGift(look), opened: false, key: JSON.stringify(look) };
    const { position, turn, tilt } = this.slot(i);
    placed.group.position.copy(position);
    placed.group.rotation.set(tilt, turn, tilt * 0.8);
    this.gifts[i] = placed;
    this.world.add(placed.group);
    return placed;
  }

  private ajar(g: Placed) {
    g.opened = true;
    g.glow.visible = true;
    g.lid.position.set(0.09, lidRest(g) + 0.05, 0);
    g.lid.rotation.z = -0.22;
  }

  private drop(g: Placed, delay: number) {
    const y = g.group.position.y;
    g.group.visible = false;
    void this.tween(0.9, ease.bounce, (k) => { g.group.visible = true; g.group.position.y = y + 2.6 * (1 - k); }, delay);
  }

  private updateMarks() {
    this.marks.forEach((m, i) => { m.visible = i >= this.gifts.length; });
  }

  private paintBulbs() {
    if (!this.tree) return;
    const off = new THREE.Color("#7a5a22"), c = new THREE.Color();
    this.tree.bulbs.forEach((b, i) => this.bulbs.setColorAt(i, c.copy(off).lerp(b.color, 0.6 + 0.4 * THREE.MathUtils.clamp(this.bulbsOn - i, 0, 1))));
    this.bulbs.instanceColor!.needsUpdate = true;
  }

  private burst(at: THREE.Vector3) {
    const n = calm.matches ? 24 : 130, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), v = new Float32Array(n * 3);
    const palette = ["#e9b949", "#b8202e", "#f8efdc", "#2f8a4c", "#c9d6e6"].map((h) => new THREE.Color(h));
    for (let i = 0; i < n; i++) {
      at.toArray(pos, i * 3);
      palette[i % palette.length].toArray(col, i * 3);
      const a = Math.random() * Math.PI * 2, s = Math.random() * 1.7;
      v.set([Math.cos(a) * s, 2.2 + Math.random() * 2.8, Math.sin(a) * s * 0.6], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const points = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.085, vertexColors: true, transparent: true, toneMapped: false }));
    points.frustumCulled = false;
    points.renderOrder = 12;
    this.endConfetti();
    this.scene.add(points);
    this.confetti = { points, v, age: 0 };
  }

  private endConfetti() {
    if (!this.confetti) return;
    this.scene.remove(this.confetti.points);
    dispose(this.confetti.points);
    this.confetti = undefined;
  }

  // ---------- running ----------

  private tween(seconds: number, curve: (t: number) => number, apply: (k: number) => void, delay = 0) {
    const length = calm.matches ? Math.min(seconds, 0.2) : seconds;
    let t = calm.matches ? 0 : -delay;
    return new Promise<void>((done) => {
      this.tweens.add((dt) => {
        t += dt;
        if (t < 0) return false;
        const k = Math.min(1, t / length);
        apply(k === 1 ? 1 : curve(k));
        if (k === 1) done();
        return k === 1;
      });
    });
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.haloMat.uniforms.uPx.value = (h * this.renderer.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(14)));
    this.aim(1);
  }

  private aim(k: number) {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    const box = this.focusEl?.getBoundingClientRect();
    const r = box && box.width > 40 && box.height > 40 ? box : { left: 0, top: 0, width: w, height: h };
    const spread = 2 * Math.tan(THREE.MathUtils.degToRad(14));
    const d = Math.max(9.5 / (spread * (r.height / h)), 7.7 / (spread * (w / h) * (r.width / w)));
    if (!this.view.d) k = 1;
    this.view.x += (r.left + r.width / 2 - w / 2 - this.view.x) * k;
    this.view.y += (r.top + r.height / 2 - h / 2 - this.view.y) * k;
    this.view.d += (d - this.view.d) * k;
    const tilt = 0.26;
    this.camera.position.set(Math.sin(this.lean) * Math.cos(tilt) * this.view.d, 1.85 + Math.sin(tilt) * this.view.d, Math.cos(this.lean) * Math.cos(tilt) * this.view.d);
    this.camera.lookAt(0, 1.85, 0);
    // The smaller the space, the further back the camera stands, so what it can see has to move with it.
    this.camera.near = Math.max(1, this.view.d - 14);
    this.camera.far = this.view.d + 40;
    this.camera.setViewOffset(w, h, -this.view.x, -this.view.y, w, h);
    this.camera.updateMatrixWorld();
    const foot = new THREE.Vector3(0, -0.75, -2.2).project(this.camera);
    const mid = CENTER.clone().project(this.camera);
    this.onAlign(w / 2 + this.view.x, ((1 - foot.y) / 2) * h, ((1 - mid.y) / 2) * h, (R * h) / (spread * this.view.d));
  }

  private frame(dt: number) {
    this.clock += dt;
    for (const step of [...this.tweens]) if (step(dt)) this.tweens.delete(step);
    if (!calm.matches) {
      this.lean += (this.look * 0.3 - this.lean) * (1 - Math.exp(-dt * 3));
      if (this.tree) { this.tree.group.rotation.x = Math.sin(this.clock * 0.9) * 0.012; this.tree.group.rotation.y = Math.sin(this.clock * 0.55) * 0.03; }
    }
    this.aim(1 - Math.exp(-dt * 6));

    // Heard as it really turns, whether it is being dragged or is still coasting.
    spinning((this.world.rotation.y - this.turned) / Math.max(dt, 0.001));
    this.turned = this.world.rotation.y;
    if (!this.dragging) {
      this.spin += ((calm.matches ? 0 : 0.1) - this.spin) * Math.min(1, dt * 1.6);
      this.world.rotation.y += this.spin * dt;
    }
    if (this.preview) {
      if (!calm.matches) this.preview.group.rotation.y += dt * 0.5;
      this.preview.group.position.y = FRONT.y + Math.sin(this.clock * 1.6) * 0.06;
    }

    this.haloMat.uniforms.uTime.value = this.glint.value = calm.matches ? 0 : this.clock;
    this.haloMat.uniforms.uOn.value = this.bulbsOn;
    this.haloMat.uniforms.uGlow.value = this.glow;
    this.warm.intensity = 2 * (this.bulbsOn / BULBS) + 3 * this.glow;
    this.moon.intensity = 2.1 - 0.35 * this.night;
    this.hemi.intensity = 1.5 - 0.3 * this.night;
    if (this.tree) this.tree.topperMat.emissiveIntensity = this.glow * 0.5;
    const beat = Math.floor(this.clock * 9) / 9; // flames move like stop-motion
    this.tree?.candles.forEach((c, i) => {
      if (!c.flame.visible) return;
      const f = calm.matches ? 0 : Math.sin(beat * 9 + i * 2) * 0.5 + Math.sin(beat * 13 + i) * 0.5;
      c.flame.scale.set(1 - f * 0.08, 1 + f * 0.14, 1);
      c.halo.scale.setScalar((c.halo.userData.size as number) * (1 + f * 0.035));
      c.halo.material.rotation = Math.sin(this.clock * 0.6 + i) * 0.2;
    });
    const next = this.marks[this.gifts.length];
    if (next) (next.material as THREE.MeshBasicMaterial).opacity = 0.65 + 0.35 * Math.sin(this.clock * 3);

    this.snow(dt);
    if (this.confetti) {
      const { points, v } = this.confetti, p = points.geometry.attributes.position.array as Float32Array;
      this.confetti.age += dt;
      for (let i = 0; i < p.length; i += 3) {
        v[i + 1] -= 4.2 * dt;
        p[i] += v[i] * dt; p[i + 1] += v[i + 1] * dt; p[i + 2] += v[i + 2] * dt;
      }
      points.geometry.attributes.position.needsUpdate = true;
      (points.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - this.confetti.age / 2.4);
      if (this.confetti.age > 2.4) this.endConfetti();
    }
    // The tree turns slowly, so its shadow can be drawn a few times a second instead of every frame.
    if (++this.shaded >= (this.dragging ? 2 : this.slow.level > 1 ? 10 : 4)) { this.shaded = 0; this.renderer.shadowMap.needsUpdate = true; }
    this.renderer.render(this.scene, this.camera);
  }

  private snow(dt: number) {
    const thick = Math.min(1, this.stir / 1.1), total = this.flakes.geometry.attributes.position.count;
    this.flakes.geometry.setDrawRange(0, Math.round(CALM_FLAKES + (total - CALM_FLAKES) * thick));
    (this.flakes.material as THREE.PointsMaterial).size = 0.11 + 0.07 * thick;
    const p = this.flakes.geometry.attributes.position.array as Float32Array;
    this.stir = Math.max(0, this.stir - dt * 0.42);
    const s = this.stir, slow = calm.matches ? 0.25 : 1, max = (R * 0.96) ** 2;
    for (let i = 0, j = 0; i < p.length; i += 3, j++) {
      const phase = j * 1.7 + this.clock;
      const swirl = s * 1.9 * dt;
      const x = p[i], z = p[i + 2];
      p[i] = x + (-z * swirl + Math.sin(phase) * 0.12 * dt) * slow;
      p[i + 2] = z + (x * swirl + Math.cos(phase * 0.8) * 0.12 * dt) * slow;
      p[i + 1] += (s * (1.3 + Math.sin(j * 7.1)) - this.speed[j]) * dt * slow;
      const dy = p[i + 1] - CENTER.y, flat = p[i] ** 2 + p[i + 2] ** 2;
      if (p[i + 1] < 0.12 || flat + dy * dy > max) {
        if (s > 0.25 && p[i + 1] > 0.12) { p[i] *= 0.97; p[i + 2] *= 0.97; p[i + 1] = CENTER.y + dy * 0.97; }
        else {
          const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * R * 0.85;
          p[i] = Math.cos(a) * r; p[i + 2] = Math.sin(a) * r;
          p[i + 1] = CENTER.y + Math.sqrt(max - r * r) * 0.97;
        }
      }
    }
    this.flakes.geometry.attributes.position.needsUpdate = true;
  }

  private dragging = false;
  private lean = 0;
  /** Where the pointer is across the page, from -0.5 to 0.5. The camera leans that way. */
  look = 0;
  onSpin: () => void = () => {};

  private listen() {
    let x = 0, moved = 0, t = 0;
    const el = this.canvas;
    el.addEventListener("pointerdown", (e) => { this.dragging = true; x = e.clientX; t = e.timeStamp; moved = 0; this.spin = 0; el.setPointerCapture(e.pointerId); });
    el.addEventListener("pointermove", (e) => {
      if (!this.dragging) return this.hover(e);
      const dx = e.clientX - x, dt = Math.max(8, e.timeStamp - t) / 1000;
      x = e.clientX; t = e.timeStamp; moved += Math.abs(dx);
      this.world.rotation.y += dx * 0.008;
      this.spin = THREE.MathUtils.clamp((dx * 0.008) / dt, -7, 7);
      if (Math.abs(this.spin) > 4) this.stir = Math.min(2, this.stir + 0.12);
    });
    const end = (e: PointerEvent) => {
      if (this.dragging && moved < 6 && e.type === "pointerup") {
        const i = this.pick(e);
        if (i >= 0) this.onPick(i);
        else if (this.tree && this.ray.intersectObject(this.tree.group, true).some((hit) => !(hit.object as THREE.Sprite).isSprite)) this.onTree(e.clientX, e.clientY);
        else this.onMiss(e.clientX, e.clientY);
      }
      if (moved > 60) this.onSpin();
      this.dragging = false;
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
  }

  private hover(e: PointerEvent) {
    if (e.pointerType === "mouse") this.canvas.style.cursor = this.pick(e) >= 0 || this.isScenery(e.clientX, e.clientY) ? "pointer" : "grab";
  }

  private ray = new THREE.Raycaster();

  private pick(e: PointerEvent) {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    this.ray.setFromCamera(new THREE.Vector2((e.clientX / w) * 2 - 1, 1 - (e.clientY / h) * 2), this.camera);
    let best = -1, near = Infinity;
    this.gifts.forEach((g, i) => {
      if (this.held?.gift === g) return;
      const hit = this.ray.intersectObject(g.group, true)[0];
      if (hit && hit.distance < near) { near = hit.distance; best = i; }
    });
    return best;
  }
}


function lidRest(g: GiftBuild) { return g.glow.position.y - 0.004; }

function dispose(o: THREE.Object3D) {
  o.traverse((c) => {
    const m = c as THREE.Mesh;
    m.geometry?.dispose();
    if (m.material) for (const mat of [m.material].flat()) if (!mat.userData.shared) mat.dispose(); // paper textures are shared, so they stay
  });
}
