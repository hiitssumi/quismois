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

const std = (color: string, roughness = 0.6, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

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
  const tip = base.clone().lerp(new THREE.Color("#ffffff"), style.color === "snow" ? 0.6 : 0.045);
  const deep = base.clone().multiplyScalar(0.5);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });
  let geo: THREE.BufferGeometry;

  const paint = (g: THREE.BufferGeometry, at: (i: number) => number) => {
    const n = g.attributes.position.count, colors = new Float32Array(n * 3), c = new THREE.Color();
    for (let i = 0; i < n; i++) c.lerpColors(deep, tip, THREE.MathUtils.clamp(at(i), 0, 1)).toArray(colors, i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return g;
  };

  if (style.shape === "tiered") {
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
      const g = new THREE.SphereGeometry(size, 14, 10);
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

function ornament(kind: TreeStyle["ornament"], i: number): THREE.Object3D {
  const palette = ["#d3283c", "#e6b04a", "#fff1dc", "#f29ab4"];
  const color = palette[i % palette.length];
  if (kind === "baubles") {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.125, 20, 16), std(color, 0.18, 0.45)));
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 10), std("#d9b15c", 0.3, 0.9));
    cap.position.y = 0.13;
    g.add(cap);
    return g;
  }
  if (kind === "hearts") return new THREE.Mesh(extrude(heartShape(0.12), 0.05, 0.025), std(color, 0.35));
  if (kind === "bows") return bowMesh(0.27, std(["#d3283c", "#fff1dc", "#e6b04a"][i % 3], 0.5));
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
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35 }));
}

function topper(kind: TreeStyle["topper"]) {
  const mat = new THREE.MeshStandardMaterial({ color: "#eeb74b", roughness: 0.28, metalness: 0.55, emissive: "#ffb52e", emissiveIntensity: 0 });
  let o: THREE.Object3D;
  if (kind === "star") o = new THREE.Mesh(extrude(starShape(0.34, 0.16), 0.08, 0.05), mat);
  else if (kind === "heart") { mat.color.set("#e0354b"); mat.emissive.set("#ff4a5e"); mat.metalness = 0.1; o = new THREE.Mesh(extrude(heartShape(0.28), 0.1, 0.05), mat); }
  else if (kind === "moon") {
    const s = new THREE.Shape();
    s.absarc(0, 0, 0.33, Math.PI * 0.32, Math.PI * 1.68, false);
    s.absarc(0.17, 0, 0.275, Math.PI * 1.58, Math.PI * 0.42, true);
    o = new THREE.Mesh(extrude(s, 0.08, 0.035), mat);
    o.rotation.z = 0.35;
  } else { mat.color.set("#d3283c"); mat.emissive.set("#ff3b4e"); mat.metalness = 0.05; mat.roughness = 0.5; o = bowMesh(0.75, mat); }
  const g = new THREE.Group();
  g.add(o);
  g.position.y = TOP + 0.24;
  return { group: g, mat };
}

export type TreeBuild = {
  group: THREE.Group;
  bulbs: { position: THREE.Vector3; color: THREE.Color }[];
  topperMat: THREE.MeshStandardMaterial;
};

export function buildTree(style: TreeStyle): TreeBuild {
  const group = new THREE.Group();
  const leaves = foliage(style);
  group.add(leaves);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.7, 16), std("#6b4130", 0.9));
  trunk.position.y = 0.4;
  group.add(trunk);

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

  for (let i = 0; i < 26; i++) {
    const t = 1 - Math.sqrt(1 - (i + 0.5) / 27), a = i * 2.39996 + 0.6;
    const o = ornament(style.ornament, i);
    o.position.copy(touch(a, 0.85 + t * 3.8, 0.07));
    o.rotation.y = Math.PI / 2 - a;
    o.scale.setScalar(1.12 - t * 0.4);
    group.add(o);
  }
  const top = topper(style.topper);
  group.add(top.group);
  return { group: shadowed(group), bulbs, topperMat: top.mat };
}

// ---------- gifts ----------

const textures = new Map<string, THREE.CanvasTexture>();

function inkFor(paper: string) {
  const c = new THREE.Color(paper), light = c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
  return light > 0.42 ? "#b8283a" : "#fff3df";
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
  ctx.globalAlpha = 1;
}

function paperMaterial(look: GiftLook) {
  const paper = hexOf(GIFT.paper, look.paper);
  if (look.pattern === "plain") return std(paper, 0.7);
  if (look.pattern === "foil") return std(paper, 0.24, 0.75);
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
  return new THREE.MeshStandardMaterial({ map, roughness: 0.55 });
}

export type GiftBuild = { group: THREE.Group; lid: THREE.Group; glow: THREE.Mesh; height: number };

const SIZES: Record<GiftLook["shape"], [number, number, number]> = {
  cube: [0.52, 0.5, 0.52], tall: [0.4, 0.74, 0.4], flat: [0.66, 0.28, 0.5], round: [0.56, 0.44, 0.56],
};

export function buildGift(look: GiftLook): GiftBuild {
  const [w, h, d] = SIZES[look.shape], round = look.shape === "round";
  const lidH = Math.min(0.14, h * 0.32), bodyH = h - lidH;
  const paper = paperMaterial(look);
  const metal = look.ribbon === "gold" || look.ribbon === "silver";
  const ribbon = std(hexOf(GIFT.ribbon, look.ribbon), metal ? 0.3 : 0.5, metal ? 0.65 : 0);
  const block = (ww: number, hh: number, dd: number, m: THREE.Material) =>
    new THREE.Mesh(round && m === paper ? new THREE.CylinderGeometry(ww / 2, ww / 2, hh, 40) : new THREE.BoxGeometry(ww, hh, dd), m);

  const group = new THREE.Group(), lid = new THREE.Group();
  const body = block(w, bodyH, d, paper);
  body.position.y = bodyH / 2;
  group.add(body);
  for (const [bw, bd] of [[w + 0.015, 0.085], [0.085, d + 0.015]]) {
    const b = block(bw, bodyH, bd, ribbon);
    b.position.y = bodyH / 2 - 0.002;
    group.add(b);
    const l = block(bw + 0.03, lidH + 0.012, bd, ribbon);
    l.position.y = lidH / 2;
    lid.add(l);
  }
  const cover = block(w + 0.035, lidH, d + 0.035, paper);
  cover.position.y = lidH / 2;
  lid.add(cover);
  lid.position.y = bodyH;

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
  lid.add(top);
  group.add(lid);

  const glow = new THREE.Mesh(
    round ? new THREE.CircleGeometry(w / 2 - 0.03, 32) : new THREE.PlaneGeometry(w - 0.05, d - 0.05),
    new THREE.MeshBasicMaterial({ color: "#ffe2a0", toneMapped: false }));
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = bodyH + 0.004;
  glow.visible = false;
  shadowed(group);
  group.add(glow);
  return { group, lid, glow, height: h };
}
