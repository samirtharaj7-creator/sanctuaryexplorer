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

// ---------- people ----------
const POSES = {
  stand: { spine: 0, head: 0, aL: [0.04, 0.1], aR: [0.04, 0.1], eL: -0.14, eR: -0.14 },
  walk: { spine: 0.04, head: 0.04, aL: [0.04, 0.08], aR: [0.04, 0.08], eL: -0.2, eR: -0.2 },
  reverent: { spine: 0.07, head: 0.34, aL: [-0.42, -0.3], aR: [-0.42, -0.3], eL: -1.25, eR: -1.25 },
  bow: { spine: 0.5, head: 0.38, aL: [-0.18, 0.02], aR: [-0.18, 0.02], eL: -0.25, eR: -0.25 },
  handsOn: { spine: 0.62, head: 0.28, aL: [-0.92, -0.18], aR: [-0.92, -0.18], eL: -0.38, eR: -0.38 },
  // the same laying on of hands, bent lower for a lamb and reaching higher for a bull
  handsOnLow: { spine: 1.05, head: 0.3, aL: [-1.05, -0.16], aR: [-1.05, -0.16], eL: -0.15, eR: -0.15 },
  handsOnHigh: { spine: 0.18, head: 0.05, aL: [-1.3, -0.18], aR: [-1.3, -0.18], eL: -0.25, eR: -0.25 },
  receive: { spine: 0.05, head: 0.16, aL: [-0.72, 0.14], aR: [-0.72, 0.14], eL: -0.8, eR: -0.8 },
  carryBasin: { spine: 0.02, head: 0.14, aL: [-0.62, -0.17], aR: [-0.62, -0.17], eL: -1.0, eR: -1.0, prop: "basin" },
  wash: { spine: 0.4, head: 0.32, aL: [-0.95, -0.16], aR: [-0.95, -0.16], eL: -0.55, eR: -0.55 },
  tend: { spine: 0.04, head: -0.28, aL: [0.04, 0.1], aR: [-1.95, -0.06], eL: -0.14, eR: -0.35, prop: "jug" },
  censer: { spine: 0.05, head: 0.12, aL: [-0.32, -0.22], aR: [-0.86, 0.02], eL: -1.3, eR: -0.5, prop: "censer" },
  lead: { spine: 0.04, head: 0.04, aL: [0.04, 0.08], aR: [-0.38, 0.12], eL: -0.2, eR: -0.25 },
  pray: { spine: 0.02, head: -0.22, aL: [-1.2, 0.35], aR: [-1.2, 0.35], eL: -0.9, eR: -0.9 }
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
const real = { male: null, female: null };
const waiting = new Set();
let realLoading = null;
const BASE_TONE = { male: new THREE.Color(0.36, 0.215, 0.135), female: new THREE.Color(0.4, 0.245, 0.16) }; // linear, as baked
const MAPPED = ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "head", "thigh_l", "thigh_r", "calf_l", "calf_r", "upperarm_l", "upperarm_r", "lowerarm_l", "lowerarm_r"];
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
  const pos = name => byName[name].getWorldPosition(new THREE.Vector3());
  const pelvisY = pos("pelvis").y;
  const scale = 2.0 / pelvisY; // the frame's hips are 2 cubits up
  const S = v => v.multiplyScalar(scale);
  const info = {
    scene, rest, scale, sex,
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
function hairMaterial(color) {
  return once(`realhair-${color}`, () => {
    const m = new THREE.MeshStandardMaterial({ color, map: hairTex, roughness: 0.62, side: THREE.DoubleSide, alphaTest: 0.5 });
    // each fur shell keeps fewer strands the further out it sits (its layer is in the vertex colour)
    m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 color;\nvarying float vLayer; varying float vEdge;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLayer = color.r; vEdge = color.g;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vLayer; varying float vEdge;")
        .replace("#include <alphatest_fragment>", "if (diffuseColor.a < 0.04 + vLayer * 0.55 + (1.0 - vEdge) * 0.45) discard;\ndiffuseColor.rgb *= 0.45 + 0.7 * vLayer;");
    };
    m.customProgramCacheKey = () => "realhair";
    return m;
  });
}
function dressReal(info, o, parts) {
  const inst = cloneSkinned(info.scene);
  inst.scale.setScalar(info.scale);
  const tone = new THREE.Color(o.skin);
  let base = BASE_TONE[info.sex];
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
    if (n.startsWith("skin")) {
      m.material = once(`realskin-${o.skin}-${info.sex}`, () => {
        const mat = m.material.clone();
        mat.color.copy(skinColor); mat.roughness = 0.52;
        return mat;
      });
    } else if (n.startsWith("robe")) {
      m.material = once(`realrobe-${o.tunic}`, () => new THREE.MeshPhysicalMaterial({ color: robeColor, roughness: 0.9, sheen: 0.5, sheenRoughness: 0.75, sheenColor: 0xfff4e4, side: THREE.DoubleSide }));
    } else if (n.startsWith("hair")) {
      m.material = hairMaterial(o.hair);
      m.castShadow = false;
      if (m.name.startsWith("beard") && (o.kind === "youth" || o.kind === "woman")) m.visible = false;
    } else if (n.startsWith("eye")) {
      m.material.roughness = 0.08; m.material.transparent = false; m.material.alphaTest = 0.5;
      m.castShadow = false;
    } else if (n.startsWith("brows") || n.startsWith("lashes")) {
      // MakeHuman's eyebrows and lashes are painted strands with soft edges
      const mat = m.material;
      mat.transparent = false; mat.alphaTest = 0.35; mat.side = THREE.DoubleSide; mat.depthWrite = true;
      if (n.startsWith("brows")) mat.color.setRGB(0.55, 0.5, 0.48);
      m.castShadow = false;
    }
  });
  const bones = {};
  inst.traverse(b => { if (b.isBone) bones[b.name] = b; });
  return { inst, bones };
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
  if (priestly) { o.tunic = 0xf6f1e4; o.under = 0xf2ecdd; }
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
  const stride = female || priestly ? 0.45 : 0.8;
  mesh(pelvis, foldedLathe([[0.35, 0.3], [0.36, 0.08], [0.43, -0.45], [0.5, -1.15], [0.56, hem]], { folds: 13, amp: 0.028, flare: 1.4 }), cloth(o.tunic, true));

  // torso
  const spine = new THREE.Group();
  spine.position.y = 0.28;
  pelvis.add(spine);
  mesh(spine, foldedLathe([[0.36, -0.06], [0.37, 0.2], [0.42, 0.52], [0.44, 0.76], [0.37, 0.9], [0.17, 0.99], [0.11, 1.03]], { folds: 10, amp: 0.01, flare: 0.5 }), cloth(o.tunic));
  mesh(spine, cyl(0.075, 0.085, 0.22), skin, 0, 1.08, 0);

  const meshesNow = () => { const a = []; root.traverse(m => m.isMesh && a.push(m)); return a; };
  const sculpted = new Set(meshesNow()); // legs, the tunic and the torso

  // girdle / sash
  const sashTex = stripes(o.sash, o.sash.join(""), 4);
  const sashMat = once(`sash-${o.sash.join("")}`, () => new THREE.MeshStandardMaterial({ map: sashTex, roughness: 0.85 }));
  const belt = mesh(spine, new THREE.TorusGeometry(0.37, 0.05, 10, 40), sashMat, 0, 0.06, 0);
  belt.rotation.x = Math.PI / 2;
  if (priestly) {
    // the long ends of the girdle hang in front (Exodus 39:29)
    for (const dx of [-0.07, 0.07]) {
      const end = mesh(spine, new THREE.BoxGeometry(0.1, 1.1, 0.02), sashMat, dx, -0.5, 0.4);
      end.rotation.x = -0.08;
    }
  }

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
    const tall = o.head === "mitre";
    const turban = mesh(cover, foldedLathe([[0.21, 0.04], [0.25, 0.12], [0.26, tall ? 0.34 : 0.26], [0.22, tall ? 0.44 : 0.33], [0.06, tall ? 0.47 : 0.36]], { folds: 14, amp: 0.012, flare: 0.2 }), cloth(0xf7f2e6));
    turban.position.y = 0.02;
    for (let i = 0; i < (tall ? 4 : 3); i++) {
      const wrap = mesh(cover, new THREE.TorusGeometry(0.245 + i * 0.004, 0.02, 8, 30), cloth(0xefe8d8), 0, 0.12 + i * 0.075, -0.01);
      wrap.rotation.set(Math.PI / 2 + (i % 2 ? 0.12 : -0.12), 0, 0);
    }
    if (tall) {
      // the golden plate, "HOLINESS TO THE LORD", on a lace of blue (Exodus 28:36-37)
      parts.plate = mesh(cover, new THREE.BoxGeometry(0.2, 0.07, 0.012), plateMaterial(), 0, 0.2, 0.255);
      parts.plateLace = mesh(cover, new THREE.TorusGeometry(0.255, 0.008, 6, 30), plain(0x2c4a96, 0.6), 0, 0.2, 0);
      parts.plateLace.rotation.x = Math.PI / 2;
    }
  }

  // the high priest's garments of glory (Exodus 28), shown or hidden with setOutfit
  if (o.kind === "highPriest") {
    const glory = new THREE.Group();
    const blue = cloth(0x23408e, true);
    // robe of the ephod: blue, to below the knee, with pomegranates and bells on the hem
    spine.add(glory);
    // sloping from the neck over rounded shoulders, not a flat-topped drum
    mesh(glory, foldedLathe([[0.16, 1.03], [0.27, 1.0], [0.38, 0.95], [0.45, 0.87], [0.48, 0.76], [0.48, 0.45], [0.44, 0.0]], { folds: 10, amp: 0.008 }), blue);
    const lower = new THREE.Group();
    pelvis.add(lower);
    mesh(lower, foldedLathe([[0.42, 0.28], [0.47, -0.2], [0.55, -0.7], [0.6, -1.08]], { folds: 14, amp: 0.025, flare: 1.3 }), blue);
    const bell = new THREE.SphereGeometry(0.032, 10, 8);
    const pom = new THREE.SphereGeometry(0.038, 10, 8);
    const pomMats = [plain(0x2c4a96, 0.6), plain(0x5f2a70, 0.6), plain(0xa3292b, 0.6)];
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const r = 0.6;
      mesh(lower, i % 2 ? bell : pom, i % 2 ? GOLD() : pomMats[(i / 2) % 3 | 0], Math.sin(a) * r, -1.12, Math.cos(a) * r);
    }
    // ephod of gold, blue, purple, scarlet and fine twined linen
    const ephodTex = stripes(["#d9b04f", "#2c4a96", "#d9b04f", "#5f2a70", "#d9b04f", "#a3292b", "#efe8d8"], "ephod", 3);
    const ephodMat = new THREE.MeshStandardMaterial({ map: ephodTex, roughness: 0.6, metalness: 0.3, side: THREE.DoubleSide });
    for (const [start, len] of [[-0.95, 1.9], [Math.PI - 0.95, 1.9]]) {
      const panel = mesh(glory, new THREE.CylinderGeometry(0.46, 0.5, 0.78, 24, 1, true, start, len), ephodMat, 0, -0.28, 0);
      panel.castShadow = true;
    }
    const girdle = mesh(glory, new THREE.TorusGeometry(0.47, 0.045, 8, 40), ephodMat, 0, 0.1, 0);
    girdle.rotation.x = Math.PI / 2;
    // shoulder pieces with onyx stones
    for (const s of [-1, 1]) {
      mesh(glory, new THREE.BoxGeometry(0.16, 0.05, 0.46), ephodMat, s * 0.27, 0.99, 0).rotation.z = -s * 0.35;
      mesh(glory, new THREE.CylinderGeometry(0.06, 0.06, 0.03, 16), GOLD(), s * 0.27, 1.02, 0.05).rotation.z = -s * 0.35;
      setStone(glory, 0x1e2a26, 0.045, s * 0.27, 1.04, 0.05, -Math.PI / 2).rotation.y = s * 0.35;
    }
    // breastplate of judgment with twelve stones in four rows (Exodus 28:15-21)
    const bp = new THREE.Group();
    bp.position.set(0, 0.6, 0.47);
    bp.rotation.x = -0.12;
    glory.add(bp);
    mesh(bp, new THREE.BoxGeometry(0.36, 0.36, 0.03), ephodMat);
    mesh(bp, new THREE.BoxGeometry(0.38, 0.38, 0.02), GOLD(), 0, 0, -0.006);
    const stones = [0xb3262b, 0xd9b23a, 0x2f8a4e, 0x2a7a5a, 0x2b4fb0, 0xdfe6ea, 0xd8742a, 0x8a6a5a, 0x7a3fa0, 0x9fb04a, 0x1c1c1c, 0x6c8a3a];
    // each stone cut flat and "set in gold in their inclosings" (28:20)
    stones.forEach((c, i) => {
      const row = Math.floor(i / 3), col = i % 3;
      setStone(bp, c, 0.034, (col - 1) * 0.1, 0.13 - row * 0.088, 0.018, 0);
    });
    for (const s of [-1, 1]) {
      const chain = mesh(glory, cyl(0.008, 0.008, 0.32, 6), GOLD(), s * 0.22, 0.82, 0.42);
      chain.rotation.z = s * 0.35;
    }
    glory.userData.lower = lower;
    parts.glory = glory;
  }

  // props
  const props = {};
  props.basin = new THREE.Group();
  mesh(props.basin, new THREE.LatheGeometry([[0.02, 0], [0.18, 0.02], [0.26, 0.12], [0.27, 0.16], [0.24, 0.15], [0.16, 0.06], [0.02, 0.05]].map(([x, y]) => new THREE.Vector2(x, y)), 24), BRONZE());
  props.basin.position.set(0, 0.24, 0.86); // rim in the hands, clear of the chest (about 0.44 deep)
  spine.add(props.basin);
  props.jug = new THREE.Group();
  mesh(props.jug, new THREE.LatheGeometry([[0.01, 0], [0.07, 0.01], [0.1, 0.08], [0.06, 0.17], [0.035, 0.2], [0.05, 0.23]].map(([x, y]) => new THREE.Vector2(x, y)), 18), plain(0x9a5a34, 0.8));
  props.jug.position.set(0, -0.2, 0.06);
  props.jug.rotation.x = Math.PI;
  arms[1].hand.add(props.jug);
  props.censer = new THREE.Group();
  mesh(props.censer, cyl(0.2, 0.16, 0.08, 20), GOLD(), 0, 0, 0);
  mesh(props.censer, cyl(0.17, 0.17, 0.02, 20), new THREE.MeshStandardMaterial({ color: 0x1a0d06, emissive: 0xff5418, emissiveIntensity: 1.6 }), 0, 0.045, 0);
  const handle = mesh(props.censer, cyl(0.018, 0.018, 0.4, 8), GOLD(), 0, 0.05, -0.32);
  handle.rotation.x = Math.PI / 2;
  props.censer.position.set(0, -0.22, 0.3);
  arms[1].hand.add(props.censer);
  for (const p of Object.values(props)) p.visible = false;

  root.scale.setScalar(o.scale);

  // ---------- pose and motion ----------
  const keys = ["spine", "head", "aLx", "aLz", "aRx", "aRz", "eL", "eR"];
  const flat = p => ({ spine: p.spine, head: p.head, aLx: p.aL[0], aLz: -p.aL[1], aRx: p.aR[0], aRz: p.aR[1], eL: p.eL, eR: p.eR });
  const cur = flat(POSES.stand);
  let tgt = { ...cur };
  let pose = "stand";
  let walk = 0, phase = R() * 6;

  function setPose(name = "stand") {
    const p = POSES[name] || POSES.stand;
    pose = name;
    tgt = flat(p);
    for (const [k, v] of Object.entries(props)) v.visible = p.prop === k;
  }
  function setOutfit(name) {
    if (!parts.glory) return;
    const g = name === "glory";
    parts.glory.visible = g;
    parts.glory.userData.lower.visible = g;
    if (parts.plate) parts.plate.visible = g;
    if (parts.plateLace) parts.plateLace.visible = g;
  }
  function update(dt, moving = false) {
    const k = 1 - Math.exp(-dt * 5);
    for (const key of keys) cur[key] += (tgt[key] - cur[key]) * k;
    const want = moving || pose === "walk" ? 1 : 0;
    walk += (want - walk) * (1 - Math.exp(-dt * 6));
    phase += dt * 5.4 * Math.max(walk, 0.001);
    const sw = Math.sin(phase) * walk;
    legs[0].hip.rotation.x = -sw * 0.42 * stride;
    legs[1].hip.rotation.x = sw * 0.42 * stride;
    legs[0].knee.rotation.x = Math.max(0, Math.sin(phase + 1.2)) * 0.6 * walk * stride;
    legs[1].knee.rotation.x = Math.max(0, Math.sin(phase + 1.2 + Math.PI)) * 0.6 * walk * stride;
    pelvis.position.y = 2.0 + Math.abs(Math.cos(phase)) * 0.045 * walk - (pose === "bow" ? 0.04 : 0);
    pelvis.rotation.y = sw * 0.06;
    spine.rotation.x = cur.spine;
    head.rotation.x = cur.head;
    arms[0].sh.rotation.set(cur.aLx + sw * 0.3, 0, cur.aLz);
    arms[1].sh.rotation.set(cur.aRx - sw * 0.3 * (pose === "lead" ? 0.2 : 1), 0, cur.aRz);
    arms[0].el.rotation.x = cur.eL;
    arms[1].el.rotation.x = cur.eR;
    if (body) driveBody();
  }

  // ---------- the real body, once loaded ----------
  let body = null;
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), I = new THREE.Quaternion();
  const want = {}, model = {};
  function upgrade() {
    const info = real[female ? "female" : "male"];
    if (!info || body) return;
    const { inst, bones } = dressReal(info, o, parts);
    root.add(inst);
    for (const m of sculpted) m.visible = false;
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
    // the outer mantle hangs closer round a real body
    // (with room enough that the striding legs and the tunic under it don't push through the cloth)
    if (parts.mantle) parts.mantle.scale.set(0.86, 1, 0.82);
    if (parts.mantleSkirt) parts.mantleSkirt.scale.set(0.9, 1, 0.88);
    body = { info, inst, bones, order: [] };
    const walk = b => { body.order.push(b); for (const c of b.children) if (c.isBone) walk(c); };
    inst.traverse(b => { if (b.isBone && !(b.parent && b.parent.isBone)) walk(b); });
    driveBody();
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
    });
    arms.forEach((a, i) => {
      const jSh = qb.copy(jSpine).multiply(a.sh.quaternion).clone();
      set(`upperarm_${sides[i]}`, jSh);
      set(`lowerarm_${sides[i]}`, jSh.multiply(a.el.quaternion));
    });
    for (const b of order) {
      const parentModel = b.parent && b.parent.isBone ? model[b.parent.name] : R[b.name].parentModel;
      const m = model[b.name] || (model[b.name] = new THREE.Quaternion());
      if (want[b.name] && MAPPED.includes(b.name)) {
        m.copy(want[b.name]);
        b.quaternion.copy(parentModel).invert().multiply(m);
      } else {
        m.copy(parentModel).multiply(R[b.name].local);
      }
    }
    inst.position.y = pelvis.position.y - 2.0;
  }
  const handPos = new THREE.Vector3();
  function handWorld(side = 1) {
    arms[side > 0 ? 1 : 0].hand.getWorldPosition(handPos);
    return handPos;
  }
  setPose("stand");
  setOutfit("linen");
  update(1);
  if (real[female ? "female" : "male"]) upgrade(); else { waiting.add(upgrade); loadReal(); }
  root.userData.figure = { setPose, setOutfit, update, handWorld, kind: "person" };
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
  woolTex = new THREE.TextureLoader().load(assetURL("wool.webp"));
  woolTex.colorSpace = THREE.SRGBColorSpace;
  woolTex.wrapS = woolTex.wrapT = THREE.RepeatWrapping;
  woolTex.repeat.set(5, 5);
  animalLoading = new GLTFLoader().loadAsync(assetURL("animals.glb")).then(g => {
    animalParts = {};
    g.scene.traverse(o => { if (o.isMesh) animalParts[o.name] = o.geometry; });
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

// Fetch the modelled people and animals up front, so nobody appears first as a stand-in.
export function preloadFigures() {
  return Promise.all([loadReal(), loadAnimals()]);
}
// the people alone, for a stage that shows no animals
export function preloadPeople() {
  return loadReal();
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
  function upgrade() {
    const P = animalParts;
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
  }
  const headPos = new THREE.Vector3();
  function headWorld() {
    head.getWorldPosition(headPos);
    return headPos;
  }
  update(1);
  root.userData.figure = { setPose, setOutfit() {}, update, headWorld, kind: "animal" };
  if (animalParts) upgrade(); else { animalWaiting.add(upgrade); loadAnimals(); }
  return root;
}
