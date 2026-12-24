// The snow globe: sky, glass, snow, the ring of gifts, and everything that moves.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { FULL_CIRCLE, type GiftLook, type PublicGift, type TreeStyle } from "../shared/options.ts";
import { BULBS, buildGift, buildTree, type GiftBuild, type TreeBuild } from "./build.ts";

const R = 3.6, CENTER = new THREE.Vector3(0, 2.3, 0);
const OUTER = 18, LAYER = FULL_CIRCLE + OUTER;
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

const SKY = /* glsl */ `
  varying vec2 vUv; uniform float uNight, uTime, uAspect;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5); }
  float ridge(float x, float s){ return sin(x*2.1+s)*.5 + sin(x*4.7+s*2.3)*.22 + sin(x*11.+s*5.)*.05; }
  void main(){
    vec2 uv = vUv; float x = (uv.x - .5) * uAspect;
    vec3 top = mix(vec3(.110,.180,.400), vec3(.035,.070,.200), uNight);
    vec3 mid = mix(vec3(.310,.300,.560), vec3(.090,.130,.320), uNight);
    vec3 low = mix(vec3(.690,.410,.520), vec3(.200,.220,.450), uNight);
    vec3 c = mix(low, mid, smoothstep(.26, .56, uv.y));
    c = mix(c, top, smoothstep(.5, 1., uv.y));
    vec2 g = vec2(x, uv.y) * 34.; vec2 id = floor(g); float h = hash(id);
    vec2 o = vec2(hash(id + 3.), hash(id + 7.)) * .7 + .15;
    float star = smoothstep(.085, .0, length(fract(g) - o)) * step(.86, h);
    c += star * (.55 + .45 * sin(uTime * 1.5 + h * 80.)) * smoothstep(.4, .75, uv.y) * mix(.35, 1., uNight);
    float far = .315 + ridge(x * 1.3, 1.) * .045, near = .235 + ridge(x * 1.1, 4.) * .035;
    vec3 hill = mix(vec3(.400,.330,.540), vec3(.120,.150,.360), uNight);
    vec3 snow = mix(vec3(.330,.340,.600), vec3(.150,.185,.430), uNight);
    float aa = .0025;
    c = mix(c, hill + (uv.y - far) * .5, smoothstep(aa, -aa, uv.y - far));
    c = mix(c, snow * (1.08 - (near - uv.y) * 1.1), smoothstep(aa, -aa, uv.y - near));
    c += (hash(gl_FragCoord.xy) - .5) / 200.;
    gl_FragColor = vec4(c, 1.);
  }`;

export class Stage {
  onPick: (index: number) => void = () => {};

  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(28, 1, 1, 80);
  private world = new THREE.Group();
  private tree?: TreeBuild;
  private gifts: Placed[] = [];
  private preview?: GiftBuild;
  private held?: { gift: Placed; index: number };
  private marks: THREE.Mesh[] = [];
  private sky: THREE.ShaderMaterial;
  private halos: THREE.Points;
  private haloMat: THREE.ShaderMaterial;
  private bulbs: THREE.InstancedMesh;
  private flakes: THREE.Points;
  private speed = new Float32Array(0);
  private confetti?: { points: THREE.Points; v: Float32Array; age: number };
  private warm = new THREE.PointLight("#ffbd70", 0, 14, 1.4);
  private moon = new THREE.DirectionalLight("#cfdcff", 2.1);
  private hemi = new THREE.HemisphereLight("#b9c8ff", "#8b6d9b", 1.5);
  private plaque: THREE.CanvasTexture;
  private focusEl: Element | null = null;
  private view = { x: 0, y: 0, d: 0 };
  private spin = 0.35;
  private stir = 0;
  private lit = false;
  private night = 0;
  private bulbsOn = 0;
  private glow = 0;
  private tweens = new Set<(dt: number) => boolean>();
  private clock = 0;

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.42;
    pmrem.dispose();

    this.sky = new THREE.ShaderMaterial({
      uniforms: { uNight: { value: 0 }, uTime: { value: 0 }, uAspect: { value: 1 } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }",
      fragmentShader: SKY, depthWrite: false, depthTest: false,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.sky);
    quad.frustumCulled = false;
    quad.renderOrder = -10;
    this.scene.add(quad);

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
    this.bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.047, 10, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), BULBS);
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
          gl_PointSize = uPx * (top ? 2.7 : mix(.36, .56, uGlow)) / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vC; varying float vA;
        void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = pow(max(0., 1. - d), 2.2); gl_FragColor = vec4(vC * a * vA, 1.); }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    this.halos = new THREE.Points(hg, this.haloMat);
    this.halos.frustumCulled = false;
    this.halos.renderOrder = 4;
    this.world.add(this.bulbs, this.halos);

    this.flakes = this.buildSnow(innerWidth < 700 ? 420 : 750);
    this.scene.add(this.flakes);

    this.listen();
    new ResizeObserver(() => this.resize()).observe(canvas);
    this.resize();
    let last = performance.now();
    this.renderer.setAnimationLoop((t) => {
      const dt = Math.min((t - last) / 1000, 0.05);
      last = t;
      this.frame(dt);
    });
  }

  // ---------- public ----------

  setTree(style: TreeStyle, name: string) {
    this.writePlaque(name);
    const old = this.tree;
    this.tree = buildTree(style);
    this.world.add(this.tree.group);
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
    this.paintBulbs();
  }

  writePlaque(name: string) {
    const c = this.plaque.image as HTMLCanvasElement, g = c.getContext("2d")!;
    const grad = g.createLinearGradient(0, 0, 0, c.height);
    grad.addColorStop(0, "#f2cc78"); grad.addColorStop(1, "#d29a3c");
    g.fillStyle = grad;
    g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = "#8f5f1f"; g.lineWidth = 5;
    g.strokeRect(14, 14, c.width - 28, c.height - 28);
    g.fillStyle = "#5d3510"; g.textAlign = "center"; g.textBaseline = "middle";
    let size = 92;
    do g.font = `${size}px Caprasimo, serif`; while (g.measureText(name).width > c.width - 90 && (size -= 4) > 28);
    g.fillText(name, c.width / 2, c.height / 2 + 4);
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
    const to = { on: full ? BULBS : (Math.min(count, FULL_CIRCLE) / FULL_CIRCLE) * BULBS, glow: full ? 1 : 0, night: full ? 1 : (Math.min(count, FULL_CIRCLE) / FULL_CIRCLE) * 0.5 };
    const apply = (k: number) => {
      this.bulbsOn = from.on + (to.on - from.on) * k;
      this.glow = from.glow + (to.glow - from.glow) * k;
      this.night = from.night + (to.night - from.night) * k;
      this.paintBulbs();
    };
    if (instant) return void apply(1);
    if (full && !wasLit) this.stir = 1.6;
    void this.tween(full && !wasLit ? 2.6 : 0.9, ease.inOut, apply);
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
    const { position, turn } = this.slot(index);
    const p = gift.group.position.clone(), q = gift.group.quaternion.clone(), s = gift.group.scale.x;
    const lp = gift.lid.position.clone(), lr = gift.lid.rotation.clone();
    const home = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, turn, 0));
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

  shake() {
    this.stir = 2.4;
    void this.tween(0.7, (t) => t, (k) => { this.world.position.x = Math.sin(k * 26) * 0.1 * (1 - k); });
  }

  // ---------- pieces ----------

  private buildStand() {
    const stand = new THREE.Group();
    const profile = [[0, -1.42], [3.2, -1.42], [3.28, -1.36], [3.28, -1.2], [3.1, -1.12], [2.98, -0.95], [2.9, -0.3], [2.98, -0.16], [2.98, 0.0], [2.8, 0.06], [0, 0.06]]
      .map(([x, y]) => new THREE.Vector2(x, y));
    const enamel = new THREE.Mesh(new THREE.LatheGeometry(profile, 96), std("#a81f34", 0.32));
    enamel.receiveShadow = true;
    stand.add(enamel);
    for (const y of [-0.16, -1.2]) {
      const r = y > -0.5 ? 2.99 : 3.26;
      const band = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 10, 96), std("#e6b04a", 0.28, 0.8));
      band.rotation.x = Math.PI / 2;
      band.position.y = y;
      stand.add(band);
    }
    const canvas = document.createElement("canvas");
    canvas.width = 768; canvas.height = 176;
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const arc = 0.86;
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(3.01, 3.07, 0.6, 32, 1, true, -arc / 2, arc),
      new THREE.MeshStandardMaterial({ map, roughness: 0.35, metalness: 0.25 }));
    plate.position.y = -0.66;
    stand.add(plate);
    const shade = new THREE.Mesh(new THREE.CircleGeometry(5.2, 48), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: "varying vec2 vUv; void main(){ float d = length(vUv - .5) * 2.; gl_FragColor = vec4(.05, .05, .2, .55 * smoothstep(1., .5, d)); }",
    }));
    shade.rotation.x = -Math.PI / 2;
    shade.position.y = -1.43;
    stand.add(shade);
    this.scene.add(stand);
    return map;
  }

  private buildGround() {
    const pts = [[2.86, -0.02], [2.8, 0.05], [2.3, 0.09], [1.2, 0.12], [0, 0.16]].map(([x, y]) => new THREE.Vector2(x, y));
    const snow = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(24), 64), std("#eef2ff", 0.95));
    snow.receiveShadow = true;
    this.world.add(snow);
    // Twelve dents in the snow show where the first circle goes.
    for (let i = 0; i < FULL_CIRCLE; i++) {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.25, 32), new THREE.MeshBasicMaterial({ color: "#6d7fc4", transparent: true, opacity: 0.6 }));
      m.rotation.x = -Math.PI / 2;
      m.position.copy(this.slot(i).position).setY(0.125);
      this.marks.push(m);
      this.world.add(m);
    }
  }

  private buildGlass() {
    const glass = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 48, 0, Math.PI * 2, 0, Math.PI * 0.72), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: "varying vec3 vN, vV; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }",
      fragmentShader: /* glsl */ `
        varying vec3 vN, vV;
        float blob(vec3 n, vec3 d, float a, float b){ return smoothstep(a, b, dot(n, normalize(d))); }
        void main(){
          vec3 n = normalize(vN);
          float rim = pow(1. - max(0., dot(n, normalize(vV))), 2.6);
          float shine = blob(n, vec3(-.62, .5, .6), .955, .985) * .34 * smoothstep(-.7, -.5, n.x - n.y * .15);
          shine += blob(n, vec3(-.42, .72, .55), .992, .997) * .5;
          shine += blob(n, vec3(.72, -.28, .6), .97, 1.) * .12;
          gl_FragColor = vec4(mix(vec3(.72, .82, 1.), vec3(1.), shine), clamp(rim * .62 + shine + .025, 0., .8));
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
    const points = new THREE.Points(g, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: 0.1, transparent: true, depthWrite: false, toneMapped: false }));
    points.frustumCulled = false;
    points.renderOrder = 5;
    return points;
  }

  private slot(i: number) {
    const j = i % LAYER, layer = Math.floor(i / LAYER);
    const inner = j < FULL_CIRCLE, n = inner ? FULL_CIRCLE : OUTER, k = inner ? j : j - FULL_CIRCLE;
    const a = Math.PI / 2 - (k / n) * Math.PI * 2 - (inner ? 0 : 0.12), r = inner ? 1.72 : 2.42;
    const below = layer ? (this.gifts[i - LAYER]?.height ?? 0.5) + 0.05 : 0;
    return {
      position: new THREE.Vector3(Math.cos(a) * r, (inner ? 0.1 : 0.07) + below, Math.sin(a) * r),
      turn: Math.PI / 2 - a + Math.sin(i * 12.9) * 0.3,
    };
  }

  private place(look: GiftLook, i: number) {
    const placed: Placed = { ...buildGift(look), opened: false, key: JSON.stringify(look) };
    const { position, turn } = this.slot(i);
    placed.group.position.copy(position);
    placed.group.rotation.y = turn;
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
    const off = new THREE.Color("#2a2f4d"), c = new THREE.Color();
    this.tree.bulbs.forEach((b, i) => this.bulbs.setColorAt(i, c.copy(off).lerp(b.color, 0.12 + 0.88 * THREE.MathUtils.clamp(this.bulbsOn - i, 0, 1))));
    this.bulbs.instanceColor!.needsUpdate = true;
  }

  private burst(at: THREE.Vector3) {
    const n = calm.matches ? 24 : 130, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), v = new Float32Array(n * 3);
    const palette = ["#ffd166", "#ff5d73", "#fff4e0", "#7ee0b0", "#8ec5ff"].map((h) => new THREE.Color(h));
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
    this.sky.uniforms.uAspect.value = w / h;
    this.haloMat.uniforms.uPx.value = (h * this.renderer.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(14)));
    this.aim(1);
  }

  private aim(k: number) {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    const box = this.focusEl?.getBoundingClientRect();
    const r = box && box.width > 40 && box.height > 40 ? box : { left: 0, top: 0, width: w, height: h };
    const spread = 2 * Math.tan(THREE.MathUtils.degToRad(14));
    const d = Math.max(8.9 / (spread * (r.height / h)), 7.3 / (spread * (w / h) * (r.width / w)));
    if (!this.view.d) k = 1;
    this.view.x += (r.left + r.width / 2 - w / 2 - this.view.x) * k;
    this.view.y += (r.top + r.height / 2 - h / 2 - this.view.y) * k;
    this.view.d += (d - this.view.d) * k;
    const tilt = 0.26;
    this.camera.position.set(0, 2.15 + Math.sin(tilt) * this.view.d, Math.cos(tilt) * this.view.d);
    this.camera.lookAt(0, 2.15, 0);
    this.camera.setViewOffset(w, h, -this.view.x, -this.view.y, w, h);
  }

  private frame(dt: number) {
    this.clock += dt;
    for (const step of [...this.tweens]) if (step(dt)) this.tweens.delete(step);
    this.aim(1 - Math.exp(-dt * 6));

    if (!this.dragging) {
      this.spin += ((calm.matches ? 0 : 0.1) - this.spin) * Math.min(1, dt * 1.6);
      this.world.rotation.y += this.spin * dt;
    }
    if (this.preview) {
      if (!calm.matches) this.preview.group.rotation.y += dt * 0.5;
      this.preview.group.position.y = FRONT.y + Math.sin(this.clock * 1.6) * 0.06;
    }

    this.sky.uniforms.uTime.value = this.haloMat.uniforms.uTime.value = calm.matches ? 0 : this.clock;
    this.sky.uniforms.uNight.value = this.night;
    this.haloMat.uniforms.uOn.value = this.bulbsOn;
    this.haloMat.uniforms.uGlow.value = this.glow;
    this.warm.intensity = 3 * (this.bulbsOn / BULBS) + 17 * this.glow;
    this.moon.intensity = 2.1 - 1.0 * this.night;
    this.hemi.intensity = 1.5 - 0.7 * this.night;
    if (this.tree) this.tree.topperMat.emissiveIntensity = this.glow * 1.1;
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
    this.renderer.render(this.scene, this.camera);
  }

  private snow(dt: number) {
    const p = this.flakes.geometry.attributes.position.array as Float32Array;
    this.stir = Math.max(0, this.stir - dt * 0.45);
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
      }
      this.dragging = false;
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
  }

  private hover(e: PointerEvent) {
    if (e.pointerType === "mouse") this.canvas.style.cursor = this.pick(e) >= 0 ? "pointer" : "grab";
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

const std = (color: string, roughness: number, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

function lidRest(g: GiftBuild) { return g.glow.position.y - 0.004; }

function dispose(o: THREE.Object3D) {
  o.traverse((c) => {
    const m = c as THREE.Mesh;
    m.geometry?.dispose();
    if (m.material) for (const mat of [m.material].flat()) mat.dispose(); // paper textures are shared, so they stay
  });
}
