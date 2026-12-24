// Builds the tree and the gift boxes out of plain geometry.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { GIFT, hexOf, TREE, type GiftLook, type TreeStyle } from "../shared/options.ts";

export const BULBS = 132;
export const LIGHTS: Record<TreeStyle["lights"], string[]> = {
  rainbow: ["#ff4d4d", "#ffc53d", "#4de08a", "#4db8ff", "#ff7ad1"],
  candle: ["#ffb347", "#ffd27a", "#ffa02e"],
  candy: ["#ff3b57", "#fff1e8", "#ff86a8"],
  ice: ["#7fd4ff", "#e6f6ff", "#6f9dff"],
};

export const INK = "#2a0f2b";
const ramp = new THREE.DataTexture(new Uint8Array([120, 120, 185, 255]), 4, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
ramp.needsUpdate = true;

/** Flat, printed-looking colour with three steps of shade. */
export const flat = (color: string, extra: THREE.MeshToonMaterialParameters = {}) => new THREE.MeshToonMaterial({ color, gradientMap: ramp, ...extra });

const outlineMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  vertexShader: "attribute vec3 hull; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); vec3 n = normalize(normalMatrix * hull); p.xyz += n * .0021 * -p.z * .72; gl_Position = projectionMatrix * p; }",
  fragmentShader: "void main(){ gl_FragColor = vec4(.165, .059, .169, 1.); }",
});
outlineMat.userData.shared = true;

/** A slightly bigger ink-coloured copy behind a shape, which reads as a drawn line. */
function outline(geo: THREE.BufferGeometry) {
  const p = geo.attributes.position, nn = geo.attributes.normal, sums = new Map<number, THREE.Vector3[]>();
  const key = (i: number) => (Math.round(p.getX(i) * 1000) + 10000) * 4e8 + (Math.round(p.getY(i) * 1000) + 10000) * 2e4 + Math.round(p.getZ(i) * 1000) + 10000;
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(nn, i), k = key(i), list = sums.get(k) ?? [];
    if (!list.some((o) => o.dot(v) > 0.98)) list.push(v);
    sums.set(k, list);
  }
  const hull = new Float32Array(p.count * 3), sum = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    sum.set(0, 0, 0);
    for (const v of sums.get(key(i))!) sum.add(v);
    sum.normalize().toArray(hull, i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", p);
  g.setAttribute("hull", new THREE.BufferAttribute(hull, 3));
  if (geo.index) g.setIndex(geo.index);
  const m = new THREE.Mesh(g, outlineMat);
  m.userData.ink = true;
  return m;
}

/** Merges a group into one mesh per material plus one outline, to keep a full tree fast. */
export function bake(src: THREE.Object3D, ink = true) {
  src.updateMatrixWorld(true);
  const back = src.matrixWorld.clone().invert(), byMat = new Map<THREE.Material, THREE.BufferGeometry[]>(), all: THREE.BufferGeometry[] = [];
  src.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    for (const name of Object.keys(g.attributes)) if (!["position", "normal", "uv", "color"].includes(name)) g.deleteAttribute(name);
    g.applyMatrix4(back.clone().multiply(m.matrixWorld));
    const mat = m.material as THREE.Material;
    byMat.set(mat, [...(byMat.get(mat) ?? []), g]);
    const bare = g.clone();
    bare.deleteAttribute("uv");
    bare.deleteAttribute("color");
    all.push(outline(bare).geometry);
  });
  const out = new THREE.Group();
  for (const [mat, list] of byMat) out.add(new THREE.Mesh(mergeGeometries(list), mat));
  shadowed(out);
  if (ink) { const m = new THREE.Mesh(mergeGeometries(all), outlineMat); m.userData.ink = true; out.add(m); }
  return out;
}

const std = (color: string, _roughness = 0.6, _metalness = 0) => flat(color);

function shadowed<T extends THREE.Object3D>(o: T): T {
  o.traverse((m) => { if ((m as THREE.Mesh).isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return o;
}

function extrude(shape: THREE.Shape, depth: number, bevel: number) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 20,
  });
  g.center();
  return g;
}

function starShape(outer: number, inner: number) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? inner : outer, a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  return s;
}

function heartShape(k: number) {
  const s = new THREE.Shape();
  s.moveTo(0, -k);
  s.bezierCurveTo(-k * 0.4, -k * 0.55, -k * 1.15, -k * 0.1, -k * 1.05, k * 0.45);
  s.bezierCurveTo(-k * 0.95, k * 1.0, -k * 0.2, k * 1.0, 0, k * 0.45);
  s.bezierCurveTo(k * 0.2, k * 1.0, k * 0.95, k * 1.0, k * 1.05, k * 0.45);
  s.bezierCurveTo(k * 1.15, -k * 0.1, k * 0.4, -k * 0.55, 0, -k);
  return s;
}

function bowMesh(size: number, mat: THREE.Material) {
  const g = new THREE.Group();
  const loop = new THREE.TorusGeometry(size * 0.34, size * 0.1, 8, 20);
  for (const side of [-1, 1]) {
    const m = new THREE.Mesh(loop, mat);
    m.scale.set(1.15, 0.72, 1.5);
    m.position.set(side * size * 0.4, size * 0.18, 0);
    m.rotation.z = side * 0.45;
    g.add(m);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(size * 0.2, size * 0.6, size * 0.06), mat);
    tail.position.set(side * size * 0.2, -size * 0.22, 0);
    tail.rotation.z = side * 0.5;
    g.add(tail);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(size * 0.17, 12, 10), mat);
  knot.position.y = size * 0.05;
  g.add(knot);
  return g;
}

// ---------- tree ----------

const TOP = 5.0, BOTTOM = 0.55, WIDE = 1.32;

function foliage(style: TreeStyle): THREE.Mesh {
  const base = new THREE.Color(hexOf(TREE.color, style.color));
  const tip = base.clone().lerp(new THREE.Color("#ffffff"), style.color === "snow" ? 0.4 : 0.02);
  const deep = base.clone().lerp(new THREE.Color(style.color === "snow" ? "#8fa6c8" : "#5a1050"), 0.5);
  const mat = flat("#ffffff", { vertexColors: true });
  let geo: THREE.BufferGeometry;

  const paint = (g: THREE.BufferGeometry, at: (i: number) => number) => {
    const n = g.attributes.position.count, colors = new Float32Array(n * 3), c = new THREE.Color();
    for (let i = 0; i < n; i++) c.lerpColors(deep, tip, THREE.MathUtils.clamp(at(i), 0, 1)).toArray(colors, i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return g;
  };

  if (style.shape === "feather") {
    // Hundreds of painted fronds, sweeping down and out with the tips flicked up.
    const parts: THREE.BufferGeometry[] = [], up = new THREE.Vector3(0, 1, 0), count = 330;
    for (let i = 0; i < count; i++) {
      const t = 1 - Math.sqrt(1 - i / count), a = i * 2.39996, jitter = Math.sin(i * 91.7) * 0.5 + 0.5;
      const len = (0.3 + 0.55 * (1 - t)) * (0.8 + jitter * 0.4), r = WIDE * (1 - t) * 0.62;
      const g = new THREE.ConeGeometry(0.19 * (1.2 - t * 0.6), len, 8, 4);
      g.scale(1, 1, 0.42);
      g.translate(0, len * 0.42, 0);
      const p = g.attributes.position;
      for (let v = 0; v < p.count; v++) { const k = Math.max(0, p.getY(v) / len); p.setZ(v, p.getZ(v) + k * k * len * 0.32); }
      g.computeVertexNormals();
      paint(g, (v) => (p.getY(v) / len) * 0.6 + 0.35 + jitter * 0.3);
      const dir = new THREE.Vector3(Math.cos(a), -0.42 + t * 0.7 + (jitter - 0.5) * 0.25, Math.sin(a)).normalize();
      const side = new THREE.Vector3().crossVectors(up, dir).normalize();
      g.applyMatrix4(new THREE.Matrix4().makeBasis(side, dir, new THREE.Vector3().crossVectors(side, dir)));
      g.translate(Math.cos(a) * r, BOTTOM + 0.3 + t * (TOP - BOTTOM - 0.45), Math.sin(a) * r);
      parts.push(g);
    }
    const core = new THREE.ConeGeometry(WIDE * 0.72, TOP - BOTTOM - 0.3, 20);
    core.translate(0, (TOP + BOTTOM) / 2 + 0.05, 0);
    parts.push(paint(core, () => 0));
    geo = mergeGeometries(parts);
  } else if (style.shape === "tiered") {
    const parts: THREE.BufferGeometry[] = [];
    const tiers = 6;
    for (let i = 0; i < tiers; i++) {
      const t = i / tiers;
      const y = BOTTOM + t * (TOP - BOTTOM) * 0.92, r = WIDE * (1 - t * 0.83), h = 1.35 - t * 0.42;
      const profile = [[0.02, h], [r * 0.24, h * 0.72], [r * 0.58, h * 0.33], [r * 0.9, h * 0.07], [r, 0], [r * 0.93, -0.06], [r * 0.3, 0.1]]
        .map(([x, yy]) => new THREE.Vector2(x, yy));
      const smooth = new THREE.SplineCurve(profile).getPoints(26).reverse();
      const g = new THREE.LatheGeometry(smooth, 80);
      const p = g.attributes.position, lobes = 14 - i;
      for (let v = 0; v < p.count; v++) {
        const x = p.getX(v), z = p.getZ(v), rad = Math.hypot(x, z), edge = (rad / r) ** 3;
        const wave = Math.cos(Math.atan2(z, x) * lobes + i * 1.7);
        const k = 1 + 0.055 * wave * edge;
        p.setXYZ(v, x * k, p.getY(v) - wave * 0.045 * edge, z * k);
      }
      g.computeVertexNormals();
      paint(g, (v) => (Math.hypot(p.getX(v), p.getZ(v)) / r) ** 2 * 0.85 + 0.1);
      g.translate(0, y, 0);
      parts.push(g);
    }
    geo = mergeGeometries(parts);
  } else if (style.shape === "puffy") {
    const parts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 150; i++) {
      const t = 1 - Math.sqrt(1 - i / 150), a = i * 2.39996;
      const size = 0.42 * (1 - t) + 0.13, r = Math.max(0, WIDE * (1 - t) - size * 0.35);
      const g = new THREE.SphereGeometry(size, 12, 8);
      paint(g, (v) => (g.attributes.position.getY(v) / size) * 0.45 + 0.45);
      g.translate(Math.cos(a) * r, BOTTOM + 0.3 + t * (TOP - BOTTOM - 0.35), Math.sin(a) * r);
      parts.push(g);
    }
    geo = mergeGeometries(parts);
  } else {
    // A soft-serve swirl: a tube along a cone, thinning toward the top.
    const turns = 6.2, seg = 420, ring = 18;
    const at = (u: number) => {
      const a = u * turns * Math.PI * 2, r = WIDE * 0.72 * (1 - u) ** 1.05;
      return new THREE.Vector3(Math.cos(a) * r, BOTTOM + 0.36 + u * (TOP - BOTTOM - 0.4), Math.sin(a) * r);
    };
    const curve = new THREE.CatmullRomCurve3(Array.from({ length: 260 }, (_, i) => at(i / 259)));
    geo = new THREE.TubeGeometry(curve, seg, 1, ring);
    const p = geo.attributes.position, up = new Float32Array(p.count);
    for (let i = 0; i <= seg; i++) {
      const c = curve.getPointAt(i / seg), u = (c.y - BOTTOM - 0.36) / (TOP - BOTTOM - 0.4);
      const fat = (0.46 * (1 - u) + 0.07) * Math.min(1, 0.25 + i / 14);
      for (let j = 0; j <= ring; j++) {
        const v = i * (ring + 1) + j;
        up[v] = p.getY(v) - c.y;
        p.setXYZ(v, c.x + (p.getX(v) - c.x) * fat, c.y + (p.getY(v) - c.y) * fat, c.z + (p.getZ(v) - c.z) * fat);
      }
    }
    geo.computeVertexNormals();
    paint(geo, (v) => up[v] * 0.5 + 0.45);
    const core = new THREE.ConeGeometry(WIDE * 0.75, TOP - BOTTOM - 0.5, 24);
    core.translate(0, (TOP + BOTTOM) / 2, 0);
    paint(core, () => 0);
    geo = mergeGeometries([geo, core]);
  }
  return new THREE.Mesh(geo, mat);
}

const BAUBLES = [["#b8202e", "#f3d27a"], ["#e9b949", "#b8202e"], ["#f6efe0", "#b8202e"], ["#1f6b45", "#e9b949"], ["#c9d6e6", "#5b7fb5"]];
function stripes(i: number) {
  const [a, b] = BAUBLES[i % 5], c = document.createElement("canvas"), g = c.getContext("2d")!;
  c.width = c.height = 64;
  g.fillStyle = a; g.fillRect(0, 0, 64, 64);
  g.fillStyle = b;
  if (i % 3) for (const y of [16, 29, 42]) { g.beginPath(); for (let x = 0; x <= 64; x += 4) g.lineTo(x, y + (i % 2 ? Math.sin(x * 0.59) * 3 : 0)); for (let x = 64; x >= 0; x -= 4) g.lineTo(x, y + 6 + (i % 2 ? Math.sin(x * 0.59) * 3 : 0)); g.fill(); }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return flat("#ffffff", { map });
}

function ornament(kind: TreeStyle["ornament"], i: number): THREE.Object3D {
  const palette = ["#b8202e", "#e9b949", "#f6efe0", "#c9d6e6", "#a81c2b"];
  const color = palette[i % palette.length];
  if (kind === "baubles") {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.SphereGeometry(i % 4 === 1 ? 0.1 : 0.14, 20, 16), stripes(i)));
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 10), std("#d9b15c", 0.3, 0.9));
    cap.position.y = 0.13;
    g.add(cap);
    return g;
  }
  if (kind === "hearts") return new THREE.Mesh(extrude(heartShape(0.12), 0.05, 0.025), std(color, 0.35));
  if (kind === "bows") return bowMesh(0.27, std(["#b8202e", "#f6efe0", "#e9b949"][i % 3], 0.5));
  const cane = new THREE.CatmullRomCurve3(
    [[0, -0.2], [0, 0], [0, 0.1], [0.04, 0.18], [0.11, 0.19], [0.15, 0.12]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const g = new THREE.TubeGeometry(cane, 48, 0.033, 8);
  const n = g.attributes.position.count, colors = new Float32Array(n * 3);
  const red = new THREE.Color("#d3283c"), white = new THREE.Color("#fff8ee");
  for (let v = 0; v < n; v++) {
    const seg = Math.floor(v / 9), side = (v % 9) / 9;
    ((seg / 48) * 7 + side) % 1 > 0.5 ? red.toArray(colors, v * 3) : white.toArray(colors, v * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return new THREE.Mesh(g, flat("#ffffff", { vertexColors: true }));
}

function topper(kind: TreeStyle["topper"]) {
  const mat = flat("#ffd23f", { emissive: "#ff9d2e", emissiveIntensity: 0 });
  let o: THREE.Object3D;
  if (kind === "star") o = new THREE.Mesh(extrude(starShape(0.34, 0.16), 0.08, 0.05), mat);
  else if (kind === "heart") { mat.color.set("#e0354b"); mat.emissive.set("#ff4a5e"); o = new THREE.Mesh(extrude(heartShape(0.28), 0.1, 0.05), mat); }
  else if (kind === "moon") {
    const s = new THREE.Shape();
    s.absarc(0, 0, 0.33, Math.PI * 0.32, Math.PI * 1.68, false);
    s.absarc(0.17, 0, 0.275, Math.PI * 1.58, Math.PI * 0.42, true);
    o = new THREE.Mesh(extrude(s, 0.08, 0.035), mat);
    o.rotation.z = 0.35;
  } else { mat.color.set("#d3283c"); mat.emissive.set("#ff3b4e"); o = bowMesh(0.75, mat); }
  o.position.y = TOP + 0.24;
  const g = new THREE.Group();
  g.add(o);
  return { group: g, mat };
}

export type TreeBuild = {
  group: THREE.Group;
  bulbs: { position: THREE.Vector3; color: THREE.Color }[];
  topperMat: THREE.MeshToonMaterial;
  candles: { group: THREE.Group; flame: THREE.Group; halo: THREE.Sprite }[];
};

function trunkAndLeaves(leaves: THREE.Mesh) {
  const g = new THREE.Group();
  g.add(leaves, outline(leaves.geometry));
  return g;
}

let haloMap: THREE.CanvasTexture | undefined;
/** The scribbled glow of a painted candle: an orange smudge, a yellow disc and ink rays. */
function haloTexture() {
  if (haloMap) return haloMap;
  const c = document.createElement("canvas"), g = c.getContext("2d")!;
  c.width = c.height = 256;
  g.translate(128, 128);
  g.lineCap = "round";
  const scribble = (color: string, r0: number, r1: number, count: number, width: number, alpha: number) => {
    g.strokeStyle = color; g.lineWidth = width; g.globalAlpha = alpha;
    for (let i = 0; i < count; i++) { const a = Math.random() * 7, r = r0 + Math.random() * (r1 - r0); g.beginPath(); g.arc(0, 0, r, a, a + 0.5 + Math.random()); g.stroke(); }
  };
  scribble("#f0a43a", 78, 116, 90, 6, 0.32);
  g.globalAlpha = 0.95; g.fillStyle = "#ffdf6b";
  g.beginPath(); g.arc(0, 0, 80, 0, 7); g.fill();
  scribble("#fff27a", 10, 80, 90, 6, 0.5);
  g.globalAlpha = 0.85; g.strokeStyle = "#a8501a"; g.lineWidth = 2.4;
  for (let i = 0; i < 34; i++) { const a = (i / 34) * Math.PI * 2, r = 62 + (i % 3) * 9; g.beginPath(); g.moveTo(Math.cos(a) * 30, Math.sin(a) * 30); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke(); }
  haloMap = new THREE.CanvasTexture(c);
  haloMap.colorSpace = THREE.SRGBColorSpace;
  return haloMap;
}

function candle(tint: THREE.Color) {
  const group = new THREE.Group(), stick = new THREE.Group(), flame = new THREE.Group(), h = 0.46;
  const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.05, h, 12), flat("#f8efdc"));
  wax.position.y = h / 2;
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.05, 0.05, 14), flat("#ffd23f"));
  stick.add(wax, cup);
  group.add(bake(stick));
  const tongue = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.04, 0.03], [0.045, 0.07], [0.02, 0.13], [0, 0.18]].map(([x, y]) => new THREE.Vector2(x, y)), 12), new THREE.MeshBasicMaterial({ color: "#f2562e" }));
  flame.add(tongue);
  flame.position.y = h;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTexture(), color: tint.clone().lerp(new THREE.Color("#ffffff"), 0.45), transparent: true, depthWrite: false }));
  halo.position.y = h + 0.12;
  halo.renderOrder = 2;
  tongue.renderOrder = 3;
  group.add(halo, flame);
  flame.visible = halo.visible = false;
  return { group, flame, halo };
}

export function buildTree(style: TreeStyle): TreeBuild {
  const group = new THREE.Group();
  const leaves = foliage(style);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.7, 16), std("#6b4130", 0.9));
  trunk.position.y = 0.4;
  const base = new THREE.Group();
  base.add(trunk);
  group.add(bake(base));

  group.add(trunkAndLeaves(leaves));

  // Drop lights and ornaments onto whatever shape the tree has.
  leaves.updateMatrixWorld(true);
  (leaves.material as THREE.Material).side = THREE.DoubleSide;
  const ray = new THREE.Raycaster();
  const touch = (angle: number, y: number, lift: number) => {
    const out = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    ray.set(out.clone().multiplyScalar(3).setY(y), out.clone().negate());
    const hit = ray.intersectObject(leaves)[0];
    return (hit ? hit.point : new THREE.Vector3(0, y, 0)).addScaledVector(out, lift);
  };

  const palette = LIGHTS[style.lights].map((c) => new THREE.Color(c));
  const bulbs = Array.from({ length: BULBS }, (_, i) => {
    const t = i / (BULBS - 1), climb = 1 - (1 - t) ** 0.6; // even spacing as the cone narrows
    return { position: touch(climb * Math.PI * 2 * 6.5, 0.72 + climb * 3.95, 0.035), color: palette[i % palette.length] };
  });

  const trim = new THREE.Group();
  for (let i = 0; i < 26; i++) {
    const t = 1 - Math.sqrt(1 - (i + 0.5) / 27), a = i * 2.39996 + 0.6;
    const o = ornament(style.ornament, i);
    o.position.copy(touch(a, 0.85 + t * 3.8, 0.07));
    o.rotation.y = Math.PI / 2 - a;
    o.scale.setScalar(1.12 - t * 0.4);
    trim.add(o);
  }
  group.add(bake(trim));

  // One candle per gift. The order winds upward from the front.
  const candles = [[0.15, 0], [0.12, 1.05], [0.16, 2.1], [0.12, 3.14], [0.15, 4.2], [0.12, 5.2], [0.44, 0.5], [0.42, 2.05], [0.46, 3.65], [0.42, 5.2], [0.72, 1.2], [0.7, 4.3]].map(([t, a]) => {
    const c = candle(palette[0].clone().lerp(palette[Math.floor(a * 7) % palette.length], 0.6)), angle = a + 1.1;
    const out = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    c.group.position.copy(out.multiplyScalar(WIDE * (1 - t) * 1.0 + 0.12)).setY(BOTTOM + 0.15 + t * (TOP - BOTTOM));
    group.add(c.group);
    return c;
  });
  const top = topper(style.topper), crown = bake(top.group);
  group.add(crown);
  return { group, bulbs, topperMat: top.mat, candles };
}

// ---------- gifts ----------

const textures = new Map<string, THREE.CanvasTexture>();

function inkFor(paper: string) {
  const c = new THREE.Color(paper), light = c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
  return light > 0.4 ? "#c4175c" : "#fff3d6";
}

export function paintPaper(ctx: CanvasRenderingContext2D, size: number, pattern: GiftLook["pattern"], paper: string) {
  const ink = inkFor(paper), s = size;
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, s, s);
  ctx.fillStyle = ctx.strokeStyle = ink;
  const grid = (n: number, draw: (x: number, y: number) => void) => {
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) draw(((c + (r % 2 ? 0.75 : 0.25)) / n) * s, ((r + 0.5) / n) * s);
  };
  if (pattern === "dots") grid(4, (x, y) => { ctx.beginPath(); ctx.arc(x, y, s * 0.042, 0, 7); ctx.fill(); });
  if (pattern === "stripes") for (let i = 0; i < 6; i++) ctx.fillRect((i / 6) * s, 0, s / 12, s);
  if (pattern === "gingham") {
    ctx.globalAlpha = 0.45;
    for (let i = 0; i < 5; i++) { ctx.fillRect((i / 5) * s, 0, s / 10, s); ctx.fillRect(0, (i / 5) * s, s, s / 10); }
  }
  if (pattern === "tartan") {
    for (const [w, a] of [[0.13, 0.35], [0.03, 0.9]] as const) {
      ctx.globalAlpha = a;
      for (let i = 0; i < 3; i++) {
        const p = ((i + 0.5) / 3) * s - (w * s) / 2 + (w < 0.1 ? s * 0.12 : 0);
        ctx.fillRect(p, 0, w * s, s); ctx.fillRect(0, p, s, w * s);
      }
    }
  }
  if (pattern === "flakes") {
    ctx.lineWidth = s * 0.012; ctx.lineCap = "round";
    grid(3, (x, y) => {
      for (let a = 0; a < 6; a++) {
        ctx.save(); ctx.translate(x, y); ctx.rotate((a * Math.PI) / 3);
        const r = s * 0.095;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, r);
        ctx.moveTo(-r * 0.3, r * 0.9); ctx.lineTo(0, r * 0.58); ctx.lineTo(r * 0.3, r * 0.9);
        ctx.stroke(); ctx.restore();
      }
    });
  }
  if (pattern === "stars") grid(3, (x, y) => {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = s * (i % 2 ? 0.034 : 0.08), a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.fill();
  });
  if (pattern === "hearts") grid(3, (x, y) => {
    const k = s * 0.0095;
    ctx.beginPath(); ctx.moveTo(x, y + 9 * k);
    ctx.bezierCurveTo(x - 4 * k, y + 4 * k, x - 11 * k, y + k, x - 10 * k, y - 5 * k);
    ctx.bezierCurveTo(x - 9 * k, y - 11 * k, x - 2 * k, y - 11 * k, x, y - 5 * k);
    ctx.bezierCurveTo(x + 2 * k, y - 11 * k, x + 9 * k, y - 11 * k, x + 10 * k, y - 5 * k);
    ctx.bezierCurveTo(x + 11 * k, y + k, x + 4 * k, y + 4 * k, x, y + 9 * k); ctx.fill();
  });
  if (pattern === "eyes") grid(3, (x, y) => {
    const w = s * 0.12;
    ctx.fillStyle = "#fff3d6"; ctx.strokeStyle = INK; ctx.lineWidth = s * 0.014;
    ctx.beginPath(); ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x, y - w * 1.15, x + w, y); ctx.quadraticCurveTo(x, y + w * 1.15, x - w, y); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y, w * 0.4, 0, 7); ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function paperMaterial(look: GiftLook) {
  const paper = hexOf(GIFT.paper, look.paper);
  if (look.pattern === "plain") return std(paper, 0.7);
  if (look.pattern === "foil") return new THREE.MeshStandardMaterial({ color: paper, roughness: 0.2, metalness: 0.7 });
  const key = look.pattern + paper;
  let map = textures.get(key);
  if (!map) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    paintPaper(canvas.getContext("2d")!, 256, look.pattern, paper);
    map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    textures.set(key, map);
  }
  return flat("#ffffff", { map });
}

export type GiftBuild = { group: THREE.Group; lid: THREE.Group; glow: THREE.Mesh; height: number };

const SIZES: Record<GiftLook["shape"], [number, number, number]> = {
  cube: [0.52, 0.5, 0.52], tall: [0.4, 0.74, 0.4], flat: [0.66, 0.28, 0.5], round: [0.56, 0.44, 0.56],
};

/** A toy soldier's drum: coloured band, gold cord, and snow melting over the top edge. */
export function drumTexture(band: string) {
  const c = document.createElement("canvas"), g = c.getContext("2d")!;
  c.width = 2048; c.height = 150;
  g.fillStyle = band; g.fillRect(0, 0, 2048, 150);
  g.lineJoin = g.lineCap = "round";
  for (const [w, color] of [[17, INK], [9, "#e9b949"]] as const) {
    g.lineWidth = w; g.strokeStyle = color; g.beginPath();
    for (let x = 0; x <= 2048; x += 64) g.lineTo(x, (x / 64) % 2 ? 26 : 136);
    g.stroke();
  }
  g.lineWidth = 5; g.strokeStyle = INK;
  for (let x = 0; x <= 2048; x += 128) { g.fillStyle = "#e9b949"; g.beginPath(); g.arc(x, 132, 11, 0, 7); g.fill(); g.stroke(); }
  g.fillStyle = "#f6f8fb"; g.beginPath(); g.moveTo(0, -8);
  g.lineTo(0, 20);
  for (let x = 0, i = 0; x < 2048; x += 64, i++) g.bezierCurveTo(x + 8, 34 + (i * 7) % 5 * 9, x + 46, 34 + (i * 7) % 5 * 9, x + 64, 20);
  g.lineTo(2048, -8); g.fill(); g.stroke();
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

export function buildGift(look: GiftLook): GiftBuild {
  const [w, h, d] = SIZES[look.shape], round = look.shape === "round";
  const lidH = Math.min(0.14, h * 0.32), bodyH = h - lidH;
  const paper = paperMaterial(look);
  const metal = look.ribbon === "gold" || look.ribbon === "silver";
  const ribbon = std(hexOf(GIFT.ribbon, look.ribbon), metal ? 0.3 : 0.5, metal ? 0.65 : 0);
  const block = (ww: number, hh: number, dd: number, m: THREE.Material) =>
    new THREE.Mesh(round && m === paper ? new THREE.CylinderGeometry(ww / 2, ww / 2, hh, 40) : new THREE.BoxGeometry(ww, hh, dd), m);

  const group = new THREE.Group(), shell = new THREE.Group(), cap = new THREE.Group();
  const body = block(w, bodyH, d, paper);
  body.position.y = bodyH / 2;
  shell.add(body);
  for (const [bw, bd] of [[w + 0.015, 0.085], [0.085, d + 0.015]]) {
    const b = block(bw, bodyH, bd, ribbon);
    b.position.y = bodyH / 2 - 0.002;
    shell.add(b);
    const l = block(bw + 0.03, lidH + 0.012, bd, ribbon);
    l.position.y = lidH / 2;
    cap.add(l);
  }
  const cover = block(w + 0.035, lidH, d + 0.035, paper);
  cover.position.y = lidH / 2;
  cap.add(cover);

  const top = new THREE.Group();
  top.position.y = lidH;
  if (look.topping === "bow") {
    for (const r of [0.35, 0.35 + Math.PI / 2]) { const b = bowMesh(0.3, ribbon); b.rotation.y = r; b.position.y = 0.045; b.scale.y = 0.85; top.add(b); }
  } else if (look.topping === "pompom") {
    const strand = new THREE.ConeGeometry(0.02, 0.17, 5);
    strand.translate(0, 0.085, 0);
    for (let i = 0; i < 70; i++) {
      const y = 1 - (i / 70) * 1.1, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996;
      const m = new THREE.Mesh(strand, ribbon);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r).normalize());
      m.position.y = 0.06;
      top.add(m);
    }
  } else if (look.topping === "bell") {
    const gold = std("#e6b04a", 0.25, 0.8);
    const bell = new THREE.Mesh(new THREE.LatheGeometry(
      [[0, 0.21], [0.05, 0.2], [0.075, 0.15], [0.085, 0.07], [0.125, 0.02], [0.12, 0], [0, 0.02]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 28), gold);
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.012, 8, 16), gold);
    loop.position.y = 0.23;
    top.add(bell, loop);
  } else {
    const leaf = new THREE.Shape();
    leaf.moveTo(0, 0);
    for (const [cx, cy, x, y] of [[0.05, 0.01, 0.08, 0.06], [0.1, 0.05, 0.16, 0.07], [0.18, 0.04, 0.25, 0], [0.18, -0.04, 0.16, -0.07], [0.1, -0.05, 0.08, -0.06], [0.05, -0.01, 0, 0]])
      leaf.quadraticCurveTo(cx, cy, x, y);
    const green = std("#2c7a4b", 0.4);
    for (const a of [0.3, 2.5, 4.4]) {
      const m = new THREE.Mesh(new THREE.ExtrudeGeometry(leaf, { depth: 0.02, bevelEnabled: false }), green);
      m.rotation.set(-Math.PI / 2 + 0.15, 0, a);
      m.position.y = 0.02;
      top.add(m);
    }
    for (let i = 0; i < 3; i++) {
      const berry = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), std("#d3203a", 0.25));
      berry.position.set(Math.cos(i * 2.1) * 0.04, 0.055, Math.sin(i * 2.1) * 0.04);
      top.add(berry);
    }
  }
  cap.add(top);
  const lid = bake(cap);
  lid.position.y = bodyH;
  group.add(bake(shell), lid);

  const glow = new THREE.Mesh(
    round ? new THREE.CircleGeometry(w / 2 - 0.03, 32) : new THREE.PlaneGeometry(w - 0.05, d - 0.05),
    new THREE.MeshBasicMaterial({ color: "#ffe53b" }));
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = bodyH + 0.004;
  glow.visible = false;
  group.add(glow);
  return { group, lid, glow, height: h };
}
