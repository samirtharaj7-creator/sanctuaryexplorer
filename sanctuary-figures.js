// People and animals for the guided sanctuary scenes.
// Built from sculpted primitives, in cubits (a person is about 3.9 cubits tall). Figures face +z.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";

const R = Math.random;

// ---------- shared textures and materials ----------
const cache = new Map();
function once(key, make) {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
}
function canvasTexture(w, h, draw, repeat = [1, 1]) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  return t;
}
const weave = () =>
  once("weave", () =>
    canvasTexture(128, 128, (g, w, h) => {
      g.fillStyle = "#f6f3ec";
      g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(0,0,0,${R() * 0.07})`; g.fillRect(0, y, w, 1); }
      for (let x = 0; x < w; x += 2) { g.fillStyle = `rgba(255,255,255,${R() * 0.1})`; g.fillRect(x, 0, 1, h); }
    }, [2, 2])
  );
const fur = () =>
  once("fur", () =>
    canvasTexture(256, 256, (g, w, h) => {
      g.fillStyle = "#f2efe9";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) {
        const x = R() * w, y = R() * h, l = 6 + R() * 14;
        g.strokeStyle = R() < 0.5 ? `rgba(0,0,0,${R() * 0.14})` : `rgba(255,255,255,${R() * 0.2})`;
        g.lineWidth = 1;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 3, y + l); g.stroke();
      }
    }, [3, 2])
  );
function stripes(colors, key, bands = 1) {
  return once(`stripes-${key}`, () =>
    canvasTexture(256, 64, (g, w, h) => {
      const bw = w / (colors.length * bands);
      for (let i = 0; i < colors.length * bands; i++) { g.fillStyle = colors[i % colors.length]; g.fillRect(i * bw, 0, bw + 1, h); }
      for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(0,0,0,${R() * 0.08})`; g.fillRect(0, y, w, 1); }
    })
  );
}

function cloth(color, double = false) {
  return once(`cloth-${color}-${double}`, () =>
    new THREE.MeshStandardMaterial({ color, map: weave(), roughness: 0.93, side: double ? THREE.DoubleSide : THREE.FrontSide })
  );
}
const skinMat = color => once(`skin-${color}`, () => new THREE.MeshStandardMaterial({ color, roughness: 0.6 }));
const plain = (color, rough = 0.8, metal = 0, double = false) =>
  once(`plain-${color}-${rough}-${metal}-${double}`, () =>
    new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, side: double ? THREE.DoubleSide : THREE.FrontSide })
  );
const GOLD = () => plain(0xe2b553, 0.28, 1);
const BRONZE = () => plain(0xa8692f, 0.45, 0.85);

// ---------- geometry helpers ----------
const SPHERE = new THREE.SphereGeometry(1, 28, 20);
const SPHERE_LO = new THREE.SphereGeometry(1, 14, 10);
function mesh(parent, geo, mat, x = 0, y = 0, z = 0, scale = null) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (scale) m.scale.set(...scale);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
const cyl = (rt, rb, h, seg = 16, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
function ellipsoid(parent, mat, rx, ry, rz, x = 0, y = 0, z = 0, lo = false) {
  return mesh(parent, lo ? SPHERE_LO : SPHERE, mat, x, y, z, [rx, ry, rz]);
}

// a long linen band wound round and round the head, each turn lapping the one below, as the priests'
// caps were wound (Exodus 28:40; 39:28). radius(h) shapes the cap; each turn is a soft roll of cloth.
function woundCap(turns, h0, h1, width, radius, roll = 0.014, tilt = 0.012) {
  const N = Math.round(turns * 60), M = 6;
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = Math.PI + t * turns * Math.PI * 2; // the band starts and ends at the back
    const hc = h0 + (h1 - h0) * t;
    for (let j = 0; j <= M; j++) {
      const sj = j / M - 0.5;
      // the turns cross: each one dips over the brow and rises behind, the next the other way
      const h = hc + sj * width + tilt * Math.cos(a * 0.5 - Math.PI * 0.5);
      const r = radius(h) + roll * Math.cos(Math.PI * sj);
      pos.push(Math.sin(a) * r, h, Math.cos(a) * r);
      uv.push(t * turns * 4, j / M);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const k = i * (M + 1) + j;
    idx.push(k, k + 1, k + M + 1, k + 1, k + M + 2, k + M + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// a strip of cloth hanging along a path (path(v) -> [x, y, z] for v from 0 at the top to 1),
// narrowing from w0 to w1, with a soft fold across it
function hangingStrip(path, w0, w1, segs = 22) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const v = i / segs, [x, y, z] = path(v), w = w0 + (w1 - w0) * v;
    for (const sj of [-0.5, 0, 0.5]) {
      pos.push(x + sj * w, y, z + 0.008 * Math.cos(sj * Math.PI) - 0.004);
      uv.push(sj + 0.5, v * 3);
    }
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < 2; j++) {
    const k = i * 3 + j;
    idx.push(k, k + 3, k + 1, k + 1, k + 3, k + 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// a garment surface fitted to the body: rows of [height, half width, front, back], each ring an ellipse
// whose front and back can differ (the chest stands further forward than the back); angle 0 is the front
function fittedSurface(rows, { segs = 64, from = 0, to = Math.PI * 2, folds = 0, amp = 0 } = {}) {
  const pos = [], uv = [], idx = [];
  rows.forEach(([y, hx, f, b], i) => {
    const deep = rows.length > 1 ? i / (rows.length - 1) : 0;
    for (let j = 0; j <= segs; j++) {
      const a = from + (to - from) * j / segs, c = Math.cos(a);
      const k = 1 + amp * deep * Math.sin(folds * a);
      pos.push(Math.sin(a) * hx * k, y, c * (c >= 0 ? f : b) * k);
      uv.push(j / segs * (to - from) / Math.PI, deep);
    }
  });
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < segs; j++) {
    const a = i * (segs + 1) + j, b = a + segs + 1;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// a flat strap of the given width along a path of points, lying across x
function ribbon(path, width) {
  const pos = [], uv = [], idx = [];
  path.forEach(([x, y, z], i) => {
    pos.push(x - width / 2, y, z, x + width / 2, y, z);
    uv.push(0, i / 6, 1, i / 6);
  });
  for (let i = 0; i < path.length - 1; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// a lathe whose surface has soft folds that deepen toward the hem
function foldedLathe(profile, { folds = 12, amp = 0.02, segs = 44, flare = 1, phiStart = 0, phiLength = Math.PI * 2 } = {}) {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segs, phiStart, phiLength);
  const p = g.attributes.position;
  const ys = profile.map(q => q[1]);
  const top = Math.max(...ys), bot = Math.min(...ys);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const r = Math.hypot(x, z);
    if (r < 1e-4) continue;
    const a = Math.atan2(x, z);
    const w = Math.pow(Math.max(0, Math.min(1, (top - y) / (top - bot || 1))), flare);
    const f = 1 + (amp * w * (Math.sin(a * folds) + 0.45 * Math.sin(a * folds * 2 + 1.7))) / r;
    p.setX(i, x * f);
    p.setZ(i, z * f);
  }
  g.computeVertexNormals();
  return g;
}

// a tapered tube along a curve (horns)
function taperedTube(points, r0, r1, seg = 18) {
  const curve = new THREE.CatmullRomCurve3(points);
  const g = new THREE.TubeGeometry(curve, seg, 1, 10, false);
  const p = g.attributes.position;
  const radial = 11;
  for (let i = 0; i <= seg; i++) {
    const c = curve.getPointAt(i / seg);
    const r = r0 + (r1 - r0) * (i / seg);
    for (let j = 0; j < radial; j++) {
      const k = i * radial + j;
      p.setXYZ(k, c.x + (p.getX(k) - c.x) * r, c.y + (p.getY(k) - c.y) * r, c.z + (p.getZ(k) - c.z) * r);
    }
  }
  g.computeVertexNormals();
  return g;
}

// ---------- sprinkled blood ----------
// Drops flung from a finger: they fly, fall, and leave small marks where they land.
const AXIS_X = new THREE.Vector3(1, 0, 0);
function castDrops(root) {
  const N = 56, mat = once("blood-drop", () => new THREE.MeshPhysicalMaterial({ color: 0x6b0808, roughness: 0.15, clearcoat: 1 }));
  const fly = new THREE.InstancedMesh(once("drop-shape", () => new THREE.SphereGeometry(1, 10, 8)), mat, N);
  const mark = new THREE.InstancedMesh(once("mark-shape", () => new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2)), once("blood-mark", () => new THREE.MeshStandardMaterial({ color: 0x4a0707, roughness: 0.3, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), 160);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), none = new THREE.Matrix4().makeScale(0, 0, 0), up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), at = new THREE.Vector3();
  const list = [];
  let marks = 0, next = 0;
  for (const x of [fly, mark]) { x.frustumCulled = false; x.receiveShadow = true; root.add(x); }
  const clear = () => { list.length = 0; marks = 0; for (let i = 0; i < N; i++) fly.setMatrixAt(i, none); for (let i = 0; i < 160; i++) mark.setMatrixAt(i, none); fly.instanceMatrix.needsUpdate = mark.instanceMatrix.needsUpdate = true; };
  clear();
  return {
    clear,
    cast(from, land) {
      for (let i = 0; i < 18; i++) list.push({ slot: next++ % N, p: from.clone(), v: new THREE.Vector3((R() - 0.5) * 0.9, 0.5 + R() * 1.1, 1.5 + R() * 1.9), size: 0.011 + R() * R() * 0.016, wait: R() * 0.12, land });
      while (list.length > N) list.shift();
    },
    update(dt) {
      if (!list.length) return;
      for (let i = list.length - 1; i >= 0; i--) {
        const d = list[i];
        if ((d.wait -= dt) > 0) continue;
        d.v.y -= 7.5 * dt;
        d.p.addScaledVector(d.v, dt);
        const floor = d.land ? d.land(root.localToWorld(at.copy(d.p))) : 0;
        if (d.p.y <= floor) {
          m4.compose(at.set(d.p.x, floor + 0.012, d.p.z), q.setFromAxisAngle(up, Math.atan2(d.v.x, d.v.z)), sc.set(d.size * 1.5, 1, d.size * 2.3));
          mark.setMatrixAt(marks++ % 160, m4); mark.instanceMatrix.needsUpdate = true;
          fly.setMatrixAt(d.slot, none); list.splice(i, 1);
          continue;
        }
        fly.setMatrixAt(d.slot, m4.compose(d.p, q.setFromUnitVectors(up, dir.copy(d.v).normalize()), sc.set(d.size, d.size * 1.7, d.size)));
      }
      fly.instanceMatrix.needsUpdate = true;
    }
  };
}

// a rough piece of meat
function lump(n) {
  const g = new THREE.IcosahedronGeometry(0.058, 3), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1 + 0.16 * Math.sin(v.x * 46 + n * 2) + 0.13 * Math.sin(v.y * 58 + n * 3.1) + 0.1 * Math.sin(v.z * 73 + n);
    p.setXYZ(i, v.x * k * 1.3, v.y * k * 0.72, v.z * k);
  }
  g.computeVertexNormals();
  return g;
}

// ---------- people ----------
const POSES = {
  stand: { spine: 0, head: 0, aL: [0.04, 0.1], aR: [0.04, 0.1], eL: -0.14, eR: -0.14 },
  walk: { spine: 0.04, head: 0.04, aL: [0.04, 0.08], aR: [0.04, 0.08], eL: -0.2, eR: -0.2 },
  // waiting at his post, head bowed, the arms down at his sides and the fingers loose
  attend: { spine: 0.04, head: 0.3, aL: [0.02, 0.09], aR: [0.02, 0.09], eL: -0.22, eR: -0.22, cL: 0.35, cR: 0.35 },
  // the right hand resting over the left, before him
  reverent: { spine: 0.05, head: 0.32, level: true, wide: 0.9, toL: [-0.12, 0.06, 0.84], toR: [0.1, 0, 0.8], hL: [0, 0.45, 0.7], hR: [0, -0.35, -0.75], cL: 0.55, cR: 0.5 },
  bow: { spine: 0.5, head: 0.38, aL: [-0.18, 0.02], aR: [-0.18, 0.02], eL: -0.25, eR: -0.25 },
  handsOn: { spine: 0.62, head: 0.28, aL: [-0.92, -0.18], aR: [-0.92, -0.18], eL: -0.38, eR: -0.38 },
  // An offering's head takes one hand (Leviticus 1:4; 4:4, 33); both are laid only on the live goat (16:21), as above.
  // Then the same bent lower for a lamb, and reaching higher for a bull.
  handOn: { spine: 0.62, head: 0.28, aL: [-0.92, -0.1], aR: [-0.5, 0.06], eL: -0.38, eR: -0.3 },
  handsOnLow: { spine: 1.05, head: 0.3, aL: [-1.05, -0.1], aR: [-0.9, 0.06], eL: -0.15, eR: -0.3 },
  handsOnHigh: { spine: 0.18, head: 0.05, aL: [-1.3, -0.1], aR: [-0.12, 0.08], eL: -0.25, eR: -0.22 },
  receive: { spine: 0.05, head: 0.16, aL: [-0.72, 0.14], aR: [-0.72, 0.14], eL: -0.8, eR: -0.8 },
  // Poses that hold something name where each wrist goes (in cubits from the base of the spine: across, up, out), how the
  // hand turns there and how far the fingers close. "L" is the arm on the figure's own right.
  carryBasin: { spine: 0.02, head: 0.2, wide: 0.9, toL: [-0.26, 0.07, 0.82], toR: [0.26, 0.07, 0.82], hL: [0, -0.85, 0.3], hR: [0, 0.85, -0.3], cL: 0.28, cR: 0.28, fR: [-0.2, 0.1, 0, 0.2, 0.6], fL: [0.1, 0.1, 0.1, 0.2, 0.6], prop: "basin", bowl: [0, 0.2, 0.98] },
  // Kneeling: the figure sinks until the robe meets the ground. `level`: the points are given across, up and out
  // from the base of the spine without its lean.
  // a day's manna in a bowl, small and white like coriander seed (Exodus 16:31)
  manna: { spine: 0.02, head: 0.24, wide: 0.9, toL: [-0.26, 0.07, 0.82], toR: [0.26, 0.07, 0.82], hL: [0, -0.85, 0.3], hR: [0, 0.85, -0.3], cL: 0.28, cR: 0.28, fR: [-0.2, 0.1, 0, 0.2, 0.6], fL: [0.1, 0.1, 0.1, 0.2, 0.6], prop: "basin", bowl: [0, 0.2, 0.98], manna: true },
  // by the offering, the bowl held low to receive the blood
  collect: { spine: 0.62, head: 0.2, sink: 1, hip: -0.22, knee: 1.78, foot: 1.15, level: true, toL: [-0.26, -0.65, 0.8], toR: [0.26, -0.65, 0.8], hL: [-0.15, -0.85, 0.3], hR: [-0.15, 0.85, -0.3], cL: 0.28, cR: 0.28, fR: [-0.2, 0.5, 0.4, 0.5, 0.8], fL: [-0.2, 0.5, 0.4, 0.5, 0.8], prop: "basin", bowl: [0, -0.52, 0.96] },
  // upright at the end of a table of slaying, the bowl held close against its edge
  collectTable: { spine: 0.26, head: 0.42, level: true, wide: 0.8, toL: [-0.26, -0.49, 0.76], toR: [0.26, -0.49, 0.76], hL: [-0.17, -0.85, 0.3], hR: [-0.17, 0.85, -0.3], cL: 0.28, cR: 0.28, fR: [-0.2, 0.2, 0.2, 0.4, 0.8], fL: [-0.2, 0.2, 0.2, 0.4, 0.8], prop: "basin", bowl: [0, -0.36, 0.92] },
  // the worshipper over his offering on the table: the left hand still on it, the knife in the right, lowered
  slay: { spine: 0.34, head: 0.4, level: true, toL: [-0.5, -0.42, 0.5], toR: [0.1, -0.2, 1.0], hL: [0.25, 0.5, 0], hR: [0.35, -0.9, 0], cL: 1.15, cR: 0.3, fL: [1, 1.35, 1.4, 1.4, 1.4], prop: "knife" },
  // the worshipper's right hand laid on the head of the lamb, the left resting on his knee
  kneelHands: { spine: 0.3, head: 0.42, sink: 1, hip: -0.22, knee: 1.78, foot: 1.15, level: true, toL: [-0.05, 0.22, 0.7], toR: [0.26, -0.12, 0.5], hL: [0.05, 0.9, 0], hR: [0.1, -0.9, 0], cL: 0.25, cR: 0.35 },
  // his holy portion (Leviticus 6:26): the bowl of meat held before him in both hands, his head bowed over it
  eat: { spine: 0.04, head: 0.34, wide: 0.9, toL: [-0.26, 0.11, 0.82], toR: [0.26, 0.11, 0.82], hL: [0, -0.85, 0.3], hR: [0, 0.85, -0.3], cL: 0.28, cR: 0.28, fR: [-0.2, 0, 0, 0.1, 0.3], fL: [0.5, 0, 0, 0.1, 0.3], prop: "basin", bowl: [0, 0.24, 0.98], meal: true },
  // the bowl on one hand; the finger of the right hand dipped in it and the blood sprinkled, seven times
  // the same at the altar of incense, whose horns stand no higher than his breast
  anointLow: { spine: 0.2, head: 0.3, toL: [-0.27, 0.5, 0.74], toR: [0.26, 0.07, 0.88], wide: 0.9, hL: [0.9, 0, 0], hR: [0, 0.85, -0.3], cL: 0.3, cR: 0.22, fR: [-0.2, 0.1, 0.1, 0.3, 0.5], prop: "basin", bowl: [0, 0.2, 1.04], act: "anointLow" },
  // both hands about the loaves as he sets them in order
  setBread: { spine: 0.24, head: 0.3, wide: 0.8, toL: [-0.3, 0.06, 0.84], toR: [0.3, 0.06, 0.84], hL: [0.4, -0.5, 0.3], hR: [0.4, 0.5, -0.3], cL: 0.25, cR: 0.25 },
  sprinkle: { spine: 0.06, head: 0.24, toL: [-0.27, 0.5, 0.74], toR: [0.26, 0.07, 0.88], wide: 0.9, hL: [0.9, 0, 0], hR: [0, 0.85, -0.3], cL: 0.3, cR: 0.22, fR: [-0.2, 0.1, 0.1, 0.3, 0.5], prop: "basin", bowl: [0, 0.2, 1.04], act: "sprinkle" },
  // the same, but put with the finger on a horn of the altar
  anoint: { spine: 0.08, head: 0.1, toL: [-0.27, 0.5, 0.74], toR: [0.26, 0.07, 0.88], wide: 0.9, hL: [0.9, 0, 0], hR: [0, 0.85, -0.3], cL: 0.3, cR: 0.22, fR: [-0.2, 0.1, 0.1, 0.3, 0.5], prop: "basin", bowl: [0, 0.2, 1.04], act: "anoint" },
  wash: { spine: 0.34, head: 0.4, level: true, wide: 0.8, toL: [-0.09, 0.1, 1.02], toR: [0.1, 0.16, 0.94], hL: [0.3, 0.5, 0.5], hR: [0.3, -0.5, -0.5], cL: 0.35, cR: 0.35 },
  // a gold pitcher of oil raised to the lamps, one hand at its neck and the other under it
  tend: { spine: 0.04, head: 0.02, level: true, wide: 0.9, toL: [-0.18, 0.56, 0.9], toR: [0.12, 0.8, 0.84], hL: [0, -0.9, 0.4], hR: [0, 0, -0.5], cL: 0.3, cR: 0.75, prop: "jug", bowl: [-0.06, 0.68, 1.1] },
  // the fire pan held level before him, its handle lying across both palms
  censer: { spine: 0.03, head: 0.2, wide: 1.2, toL: [-0.028, 0.166, 0.88], toR: [0.067, 0.225, 1.08], hL: [0.52, -1.06, -0.07], hR: [0.4, 0.91, 0.26], cL: 0.75, cR: 0.75, fR: [0.7, 1.2, 1.3, 1.5, 0.5], fL: [1.3, 0.9, 1.2, 1.2, 0.5], prop: "censer", bowl: [0, 0.25, 1.66] },
  lead: { spine: 0.04, head: 0.04, aL: [0.04, 0.08], aR: [-0.38, 0.12], eL: -0.2, eR: -0.25 },
  pray: { spine: 0.02, head: -0.22, aL: [-1.2, 0.35], aR: [-1.2, 0.35], eL: -0.9, eR: -0.9 },
  // seated on a low stool, spinning: the right hand holds up the distaff with its hank of goats' hair, the left
  // draws the fibre down to the spindle twirling below it (Exodus 35:25-26)
  spin: { spine: 0.14, head: 0.36, sink: 0.95, hip: -1.48, knee: 1.5, level: true, toL: [-0.06, 0.62, 0.62], toR: [0.36, 0.82, 0.5], hL: [0.3, 0, 0], hR: [-0.3, 0, 0], cL: 0.45, cR: 0.8, prop: "spindle", seat: true, act: "spin" }
};

// the right hand through one sprinkling: [seconds, wrist, turn of the hand, close of the fingers]
const ACTS = {
  // the drafting hand pinches fibre near the distaff, draws it down, lets the twist run up, and goes back
  spin: { every: 2.6, at: [[0, [0.04, 0.86, 0.5], [0.2, 0, 0], 0.7], [0.5, [0.02, 0.82, 0.52], [0.35, 0, 0], 0.75], [1.5, [-0.08, 0.5, 0.64], [0.3, 0, 0], 0.4], [2.0, [-0.08, 0.48, 0.64], [0.3, 0.4, 0], 0.4], [2.6, [0.04, 0.86, 0.5], [0.2, 0, 0], 0.7]] },
  sprinkle: { every: 3.4, at: [[0, [-0.17, 0.5, 0.72], [1.15, 0, 0], 0.35], [0.45, [-0.11, 0.37, 0.9], [1.25, 0, 0], 0.35], [0.95, [-0.31, 0.62, 0.68], [0.2, 0, 0], 0.35], [1.3, [-0.37, 0.66, 1.1], [-0.35, 0, 0], 0.12], [2.7, [-0.35, 0.62, 1.04], [-0.1, 0, 0], 0.2], [3.4, [-0.17, 0.5, 0.72], [1.15, 0, 0], 0.35]], cast: 1.2 },
  anointLow: { every: 5.2, at: [[0, [-0.17, 0.5, 0.72], [1.15, 0, 0], 0.35], [0.5, [-0.11, 0.37, 0.9], [1.25, 0, 0], 0.35], [1.1, [-0.25, 0.4, 0.98], [0.5, 0, 0], 0.3], [1.6, [-0.15, 0.06, 1.1], [0.6, 0, 0], 0.25], [4.1, [-0.11, 0.01, 1.1], [0.65, 0, 0], 0.25], [4.7, [-0.25, 0.36, 0.92], [0.6, 0, 0], 0.3], [5.2, [-0.17, 0.5, 0.72], [1.15, 0, 0], 0.35]] },
  anoint: { every: 5.2, at: [[0, [-0.17, 0.5, 0.72], [1.15, 0, 0], 0.35], [0.5, [-0.11, 0.37, 0.9], [1.25, 0, 0], 0.35], [1.1, [-0.25, 0.74, 1.02], [0.1, 0, 0], 0.3], [1.6, [-0.15, 0.72, 1.1], [0.25, 0, 0], 0.25], [4.1, [-0.11, 0.66, 1.1], [0.3, 0, 0], 0.25], [4.7, [-0.25, 0.66, 0.92], [0.4, 0, 0], 0.3], [5.2, [-0.17, 0.5, 0.72], [1.15, 0, 0], 0.35]] }
};
// ---------- real bodies ----------
// MakeHuman bodies (MPFB, CC0) in robes, built in Blender (sanctuary-blender/people/build_person.py) and
// skinned to a game-engine skeleton. Each person keeps the jointed frame below for poses, walking and
// props; once a body has loaded, the frame's joints drive its bones and the sculpted shapes are hidden.
// Where the baked models and textures are. The website serves them beside this file; the app has no
// server, so it embeds them and lists each one in globalThis.sanctuaryAssets (name -> blob URL) first.
function assetURL(name) {
  const embedded = globalThis.sanctuaryAssets && globalThis.sanctuaryAssets[name];
  if (embedded) return embedded;
  try { return new URL("./assets/3d/" + name, import.meta.url).href; } catch { return "assets/3d/" + name; }
}
const real = { male: null, female: null, worshipper: null, woman: null, priest: null };
const waiting = new Set();
let realLoading = null;
const BASE_TONE = { male: new THREE.Color(0.36, 0.215, 0.135), female: new THREE.Color(0.4, 0.245, 0.16) }; // linear, as baked
const MAPPED = ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "head", "thigh_l", "thigh_r", "calf_l", "calf_r", "upperarm_l", "upperarm_r", "lowerarm_l", "lowerarm_r", "foot_l", "foot_r"];
let hairTex = null;
function loadReal() {
  if (realLoading) return realLoading;
  const loader = new GLTFLoader();
  hairTex = new THREE.TextureLoader().load(assetURL("hair-strands.webp"));
  hairTex.colorSpace = THREE.SRGBColorSpace;
  hairTex.wrapS = hairTex.wrapT = THREE.RepeatWrapping;
  hairTex.repeat.set(9, 9);
  hairTex.anisotropy = 4;
  realLoading = Promise.all(["male", "female"].map(k =>
    loader.loadAsync(assetURL(`person-${k}.glb`)).then(g => { real[k] = prepareReal(g.scene, k); })
  )).then(() => {
    for (const up of waiting) up();
    waiting.clear();
  }).catch(err => console.warn("real people not loaded", err));
  return realLoading;
}
// The laymen's body wears robes cut to it (sanctuary-blender/people: tailor.py, dress_all.py, build_worshipper.py):
// a linen tunic, an open woollen mantle and a headcloth with its cord. Each garment was fitted afresh to the body
// standing, with the hands held out, bowed, and kneeling or seated; the shapes "armL", "armR", "bow" and "kneel" or
// "seat" bring each change on with the joint that causes it.
// Loaded only when a scene has such a man.
const robedLoading = {};
const waitingRobed = { worshipper: new Set(), woman: new Set() };
function loadRobed(who) {
  return robedLoading[who] || (robedLoading[who] = new GLTFLoader().loadAsync(assetURL(`person-${who}.glb`)).then(g => {
    const w = prepareReal(g.scene, who);
    w.robed = true;
    real[who] = w;
  }).catch(async err => {
    // without the robes the plain body still serves
    console.warn(`${who} not loaded`, err);
    await loadReal();
    real[who] = who === "woman" ? real.female : real.male;
  }).then(() => {
    for (const up of waitingRobed[who]) up();
    waitingRobed[who].clear();
  }));
}
// The priests (sanctuary-blender/people: tailor.py, dress_all.py, build_priest.py): a linen tunic and sash,
// the wound bonnet, and the high priest's mitre, blue robe, ephod and breastplate, all in one model, with the same
// shapes as the laymen's.
let priestLoading = null;
const waitingPriests = new Set();
function loadPriest() {
  if (priestLoading) return priestLoading;
  priestLoading = new GLTFLoader().loadAsync(assetURL("person-priest.glb")).then(g => {
    const w = prepareReal(g.scene, "priest");
    w.robed = w.priestly = true;
    let low = 9;
    const front = new THREE.Vector3();
    g.scene.traverse(m => {
      if (!m.isMesh) return;
      const n = m.material.name || "", P = m.geometry.attributes.position;
      if (n.startsWith("bonnet")) for (let i = 0; i < P.count; i++) low = Math.min(low, P.getY(i));
      if (n.startsWith("mitre")) {
        // where the golden plate lies: the mitre's front, a little above its lower edge
        let y0 = 9;
        for (let i = 0; i < P.count; i++) y0 = Math.min(y0, P.getY(i));
        for (let i = 0; i < P.count; i++) if (Math.abs(P.getX(i)) < 0.02 && Math.abs(P.getY(i) - y0 - 0.052) < 0.012 && P.getZ(i) > front.z) front.set(0, y0 + 0.052, P.getZ(i));
        // and the way round the mitre at that height, for the lace of blue to lie on
        const BINS = 40, ring = new Array(BINS).fill(0), near = [];
        for (let i = 0; i < P.count; i++) if (Math.abs(P.getY(i) - front.y) < 0.012) near.push([P.getX(i), P.getZ(i)]);
        const zs = near.map(q => q[1]), mid = (Math.min(...zs) + Math.max(...zs)) / 2;
        for (const [x, z] of near) { const b = Math.round((Math.atan2(x, z - mid) / (2 * Math.PI) + 1) * BINS) % BINS; ring[b] = Math.max(ring[b], Math.hypot(x, z - mid)); }
        for (let k = 0; k < BINS; k++) if (!ring[k]) ring[k] = (ring[(k + 1) % BINS] || ring[(k + 2) % BINS]) || ring[(k + BINS - 1) % BINS];
        w.lace = ring.map((v, k) => { const rad = Math.max(v, (ring[(k + 1) % BINS] + ring[(k + BINS - 1) % BINS]) / 2) + 0.0005, t = k / BINS * 2 * Math.PI; return new THREE.Vector3(Math.sin(t) * rad, front.y, mid + Math.cos(t) * rad); })
          .filter(v => v.z < mid || Math.abs(v.x) > 0.044); // it ends at the holes of the plate
      }
    });
    w.capLow = low;
    w.plateAt = front;
    real.priest = w;
  }).catch(async err => {
    console.warn("priest not loaded", err);
    await loadReal();
    real.priest = real.male;
  }).then(() => {
    for (const up of waitingPriests) up();
    waitingPriests.clear();
  });
  return priestLoading;
}
const PRIESTLY = ["tunic", "mantle", "sash", "ephod", "band", "bells", "poms", "breast", "gems", "gold", "lace", "onyxset", "onyx", "bonnet", "mitre"];
const GLORY = new Set(["mantle", "ephod", "band", "bells", "poms", "breast", "gems", "gold", "lace", "onyxset", "onyx"]);
// Work "of gold, of blue, and of purple, of scarlet, and fine twined linen" (Exodus 28:6; 39:3, the gold beaten thin
// and cut into threads): stripes of each with a small pattern woven through, thread by thread.
function brocade(gold) {
  return once(`brocade-${gold}`, () => {
    const S = 512, make = draw => { const c = document.createElement("canvas"); c.width = c.height = S; draw(c.getContext("2d")); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
    const G = gold ? "#c99a3c" : "#e6dcc6", cols = [["#e6dcc6", 22], [G, 16], ["#24408c", 92], [G, 16], ["#5d2a6c", 92], [G, 16], ["#9c2630", 92], [G, 16], ["#e6dcc6", 22], [G, 16], ["#24408c", 24], ["#9c2630", 24], ["#5d2a6c", 24], [G, 40]];
    const paint = (g, pick) => {
      let x = 0;
      for (const [c, w] of cols) {
        g.fillStyle = pick(c); g.fillRect(x, 0, w + 1, S);
        if (w > 80) for (let y = 0; y < S; y += 64) { // a lozenge with a bud in it, up each broad stripe
          const cx = x + w / 2, cy = y + 32;
          g.strokeStyle = pick(G); g.lineWidth = 5; g.beginPath(); g.moveTo(cx, cy - 27); g.lineTo(cx + 30, cy); g.lineTo(cx, cy + 27); g.lineTo(cx - 30, cy); g.closePath(); g.stroke();
          g.fillStyle = pick("#e6dcc6"); g.beginPath(); g.arc(cx, cy, 6, 0, 7); g.fill();
        }
        else if (w === 16) for (let y = 0; y < S; y += 16) { g.fillStyle = pick("#7d2330"); g.fillRect(x + 5, y, 6, 6); }
        x += w;
      }
    };
    // thread by thread: a darker square and a lighter half-square in turn, worked on the pixels directly (as tens of
    // thousands of separate fills this took the phone the better part of a second)
    const threads = (g, dark, light) => {
      const img = g.getImageData(0, 0, S, S), px = img.data;
      const cell = (x0, y0, w, h, a, to) => { for (let y = y0; y < Math.min(S, y0 + h); y++) for (let x = x0; x < Math.min(S, x0 + w); x++) { const i = (y * S + x) * 4; px[i] += (to - px[i]) * a; px[i + 1] += (to - px[i + 1]) * a; px[i + 2] += (to - px[i + 2]) * a; } };
      for (let y = 0; y < S; y += 4) for (let x = (y / 4 % 2) * 4; x < S; x += 8) { cell(x, y, 4, 4, Math.min(1, dark * (0.6 + R() * 0.8)), 0); cell(x + 4, y, 4, 2, light * R(), 255); }
      g.putImageData(img, 0, 0);
    };
    const map = make(g => { paint(g, c => c); threads(g, 0.2, 0.12); });
    map.colorSpace = THREE.SRGBColorSpace;
    const bump = make(g => { paint(g, c => c === G ? "#c8c8c8" : "#8c8c8c"); threads(g, 0.5, 0.35); });
    const metal = make(g => paint(g, c => gold && c === G ? "#0060c0" : "#00e600")); // roughness in green, metal in blue
    return { map, bump, metal };
  });
}
// the shade baked into the folds darkens any material laid on these garments
function settled(m, key) {
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 fold;\nvarying float vFoldShade;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvFoldShade = fold.r;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vFoldShade;").replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= mix(0.35, 1.0, smoothstep(0.0, 0.9, vFoldShade));");
  };
  m.customProgramCacheKey = () => `settled-${key}`;
  return m;
}
// the small overlapping dints of a hammer
const beaten = () => once("beaten", () => {
  const t = canvasTexture(512, 256, (g, w, h) => {
    g.fillStyle = "#808080"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      const x = R() * w, y = R() * h, q = 9 + R() * 13;
      for (const ox of [-w, 0, w]) {
        const k = g.createRadialGradient(x + ox, y, 0, x + ox, y, q), v = 70 + R() * 60 | 0;
        k.addColorStop(0, `rgba(${v},${v},${v},0.55)`); k.addColorStop(0.75, `rgba(${v + 40},${v + 40},${v + 40},0.25)`); k.addColorStop(1, "rgba(160,160,160,0)");
        g.fillStyle = k; g.fillRect(x + ox - q, y - q, q * 2, q * 2);
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 1); t.colorSpace = THREE.NoColorSpace;
  return t;
});
function brocadeMaterial(gold, rx, ry, turn = 0) {
  return once(`brocade-mat-${gold}-${rx}-${ry}-${turn}`, () => {
    const { map, bump, metal } = brocade(gold), fit = t => { const c = t.clone(); c.repeat.set(rx, ry); c.rotation = turn; c.needsUpdate = true; return c; };
    return settled(new THREE.MeshPhysicalMaterial({ map: fit(map), bumpMap: fit(bump), bumpScale: 1.2, metalnessMap: fit(metal), roughnessMap: fit(metal), metalness: 1, roughness: 1, sheen: 0.15, sheenRoughness: 0.6, sheenColor: 0xfff0d0, side: THREE.DoubleSide }), "brocade");
  });
}
// sardius, topaz, carbuncle; emerald, sapphire, diamond; ligure, agate, amethyst; beryl, onyx, jasper (Exodus 28:17-20)
const TWELVE = [0xa3201e, 0xd9a520, 0xb3122e, 0x0d7a3c, 0x1c3c9e, 0xe4ecf0, 0xd9701c, 0x9a6f52, 0x6d2f96, 0x6fb7a4, 0x15171a, 0x5c7a34, 0x0e1114, 0x0e1114];
function priestMaterial(garment, o, g) {
  if (garment === "gems" || garment === "onyx") {
    if (!g.userData.stones) {
      const uv = g.attributes.uv, c = new Float32Array(uv.count * 3), k = new THREE.Color();
      for (let i = 0; i < uv.count; i++) k.setHex(TWELVE[Math.min(13, Math.floor(uv.getX(i) * 14))]).toArray(c, i * 3);
      g.setAttribute("color", new THREE.BufferAttribute(c, 3));
      g.userData.stones = true;
    }
    return once("gemstones", () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.04, specularIntensity: 1, ior: 1.75, envMapIntensity: 1.6 }));
  }
  if (garment === "poms" || garment === "lace") {
    if (!g.userData.dyed) {
      const uv = g.attributes.uv, c = new Float32Array(uv.count * 3), k = new THREE.Color(), dye = [0x24408c, 0x5d2a6c, 0x9c2630];
      for (let i = 0; i < uv.count; i++) k.setHex(dye[Math.min(2, Math.floor(uv.getX(i) * 3))]).toArray(c, i * 3);
      g.setAttribute("color", new THREE.BufferAttribute(c, 3));
      g.userData.dyed = true;
    }
    return once("dyed-wool", () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  }
  if (garment === "bells" || garment === "gold" || garment === "onyxset") return once("priest-gold", () => new THREE.MeshStandardMaterial({ color: 0xe0ae4a, metalness: 1, roughness: 0.3, side: THREE.DoubleSide }));
  if (garment === "ephod") return brocadeMaterial(true, 9, 9);
  if (garment === "breast") return brocadeMaterial(true, 9.6, 9.6);
  if (garment === "band") return brocadeMaterial(true, 0.5, 9, Math.PI / 2);
  if (garment === "sash") return o.sash.length > 1 ? brocadeMaterial(false, 0.5, 9, Math.PI / 2) : wovenMaterial("headcloth", o.sash[0]);
  if (garment === "mantle") return wovenMaterial("mantle", 0x1f3f92, { dust: 0.12 });
  return wovenMaterial("headcloth", 0xe6decc); // the linen of the bonnet and mitre
}
// Woven cloth for the film's garments: a photographed weave (its slope in red and green, its tone in blue) laid
// out in metres, dyed, uneven, dusty toward the hem, and dark in the folds (the shade baked at each vertex).
function wovenMaterial(kind, color, { trim = null, dust = 0.3, under = false } = {}) {
  return once(`woven-${kind}-${color}-${trim}-${under}-${dust}`, () => {
    const wool = kind === "mantle" || kind === "sash";
    const tex = once(wool ? "weave-wool" : "weave-linen", () => {
      const t = new THREE.TextureLoader().load(assetURL(wool ? "wool-weave.webp" : "linen-weave.webp"));
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
      return t;
    });
    const m = new THREE.MeshPhysicalMaterial({
      color, normalMap: tex, normalScale: wool ? new THREE.Vector2(1.5, 1.5) : new THREE.Vector2(4, 4), roughness: 0.94, side: THREE.DoubleSide,
      sheen: wool ? 0.15 : 0.2, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.35)
    });
    const rep = { tunic: 4.5, mantle: 5.5, headcloth: 5, sash: 1 }[kind];
    const dirty = kind === "tunic" ? dust : kind === "mantle" ? dust * 0.6 : 0, edge = trim == null || kind !== "sash" ? 0 : 0.8;
    // On a weaker phone every cloth shares one program, and what sets it apart is handed over as numbers (as below, for the rest).
    const shared = spareEyes;
    m.onBeforeCompile = sh => {
      sh.uniforms.trim = { value: new THREE.Color(trim ?? 0xffffff) };
      if (shared) {
        sh.uniforms.weave = { value: kind === "sash" ? new THREE.Vector2(5, 0.35) : new THREE.Vector2(rep, rep) };
        sh.uniforms.cloth = { value: new THREE.Vector4(wool ? 1.6 : 7, wool ? 0.75 : 0.5, kind === "mantle" ? 0.5 : 0.28, edge) };
        sh.uniforms.dirty = { value: dirty };
      }
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 fold;\nvarying vec2 vFold; varying vec2 vCloth;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvFold = fold.rg; vCloth = uv;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
          varying vec2 vFold; varying vec2 vCloth; uniform vec3 trim;${shared ? " uniform vec2 weave; uniform vec4 cloth; uniform float dirty;" : ""}
          float clothHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float clothNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
            return mix(mix(clothHash(i), clothHash(i + vec2(1, 0)), f.x), mix(clothHash(i + vec2(0, 1)), clothHash(i + vec2(1, 1)), f.x), f.y); }`)
        .replace("#include <color_fragment>", shared ? `${under ? "if (vFold.g > 0.5) discard;" : ""}
          vec2 threads = vCloth * weave;
          float tone = 1.0 + (texture2D(normalMap, threads).b * 2.0 - 1.0) * cloth.x;
          diffuseColor.rgb = mix(diffuseColor.rgb, trim, step(abs(vCloth.y - 0.5), 0.13) * cloth.w);
          float worn = clothNoise(vCloth * 5.0) * 0.6 + clothNoise(vCloth * 13.0) * 0.4;
          diffuseColor.rgb *= mix(1.0, tone, cloth.y) * (0.84 + 0.3 * worn);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.28, 0.19), dirty * (1.0 - smoothstep(0.1, 0.55, vCloth.y)) * (0.6 + 0.6 * worn));
          diffuseColor.rgb *= mix(cloth.z, 1.0, smoothstep(0.0, 0.95, vFold.r));` : `${under ? "if (vFold.g > 0.5) discard; // hidden by the mantle over it" : ""}
          vec2 threads = vCloth * ${kind === "sash" ? "vec2(5.0, 0.35)" : `${rep.toFixed(2)}`};
          float tone = 1.0 + (texture2D(normalMap, threads).b * 2.0 - 1.0) * ${wool ? "1.6" : "7.0"};
          ${trim == null || kind !== "sash" ? "" : "diffuseColor.rgb = mix(diffuseColor.rgb, trim, step(abs(vCloth.y - 0.5), 0.13) * 0.8);"}
          float worn = clothNoise(vCloth * 5.0) * 0.6 + clothNoise(vCloth * 13.0) * 0.4;
          diffuseColor.rgb *= mix(1.0, tone, ${wool ? "0.75" : "0.5"}) * (0.84 + 0.3 * worn);
          ${dust && (kind === "tunic" || kind === "mantle") ? `diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.28, 0.19), ${(kind === "mantle" ? dust * 0.6 : dust).toFixed(2)} * (1.0 - smoothstep(0.1, 0.55, vCloth.y)) * (0.6 + 0.6 * worn));` : ""}
          diffuseColor.rgb *= mix(${kind === "mantle" ? "0.5" : "0.28"}, 1.0, smoothstep(0.0, 0.95, vFold.r));`)
        .replace("#include <normal_fragment_maps>", THREE.ShaderChunk.normal_fragment_maps.replaceAll(
          "texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0",
          "vec3(texture2D(normalMap, threads).xy * 2.0 - 1.0, 1.0)"));
    };
    m.customProgramCacheKey = () => shared ? `woven-${under}` : `woven-${kind}-${trim != null}-${dust}-${under}`;
    return m;
  });
}
// Lighter copies of a figure's shape for when he stands further off. They share the full shape's points and
// only join fewer of them: points that fall in the same small cell of space (and the same layer of hair or wool) become one, so triangles too small to see drop out.
const lightShapes = new WeakMap();
function lighter(geometry, face = 9) {
  if (geometry.userData.keepShape) return [geometry, geometry, geometry];
  // single strands lie in no order, so further off simply fewer of them are drawn; the skin under them is coloured
  if (geometry.userData.strands) {
    if (lightShapes.has(geometry)) return lightShapes.get(geometry);
    const fewer = [1, 0.4, 0.12].map(part => {
      if (part === 1) return geometry;
      const g = new THREE.BufferGeometry();
      for (const k in geometry.attributes) g.setAttribute(k, geometry.attributes[k]);
      const ix = geometry.index.array;
      g.setIndex(new THREE.BufferAttribute(ix.slice(0, Math.floor(ix.length / 9 * part) * 9), 1));
      g.boundingSphere = geometry.boundingSphere;
      return g;
    });
    lightShapes.set(geometry, fewer);
    return fewer;
  }
  let set = lightShapes.get(geometry);
  if (set) return set;
  const P = geometry.attributes.position, uv = geometry.attributes.uv, idx = geometry.index;
  // hair, beard and fleece: which shell a point belongs to
  const layer = geometry.userData.shells || null;
  // the two sides of a deep fold of cloth lie close together but face apart: they are never joined, or the fold tears
  const N = geometry.attributes.fold && geometry.attributes.normal;
  set = [geometry];
  const spots = [], spot = new Uint32Array(P.count), known = new Map(); // points that stand on the same spot
  for (let i = 0; i < P.count; i++) {
    const k = `${Math.round(P.getX(i) * 2e4)},${Math.round(P.getY(i) * 2e4)},${Math.round(P.getZ(i) * 2e4)}`;
    let at = known.get(k);
    if (at === undefined) { known.set(k, at = spots.length); spots.push([]); }
    spots[at].push(i); spot[i] = at;
  }
  for (const [coarse, skip] of [[0.021, 2], [0.055, 4]]) { // metres: the models are in metres
    // All the points of a cell move to one shared spot, so no gap can open. Along a seam of the picture two or more
    // points stand on one spot, each with its own side of the picture: such a spot is chosen first, and each point
    // then takes the one there whose picture lies nearest its own.
    const cells = new Map(), to = new Uint32Array(P.count), out = [];
    const keys = new Array(P.count);
    for (let i = 0; i < P.count; i++) {
      const l = layer ? Math.round(layer.getX(i) * 16) : 0;
      const cell = P.getY(i) > face ? coarse * 0.4 : N ? coarse * 0.72 : coarse; // a face keeps its features
      const n = N ? spots[spot[i]][0] : 0, way = N ? Math.round(Math.atan2(N.getX(n), N.getZ(n)) / (Math.PI / 2) + 4) % 4 : 0;
      const key = keys[i] = `${Math.round(P.getX(i) / cell)},${Math.round(P.getY(i) / cell)},${Math.round(P.getZ(i) / cell)},${l},${way}`;
      const first = cells.get(key);
      if (first === undefined || spots[spot[i]].length > spots[spot[first]].length) cells.set(key, i);
    }
    for (let i = 0; i < P.count; i++) {
      const first = cells.get(keys[i]);
      let best = first, near = Infinity;
      if (uv && spots[spot[first]].length > 1) for (const v of spots[spot[first]]) {
        if (keys[v] !== keys[first]) continue; // another layer of hair
        const d = (uv.getX(v) - uv.getX(i)) ** 2 + (uv.getY(v) - uv.getY(i)) ** 2;
        if (d < near) { near = d; best = v; }
      }
      to[i] = best;
    }
    const layers = layer ? [...new Set(Array.from({ length: P.count }, (_, i) => Math.round(layer.getX(i) * 16)))].sort((a, b) => a - b) : null;
    const keep = layers && new Set(layers.filter((_, k) => k % skip === 0));
    for (let t = 0; t < idx.count; t += 3) {
      const a = to[idx.getX(t)], b = to[idx.getX(t + 1)], c = to[idx.getX(t + 2)];
      if (spot[a] === spot[b] || spot[b] === spot[c] || spot[a] === spot[c]) continue;
      if (keep && !keep.has(Math.round(layer.getX(a) * 16))) continue;
      out.push(a, b, c);
    }
    const g = new THREE.BufferGeometry();
    for (const [name, attribute] of Object.entries(geometry.attributes)) g.setAttribute(name, attribute);
    for (const [name, list] of Object.entries(geometry.morphAttributes)) g.morphAttributes[name] = list;
    g.morphTargetsRelative = geometry.morphTargetsRelative;
    g.setIndex(new THREE.BufferAttribute(P.count > 65535 ? new Uint32Array(out) : new Uint16Array(out), 1));
    g.boundingSphere = geometry.boundingSphere; g.boundingBox = geometry.boundingBox;
    set.push(g);
  }
  lightShapes.set(geometry, set);
  return set;
}
// Give a loaded figure its lighter shapes, and the space it takes up, so that it is not drawn at all when it
// is out of view. Returns detail(distance), which picks the shape.
// On a weaker phone the eyes, far finer than can be seen, are made plainer: the points of each small cell become one.
let spareEyes = false;
export function sparingFigures() { spareEyes = true; }
const plainEyes = new WeakMap();
function plainer(g, cell = 0.0035) {
  if (plainEyes.has(g)) return plainEyes.get(g);
  const P = g.attributes.position, idx = g.index, first = new Map(), to = new Uint32Array(P.count), out = [];
  for (let i = 0; i < P.count; i++) {
    const k = `${Math.round(P.getX(i) / cell)},${Math.round(P.getY(i) / cell)},${Math.round(P.getZ(i) / cell)}`;
    if (!first.has(k)) first.set(k, i);
    to[i] = first.get(k);
  }
  for (let t = 0; t < idx.count; t += 3) {
    const a = to[idx.getX(t)], b = to[idx.getX(t + 1)], c = to[idx.getX(t + 2)];
    if (a !== b && b !== c && a !== c) out.push(a, b, c);
  }
  const plain = g.clone(); plain.setIndex(out); plain.boundingSphere = g.boundingSphere; plain.boundingBox = g.boundingBox;
  plainEyes.set(g, plain);
  return plain;
}
function makeDetail(root, inst, height, radius, faceFrom = 9) {
  root.updateWorldMatrix(true, true);
  const back = new THREE.Matrix4(), list = [];
  inst.traverse(m => {
    if (!m.isSkinnedMesh) return;
    back.copy(m.matrixWorld).invert().multiply(root.matrixWorld);
    m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, height, 0), radius).applyMatrix4(back);
    m.frustumCulled = true;
    const small = /^(eye|brow|lash|low)/.test(m.name) || /^(eye|brows|lashes)/.test(m.material.name || "");
    if (spareEyes && small && /^eye/.test(m.name) && m.geometry.index) m.geometry = plainer(m.geometry);
    // the lighter shapes are worked out the first time the figure is seen from further off, not while the scene loads
    const full = m.geometry, face = height > 1.5 && (m.material.name || "").startsWith("skin") ? faceFrom : 9;
    list.push({ m, full, lite: !!full.index && !small, face, shapes: null, small });
  });
  const out = height > 1.5 ? 30 : 17, near = out * 0.9; // a lamb is small: its fleece needs its finest shape only near by
  let now = 0;
  return d => {
    // a little play between the steps, so a figure at the border doesn't flicker between two shapes
    const next = now === 0 ? (d > out ? (d > 80 ? 2 : 1) : 0) : now === 1 ? (d < near ? 0 : d > 80 ? 2 : 1) : d < 72 ? (d < near ? 0 : 1) : 2;
    if (next === now) return;
    now = next;
    for (const e of list) {
      if (!e.shapes) e.shapes = e.lite && now > 0 ? lighter(e.full, e.face) : e.lite ? null : [e.full, e.full, e.full];
      e.m.geometry = e.shapes ? e.shapes[now] : e.full;
      if (e.small) e.m.layers[now === 2 ? "disable" : "enable"](0);
    }
  };
}

function prepareReal(scene, sex) {
  scene.updateMatrixWorld(true);
  const byName = {};
  scene.traverse(o => { if (o.isBone) byName[o.name] = o; });
  const q = new THREE.Quaternion(), p = new THREE.Vector3(), p2 = new THREE.Vector3();
  const rest = {};
  for (const [name, b] of Object.entries(byName)) {
    b.getWorldQuaternion(q);
    rest[name] = { local: b.quaternion.clone(), model: q.clone(), parentModel: q.clone().multiply(b.quaternion.clone().invert()) };
  }
  // the arms hang straight down when the frame's shoulder and elbow are at rest
  const down = new THREE.Vector3(0, -1, 0);
  for (const [bone, child] of [["upperarm_l", "lowerarm_l"], ["upperarm_r", "lowerarm_r"], ["lowerarm_l", "hand_l"], ["lowerarm_r", "hand_r"]]) {
    byName[bone].getWorldPosition(p); byName[child].getWorldPosition(p2);
    rest[bone].correct = new THREE.Quaternion().setFromUnitVectors(p2.sub(p).normalize(), down);
  }
  // the model stands astride: its legs are brought together, as the garments were cut
  if (sex !== "male" && sex !== "female") for (const [x, g] of [["l", 1], ["r", -1]]) for (const b of ["thigh_", "calf_", "foot_"]) rest[b + x].correct = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -g * 0.095);
  const pos = name => byName[name].getWorldPosition(new THREE.Vector3());
  const pelvisY = pos("pelvis").y;
  const scale = 2.0 / pelvisY; // the frame's hips are 2 cubits up
  // how each finger closes: about the line of the knuckles, toward the thumb's side of the palm
  const curl = [];
  for (const x of ["l", "r"]) {
    if (!byName[`index_01_${x}`]) continue;
    const knuckles = pos(`index_01_${x}`).sub(pos(`pinky_01_${x}`)).normalize(), along = pos(`middle_01_${x}`).sub(pos(`hand_${x}`)).normalize();
    const palm = new THREE.Vector3().crossVectors(knuckles, along).normalize();
    if (palm.dot(pos(`thumb_03_${x}`).sub(pos(`index_01_${x}`))) < 0) palm.negate();
    if (new THREE.Vector3().crossVectors(knuckles, along).dot(palm) < 0) knuckles.negate();
    for (const f of ["index", "middle", "ring", "pinky", "thumb"]) for (const k of [1, 2, 3]) {
      const name = `${f}_0${k}_${x}`; if (!rest[name]) continue;
      // the thumb closes across the palm, about the line of the fingers
      const axis = f === "thumb" ? along.clone().multiplyScalar(x === "l" ? 1 : -1).addScaledVector(knuckles, 0.5).normalize() : knuckles.clone();
      // a hand at rest: the little finger curls most and the fingers lie together, not splayed as the model was made
      const lean = { index: 0.85, middle: 1, ring: 1.12, pinky: 1.25, thumb: 1 }[f], gather = k === 1 ? { index: 1, middle: 0, ring: -1, pinky: -2, thumb: 0 }[f] : 0;
      curl.push({ name, k, side: x === "r" ? 0 : 1, axis: axis.applyQuaternion(rest[name].parentModel.clone().invert()), turn: (f === "thumb" ? [0, 0.2, 0.3][k - 1] : [0.85, 1.0, 0.7][k - 1]) * lean, first: f === "index", finger: ["thumb", "index", "middle", "ring", "pinky"].indexOf(f), gather, palm: gather ? palm.clone().applyQuaternion(rest[name].parentModel.clone().invert()) : null });
    }
  }
  // The bodies were modelled broad in the shoulder, and in a robe that reads as padding: each arm is hung a little
  // nearer the neck and lower, and the cloth, weighted to both, slopes down to it.
  if (sex !== "male" && sex !== "female") for (const [x, g] of [["l", 1], ["r", -1]]) {
    const arm = byName["upperarm_" + x], to = pos("upperarm_" + x).add(new THREE.Vector3(-g * SLOPE[0], -SLOPE[1], 0));
    arm.position.copy(arm.parent.worldToLocal(to)); arm.updateWorldMatrix(false, true);
  }
  const S = v => v.multiplyScalar(scale);
  const info = {
    scene, rest, scale, sex, curl,
    shoulder: [S(pos("upperarm_r")), S(pos("upperarm_l"))],
    elbow: [S(pos("lowerarm_r")), S(pos("lowerarm_l"))],
    wrist: [S(pos("hand_r")), S(pos("hand_l"))],
    head: S(pos("head").add(new THREE.Vector3(0, 0.07, 0.01)))
  };
  return info;
}
const eyeTex = once("eye-tex", () => canvasTexture(64, 64, (g, w, h) => {
  // the eyeball's pole looks forward: the top rows are the pupil, then the iris, then the white
  g.fillStyle = "#e9e2d6"; g.fillRect(0, 0, w, h);
  const iris = g.createLinearGradient(0, 0, 0, h * 0.13);
  iris.addColorStop(0, "#050302"); iris.addColorStop(0.32, "#0a0604"); iris.addColorStop(0.36, "#3a2414"); iris.addColorStop(0.8, "#5a3a20"); iris.addColorStop(0.95, "#2a1a0e"); iris.addColorStop(1, "#d8cfc2");
  g.fillStyle = iris; g.fillRect(0, 0, w, h * 0.13);
}));
eyeTex.flipY = false; // the glTF layout runs top-down
// `under`: the height in the model (metres) of a wound cap's lower edge; the hair above it is tucked away
function hairMaterial(color, beard = false, under = 9) {
  return once(`realhair-${color}-${beard}-${under.toFixed(3)}`, () => {
    const m = new THREE.MeshStandardMaterial({ color, map: hairTex, roughness: 0.62, side: THREE.DoubleSide, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3 });
    // each fur shell keeps fewer strands the further out it sits (its layer is in the vertex colour)
    m.onBeforeCompile = sh => {
      sh.uniforms.uUnder = { value: under };
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 shell;\nvarying float vLayer; varying float vEdge; varying float vHigh;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLayer = shell.r; vEdge = shell.g; vHigh = position.y;\n// the solid inner layer stands a little off the skin: lying on it, the two flickered through each other\nif (vLayer < 0.25) transformed += normal * 0.0035 * smoothstep(0.1, 0.5, vEdge);");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vLayer; varying float vEdge; varying float vHigh; uniform float uUnder;")
        .replace("#include <alphatest_fragment>", "if (vHigh > uUnder) discard;\n" + (beard
          // a beard: the first shell is solid (soft only at its edge), so no skin shows through as
          // speckles; it takes the plain hair colour, since the strand texture is pale between strands;
          // the strands lie over it
          ? "if (vLayer < 0.2 ? vEdge < 0.2 : (vEdge < 0.12 + vLayer * 0.45 || diffuseColor.a < 0.02 + vLayer * 0.5 + (1.0 - vEdge) * 0.35)) discard;\nif (vLayer < 0.2) diffuseColor.rgb = diffuse * 0.5; else diffuseColor.rgb *= 0.55 + 0.55 * vLayer;"
          // hair: the same, a solid first shell under thinning strands, so the hairline reads clean
          : "if (vEdge < 0.1 || (vLayer >= 0.25 && diffuseColor.a < 0.04 + vLayer * 0.55 + (1.0 - vEdge) * 0.45)) discard;\nif (vLayer < 0.25) diffuseColor.rgb = diffuse * 0.45; else diffuseColor.rgb *= 0.45 + 0.7 * vLayer;"));
    };
    m.customProgramCacheKey = () => beard ? "realbeard" : "realhair";
    return m;
  });
}
// Hair of single strands. Each is a thin ribbon shaded as part of the rounded whole (its own normals), paler to the tip.
function strandMaterial(color, under = 9) {
  return once(`strands-${color}-${under.toFixed(3)}`, () => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.58, side: THREE.DoubleSide });
    m.onBeforeCompile = sh => {
      sh.uniforms.uUnder = { value: under };
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 strand; varying float vTone; varying float vHigh;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvTone = strand.r * 2.0; vHigh = position.y;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vTone; varying float vHigh; uniform float uUnder;")
        .replace("#include <color_fragment>", "#include <color_fragment>\nif (vHigh > uUnder) discard;\n// a grey hair is far brighter than the rest\ndiffuseColor.rgb = mix(diffuseColor.rgb * vTone, vec3(0.34, 0.32, 0.29), smoothstep(1.72, 1.9, vTone));")
        // a ribbon has no back: both faces take the light of the whole
        .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal = normalize(vNormal);");
    };
    m.customProgramCacheKey = () => "strands";
    return m;
  });
}
// where hair grows the skin itself is dark, in close stubble at the edges: the strands stand on it
function growOnSkin(mat, hair, beard = 1) {
  mat.vertexColors = false;
  mat.onBeforeCompile = sh => {
    sh.uniforms.uHair = { value: new THREE.Color(hair) }; sh.uniforms.uBeard = { value: beard };
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 grow; varying vec3 vGrow; varying vec3 vSkinAt;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGrow = grow.rgb; vSkinAt = position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
      varying vec3 vGrow; varying vec3 vSkinAt; uniform vec3 uHair; uniform float uBeard;
      float stub(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        #define H(o) fract(sin(dot(i + o, vec3(127.1, 311.7, 74.7))) * 43758.5453)
        return mix(mix(mix(H(vec3(0,0,0)), H(vec3(1,0,0)), f.x), mix(H(vec3(0,1,0)), H(vec3(1,1,0)), f.x), f.y), mix(mix(H(vec3(0,0,1)), H(vec3(1,0,1)), f.x), mix(H(vec3(0,1,1)), H(vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace("#include <map_fragment>", `#include <map_fragment>
      { float g = max(vGrow.r * uBeard, vGrow.g); if (g > 0.004) {
        float fine = 1.0 - smoothstep(0.25, 0.8, length(fwidth(vSkinAt)) * 700.0);
        float s = mix(0.5, stub(vSkinAt * vec3(900.0, 420.0, 900.0)), fine);
        diffuseColor.rgb = mix(diffuseColor.rgb, uHair * (0.5 + 0.3 * s), smoothstep(0.0, 1.0, g * 1.5 - (1.0 - g) * s * 0.7) * 0.94); } }`);
  };
  mat.customProgramCacheKey = () => "skin-grown";
}
// Cloth gives way to the arms. The robes were draped with the arms held clear, so in some poses the arm would pass
// inside the body of the robe and only scraps of its sleeve come through. Here every point of cloth that does not
// belong to a sleeve is pressed back toward the body until the upper arm and forearm lie outside it, in any pose.
const REST_CURL = 0.32, GATHER = globalThis.__gather ?? 0.07;
const SLOPE = [0.021, 0.015]; // metres in, and down
const ARMS = /^(upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)/;
function markSleeves(m) {
  const g = m.geometry, sk = m.skeleton;
  if (!g.attributes.sleeve) {
    const own = sk.bones.map(b => ARMS.test(b.name)), J = g.attributes.skinIndex, W = g.attributes.skinWeight, a = new Float32Array(J.count);
    for (let i = 0; i < J.count; i++) for (let k = 0; k < 4; k++) if (own[J.getComponent(i, k)]) a[i] += W.getComponent(i, k);
    g.setAttribute("sleeve", new THREE.BufferAttribute(a, 1));
  }
}
function dressReal(info, o, parts) {
  const inst = cloneSkinned(info.scene);
  const bows = []; // the garments that change shape as he moves
  inst.scale.setScalar(info.scale);
  const tone = new THREE.Color(o.skin);
  let base = BASE_TONE[info.sex] || BASE_TONE.male;
  info.scene.traverse(m => { if (m.isMesh && m.material.userData.tone) base = new THREE.Color(...m.material.userData.tone); });
  // the photographed skin keeps its own colour; each person only shifts it a little toward their tone
  const lum = c => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  const k = Math.min(1, lum(tone) / lum(base));
  const skinColor = new THREE.Color(1, 1, 1).lerp(new THREE.Color(tone.r / base.r, tone.g / base.g, tone.b / base.b).multiplyScalar(lum(base) / lum(tone)), 0.3).multiplyScalar(k * 0.9);
  const robeColor = new THREE.Color(o.tunic);
  inst.traverse(m => {
    if (!m.isMesh) return;
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    const n = m.material.name || "";
    const worn = info.priestly && PRIESTLY.find(g => n.startsWith(g));
    if (worn) {
      const g = m.geometry;
      if (!g.attributes.fold) g.setAttribute("fold", g.attributes.color_1 || g.attributes.color);
      if (!/^(tunic|mantle|ephod|bonnet|mitre)/.test(worn)) g.userData.keepShape = true;
      m.material = worn === "tunic" ? wovenMaterial("tunic", o.tunic, { dust: 0.12 }) : priestMaterial(worn, o, g);
      m.userData.garment = worn === "bonnet" || worn === "mitre" ? "cap" : worn;
      parts.worn = parts.worn || {};
      (parts.worn[worn] = parts.worn[worn] || []).push(m);
      if (worn === "bonnet") m.visible = o.head === "bonnet";
      if (worn === "mitre") m.visible = o.head === "mitre";
      if (GLORY.has(worn)) m.visible = false;
      if (/^(bells|poms|gems|gold|lace|onyx)/.test(worn)) m.castShadow = false;
      if (m.morphTargetInfluences) bows.push(m);
      return;
    }
    const garment = info.robed && ["tunic", "mantle", "headcloth", "sash", "cord"].find(g => n.startsWith(g));
    if (garment) {
      const g = m.geometry;
      if (!g.attributes.fold) g.setAttribute("fold", g.attributes.color_1 || g.attributes.color);
      if (garment === "mantle" && !o.mantle) m.visible = false;
      if (garment === "tunic" && o.mantle) m.castShadow = false; // it lies just under the mantle, and would shade it in patches
      m.material = garment === "cord" ? plain(o.band, 0.95)
        : garment === "tunic" ? wovenMaterial("tunic", o.tunic, { under: !!o.mantle })
          : garment === "mantle" ? wovenMaterial("mantle", o.mantle || 0x5e4634)
            : garment === "headcloth" ? wovenMaterial("headcloth", o.headColor)
              : wovenMaterial("sash", new THREE.Color(o.sash[0]).getHex(), { trim: o.sash[1] ? new THREE.Color(o.sash[1]).getHex() : null });
      if (m.morphTargetInfluences) bows.push(m);
    } else if (n.startsWith("skin")) {
      const g = m.geometry, grown = !!(g.attributes.grow || g.attributes.color);
      if (grown && !g.attributes.grow) { g.setAttribute("grow", g.attributes.color); g.deleteAttribute("color"); }
      m.material = once(`realskin-${o.skin}-${info.sex}-${grown ? `${info.priestly ? "p" : info.robed ? "r" : ""}${o.hair}${o.kind === "youth" ? "y" : ""}` : ""}`, () => {
        const mat = m.material.clone();
        mat.color.copy(skinColor); mat.roughness = 0.52;
        if (grown) growOnSkin(mat, o.hair, o.kind === "youth" ? 0 : 1);
        return mat;
      });
    } else if (n.startsWith("strands")) {
      const g = m.geometry;
      if (!g.attributes.strand) { g.setAttribute("strand", g.attributes.color); g.deleteAttribute("color"); }
      g.userData.strands = true;
      const capped = n.startsWith("strandsh") && (o.head === "bonnet" || o.head === "mitre");
      m.material = strandMaterial(o.hair, capped && info.capLow ? info.capLow + 0.012 : undefined);
      m.castShadow = false;
      if (o.kind === "youth" && m.parent.name.startsWith("beard")) m.visible = false;
    } else if (n.startsWith("robe")) {
      m.material = once(`realrobe-${o.tunic}`, () => new THREE.MeshPhysicalMaterial({ color: robeColor, roughness: 0.9, sheen: 0.5, sheenRoughness: 0.75, sheenColor: 0xfff4e4, side: THREE.DoubleSide }));
    } else if (n.startsWith("hair")) {
      // the export carries a blank colour set first; the shells' layer and edge are in the second
      const g = m.geometry;
      if (!g.attributes.shell) g.setAttribute("shell", g.attributes.color_1 || g.attributes.color);
      g.userData.shells = g.attributes.shell;
      m.material = hairMaterial(o.hair, m.name.startsWith("beard"), o.head === "bonnet" || o.head === "mitre" ? (info.capLow ? info.capLow + 0.006 : info.head.y / info.scale + 0.02) : undefined);
      m.castShadow = false;
      if (m.name.startsWith("beard") && (o.kind === "youth" || o.kind === "woman")) m.visible = false;
    } else if (n.startsWith("eye")) {
      m.material.roughness = 0.08; m.material.transparent = false; m.material.alphaTest = 0.5;
      m.castShadow = false;
    } else if (n.startsWith("brows") || n.startsWith("lashes")) {
      // MakeHuman's eyebrows and lashes are painted strands with soft edges
      const mat = m.material;
      mat.transparent = false; mat.alphaTest = 0.35; mat.side = THREE.DoubleSide; mat.depthWrite = true;
      mat.polygonOffset = true; mat.polygonOffsetFactor = -1; mat.polygonOffsetUnits = -3;
      if (n.startsWith("brows")) mat.color.setRGB(0.55, 0.5, 0.48);
      m.castShadow = false;
    }
  });
  const bones = {};
  inst.traverse(b => { if (b.isBone) bones[b.name] = b; });
  return { inst, bones, bows };
}

const SKINS = [0xa3714d, 0x99683f, 0xb07c55, 0x8f603d];
const HAIR = [0x231710, 0x2e1f15, 0x3a2a1d, 0x4a4038];

/**
 * kind: "man" | "woman" | "youth" | "priest" | "highPriest"
 */
// a gem cut as a low eight-sided table stone in a raised gold setting, facing out (+z) unless tilted up
const GEM = new THREE.CylinderGeometry(0.72, 1, 0.42, 8);
const BEZEL = new THREE.TorusGeometry(1.06, 0.16, 6, 8);
function setStone(parent, color, r, x, y, z, tilt) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.x = tilt;
  parent.add(g);
  const stone = new THREE.Mesh(GEM, new THREE.MeshPhysicalMaterial({ color, roughness: 0.08, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, sheen: 0, flatShading: true }));
  stone.rotation.x = Math.PI / 2;
  stone.rotation.y = Math.PI / 8;
  stone.scale.setScalar(r);
  stone.position.z = r * 0.12;
  const bezel = new THREE.Mesh(BEZEL, GOLD());
  bezel.rotation.z = Math.PI / 8;
  bezel.scale.setScalar(r);
  g.add(stone, bezel);
  return g;
}
// the plate of pure gold engraved like a signet "HOLINESS TO THE LORD" (Exodus 28:36), in Hebrew
let plateMat = null;
function plateMaterial() {
  if (plateMat) return plateMat;
  const c = document.createElement("canvas");
  c.width = 512; c.height = 180;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 0, c.height);
  grad.addColorStop(0, "#f6dc8a"); grad.addColorStop(0.5, "#d9ab45"); grad.addColorStop(1, "#b98a2e");
  g.fillStyle = grad; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = "#8a6420"; g.lineWidth = 6; g.strokeRect(8, 8, c.width - 16, c.height - 16);
  g.fillStyle = "#6e4c14";
  g.font = "bold 92px 'Times New Roman', serif";
  g.textAlign = "center"; g.textBaseline = "middle"; g.direction = "rtl";
  g.fillText("\u05e7\u05d3\u05e9 \u05dc\u05d9\u05d4\u05d5\u05d4", c.width / 2, c.height / 2 + 6);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  plateMat = new THREE.MeshStandardMaterial({ map, metalness: 0.55, roughness: 0.32, emissive: 0x2a1c06 });
  return plateMat;
}

export function createPerson(opts = {}) {
  const o = {
    kind: "man",
    skin: SKINS[Math.floor(R() * SKINS.length)],
    hair: HAIR[Math.floor(R() * 3)],
    tunic: 0xcda67a,
    under: 0xd8c4a3,
    mantle: null,
    sash: ["#7a4a2a"],
    head: "cloth",
    headColor: 0xeadcc2,
    band: 0x2f241b,
    scale: 1,
    ...opts
  };
  const priestly = o.kind === "priest" || o.kind === "highPriest";
  const female = o.kind === "woman";
  if (priestly) { o.tunic = 0xe2dac7; o.under = 0xf2ecdd; } // bleached linen: real white cloth gives back four fifths of the light, never all
  const root = new THREE.Group();
  const skin = skinMat(o.skin);
  const parts = {};

  // hips and legs
  const pelvis = new THREE.Group();
  pelvis.position.y = 2.0;
  root.add(pelvis);
  const legs = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(s * 0.16, 0, 0);
    pelvis.add(hip);
    mesh(hip, cyl(0.13, 0.1, 0.95), cloth(o.under), 0, -0.47, 0);
    const knee = new THREE.Group();
    knee.position.y = -0.95;
    hip.add(knee);
    mesh(knee, cyl(0.085, 0.062, 0.86), skin, 0, -0.43, 0);
    const ankle = new THREE.Group();
    ankle.position.y = -0.87;
    knee.add(ankle);
    ellipsoid(ankle, skin, 0.075, 0.055, 0.15, 0, -0.06, 0.08);
    if (!priestly) mesh(ankle, new THREE.BoxGeometry(0.16, 0.035, 0.34), plain(0x5a3b22, 0.9), 0, -0.11, 0.07);
    legs.push({ hip, knee });
  }

  // long tunic (the skirt follows the hips)
  const hem = female || priestly ? -1.86 : -1.72;
  // an ankle-length robe takes a shorter step, or the shin shows through the cloth
  let stride = female || priestly ? 0.45 : 0.8;
  mesh(pelvis, foldedLathe([[0.35, 0.3], [0.36, 0.08], [0.43, -0.45], [0.5, -1.15], [0.56, hem]], { folds: 13, amp: 0.028, flare: 1.4 }), cloth(o.tunic, true));

  // torso
  const spine = new THREE.Group();
  spine.position.y = 0.28;
  pelvis.add(spine);
  mesh(spine, foldedLathe([[0.36, -0.06], [0.37, 0.2], [0.42, 0.52], [0.44, 0.76], [0.37, 0.9], [0.17, 0.99], [0.11, 1.03]], { folds: 10, amp: 0.01, flare: 0.5 }), cloth(o.tunic));
  mesh(spine, cyl(0.075, 0.085, 0.22), skin, 0, 1.08, 0);

  const meshesNow = () => { const a = []; root.traverse(m => m.isMesh && a.push(m)); return a; };
  const sculpted = new Set(meshesNow()); // legs, the tunic and the torso

  // girdle / sash: a woven band a hand's breadth wide, wound twice round the waist over the tunic
  // and tied in front (Exodus 28:39; 39:29). It rides with the hips, sized to the tunic's waist.
  const sashTex = stripes(o.sash, o.sash.join(""), 4);
  const sashMat = once(`sash-${o.sash.join("")}`, () => new THREE.MeshStandardMaterial({ map: sashTex, roughness: 0.85, side: THREE.DoubleSide }));
  // round the waist the coloured threads run along the band
  const bandMat = once(`sashband-${o.sash.join("")}`, () => {
    const t = sashTex.clone();
    t.center.set(0.5, 0.5); t.rotation = Math.PI / 2; t.repeat.set(1, 6); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 });
  });
  const sash = new THREE.Group();
  // the tunic's waist, half its width and depth (a woman's is narrower and deeper)
  const [wx, wz] = female ? [0.415, 0.318] : [0.358, 0.284];
  sash.position.set(0, 0.15, 0.055);
  pelvis.add(sash);
  const band = (h, r) => new THREE.LatheGeometry([[r - 0.012, -h / 2], [r, -h / 2 + 0.012], [r, h / 2 - 0.012], [r - 0.012, h / 2]].map(([x, y]) => new THREE.Vector2(x, y)), 56);
  const wrap1 = mesh(sash, band(0.11, 1), bandMat, 0, 0, 0, [wx, 1, wz]);
  const wrap2 = mesh(sash, band(0.07, 1), bandMat, 0, 0.022, 0, [wx + 0.009, 1, wz + 0.009]);
  wrap2.rotation.z = 0.035;
  const sashParts = [wrap1, wrap2];
  if (priestly) {
    // the knot, and the two ends hanging down the front of the tunic
    sashParts.push(ellipsoid(sash, bandMat, 0.05, 0.042, 0.03, 0.035, 0.004, wz + 0.007));
    // just clear of the tunic's front, which slopes out below the waist
    const front = y => wz + 0.012 + Math.max(0, -y - 0.15) * 0.07;
    for (const [x0, x1, len, w] of [[0.045, 0.085, 0.66, 0.07], [0.015, -0.01, 0.56, 0.065]]) {
      sashParts.push(mesh(sash, hangingStrip(v => {
        const y = -0.02 - v * len;
        return [x0 + (x1 - x0) * v, y, front(y) + 0.006 * Math.sin(v * 5 + x0 * 40)];
      }, w, w * 0.85), sashMat));
    }
  }
  for (const m of sashParts) m.userData.garment = "sash";

  // arms
  const beforeArms = new Set(meshesNow());
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group();
    sh.position.set(s * (female ? 0.38 : 0.43), 0.82, 0);
    spine.add(sh);
    ellipsoid(sh, cloth(o.tunic), 0.11, 0.12, 0.12, -s * 0.03, -0.02, 0);
    mesh(sh, cyl(0.11, 0.1, 0.62), cloth(o.tunic), 0, -0.31, 0);
    const el = new THREE.Group();
    el.position.y = -0.62;
    sh.add(el);
    ellipsoid(el, cloth(o.tunic), 0.1, 0.1, 0.1, 0, 0, 0, true);
    mesh(el, cyl(0.1, priestly ? 0.13 : 0.15, 0.5, 16, true), cloth(o.tunic, true), 0, -0.24, 0);
    mesh(el, cyl(0.052, 0.044, 0.46), skin, 0, -0.3, 0);
    const hand = new THREE.Group();
    hand.position.y = -0.56;
    el.add(hand);
    ellipsoid(hand, skin, 0.058, 0.1, 0.03, 0, -0.08, 0);
    const thumb = mesh(hand, new THREE.CapsuleGeometry(0.018, 0.06, 4, 8), skin, -s * 0.05, -0.05, 0.02);
    thumb.rotation.z = -s * 0.5;
    for (let f = 0; f < 4; f++) mesh(hand, new THREE.CapsuleGeometry(0.012, 0.07, 4, 6), skin, -0.03 + f * 0.02, -0.19, 0);
    arms.push({ sh, el, hand });
  }

  for (const m of meshesNow()) if (!beforeArms.has(m)) sculpted.add(m);

  // outer mantle for lay people, open at the front, in two parts as real cloth hangs: the top lies over the
  // shoulders and back and bends with them; the skirt falls from the hips and stays upright when a person
  // stoops, instead of the whole cloak swinging out behind like a board. (The spine joint is 0.28 above the hips.)
  if (o.mantle) {
    const lathe = (profile, folds) => foldedLathe(profile, { folds, amp: 0.035, flare: 1.2, phiStart: 0.75, phiLength: Math.PI * 2 - 1.5 });
    parts.mantle = mesh(spine, lathe([[0.16, 1.02], [0.47, 0.84], [0.52, 0.45], [0.54, 0.02], [0.545, -0.12]], 9), cloth(o.mantle, true));
    parts.mantleSkirt = mesh(pelvis, lathe([[0.56, 0.3], [0.57, 0.0], [0.6, -0.6], [0.64, -0.97]], 9), cloth(o.mantle, true));
  }

  const beforeHead = new Set(meshesNow());
  // neck, so no gap shows between the head and a low collar (the blue robe on its own)
  mesh(spine, cyl(0.085, 0.1, 0.34, 12), skin, 0, 1.08, 0.01);

  // head
  const head = new THREE.Group();
  head.position.y = 1.33;
  spine.add(head);
  ellipsoid(head, skin, 0.205, 0.245, 0.225);
  ellipsoid(head, skin, 0.15, 0.1, 0.13, 0, -0.13, 0.06); // jaw
  const nose = mesh(head, cyl(0.016, 0.034, 0.12, 10), skin, 0, -0.01, 0.225);
  nose.rotation.x = -0.35;
  ellipsoid(head, skin, 0.03, 0.02, 0.02, 0, -0.07, 0.235, true);
  ellipsoid(head, female ? skin : plain(0x8a5a3c, 0.7), female ? 0.14 : 0.16, female ? 0.018 : 0.03, 0.05, 0, 0.055, 0.185, true); // brow
  for (const s of [-1, 1]) {
    ellipsoid(head, plain(0xe9e1d2, 0.4), 0.032, 0.022, 0.02, s * 0.075, 0.018, 0.196, true);
    ellipsoid(head, plain(0x1d140e, 0.3), 0.017, 0.017, 0.012, s * 0.075, 0.018, 0.212, true);
    ellipsoid(head, skin, 0.028, 0.06, 0.045, s * 0.205, -0.01, 0, true); // ears
  }
  const hairMat = plain(o.hair, 0.95);
  if (o.kind !== "youth" && !female) {
    ellipsoid(head, hairMat, 0.17, 0.15, 0.13, 0, -0.17, 0.08); // beard
    ellipsoid(head, hairMat, 0.08, 0.022, 0.03, 0, -0.085, 0.215, true); // moustache
  }
  ellipsoid(head, hairMat, 0.215, 0.2, 0.235, 0, 0.06, -0.02);
  ellipsoid(head, hairMat, 0.2, 0.19, 0.16, 0, -0.06, -0.09); // back of the head down to the nape, so it never reads as a blank face

  for (const m of meshesNow()) if (!beforeHead.has(m)) sculpted.add(m);

  // head coverings (in their own group, so they can sit on a real head of a different size)
  const cover = new THREE.Group();
  head.add(cover);
  if (o.head === "cloth") {
    ellipsoid(cover, cloth(o.headColor), 0.235, 0.17, 0.25, 0, 0.11, -0.02);
    mesh(cover, foldedLathe([[0.23, 0.12], [0.26, -0.05], [0.31, -0.42], [0.34, female ? -0.95 : -0.55]], { folds: 8, amp: 0.02, phiStart: female ? 0.95 : 1.15, phiLength: Math.PI * 2 - (female ? 1.9 : 2.3) }), cloth(o.headColor, true));
    if (!female) {
      const band = mesh(cover, new THREE.TorusGeometry(0.235, 0.022, 8, 30), plain(o.band, 0.8), 0, 0.12, -0.01);
      band.rotation.x = Math.PI / 2;
    }
  } else if (o.head === "bonnet" || o.head === "mitre") {
    // a linen band wound round the head: the priests' rounded cap, the high priest's taller mitre
    const tall = o.head === "mitre";
    const lerp = (pts, h) => {
      if (h <= pts[0][0]) return pts[0][1];
      for (let i = 1; i < pts.length; i++) if (h <= pts[i][0]) { const [h0, r0] = pts[i - 1], [h1, r1] = pts[i]; return r0 + (r1 - r0) * (h - h0) / (h1 - h0); }
      return pts[pts.length - 1][1];
    };
    const shape = tall ? [[0.0, 0.228], [0.12, 0.248], [0.36, 0.25], [0.46, 0.226]] : [[0.0, 0.226], [0.1, 0.244], [0.2, 0.238], [0.29, 0.205], [0.36, 0.16]];
    const top = tall ? 0.4 : 0.29;
    const capParts = [mesh(cover, woundCap(tall ? 5.5 : 4, 0.05, top, tall ? 0.1 : 0.095, h => lerp(shape, h)), cloth(0xf7f2e6, true))];
    // plain linen close under the turns, so no hair shows between them
    capParts.push(mesh(cover, new THREE.LatheGeometry(Array.from({ length: 13 }, (_, i) => { const h = 0.02 + (top - 0.02) * i / 12; return new THREE.Vector2(lerp(shape, h) - 0.002, h); }), 40), cloth(0xe9e1cf, true)));
    // the crown, its cloth gathered under the last turns of the band
    const rTop = lerp(shape, top);
    capParts.push(mesh(cover, new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), cloth(0xefe8d8), 0, top - 0.01, 0, [rTop, tall ? 0.075 : 0.11, rTop]));
    for (const m of capParts) m.userData.garment = "cap";
    if (tall) {
      // the golden plate, "HOLINESS TO THE LORD", on a lace of blue (Exodus 28:36-37), on the mitre's front
      const r = lerp(shape, 0.2) + 0.024;
      parts.plate = mesh(cover, new THREE.BoxGeometry(0.2, 0.07, 0.012), plateMaterial(), 0, 0.2, r + 0.006);
      parts.plateLace = mesh(cover, new THREE.TorusGeometry(r, 0.008, 6, 40), plain(0x2c4a96, 0.6), 0, 0.2, 0);
      parts.plateLace.rotation.x = Math.PI / 2;
      parts.plate.userData.garment = parts.plateLace.userData.garment = "plate";
    }
  }

  // the high priest's garments of glory (Exodus 28), shown or hidden with setOutfit. They are fitted
  // to the body under them: each ring is [height, half width, front, back], measured off the linen
  // tunic and set a little outside it (heights on the spine from 2.28 up, on the hips from 2.0 up).
  if (o.kind === "highPriest") {
    const glory = new THREE.Group();
    spine.add(glory);
    const lower = new THREE.Group(); // the robe's skirt, with the bells and pomegranates
    pelvis.add(lower);
    const ephodLower = new THREE.Group(); // the ephod below its band
    pelvis.add(ephodLower);
    const blue = cloth(0x23408e, true);
    const tag = (list, ...ms) => { list.push(...ms); return ms[0]; };
    const P = { robe: [], bells: [], ephod: [], onyx: [], breastplate: [] };

    // robe of the ephod: all of blue, with a woven binding round the head opening, to below the knee
    // (Exodus 28:31-35)
    // over the shoulders it reaches out across the tops of the arms; the sleeves of the tunic come out below
    const robeTop = [[0.9, 0.2, 0.2, 0.16], [0.86, 0.31, 0.245, 0.205], [0.8, 0.42, 0.28, 0.24], [0.74, 0.54, 0.3, 0.255], [0.68, 0.58, 0.32, 0.265],
      [0.62, 0.58, 0.34, 0.27], [0.55, 0.53, 0.37, 0.275], [0.47, 0.46, 0.39, 0.275], [0.32, 0.43, 0.39, 0.26], [0.17, 0.41, 0.375, 0.25], [0, 0.4, 0.365, 0.25], [-0.13, 0.4, 0.36, 0.26]];
    tag(P.robe, mesh(glory, fittedSurface(robeTop, { folds: 10, amp: 0.006 }), blue));
    const binding = mesh(glory, new THREE.TorusGeometry(1, 0.06, 6, 40), blue, 0, 0.9, 0, [0.2, 0.16, 1]);
    binding.rotation.x = Math.PI / 2;
    binding.scale.set(0.2, 0.18, 0.12);
    tag(P.robe, binding);
    const skirt = [[0.28, 0.4, 0.365, 0.25], [0.15, 0.4, 0.36, 0.26], [0, 0.455, 0.36, 0.305], [-0.1, 0.485, 0.35, 0.385], [-0.3, 0.515, 0.37, 0.405],
      [-0.5, 0.525, 0.4, 0.425], [-0.7, 0.53, 0.44, 0.445], [-0.9, 0.555, 0.47, 0.48], [-1.08, 0.58, 0.49, 0.49]];
    tag(P.robe, mesh(lower, fittedSurface(skirt, { folds: 14, amp: 0.03 }), blue));
    const bell = new THREE.SphereGeometry(0.032, 10, 8);
    const pom = new THREE.SphereGeometry(0.038, 10, 8);
    const pomMats = [plain(0x2c4a96, 0.6), plain(0x5f2a70, 0.6), plain(0xa3292b, 0.6)];
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2, c = Math.cos(a);
      P.bells.push(mesh(lower, i % 2 ? bell : pom, i % 2 ? GOLD() : pomMats[(i / 2) % 3 | 0], Math.sin(a) * 0.59, -1.12, c * (c >= 0 ? 0.5 : 0.5)));
    }

    // the ephod of gold, blue, purple, scarlet and fine twined linen, its band of the same work, and its
    // two shoulder pieces (Exodus 28:6-8)
    const ephodTex = stripes(["#d9b04f", "#2c4a96", "#d9b04f", "#5f2a70", "#d9b04f", "#a3292b", "#efe8d8"], "ephod", 3);
    const ephodMat = once("ephod", () => new THREE.MeshStandardMaterial({ map: ephodTex, roughness: 0.6, metalness: 0.3, side: THREE.DoubleSide }));
    const ephodBandMat = once("ephod-band", () => {
      const t = ephodTex.clone();
      t.center.set(0.5, 0.5); t.rotation = Math.PI / 2; t.repeat.set(1, 4); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true;
      return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, metalness: 0.3, side: THREE.DoubleSide });
    });
    const below = [[0.36, 0.43, 0.39, 0.275], [0.15, 0.425, 0.385, 0.285], [0, 0.475, 0.385, 0.325], [-0.1, 0.505, 0.375, 0.405], [-0.25, 0.53, 0.39, 0.42], [-0.38, 0.54, 0.405, 0.43]];
    for (const [from, to] of [[-0.95, 0.95], [Math.PI - 0.95, Math.PI + 0.95]]) {
      const panel = tag(P.ephod, mesh(ephodLower, fittedSurface(below, { from, to, segs: 24 }), ephodMat));
      panel.castShadow = true;
    }
    // the band, flat and close round the body just under the breastplate (28:8, 28)
    const BAND = [0.06, 0.145];
    tag(P.ephod, mesh(glory, fittedSurface([[BAND[1], 0.415, 0.385, 0.265], [BAND[1] - 0.01, 0.428, 0.398, 0.278], [BAND[0] + 0.01, 0.428, 0.398, 0.278], [BAND[0], 0.415, 0.385, 0.265]]), ephodBandMat));
    // the shoulder pieces: from the band at the front, up over each shoulder and down to the band behind
    const at = (rows, y) => {
      if (y >= rows[0][0]) return rows[0].slice(1);
      for (let i = 1; i < rows.length; i++) if (y >= rows[i][0]) {
        const [y0, ...a] = rows[i - 1], [y1, ...b] = rows[i], k = (y - y0) / (y1 - y0);
        return a.map((v, j) => v + (b[j] - v) * k);
      }
      return rows[rows.length - 1].slice(1);
    };
    const SX = 0.25;
    const onBody = (y, front) => {
      const [hx, f, b] = at(robeTop, y);
      const e = Math.sqrt(Math.max(0, 1 - (SX / hx) ** 2));
      return front ? f * e + 0.014 : -b * e - 0.014;
    };
    let yTop = 0.9;
    while (at(robeTop, yTop)[0] < SX + 0.005) yTop -= 0.002;
    for (const sx of [-1, 1]) {
      const path = [];
      for (let k = 0; k <= 24; k++) { const y = BAND[0] + (yTop - BAND[0]) * k / 24; path.push([sx * SX, y, onBody(y, true)]); }
      for (let k = 0; k <= 8; k++) { const z = onBody(yTop, true) * (1 - k / 8) + onBody(yTop, false) * (k / 8); path.push([sx * SX, yTop + 0.016 * Math.sin(Math.PI * k / 8), z]); }
      for (let k = 24; k >= 0; k--) { const y = BAND[0] + (yTop - BAND[0]) * k / 24; path.push([sx * SX, y, onBody(y, false)]); }
      tag(P.ephod, mesh(glory, ribbon(path, 0.1), ephodMat));
      // an onyx stone in a setting of gold on each, toward the front (28:9-12)
      const yo = yTop - 0.09, zo = onBody(yo, true), slope = (onBody(yo + 0.01, true) - onBody(yo - 0.01, true)) / 0.02;
      P.onyx.push(setStone(glory, 0x1e2a26, 0.05, sx * SX, yo, zo + 0.012, Math.atan(slope)));
    }

    // the breastplate of judgment: a span square, folded double, of the ephod's work, with four rows of
    // three stones set in gold (28:15-21). It lies over the heart, bound down to the ephod just above
    // its band (28:26-29); a span is half a cubit, and the figure is measured in cubits.
    const SPAN = 0.48, H = SPAN / 2;
    const bpY = BAND[1] + 0.012 + H; // its lower edge sits just above the band
    const bpZ = 0.408;
    const surf = y => bpZ - 0.7 * y * y - 0.06 * y; // folded cloth, eased round the chest
    const bp = new THREE.Group();
    bp.position.y = bpY;
    glory.add(bp);
    const bpGeo = new THREE.BoxGeometry(SPAN, SPAN, 0.03, 1, 12, 1);
    const bpos = bpGeo.attributes.position;
    for (let i = 0; i < bpos.count; i++) bpos.setZ(i, bpos.getZ(i) + surf(bpos.getY(i)));
    bpGeo.computeVertexNormals();
    mesh(bp, bpGeo, ephodMat);
    const stones = [0xb3262b, 0xd9b23a, 0x2f8a4e, 0x2a7a5a, 0x2b4fb0, 0xdfe6ea, 0xd8742a, 0x8a6a5a, 0x7a3fa0, 0x9fb04a, 0x1c1c1c, 0x6c8a3a];
    stones.forEach((c, i) => {
      const row = Math.floor(i / 3), col = i % 3, y = 0.15 - row * 0.1;
      setStone(bp, c, 0.04, (col - 1) * 0.135, y, surf(y) + 0.02, Math.atan(-1.4 * y - 0.06));
    });
    P.breastplate.push(bp);
    // rings of gold: two at its upper corners, two inside its lower corners, and two on the shoulder
    // pieces low at the front, just above the band (28:23-27)
    const RING = new THREE.TorusGeometry(0.02, 0.0055, 6, 16);
    const ring = (parent, x, y, z) => mesh(parent, RING, GOLD(), x, y, z);
    for (const sx of [-1, 1]) {
      const top = [sx * (H - 0.025), H - 0.02, surf(H - 0.02) + 0.018];
      ring(bp, ...top);
      ring(bp, sx * (H - 0.025), -H + 0.02, surf(-H + 0.02) - 0.02);
      const eY = BAND[1] + 0.03, eZ = onBody(eY, true) + 0.006;
      P.breastplate.push(ring(glory, sx * (H - 0.025), eY, eZ));
      // wreathen chains of pure gold from the upper rings to the onyx settings on the shoulders (28:22-25)
      const yo = yTop - 0.09, zo = onBody(yo, true) + 0.03;
      const a = new THREE.Vector3(top[0], bpY + top[1], top[2]), b = new THREE.Vector3(sx * SX, yo - 0.04, zo);
      const mid = a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, -0.015, 0.012));
      P.breastplate.push(mesh(glory, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, mid, b]), 16, 0.008, 6), GOLD()));
      // a lace of blue binding the lower rings to the ephod's rings, so it is not loosed (28:28)
      const c = new THREE.Vector3(sx * (H - 0.025), bpY - H + 0.02, surf(-H + 0.02) - 0.02), d = new THREE.Vector3(sx * (H - 0.025), eY, eZ);
      P.breastplate.push(mesh(glory, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([c, c.clone().lerp(d, 0.5).add(new THREE.Vector3(0, 0, 0.012)), d]), 8, 0.007, 6), plain(0x2c4a96, 0.6)));
    }
    glory.userData.lower = lower;
    glory.userData.ephodLower = ephodLower;
    glory.userData.parts = P;
    parts.glory = glory;
  }

  // props
  const props = {};
  // a bowl of beaten bronze, two spans round, with the blood in it
  props.basin = new THREE.Group();
  const bowlBronze = once("bowl-bronze", () => new THREE.MeshStandardMaterial({ color: 0xb97a3c, metalness: 1, roughness: 0.34, bumpMap: beaten(), bumpScale: 2.2, side: THREE.DoubleSide, envMapIntensity: 1.15 }));
  const bowlShape = once("bowl-shape", () => {
    const rim = [[0, -0.098], [0.085, -0.098], [0.1, -0.104], [0.108, -0.1], [0.105, -0.088], [0.15, -0.07], [0.2, -0.034], [0.232, 0.014], [0.246, 0.058], [0.258, 0.07], [0.262, 0.078], [0.256, 0.084], [0.244, 0.08], [0.234, 0.064], [0.22, 0.016], [0.188, -0.026], [0.14, -0.058], [0.07, -0.076], [0, -0.08]];
    return new THREE.LatheGeometry(new THREE.CatmullRomCurve3(rim.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, "centripetal").getPoints(72).map(v => new THREE.Vector2(Math.max(0, v.x), v.y)), 56);
  });
  mesh(props.basin, bowlShape, bowlBronze);
  const bloodMat = once("blood", () => new THREE.MeshPhysicalMaterial({ color: 0x6e0a08, roughness: 0.55, specularIntensity: 0.1, envMapIntensity: 0.35 }));
  const pool = mesh(props.basin, once("bowl-blood", () => new THREE.LatheGeometry([[0, 0.03], [0.2, 0.03], [0.222, 0.0315], [0.2275, 0.035]].map(([x, y]) => new THREE.Vector2(x, y)), 56)), bloodMat);
  pool.castShadow = false;
  bloodMat.side = THREE.DoubleSide;
  // the same bowl with boiled meat in it, for the priest's portion
  const meal = new THREE.Group();
  const meat = [0x7a4a30, 0x8a5a3c, 0x6b3f2a].map((c, i) => once(`meat-${i}`, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.62 })));
  for (let i = 0; i < 11; i++) {
    const t = i * 2.4, d = i ? 0.05 + 0.011 * i : 0, m = mesh(meal, once(`meat-piece-${i % 4}`, () => lump(i % 4)), meat[i % 3], Math.cos(t) * d, 0.035 - d * 0.12, Math.sin(t) * d);
    m.rotation.set(t, t * 1.7, t * 0.6);
  }
  props.basin.add(meal);
  let manna = null; // made only for the one who carries it
  const heapManna = () => once("manna", () => {
    const bits = [];
    for (let i = 0; i < 260; i++) {
      const t = i * 2.39996, d = 0.205 * Math.sqrt(i / 260), g = new THREE.IcosahedronGeometry(0.017 + (i * 7 % 5) * 0.0016, 0);
      g.rotateX(i); g.translate(Math.cos(t) * d, 0.085 - d * d * 1.35 + (i * 13 % 7) * 0.002, Math.sin(t) * d); bits.push(g);
    }
    const n = bits[0].attributes.position.count, at = new Float32Array(bits.length * n * 3), up = new Float32Array(at.length), out = new THREE.BufferGeometry();
    bits.forEach((g, i) => { at.set(g.attributes.position.array, i * n * 3); up.set(g.attributes.normal.array, i * n * 3); });
    out.setAttribute("position", new THREE.BufferAttribute(at, 3)); out.setAttribute("normal", new THREE.BufferAttribute(up, 3));
    return out;
  });
  root.add(props.basin);
  props.jug = new THREE.Group();
  {
    const oilGold = once("jug-gold", () => { const m = GOLD().clone(); m.bumpMap = beaten(); m.bumpScale = 1; m.side = THREE.DoubleSide; return m; });
    mesh(props.jug, once("jug-body", () => new THREE.LatheGeometry([[0, 0], [0.062, 0], [0.066, 0.012], [0.05, 0.03], [0.075, 0.06], [0.108, 0.12], [0.105, 0.17], [0.07, 0.225], [0.044, 0.26], [0.042, 0.3], [0.06, 0.335], [0.064, 0.342], [0.056, 0.34], [0.036, 0.3]].map(([x, y]) => new THREE.Vector2(x, y)), 36)), oilGold);
    mesh(props.jug, once("jug-lip", () => new THREE.ConeGeometry(0.034, 0.1, 16, 1, true).rotateX(1.15).translate(0, 0.33, 0.075)), oilGold);
    mesh(props.jug, once("jug-handle", () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.32, -0.055], [0, 0.34, -0.11], [0, 0.27, -0.15], [0, 0.18, -0.145], [0, 0.13, -0.1]].map(q => new THREE.Vector3(...q))), 24, 0.011, 8)), oilGold);
  }
  root.add(props.jug);
  // the knife: a bronze blade in a wooden haft, along z from the fist
  props.knife = new THREE.Group();
  mesh(props.knife, once("knife-blade", () => {
    const s = new THREE.Shape(); s.moveTo(0, -0.017); s.lineTo(0.15, -0.021); s.quadraticCurveTo(0.2, -0.016, 0.215, 0.012); s.lineTo(0.14, 0.013); s.lineTo(0, 0.012);
    return new THREE.ExtrudeGeometry(s, { depth: 0.0016, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.0016, bevelSegments: 1 }).rotateY(-Math.PI / 2).translate(0, 0, 0.055);
  }), once("knife-bronze", () => new THREE.MeshStandardMaterial({ color: 0xc08a4c, metalness: 1, roughness: 0.3 })));
  mesh(props.knife, once("knife-haft", () => new THREE.LatheGeometry([[0, -0.062], [0.013, -0.06], [0.0155, -0.045], [0.0125, -0.01], [0.0125, 0.03], [0.015, 0.052], [0.011, 0.062], [0, 0.063]].map(([x, y]) => new THREE.Vector2(x, y)), 14).rotateX(Math.PI / 2)), plain(0x4a2f1c, 0.75));
  root.add(props.knife);
  // the censer: a fire pan of gold on a long handle (Leviticus 16:12), heaped with live coals; like the bowl it stays level
  props.censer = new THREE.Group();
  const V2 = list => list.map(([x, y]) => new THREE.Vector2(x, y));
  const beatenGold = once("censer-gold", () => { const m = GOLD().clone(); m.bumpMap = beaten(); m.bumpScale = 1.4; m.side = THREE.DoubleSide; return m; });
  mesh(props.censer, once("censer-pan", () => new THREE.LatheGeometry(V2([[0, -0.075], [0.1, -0.075], [0.15, -0.06], [0.185, -0.02], [0.2, 0.035], [0.212, 0.042], [0.212, 0.05], [0.198, 0.05], [0.186, 0.02], [0.14, -0.035], [0, -0.045]]), 48)), beatenGold);
  mesh(props.censer, once("censer-handle", () => new THREE.LatheGeometry(V2([[0, -0.78], [0.028, -0.775], [0.034, -0.755], [0.026, -0.735], [0.017, -0.72], [0.017, -0.5], [0.023, -0.485], [0.017, -0.47], [0.017, -0.25], [0.03, -0.215], [0.03, -0.19], [0, -0.19]]), 20).rotateX(Math.PI / 2)), beatenGold);
  mesh(props.censer, once("censer-ash", () => new THREE.CircleGeometry(0.18, 32).rotateX(-Math.PI / 2)), once("censer-ash-m", () => new THREE.MeshStandardMaterial({ color: 0x2a1c14, emissive: 0xff3c08, emissiveIntensity: 0.5, roughness: 1 })), 0, 0.008, 0);
  const coals = once("censer-coals", () => [0, 1, 2].map(k => {
    const g = new THREE.IcosahedronGeometry(0.036, 1), P = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const n = Math.sin(v.x * 190 + k * 2) * Math.sin(v.y * 170 + k) * Math.sin(v.z * 210 + k * 3); v.multiplyScalar(1 + n * 0.28); P.setXYZ(i, v.x, v.y * 0.8, v.z); }
    g.computeVertexNormals(); return g;
  }));
  const ember = [0.25, 1.0, 2.2].map((glow, k) => once(`censer-ember-${k}`, () => new THREE.MeshStandardMaterial({ color: 0x1b1310, emissive: 0xff4a12, emissiveIntensity: glow, roughness: 1 })));
  for (let i = 0; i < 24; i++) {
    const t = i * 2.39996, d = 0.155 * Math.sqrt((i + 0.4) / 24);
    const c = mesh(props.censer, coals[i % 3], ember[(i * 7) % 3], Math.cos(t) * d, 0.03 + (0.155 - d) * 0.22, Math.sin(t) * d);
    c.rotation.set(i, i * 1.7, i * 0.6); c.castShadow = false;
  }
  root.add(props.censer);
  // spinning: a drop spindle (a shaft through a stone whorl) hanging from the left hand, a distaff with its hank
  // of dark goats' hair in the right, the thread between them, and the stool she sits on
  const wood = plain(0x7a5434, 0.8), hair = plain(0x2e2722, 1);
  props.spindle = new THREE.Group();
  const spindle = new THREE.Group();
  mesh(spindle, cyl(0.012, 0.012, 0.62), wood, 0, -0.31, 0);
  mesh(spindle, cyl(0.07, 0.07, 0.035), plain(0x8c7a66, 0.9), 0, -0.5, 0);
  mesh(spindle, cyl(0.03, 0.026, 0.09), hair, 0, -0.18, 0);
  props.spindle.add(spindle);
  const distaff = new THREE.Group();
  mesh(distaff, cyl(0.014, 0.014, 0.8), wood, 0, 0.25, 0);
  ellipsoid(distaff, hair, 0.11, 0.17, 0.11, 0, 0.58, 0);
  props.spindle.add(distaff);
  const thread = new THREE.Line(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(9), 3)), new THREE.LineBasicMaterial({ color: 0x4a3f36 }));
  thread.frustumCulled = false;
  props.spindle.add(thread);
  const stool = new THREE.Group();
  mesh(stool, new THREE.BoxGeometry(0.78, 0.12, 0.62), wood, 0, 0.84, 0.12);
  for (const [x, z] of [[-0.3, -0.12], [0.3, -0.12], [-0.3, 0.36], [0.3, 0.36]]) mesh(stool, cyl(0.04, 0.04, 0.8), wood, x, 0.4, z);
  props.spindle.add(stool);
  root.add(props.spindle);
  const handL = new THREE.Vector3(), handR = new THREE.Vector3();
  for (const p of Object.values(props)) p.visible = false;

  root.scale.setScalar(o.scale);

  // ---------- pose and motion ----------
  // the shoulder and elbow that bring a wrist to a point (cubits from the base of the spine)
  function reach(i, to, wide = 0.24) {
    const a = arms[i], up = -a.el.position.y, low = Math.max(0.2, -a.hand.position.y - 0.04);
    const x = to[0] - a.sh.position.x, y = to[1] - a.sh.position.y, z = to[2] - a.sh.position.z;
    const d = THREE.MathUtils.clamp(Math.hypot(x, y, z), Math.abs(up - low) + 0.02, (up + low) * 0.995);
    const e = -Math.acos(THREE.MathUtils.clamp((d * d - up * up - low * low) / (2 * up * low), -1, 1));
    const h = up + low * Math.cos(e), out = -low * Math.sin(e), side = Math.asin(THREE.MathUtils.clamp(x / h, -0.95, 0.95));
    let turn = Math.atan2(z, y) - Math.atan2(out, -h * Math.cos(side));
    if (turn > Math.PI) turn -= 2 * Math.PI; if (turn < -Math.PI) turn += 2 * Math.PI;
    // That swings the elbow across the body. A person lets it fall outward: the whole arm is turned about the line from
    // the shoulder to the wrist until the elbow stands clear of the ribs, and the hand keeps the way it faced.
    const s = i ? 1 : -1, was = new THREE.Quaternion().setFromEuler(new THREE.Euler(turn, 0, side)), bend = new THREE.Quaternion().setFromAxisAngle(AXIS_X, e);
    const line = new THREE.Vector3(x, y, z).normalize(), q = new THREE.Quaternion(), elbow = new THREE.Vector3(), now = was.clone();
    for (let k = 0, best = -9; k <= 24; k++) {
      q.setFromAxisAngle(line, -s * k * 0.06).multiply(was);
      const out = elbow.set(0, -1, 0).applyQuaternion(q).x * s;
      if (out > best) { best = out; now.copy(q); }
      if (out >= wide) break;
    }
    const r = new THREE.Euler().setFromQuaternion(now);
    return [r.x, r.z, e, r.y, now.multiply(bend).invert().multiply(was.multiply(bend))];
  }
  // the hand's own turn, after what the arm's swing would have done to it is taken back
  const held = (a, h) => { if (!a[4]) return h; const r = new THREE.Euler().setFromQuaternion(a[4].clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...h)))); return [r.x, r.y, r.z]; };
  const keys = ["spine", "head", "aLx", "aLy", "aLz", "aRx", "aRy", "aRz", "eL", "eR", "hLx", "hLy", "hLz", "hRx", "hRy", "hRz", "cL", "cR", "sink", "hip", "knee", "foot"];
  const lean = (p, v) => p.level ? [v[0], v[1] * Math.cos(p.spine) + v[2] * Math.sin(p.spine), v[2] * Math.cos(p.spine) - v[1] * Math.sin(p.spine)] : v;
  const flat = p => {
    const l = p.toL ? reach(0, lean(p, p.toL), p.wide) : [p.aL[0], -p.aL[1], p.eL], q = p.toR ? reach(1, lean(p, p.toR), p.wide) : [p.aR[0], p.aR[1], p.eR], hl = held(l, p.hL || [0, 0, 0]), hr = held(q, p.hR || [0, 0, 0]);
    return { spine: p.spine, head: p.head, aLx: l[0], aLy: l[3] || 0, aLz: l[1], aRx: q[0], aRy: q[3] || 0, aRz: q[1], eL: l[2], eR: q[2], hLx: hl[0], hLy: hl[1], hLz: hl[2], hRx: hr[0], hRy: hr[1], hRz: hr[2], cL: p.cL || 0, cR: p.cR || 0, sink: p.sink || 0, hip: p.hip || 0, knee: p.knee || 0, foot: p.foot || 0 };
  };
  const cur = flat(POSES.stand);
  let tgt = { ...cur };
  const grip = [null, null], closed = [[], []]; // how far each finger closes on what is held, thumb to little finger
  let pose = "stand";
  let walk = 0, phase = R() * 6, armsOut = 0, breath = R() * 6;
  const leanOn = (R() < 0.5 ? -1 : 1) * (0.7 + 0.3 * R());

  function setPose(name = "stand") {
    const p = typeof name === "object" ? name : POSES[name] || POSES.stand;
    meal.visible = !!p.meal;
    if (p.manna && !manna) manna = mesh(props.basin, heapManna(), once("manna-white", () => new THREE.MeshStandardMaterial({ color: 0xf3ead6, roughness: 0.75 })));
    if (manna) manna.visible = !!p.manna;
    pool.visible = !p.meal && !p.manna;
    pose = name;
    tgt = flat(p);
    grip[0] = p.fL || null; grip[1] = p.fR || null;
    for (const [k, v] of Object.entries(props)) v.visible = p.prop === k;
    act = p.act ? { ...ACTS[p.act], t: 0, n: 0, kind: p.act } : null;
    if (act) act.keys = act.at.map(([t, to, h, c]) => { const a = reach(0, to, p.wide), w = held(a, h); return [t, { aLx: a[0], aLy: a[3], aLz: a[1], eL: a[2], hLx: w[0], hLy: w[1], hLz: w[2], cL: c }]; });
    if (p.bowl) bowlAt = lean(p, p.bowl);
    if (drops) drops.clear();
  }
  // the right hand's part in a sprinkling, and the drops it casts
  // `landing(p)`: how high the surface is under a point of the world, when it isn't the ground
  let landing = null;
  let act = null, bowlAt = POSES.carryBasin.bowl, drops = null;
  const tip = new THREE.Vector3(), tipWas = new THREE.Vector3();
  function perform(dt) {
    const was = act.t;
    act.t += dt;
    if (act.t >= act.every) { act.t -= act.every; act.n++; }
    if (act.n >= 7 && act.kind !== "eat") { act.t = 0; act.rest = (act.rest || 0) + dt; if (act.rest > 3) { act.n = 0; act.rest = 0; } }
    const K = act.keys;
    let i = 1; while (i < K.length - 1 && K[i][0] < act.t) i++;
    const k = THREE.MathUtils.smoothstep(act.t, K[i - 1][0], K[i][0]);
    for (const n in K[i][1]) tgt[n] = K[i - 1][1][n] + (K[i][1][n] - K[i - 1][1][n]) * k;
    if (act.cast && was < act.cast && act.t >= act.cast) {
      if (!drops) drops = castDrops(root);
      const b = body && body.bones.index_03_r;
      if (b) b.getWorldPosition(tip); else arms[0].hand.getWorldPosition(tip);
      drops.cast(root.worldToLocal(tip), landing);
    }
  }
  function setOutfit(name) {
    if (!parts.glory) return;
    const g = name === "glory";
    parts.glory.visible = g;
    parts.glory.userData.lower.visible = g;
    parts.glory.userData.ephodLower.visible = g;
    parts.gloryOn = g;
    wearGlory();
    if (parts.plate) parts.plate.visible = g;
    if (parts.plateLace) parts.plateLace.visible = g;
  }
  // the modelled garments of glory take the place of the built ones
  function wearGlory() {
    if (!parts.worn || o.kind !== "highPriest") return;
    for (const [k, list] of Object.entries(parts.worn)) if (GLORY.has(k)) for (const m of list) m.visible = !!parts.gloryOn;
    for (const m of parts.worn.sash || []) m.visible = !parts.gloryOn; // the robe covers it
  }
  function update(dt, moving = false) {
    if (act) perform(dt);
    if (drops) drops.update(dt);
    const k = 1 - Math.exp(-dt * (act ? 14 : 5));
    for (const key of keys) cur[key] += (tgt[key] - cur[key]) * k;
    const want = moving || pose === "walk" ? 1 : 0;
    walk += (want - walk) * (1 - Math.exp(-dt * 6));
    phase += dt * 5.4 * Math.max(walk, 0.001);
    const sw = Math.sin(phase) * walk;
    legs[0].hip.rotation.x = -sw * 0.42 * stride + cur.hip;
    legs[1].hip.rotation.x = sw * 0.42 * stride + cur.hip;
    legs[0].knee.rotation.x = Math.max(0, Math.sin(phase + 1.2)) * 0.6 * walk * stride + cur.knee;
    legs[1].knee.rotation.x = Math.max(0, Math.sin(phase + 1.2 + Math.PI)) * 0.6 * walk * stride + cur.knee;
    pelvis.position.y = 2.0 + Math.abs(Math.cos(phase)) * 0.045 * walk - (pose === "bow" ? 0.04 : 0) - cur.sink;
    pelvis.rotation.y = sw * 0.06;
    // Standing, a person rests the weight on one leg: the hip on that side rises, the other knee eases, and the back
    // and head lean back over the foot. Each figure has its own side, and it breathes.
    const easy = (1 - walk) * Math.max(0, 1 - cur.sink * 2) * (props.basin.visible || props.censer.visible || props.jug.visible ? 0.45 : 1) * leanOn;
    breath += dt * 1.35;
    pelvis.rotation.z = easy * 0.045;
    legs[easy > 0 ? 0 : 1].knee.rotation.x += Math.abs(easy) * 0.16;
    legs[easy > 0 ? 0 : 1].hip.rotation.x -= Math.abs(easy) * 0.05;
    spine.rotation.set(cur.spine + Math.sin(breath) * 0.006, 0, -easy * 0.06);
    head.rotation.set(cur.head, 0, easy * 0.035);
    const hang = armsOut * Math.max(0, 1 + cur.aLx * 1.5); // only while they hang at the sides
    arms[0].sh.rotation.set(cur.aLx + sw * 0.3, cur.aLy, cur.aLz - hang);
    arms[1].sh.rotation.set(cur.aRx - sw * 0.3 * (pose === "lead" ? 0.2 : 1), cur.aRy, cur.aRz + armsOut * Math.max(0, 1 + cur.aRx * 1.5));
    arms[0].el.rotation.x = cur.eL;
    arms[1].el.rotation.x = cur.eR;
    for (const held of [props.basin, props.censer, props.jug]) if (held.visible) {
      // the bowl, or the pan of coals, stays level whatever the back does
      held.position.set(...bowlAt).applyAxisAngle(AXIS_X, cur.spine);
      held.position.y += pelvis.position.y + 0.28;
    }
    if (props.spindle.visible) {
      // follow the hands of last frame (their world matrices are a frame behind; it is not visible)
      root.worldToLocal(arms[0].hand.getWorldPosition(handL));
      root.worldToLocal(arms[1].hand.getWorldPosition(handR));
      spindle.position.set(handL.x, handL.y - 0.38, handL.z + 0.04);
      spindle.rotation.y += dt * 14;
      distaff.position.copy(handR);
      distaff.rotation.set(-0.35, 0, 0.18);
      const P = thread.geometry.attributes.position;
      P.setXYZ(0, handR.x, handR.y + 0.42, handR.z - 0.14);
      P.setXYZ(1, handL.x, handL.y, handL.z);
      P.setXYZ(2, spindle.position.x, spindle.position.y - 0.13, spindle.position.z);
      P.needsUpdate = true;
    }
    if (body) driveBody();
  }

  // ---------- the real body, once loaded ----------
  let body = null, detail = null;
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), I = new THREE.Quaternion();
  const want = {}, model = {};
  const kindOfBody = priestly ? "priest" : female ? "woman" : (o.kind === "man" || o.kind === "youth") && o.head === "cloth" ? "worshipper" : "male";
  function upgrade() {
    const info = real[kindOfBody];
    if (!info || body) return;
    const { inst, bones, bows } = dressReal(info, o, parts);
    root.add(inst);
    for (const m of sculpted) m.visible = false;
    if (info.robed) {
      // his own robes take the place of the sculpted mantle, headcloth and sash
      sash.visible = false;
      if (info.priestly) for (const m of cover.children) { if (m !== parts.plate && m !== parts.plateLace) m.visible = false; }
      else cover.visible = false;
      stride = info.priestly ? 0.42 : 0.5;
      armsOut = info.priestly ? 0.1 : 0.12; // clear of the mantle
      if (parts.mantle) parts.mantle.visible = parts.mantleSkirt.visible = false;
    }
    // move the frame's joints to the real body's shoulders, elbows and wrists, so props stay in the hands
    arms.forEach((a, i) => {
      const sh = info.shoulder[i], el = info.elbow[i], wr = info.wrist[i];
      a.sh.position.set(sh.x, sh.y - 2.28, sh.z);
      a.el.position.set(0, -sh.distanceTo(el), 0);
      a.hand.position.set(0, -el.distanceTo(wr) - 0.04, 0);
    });
    // head coverings sit on the smaller real head
    const h = info.head;
    cover.position.set(h.x, h.y - 3.61, h.z);
    cover.scale.setScalar(0.8);
    if (bones.hand_r && bones.index_01_r && bones.pinky_01_r && bones.middle_01_r) {
      // the knife lies across the fingers of the right fist, its blade on the thumb's side
      let sk = null; inst.traverse(m => { if (!sk && m.isSkinnedMesh) sk = m.skeleton; });
      const of = n => new THREE.Vector3().setFromMatrixPosition(sk.boneInverses[sk.bones.indexOf(bones[n])].clone().invert());
      const h = of("hand_r"), f = of("middle_01_r"), z = of("index_01_r").sub(of("pinky_01_r")).normalize(), out = f.clone().sub(h).normalize(), palm = new THREE.Vector3().crossVectors(z, out).normalize();
      if (palm.dot(of("thumb_03_r").sub(of("index_01_r"))) < 0) palm.negate();
      const y = out.clone().addScaledVector(z, -out.dot(z)).normalize(), x = new THREE.Vector3().crossVectors(y, z);
      const place = new THREE.Matrix4().makeBasis(x, y, z).setPosition(f.clone().addScaledVector(palm, 0.03).addScaledVector(out, 0.004));
      props.knife.matrixAutoUpdate = false;
      props.knife.matrix.copy(sk.boneInverses[sk.bones.indexOf(bones.hand_r)]).multiply(place);
      bones.hand_r.add(props.knife);
    }
    if (info.priestly && parts.glory) {
      // the built robe, ephod and breastplate stay hidden; the lists name the modelled ones instead
      const w = k => parts.worn[k] || [], P = parts.glory.userData.parts;
      for (const list of Object.values(P)) for (const m of list) m.visible = false;
      Object.assign(P, { robe: w("mantle"), bells: [...w("bells"), ...w("poms")], ephod: [...w("ephod"), ...w("band")], onyx: [...w("onyx"), ...w("onyxset")], breastplate: [...w("breast"), ...w("gems"), ...w("gold"), ...w("lace")] });
      if (parts.plate) {
        // the plate, bent to the mitre's brow, on its lace of blue
        const at = info.plateAt.clone().multiplyScalar(info.scale), r = 0.078 * info.scale, high = 0.036 * info.scale;
        cover.scale.setScalar(1);
        cover.position.set(0, at.y - 3.61, at.z);
        parts.plate.geometry = new THREE.CylinderGeometry(r, r, high, 28, 1, true, -0.78, 1.56);
        parts.plate.material = plateMaterial();
        parts.plate.material.side = THREE.DoubleSide;
        parts.plate.position.set(0, 0, -r + 0.012);
        // (fastened to the head's own bone, in the model's measure, so it lies on the cloth whichever way he looks)
        const sk = w("mitre")[0].skeleton, hb = sk.bones.indexOf(bones.head);
        parts.plateLace.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(info.lace), 96, 0.0026, 7);
        parts.plateLace.matrixAutoUpdate = false;
        parts.plateLace.matrix.copy(sk.boneInverses[hb]);
        bones.head.add(parts.plateLace);
      }
      wearGlory();
    }
    // the outer mantle hangs closer round a real body
    // (with room enough that the striding legs and the tunic under it don't push through the cloth)
    if (parts.mantle) parts.mantle.scale.set(0.86, 1, 0.82);
    if (parts.mantleSkirt) parts.mantleSkirt.scale.set(0.9, 1, 0.88);
    body = { info, inst, bones, bows, order: [] };
    const walk = b => { body.order.push(b); for (const c of b.children) if (c.isBone) walk(c); };
    inst.traverse(b => { if (b.isBone && !(b.parent && b.parent.isBone)) walk(b); });
    setPose(pose); // the arms are a little longer now
    Object.assign(cur, tgt);
    driveBody();
    detail = makeDetail(root, inst, 1.85, 2.7, info.head.y / info.scale - 0.13);
  }
  // joint rotations of the frame, as rotations of the whole figure, become bone rotations
  function driveBody() {
    const { info, inst, bones, order } = body;
    const R = info.rest;
    const jPelvis = pelvis.quaternion;
    const jSpine = qa.copy(jPelvis).multiply(spine.quaternion).clone();
    const set = (name, j, extra) => {
      const r = R[name];
      const w = (want[name] || (want[name] = new THREE.Quaternion())).copy(j);
      if (extra) w.multiply(extra);
      if (r.correct) w.multiply(r.correct);
      w.multiply(r.model);
    };
    set("pelvis", jPelvis);
    for (const [k, f] of [["spine_01", 1 / 3], ["spine_02", 2 / 3], ["spine_03", 1]]) set(k, qb.copy(jPelvis).multiply(qc.slerpQuaternions(I, spine.quaternion, f)));
    set("neck_01", qb.copy(jSpine).multiply(qc.slerpQuaternions(I, head.quaternion, 0.4)));
    set("head", qb.copy(jSpine).multiply(head.quaternion));
    const sides = ["r", "l"];
    legs.forEach((g, i) => {
      const jHip = qb.copy(jPelvis).multiply(g.hip.quaternion).clone();
      set(`thigh_${sides[i]}`, jHip);
      set(`calf_${sides[i]}`, jHip.multiply(g.knee.quaternion));
      if (info.robed) set(`foot_${sides[i]}`, jHip.multiply(qc.setFromAxisAngle(AXIS_X, cur.foot)));
    });
    arms.forEach((a, i) => {
      const jSh = qb.copy(jSpine).multiply(a.sh.quaternion).clone();
      set(`upperarm_${sides[i]}`, jSh);
      set(`lowerarm_${sides[i]}`, jSh.multiply(a.el.quaternion));
    });
    const fore = [];
    arms.forEach((a, i) => fore.push(qb.copy(jSpine).multiply(a.sh.quaternion).multiply(a.el.quaternion).clone()));
    for (const b of order) {
      const parentModel = b.parent && b.parent.isBone ? model[b.parent.name] : R[b.name].parentModel;
      const m = model[b.name] || (model[b.name] = new THREE.Quaternion());
      if (want[b.name] && MAPPED.includes(b.name)) {
        m.copy(want[b.name]);
        b.quaternion.copy(parentModel).invert().multiply(m);
      } else {
        m.copy(parentModel).multiply(R[b.name].local);
        const i = b.name === "hand_r" ? 0 : b.name === "hand_l" ? 1 : -1;
        if (i >= 0) {
          // the wrist turns in the forearm's own directions: x bends it, y rolls the palm
          const t = i ? "R" : "L";
          qc.setFromEuler(wristE.set(cur[`h${t}x`], cur[`h${t}y`], cur[`h${t}z`], "YXZ"));
          m.premultiply(qb.copy(fore[i]).invert()).premultiply(qc).premultiply(fore[i]);
          b.quaternion.copy(parentModel).invert().multiply(m);
        }
      }
    }
    for (const f of info.curl || []) {
      const c = f.side ? cur.cR : cur.cL, b = bones[f.name];
      // a pointing finger stays straighter than the rest while something is being done with it
      if (!b) continue;
      const own = grip[f.side], to = own && !(act && !f.side) ? own[f.finger] : Math.max(c, REST_CURL) * (act && !f.side ? (f.first ? 0.35 : 2.4) : 1), was = closed[f.side][f.finger] ?? to;
      const now = f.k === 1 ? (closed[f.side][f.finger] = was + (to - was) * 0.2) : was;
      b.quaternion.setFromAxisAngle(f.axis, now * f.turn);
      if (f.palm) b.quaternion.multiply(qc.setFromAxisAngle(f.palm, f.gather * (grip[f.side] ? GATHER * 1.5 : GATHER) * (f.side ? 1 : -1)));
      b.quaternion.multiply(R[f.name].local);
    }
    inst.position.y = pelvis.position.y - 2.0;
    // the garments take the shape they were fitted to: each arm brought forward (0.62), bowed (0.62), kneeling, seated
    const K = THREE.MathUtils.clamp, shape = {
      armL: K(-arms[0].sh.rotation.x / 0.62, 0, 1.25), armR: K(-arms[1].sh.rotation.x / 0.62, 0, 1.25),
      bow: K(spine.rotation.x / 0.62, 0, 1.4), kneel: K(cur.foot / 1.15, 0, 1), seat: K(-cur.hip / 1.48, 0, 1)
    };
    for (const m of body.bows) for (const k in m.morphTargetDictionary) m.morphTargetInfluences[m.morphTargetDictionary[k]] = shape[k] || 0;
    if (info.priestly && parts.worn.mantle) {
      // where the robe lies over the tunic, the tunic is left out, so it can never come through
      const robe = parts.worn.mantle[0].visible;
      if (robe !== body.robe) { body.robe = robe; for (const m of parts.worn.tunic) m.castShadow = !robe, m.material = wovenMaterial("tunic", o.tunic, { dust: 0.12, under: robe }); }
    }
  }
  const handPos = new THREE.Vector3(), wristE = new THREE.Euler();
  function handWorld(side = 1) {
    arms[side > 0 ? 1 : 0].hand.getWorldPosition(handPos);
    return handPos;
  }
  setPose("stand");
  setOutfit("linen");
  update(1);
  if (real[kindOfBody]) upgrade();
  else if (kindOfBody === "priest") { waitingPriests.add(upgrade); loadPriest(); }
  else if (waitingRobed[kindOfBody]) { waitingRobed[kindOfBody].add(upgrade); loadRobed(kindOfBody); }
  else { waiting.add(upgrade); loadReal(); }
  root.userData.figure = { setPose, setOutfit, update, handWorld, setLanding: f => { landing = f; }, kind: "person", detail: d => detail && detail(d) };
  return root;
}

// ---------- animals ----------
const ANIMALS = {
  lamb: { len: 1.25, bodyH: 0.62, width: 0.58, legs: 0.66, coat: 0xe6ddcc, face: 0xe9ddc9, wool: true, ear: 0.13 },
  goat: { len: 1.95, bodyH: 0.84, width: 0.7, legs: 1.0, coat: 0xf0ebe2, face: 0xe4d9c7, horns: "goat", beard: true, ear: 0.16 },
  // a ram for the guilt offering (Leviticus 6:6): goat-sized, woolly, with curled horns
  ram: { len: 1.85, bodyH: 0.88, width: 0.76, legs: 0.95, coat: 0xd8cbb4, face: 0xd9ccb4, wool: true, horns: "ram", ear: 0.14 },
  scapegoat: { len: 1.95, bodyH: 0.84, width: 0.7, legs: 1.0, coat: 0x3b2c22, face: 0x4c3a2c, horns: "goat", beard: true, ear: 0.16 },
  bull: { len: 3.4, bodyH: 1.55, width: 1.25, legs: 1.45, coat: 0x5c3423, face: 0x4b2a1b, horns: "bull", hump: true, ear: 0.2 }
};

// The animals, modelled in Blender as smooth bodies in the same jointed parts
// (sanctuary-blender/web/build_animals.py). Until they load, the shapes below stand in.
let animalParts = null, animalLoading = null, woolTex = null;
const animalWaiting = new Set();
function loadAnimals() {
  if (animalLoading) return animalLoading;
  const loader = new GLTFLoader();
  const model = (name, put) => loader.loadAsync(assetURL(`${name}.glb`)).then(g => { g.scene.updateMatrixWorld(true); put(g.scene); });
  animalLoading = Promise.all([
    model("lamb", m => { sheepModel = m; }), model("goat", m => { beastModel.goat = beastModel.scapegoat = m; }), model("bull", m => { beastModel.bull = m; })
  ]).catch(() => model("animals", m => { // the simpler jointed shapes, if one of them can't be had
    woolTex = new THREE.TextureLoader().load(assetURL("wool.webp"));
    woolTex.colorSpace = THREE.SRGBColorSpace;
    woolTex.wrapS = woolTex.wrapT = THREE.RepeatWrapping;
    woolTex.repeat.set(5, 5);
    const parts = {};
    m.traverse(o => { if (o.isMesh) parts[o.name] = o.geometry; });
    animalParts = parts;
  })).then(() => {
    animalParts = animalParts || {};
    for (const up of animalWaiting) up();
    animalWaiting.clear();
  }).catch(err => console.warn("animals not loaded", err));
  return animalLoading;
}
const animalCoat = () => once("animalcoat", () => new THREE.MeshStandardMaterial({ vertexColors: true, map: fur(), roughness: 0.92 }));
const animalEye = () => once("animaleye", () => new THREE.MeshStandardMaterial({ color: 0x0c0806, roughness: 0.08 }));
function woolMaterial(color) {
  return once(`wool-${color}`, () => {
    const m = new THREE.MeshStandardMaterial({ color, map: woolTex, roughness: 1, alphaTest: 0.5 });
    m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 color;\nvarying float vLayer;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLayer = color.r;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vLayer;")
        .replace("#include <alphatest_fragment>", "if (diffuseColor.a < 0.15 + vLayer * 0.6) discard;\ndiffuseColor.rgb *= 0.62 + 0.45 * vLayer;");
    };
    m.customProgramCacheKey = () => "wool";
    return m;
  });
}

// The lamb and the ram share one sculpted, skinned sheep (sanctuary-blender/web/bake_lamb.py). Its fleece is nine
// shells over the body; a tile of real curled locks says how far out each strand reaches, so each shell keeps
// only the strands that are long enough, and the wool thins to separate tips at its outline.
const CUBIT = 0.457; // the sheep is modelled in metres
const SHEEP_LAYERS = 9;
let sheepModel = null, fleeceTex = null;
// The goats and the bull are made the same way on the same skeleton (sanctuary-blender/web/beasts.py), with single
// strands for the long coat, the beard and the tail. Where the neck turns and the head is, in metres; the coats.
const beastModel = {};
const BEAST = {
  goat: { neck: [0.64, 0.3], head: [0.235, 0.29], coat: 0xfffaf0, strand: 0xe6e0d2, height: 0.9 },
  scapegoat: { neck: [0.64, 0.3], head: [0.235, 0.29], coat: 0x7a604d, strand: 0x5e4839, height: 0.9 },
  bull: { neck: [1.04, 0.5], head: [0.215, 0.42], coat: 0xffffff, strand: 0x3a190d, height: 1.5 }
};
const _q = new THREE.Quaternion(), _e = new THREE.Euler();
function fleeceMaterial(color) {
  return once(`fleece-${color}`, () => {
    if (!fleeceTex) {
      fleeceTex = new THREE.TextureLoader().load(assetURL("fleece.webp"));
      fleeceTex.wrapS = fleeceTex.wrapT = THREE.RepeatWrapping;
      fleeceTex.anisotropy = 4;
    }
    const m = new THREE.MeshStandardMaterial({ color, roughness: 1, bumpMap: fleeceTex, bumpScale: 1.6 });
    m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 color;\nvarying vec2 vFleece;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvFleece = color.rg;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vFleece;")
        .replace("#include <color_fragment>", `vec4 lock = texture2D(bumpMap, vBumpMapUv);
          // the same tile at a larger size gathers the locks into uneven clumps
          float clump = smoothstep(0.45, 1.0, texture2D(bumpMap, vBumpMapUv * 0.19 + 0.37).r);
          float reach = lock.r * (0.35 + 0.65 * vFleece.y) * (0.8 + 0.2 * clump);
          if (vFleece.y < 0.08 || (vFleece.x > 0.06 && reach < vFleece.x)) discard;
          // light reaches the tips of the locks, not the roots
          diffuseColor.rgb *= (0.44 + 0.6 * smoothstep(0.0, 0.85, max(vFleece.x, lock.r * 0.7))) * (0.7 + 0.34 * lock.g) * (0.88 + 0.12 * clump);
          // roots are yellower with the wool's own grease
          diffuseColor.rgb *= mix(vec3(1.0, 0.9, 0.74), vec3(1.0), smoothstep(0.1, 0.8, vFleece.x));`);
    };
    m.customProgramCacheKey = () => "fleece";
    return m;
  });
}

// Fetch the modelled people and animals up front, so nobody appears first as a stand-in.
export function preloadFigures() {
  return Promise.all([loadRobed("worshipper"), loadRobed("woman"), loadPriest(), loadAnimals()]);
}
// the people alone, for a stage that shows no animals
export function preloadPeople() {
  return loadPriest();
}

export function createAnimal(kind = "lamb") {
  const a = ANIMALS[kind];
  const root = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: a.coat, map: fur(), roughness: 0.95 });
  const faceMat = new THREE.MeshStandardMaterial({ color: a.face, map: fur(), roughness: 0.9 });
  const hoof = plain(0x2a211b, 0.6);
  const by = a.legs + a.bodyH * 0.38;

  const body = new THREE.Group();
  body.position.y = by;
  root.add(body);
  ellipsoid(body, coatMat, a.width / 2, a.bodyH / 2, a.len / 2);
  ellipsoid(body, coatMat, a.width * 0.48, a.bodyH * 0.46, a.len * 0.22, 0, 0.02, -a.len * 0.32); // rump
  ellipsoid(body, coatMat, a.width * 0.5, a.bodyH * 0.52, a.len * 0.24, 0, 0.04, a.len * 0.3); // chest
  if (a.hump) ellipsoid(body, coatMat, a.width * 0.3, a.bodyH * 0.3, a.len * 0.14, 0, a.bodyH * 0.45, a.len * 0.24);
  if (kind === "bull") ellipsoid(body, coatMat, a.width * 0.16, a.bodyH * 0.38, a.len * 0.14, 0, -a.bodyH * 0.35, a.len * 0.44); // dewlap

  // wool for the lamb
  if (a.wool) {
    const n = 230;
    const wool = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.085, 1), new THREE.MeshStandardMaterial({ color: a.coat, roughness: 1 }), n);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const u = R() * Math.PI * 2, v = Math.acos(2 * R() - 1);
      p.set(Math.sin(v) * Math.cos(u) * a.width * 0.52, Math.cos(v) * a.bodyH * 0.52, Math.sin(v) * Math.sin(u) * a.len * 0.52);
      if (p.y < -a.bodyH * 0.32) p.y = -a.bodyH * 0.32;
      s.setScalar(0.8 + R() * 0.6);
      wool.setMatrixAt(i, m4.compose(p, q.setFromEuler(new THREE.Euler(R() * 3, R() * 3, 0)), s));
    }
    wool.castShadow = true;
    body.add(wool);
  }

  // tail
  const tail = mesh(body, cyl(kind === "bull" ? 0.035 : 0.05, 0.03, kind === "bull" ? 1.3 : 0.28, 8), coatMat, 0, kind === "bull" ? -0.5 : 0.12, -a.len * 0.5);
  tail.rotation.x = kind === "bull" ? 0.12 : kind === "lamb" ? 0.4 : -0.9;
  if (kind === "bull") ellipsoid(body, plain(0x2a1a12, 1), 0.07, 0.14, 0.07, 0, -1.15, -a.len * 0.52, true);

  // legs
  const legs = [];
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const hip = new THREE.Group();
    hip.position.set(sx * a.width * 0.27, by - a.bodyH * 0.12, sz * a.len * 0.33);
    root.add(hip);
    const thick = kind === "bull" ? 0.17 : a.wool ? 0.1 : 0.095;
    mesh(hip, cyl(thick, thick * 0.75, a.legs * 0.55, 10), a.wool ? coatMat : coatMat, 0, -a.legs * 0.27, 0);
    const knee = new THREE.Group();
    knee.position.y = -a.legs * 0.55;
    hip.add(knee);
    mesh(knee, cyl(thick * 0.62, thick * 0.55, a.legs * 0.4, 10), faceMat, 0, -a.legs * 0.2, 0);
    mesh(knee, cyl(thick * 0.6, thick * 0.7, a.legs * 0.09, 10), hoof, 0, -a.legs * 0.42, 0.01);
    legs.push({ hip, knee, front: sz > 0 });
  }

  // neck and head
  const neck = new THREE.Group();
  neck.position.set(0, by + a.bodyH * 0.18, a.len * 0.42);
  root.add(neck);
  const neckLen = kind === "bull" ? 0.7 : a.len * 0.38;
  const nm = mesh(neck, cyl(a.width * 0.2, a.width * 0.3, neckLen, 14), a.wool ? coatMat : coatMat, 0, neckLen * 0.4, neckLen * 0.22);
  nm.rotation.x = 0.55;
  const head = new THREE.Group();
  head.position.set(0, neckLen * 0.6, neckLen * 0.68);
  neck.add(head);
  const hs = kind === "bull" ? 2.1 : kind === "lamb" ? 1 : 1.2;
  ellipsoid(head, faceMat, 0.15 * hs, 0.16 * hs, 0.2 * hs, 0, 0, 0.05 * hs);
  const muzzle = ellipsoid(head, faceMat, 0.1 * hs, 0.1 * hs, 0.16 * hs, 0, -0.07 * hs, 0.24 * hs);
  muzzle.rotation.x = 0.25;
  ellipsoid(head, plain(0x3a2c26, 0.5), 0.06 * hs, 0.035 * hs, 0.03 * hs, 0, -0.06 * hs, 0.39 * hs, true);
  for (const s of [-1, 1]) {
    ellipsoid(head, plain(0x16100c, 0.25), 0.025 * hs, 0.028 * hs, 0.02 * hs, s * 0.11 * hs, 0.05 * hs, 0.14 * hs, true);
    const ear = ellipsoid(head, faceMat, 0.035 * hs, a.ear * hs, 0.06 * hs, s * 0.15 * hs, 0.06 * hs, -0.02 * hs, true);
    ear.rotation.z = s * (kind === "goat" || kind === "scapegoat" ? 2.2 : 1.35);
  }
  if (a.wool) ellipsoid(head, new THREE.MeshStandardMaterial({ color: a.coat, roughness: 1 }), 0.12, 0.08, 0.12, 0, 0.12, 0, true);
  if (a.beard) {
    const beard = mesh(head, new THREE.ConeGeometry(0.05, 0.22, 10), faceMat, 0, -0.22, 0.22);
    beard.rotation.x = Math.PI;
  }
  if (a.horns) {
    const hornMat = plain(a.horns === "bull" ? 0xd8ccb4 : 0x6d5a44, 0.55);
    for (const s of [-1, 1]) {
      const pts = a.horns === "bull"
        ? [[0, 0, 0], [s * 0.22, 0.04, 0], [s * 0.38, 0.16, 0.06], [s * 0.42, 0.32, 0.12]]
        : a.horns === "ram"
          ? [[0, 0, 0], [s * 0.08, 0.11, -0.1], [s * 0.17, 0.08, -0.22], [s * 0.22, -0.06, -0.2], [s * 0.2, -0.15, -0.06], [s * 0.15, -0.1, 0.05]]
          : [[0, 0, 0], [s * 0.02, 0.14, -0.08], [s * 0.06, 0.22, -0.24], [s * 0.1, 0.17, -0.4]];
      const horn = mesh(head, taperedTube(pts.map(([x, y, z]) => new THREE.Vector3(x * hs, y * hs, z * hs)), a.horns === "bull" ? 0.08 : a.horns === "ram" ? 0.07 : 0.045, 0.012), hornMat, s * 0.08 * hs, 0.14 * hs, -0.02 * hs);
      horn.castShadow = true;
    }
  }

  // swap in the modelled body once it has loaded
  let sheep = null, detail = null, laid = 0, laidT = 0, bled = null;
  // An offered animal lies on its side, its head on the ground: still, and shown without anything violent.
  // Its throat is marked, and a little blood lies on the ground by it.
  function markOffered(on) {
    if (!sheep || !!sheep.marked === on) return;
    sheep.marked = on;
    sheep.inst.traverse(m => {
      if (!m.isMesh || /^(eyes|horn)/.test(m.name)) return;
      if (!on) { m.material = m.userData.alive; return; }
      const live = m.userData.alive = m.material;
      if (live.isMeshPhysicalMaterial) return;
      const at = sheep.at, size = at.height / 0.8;
      m.material = once(`offered-${kind}-${live.uuid}`, () => {
        const mat = live.clone(), was = live.onBeforeCompile, key = live.customProgramCacheKey();
        mat.onBeforeCompile = (sh, rr) => {
          was.call(mat, sh, rr);
          sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vRest;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = position;");
          sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vRest;").replace("#include <roughnessmap_fragment>", `
            float wet = 1.0 - smoothstep(${(0.035 * size).toFixed(4)}, ${(0.095 * size).toFixed(4)}, length((vRest - vec3(0.0, ${(at.neck[0] + 0.02 * size).toFixed(4)}, ${(at.neck[1] + 0.115 * size).toFixed(4)})) * vec3(0.8, 1.0, 1.0)) + 0.008 * sin(vRest.x * 60.0 + vRest.y * 31.0) + 0.008 * sin(vRest.y * 47.0 - vRest.z * 83.0));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.17, 0.012, 0.008) * (0.6 + 0.6 * diffuseColor.r), wet * 0.9);
            #include <roughnessmap_fragment>
            roughnessFactor = mix(roughnessFactor, 0.45, wet * 0.7);`);
        };
        mat.customProgramCacheKey = () => `offered-${kind}-${key}`;
        return mat;
      });
    });
    if (!bled) {
      const n = 40, pts = [];
      for (let i = 0; i < n; i++) { const w = i / n * Math.PI * 2, q = 1 + 0.16 * Math.sin(w * 3 + 1) + 0.1 * Math.sin(w * 5) + 0.06 * Math.sin(w * 9 + 2); pts.push(new THREE.Vector2(Math.cos(w) * q * 0.27, Math.sin(w) * q * 0.2)); }
      bled = mesh(root, new THREE.ShapeGeometry(new THREE.Shape(pts), 1).rotateX(-Math.PI / 2), once("blood-ground", () => new THREE.MeshStandardMaterial({ color: 0x560a06, roughness: 0.5, envMapIntensity: 0.4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
      bled.castShadow = false;
    }
    bled.visible = on;
  }
  function lay(dt) {
    laid += (laidT - laid) * (1 - Math.exp(-dt * 3));
    if (Math.abs(laidT - laid) < 0.002) laid = laidT;
    markOffered(laid > 0.5);
    const at = sheep.at, wide = sheep.wide, k = THREE.MathUtils.smoothstep(laid, 0, 1), tall = at.height * 0.68 / CUBIT * sheep.size;
    sheep.inst.rotation.z = k * 1.6;
    sheep.inst.position.set(k * tall, k * wide, 0); // rolled over its feet, then set back under itself
    if (bled) bled.position.set(-0.1 * sheep.size * k, 0.014, (at.neck[1] + 0.2 * at.height) / CUBIT * sheep.size);
  }
  function upgradeSheep() {
    root.traverse(o => { if (o.isMesh) o.visible = false; });
    const beast = beastModel[kind] && BEAST[kind];
    const inst = cloneSkinned(beast ? beastModel[kind] : sheepModel);
    const size = beast ? 1 : kind === "ram" ? 1.34 : 0.96;
    inst.scale.setScalar(size / CUBIT);
    const bones = {}, rest = {};
    inst.updateMatrixWorld(true);
    inst.traverse(o => {
      if (o.isBone) {
        bones[o.name] = o;
        const parent = o.parent.getWorldQuaternion(new THREE.Quaternion());
        rest[o.name] = { local: o.quaternion.clone(), parent, back: parent.clone().invert() };
      }
      if (!o.isMesh) return;
      o.frustumCulled = false;
      o.receiveShadow = true;
      if (beast) {
        const n = o.material.name || "";
        o.castShadow = !/^(strands|eyes)/.test(n);
        if (n.startsWith("strands")) {
          const g = o.geometry;
          if (!g.attributes.strand) { g.setAttribute("strand", g.attributes.color); g.deleteAttribute("color"); }
          g.userData.strands = true;
          o.material = strandMaterial(beast.strand);
        } else if (n.startsWith("eyes")) o.material = once("sheepeye", () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03 }));
        else if (n.startsWith("horn")) o.material = once("beasthorn", () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }));
        else o.material = once(`beastskin-${kind}`, () => { const m = o.material.clone(); m.color.setHex(beast.coat); return m; });
        return;
      }
      o.castShadow = o.name.startsWith("lamb");
      if (o.name.startsWith("wool")) o.geometry.userData.shells = o.geometry.attributes.color;
      if (o.name.startsWith("wool")) o.material = fleeceMaterial(kind === "ram" ? 0xdfcdaf : 0xf0dfc4); // warm, so open shade doesn't turn the wool blue
      else if (o.name.startsWith("eyes")) o.material = once("sheepeye", () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03 }));
      else o.material = once(`sheepskin-${kind}`, () => {
        const m = o.material.clone();
        m.color.setHex(kind === "ram" ? 0xe2cdb0 : 0xfff0da);
        return m;
      });
    });
    root.add(inst);
    // the frame's neck and head sit where the sheep's are, so a rope and a laid-on hand find them
    const at = beast || { neck: [0.53, 0.27], head: [0.142, 0.175], height: 0.8 };
    neck.position.set(0, at.neck[0] / CUBIT * size, at.neck[1] / CUBIT * size);
    head.position.set(0, at.head[0] / CUBIT * size, at.head[1] / CUBIT * size);
    if (a.horns && !beast) {
      // a ram's horns: from the crown back, down and round to the cheek, ringed as they grow
      const g = new THREE.Group();
      bones.neck.add(g);
      bones.neck.matrixWorld.clone().invert().multiply(inst.matrixWorld).decompose(g.position, g.quaternion, g.scale);
      for (const s of [-1, 1]) {
        const pts = [];
        for (let i = 0; i <= 26; i++) {
          const t = i / 26, w = 0.5 + t * 5.0, r = 0.062 * (1 - 0.32 * t);
          pts.push(new THREE.Vector3(s * (0.03 + 0.052 * t + 0.012 * t * t), 0.672 + Math.sin(w) * r, 0.405 + Math.cos(w) * r));
        }
        const geo = taperedTube(pts, 0.023, 0.004, 70);
        const p = geo.attributes.position, c = new THREE.CatmullRomCurve3(pts);
        for (let i = 0; i <= 70; i++) {
          const o = c.getPointAt(i / 70), k = 1 + 0.085 * Math.sin(i * 1.9);
          for (let j = 0; j < 11; j++) {
            const n = i * 11 + j;
            p.setXYZ(n, o.x + (p.getX(n) - o.x) * k, o.y + (p.getY(n) - o.y) * k, o.z + (p.getZ(n) - o.z) * k);
          }
        }
        geo.computeVertexNormals();
        mesh(g, geo, plain(0x7a6650, 0.6));
      }
    }
    inst.updateMatrixWorld(true);
    const sides = [];
    inst.traverse(m => { if (m.isSkinnedMesh && !/^(eyes|horn|ear)/.test(m.name)) { const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i += 3) if (P.getY(i) > at.height * 0.5 && P.getY(i) < at.height * 0.75 && Math.abs(P.getZ(i)) < at.neck[1]) sides.push(Math.abs(P.getX(i))); } });
    const wide = sides.sort((x, y) => x - y)[Math.floor(sides.length * 0.93)] || 0.15;
    sheep = { bones, rest, t: R() * 20, inst, at, size, wide: wide / CUBIT * size * 0.94 };
    if (pose === "offered") laid = laidT = 1;
    driveSheep(0);
    makeCollar();
    detail = makeDetail(root, inst, at.height * size, (kind === "bull" ? 2.9 : 2) * size);
  }
  // turn a bone about the sheep's own axes (x across, y up, z forward), from its resting place
  function turn(name, x, y = 0, z = 0) {
    const r = sheep.rest[name];
    _q.setFromEuler(_e.set(x, y, z));
    sheep.bones[name].quaternion.copy(r.back).multiply(_q).multiply(r.parent).multiply(r.local);
  }
  const LEG = [["foreleg_r", "foreknee_r"], ["foreleg_l", "foreknee_l"], ["hindleg_r", "hock_r"], ["hindleg_l", "hock_l"]];
  function driveSheep(dt) {
    const t = (sheep.t += dt);
    if (laid > 0.02) {
      // lying: the neck stretched out with the cheek on the ground, the legs loose
      const k = laid;
      turn("neck", 0.5 * k, -0.14 * k, 0.06 * k);
      turn("ear_l", 0, 0, -0.5 * k); turn("ear_r", 0, 0, -0.35 * k); turn("tail", 0.1 * k, 0, 0.2 * k);
      const fold = [[-0.35, 0.5, 0.1], [0.12, 0.35, 0.02], [0.32, -0.25, 0.1], [-0.1, -0.1, 0.02]];
      LEG.forEach(([up, low], i) => { turn(up, fold[i][0] * k, 0, fold[i][2] * k); turn(low, fold[i][1] * k); });
      return;
    }
    const calm = 1 - Math.min(1, neckC * 1.5);
    turn("neck", neck.rotation.x * 1.3 + 0.03 * Math.sin(t * 1.3) * calm, 0.12 * Math.sin(t * 0.37) * Math.sin(t * 0.23 + 1) * calm);
    // an ear flicks now and then
    const flick = at => { const d = ((t + at) % 7.3) - 0.3; return Math.exp(-d * d / 0.006) + Math.exp(-(d - 0.24) * (d - 0.24) / 0.006); };
    turn("ear_l", 0, 0.1 * flick(0), 0.45 * flick(0));
    turn("ear_r", 0, -0.1 * flick(3.1), -0.45 * flick(3.1));
    turn("tail", 0, 0, tail.rotation.z * 0.8 + 0.06 * Math.sin(t * 2.1));
    LEG.forEach(([up, low], i) => { turn(up, legs[i].hip.rotation.x * 0.8); turn(low, legs[i].knee.rotation.x * (legs[i].front ? -1 : 1)); });
    sheep.bones.trunk.position.y = sheep.bones.trunk.userData.y ?? (sheep.bones.trunk.userData.y = sheep.bones.trunk.position.y);
  }

  function upgrade() {
    const P = animalParts;
    if ((a.wool && sheepModel) || beastModel[kind]) return upgradeSheep();
    if (!P || !P[`${kind}_body`]) return;
    const keep = new Set();
    tail.traverse(o => keep.add(o));
    root.traverse(o => { if (o.isMesh && !keep.has(o)) o.visible = false; });
    const add = (parent, name, mat, shadow = true) => {
      if (!P[name]) return;
      const m = new THREE.Mesh(P[name], mat);
      m.castShadow = shadow; m.receiveShadow = true;
      parent.add(m);
    };
    add(body, `${kind}_body`, animalCoat());
    add(neck, `${kind}_neck`, animalCoat());
    add(neck, `${kind}_eyes`, animalEye(), false);
    for (const l of legs) {
      add(l.hip, `${kind}_leg${l.front ? "F" : "B"}U`, animalCoat());
      add(l.knee, `${kind}_leg${l.front ? "F" : "B"}L`, animalCoat());
    }
    if (a.wool) {
      add(body, `${kind}_wool`, woolMaterial(a.coat), false);
      add(neck, `${kind}_woolneck`, woolMaterial(a.coat), false);
    }
  }

  // ---------- pose and motion ----------
  let neckT = 0, neckC = 0, walk = 0, phase = R() * 6, pose = "stand";
  function setPose(name = "stand") {
    pose = name;
    laid = laidT = name === "offered" ? 1 : 0; // at once: the fall itself is never shown
    if (sheep) lay(0);
    neckT = name === "bow" ? 0.75 : name === "graze" ? 1.0 : 0;
  }
  function update(dt, moving = false) {
    neckC += (neckT - neckC) * (1 - Math.exp(-dt * 4));
    neck.rotation.x = neckC;
    const want = moving || pose === "walk" ? 1 : 0;
    walk += (want - walk) * (1 - Math.exp(-dt * 6));
    phase += dt * 6.5 * Math.max(walk, 0.001);
    legs.forEach((l, i) => {
      const off = i === 0 || i === 3 ? 0 : Math.PI;
      const sw = Math.sin(phase + off) * walk;
      l.hip.rotation.x = sw * 0.45;
      l.knee.rotation.x = (l.front ? -1 : 1) * Math.max(0, Math.sin(phase + off + 1)) * 0.5 * walk;
    });
    body.position.y = by + Math.abs(Math.sin(phase)) * 0.03 * walk;
    tail.rotation.z = Math.sin(phase * 0.5) * 0.15;
    if (sheep) driveSheep(dt);
  }
  // a collar of cord round the neck for the lead rope, knotted under the throat
  let collar = null, collarOn = false;
  const COLLAR = /goat/i.test(kind) ? 0.42 : 0.34, ROUND = /goat/i.test(kind) ? 0.17 : 0.105, SNUG = /goat/i.test(kind) ? 1 : 0.86; // and drawn down into the fleece; how far up the neck; a sheep's sits low, where the fleece hides its upper side
  function makeCollar() {
    if (!sheep || collar || !collarOn) return;
    const { at, inst, bones } = sheep, dir = new THREE.Vector3(0, at.head[0], at.head[1]).normalize();
    const mid = new THREE.Vector3(0, at.neck[0] + at.head[0] * COLLAR, at.neck[1] + at.head[1] * COLLAR), up = new THREE.Vector3(0, dir.z, -dir.y);
    const BINS = 24, ring = new Array(BINS).fill(0), p = new THREE.Vector3();
    inst.traverse(m => {
      if (!m.isSkinnedMesh || /^(eyes|horn|ear)/.test(m.name) || /^strands/.test(m.material.name || "")) return;
      const P = m.geometry.attributes.position;
      for (let i = 0; i < P.count; i++) {
        p.fromBufferAttribute(P, i).sub(mid);
        if (Math.abs(p.dot(dir)) > 0.014) continue;
        const x = p.x, y = p.dot(up), r = Math.hypot(x, y); if (r > ROUND) continue;
        const b = Math.round((Math.atan2(x, y) / (2 * Math.PI) + 1) * BINS) % BINS; ring[b] = Math.max(ring[b], r);
      }
    });
    for (let pass = 0; pass < 3; pass++) for (let i = 0; i < BINS; i++) { const n = (ring[(i + 1) % BINS] + ring[(i + BINS - 1) % BINS]) / 2; if (!ring[i] || ring[i] < n) ring[i] = n; }
    const pts = ring.map((r, i) => { const w = i / BINS * Math.PI * 2; return mid.clone().addScaledVector(up, Math.cos(w) * (r * SNUG + 0.008)).add(new THREE.Vector3(Math.sin(w) * (r * SNUG + 0.008), 0, 0)); });
    const g = new THREE.Group(); bones.neck.add(g);
    inst.updateMatrixWorld(true);
    bones.neck.matrixWorld.clone().invert().multiply(inst.matrixWorld).decompose(g.position, g.quaternion, g.scale);
    const cord = once("collar-cord", () => new THREE.MeshStandardMaterial({ color: 0x9a7b52, roughness: 0.95 }));
    mesh(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 60, SNUG < 1 ? 0.0095 : 0.0115, 7, true), cord);
    collar = new THREE.Group(); collar.position.copy(pts[BINS / 2]); g.add(collar);
    mesh(collar, new THREE.SphereGeometry(0.021, 12, 9), cord);
  }
  function setCollar(on) { if (on === collarOn && (!on || collar)) return; collarOn = on; makeCollar(); if (collar) collar.parent.visible = on; }
  const collarPos = new THREE.Vector3();
  function collarWorld() { if (!collar) return headWorld(); return collar.getWorldPosition(collarPos); }
  const headPos = new THREE.Vector3();
  function headWorld() {
    head.getWorldPosition(headPos);
    return headPos;
  }
  update(1);
  root.userData.figure = { setPose, setOutfit() {}, update, headWorld, setCollar, collarWorld, kind: "animal", detail: d => detail && detail(d) };
  if (animalParts) upgrade(); else { animalWaiting.add(upgrade); loadAnimals(); }
  return root;
}
