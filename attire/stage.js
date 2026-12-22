// Copied from the app (web3d/attire). Edit it there, then copy it here again.
// Priestly Attire in the app: one priest, modelled in Blender (sanctuary-blender/attire) with every garment draped on him
// as cloth, in a small studio. The app says which figure, which garment is read about and what he has on so far.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { controls, dyed, figured, gold, motion, outlineOf, plain, plate, shadowOf, skin, stones, strands, texture, woven } from "./materials.js";
import { createGlow } from "./glow.js";

const asset = name => (globalThis.sanctuaryAssets && globalThis.sanctuaryAssets[name]) || `./assets/attire/${name}`; // the app carries its models inside the page; the website downloads them

// What the camera looks at for each page, in metres (he is 1.8 m tall): the middle of the view, how much of him should be
// seen from top to bottom and from side to side, and how he is turned.
export const VIEWS = {
  whole: { at: [0, 0.93, 0], tall: 1.98, wide: 0.86, yaw: -0.12 },
  "linen-tunic": { at: [0, 0.80, 0], tall: 1.66, wide: 0.80, yaw: -0.38 },
  "linen-breeches": { at: [0, 0.83, 0], tall: 0.84, wide: 0.62, yaw: -0.34 },
  "ordinary-sash": { at: [0.01, 0.90, 0.1], tall: 0.66, wide: 0.46, yaw: -0.30 },
  "head-covering": { at: [0, 1.665, 0], tall: 0.40, wide: 0.34, yaw: -0.5 },
  "embroidered-tunic": { at: [0, 0.80, 0], tall: 1.66, wide: 0.80, yaw: 0.36 },
  "high-priest-sash": { at: [0.01, 0.90, 0.1], tall: 0.66, wide: 0.46, yaw: 0.28 },
  "blue-robe": { at: [0, 1.03, 0], tall: 1.62, wide: 0.80, yaw: -0.42 },
  "bells-pomegranates": { at: [0.02, 0.40, 0.16], tall: 0.36, wide: 0.36, yaw: -0.35 },
  ephod: { at: [0, 1.06, 0.06], tall: 1.00, wide: 0.60, yaw: -0.32 },
  "shoulder-stones": { at: [0.03, 1.42, 0.06], tall: 0.34, wide: 0.37, yaw: -0.36 },
  breastplate: { at: [0, 1.225, 0.14], tall: 0.36, wide: 0.31, yaw: -0.16 },
  "urim-thummim": { at: [0, 1.225, 0.14], tall: 0.36, wide: 0.40, yaw: 0.0 },
  mitre: { at: [0, 1.69, 0], tall: 0.42, wide: 0.36, yaw: 0.46 },
  "golden-plate": { at: [0, 1.715, 0.1], tall: 0.19, wide: 0.175, yaw: -0.14 },
  "holy-linen-garments": { at: [0, 0.93, 0], tall: 1.98, wide: 0.86, yaw: 0.3 }
};

// which models make up each garment
const GARMENTS = {
  tunic: ["tunic"], breeches: ["breeches", "drawstring"], sash: ["sash", "fringe"], bonnet: ["bonnet"], mitre: ["mitre"],
  robe: ["mantle", "collar"], bells: ["poms", "bells"], ephod: ["ephod", "cord", "band"], onyx: ["onyx"], breastplate: ["breast", "gems", "gold", "lace"], plate: ["plate", "plategold", "lacemitre"],
  urim: [], // two stones, made below
  man: ["body", "hair", "beard", "brows", "eyes", "lashes"]
};
const OF = Object.fromEntries(Object.entries(GARMENTS).flatMap(([g, names]) => names.map(n => [n, g])));
const READ = { // what is lit for each page
  "linen-tunic": ["tunic"], "linen-breeches": ["breeches"], "ordinary-sash": ["sash"], "head-covering": ["bonnet"],
  "embroidered-tunic": ["tunic"], "high-priest-sash": ["sash"], "blue-robe": ["robe"], "bells-pomegranates": ["bells"], ephod: ["ephod", "onyx"], "shoulder-stones": ["onyx"],
  breastplate: ["breastplate"], "urim-thummim": ["urim"], mitre: ["mitre"], "golden-plate": ["plate"], "holy-linen-garments": ["tunic", "sash", "mitre"]
};
// what lies over each garment and shades it
const OVER = { tunic: "robe", robe: "ephod", bells: "ephod", mitre: "plate", man: "tunic" };
// the order they lie in, so the glow of one is not cast upon what is worn over it
const RANK = { breeches: 0, tunic: 1, bonnet: 1, mitre: 1, sash: 2, plate: 2, robe: 3, bells: 3, ephod: 4, onyx: 5, breastplate: 5, urim: 6 };
const LAYERS = { "blue-robe": ["robe", "bells"], ephod: ["ephod", "onyx"], breastplate: ["breastplate"], "golden-plate": ["plate"] };

function studio(renderer) {
  // a dark warm room with a tall window of light before him on one side, a narrow one behind on the other, and a low glow
  const room = new THREE.Scene(), c = document.createElement("canvas"); c.width = 16; c.height = 256;
  const g = c.getContext("2d"), grad = g.createLinearGradient(0, 0, 0, 256);
  for (const [at, col] of [[0, "#cdbfa8"], [0.3, "#7d6a55"], [0.5, "#4a3a2d"], [0.62, "#33261c"], [1, "#1a130d"]]) grad.addColorStop(at, col);
  g.fillStyle = grad; g.fillRect(0, 0, 16, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  room.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide })));
  const panel = (w, h, x, y, z, color, power) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 1, 0); room.add(m); };
  panel(7, 9, -9, 6, 9, 0xfff1da, 7); panel(2.2, 10, 11, 4, -5, 0xdfe6ff, 6); panel(3, 8, -11, 3, -6, 0xffd9a6, 3); panel(9, 3, 2, 12, 2, 0xfff4e4, 2.5); panel(2.5, 5, 10, 3, 8, 0xffe4c0, 1.6);
  const p = new THREE.PMREMGenerator(renderer), env = p.fromScene(room, 0.03).texture; p.dispose(); return env;
}
// What the gold has to shine with: the same room, but with its lights parted into panes, the lamps beside him and the
// dark between them, so that a bright edge and a deep one lie next to each other on every bead and link.
function treasury(renderer) {
  const room = new THREE.Scene(); room.background = new THREE.Color(0x3a2818);
  const pane = (w, h, x, y, z, color, power) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 1, 0); room.add(m); };
  for (const [x, z] of [[-11, 6], [-8, 10], [-4.4, 12.4]]) for (const y of [3.2, 7.6]) pane(2.9, 3.7, x, y, z, 0xfff0d6, 5.5);
  pane(2, 10, 11, 4, -5, 0xe6ebff, 7); pane(2, 7, 11, 3, 7, 0xffdca8, 4.5); pane(2.4, 9, -11, 3, -6, 0xffd29a, 4); pane(10, 2.4, 2, 12, 3, 0xfff4e4, 4);
  for (let i = -3; i <= 3; i++) pane(0.5, 0.9, 5 + i * 0.95, 1.6 + Math.abs(i) * 0.1, 11, 0xffb24a, 16);
  pane(7, 6, 0.5, 1.5, 13, 0xffd9a0, 1.0); pane(22, 5, 0, -4, 10, 0xb07a44, 0.9);
  const p = new THREE.PMREMGenerator(renderer), env = p.fromScene(room, 0.012).texture; p.dispose(); return env;
}
function pool(size, stops) {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"), r = g.createRadialGradient(128, 128, 2, 128, 128, 128);
  for (const [at, col] of stops) r.addColorStop(at, col);
  g.fillStyle = r; g.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; return m;
}

// The gold and stones of the shoulders and of the hem are one model with the rest of the gold: part them by where they lie.
function split(mesh, test) {
  const g = mesh.geometry, ix = g.index.array, P = g.attributes.position, yes = [], no = [];
  for (let i = 0; i < ix.length; i += 3) (test(P.getX(ix[i]) * 2, P.getY(ix[i]) * 2, P.getZ(ix[i]) * 2) ? yes : no).push(ix[i], ix[i + 1], ix[i + 2]);
  const cut = list => { const n = g.clone(); n.userData = {}; n.setIndex(list); return n; }, m = mesh.clone();
  m.geometry = cut(yes); mesh.geometry = cut(no); mesh.parent.add(m); return m;
}

export function createStage(canvas, { sharpness = 2, backdrop = true } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, sharpness));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.environment = studio(renderer); scene.environmentIntensity = 0.62; const shine = treasury(renderer);
  const key = new THREE.DirectionalLight(0xffe9cc, 2.5); key.position.set(-2.1, 3.5, 3.1); key.target.position.set(0, 0.95, 0); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -1.1, right: 1.1, top: 1.25, bottom: -1.25, near: 1, far: 8 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.006; key.shadow.radius = 5;
  const rim = new THREE.DirectionalLight(0xcbd8ff, 1.5); rim.position.set(2.8, 2.6, -2.6);
  const warm = new THREE.DirectionalLight(0xffb676, 0.8); warm.position.set(-3, 1.6, -2.4);
  scene.add(key, key.target, rim, warm, new THREE.HemisphereLight(0xfff0dc, 0x2b1d12, 0.25));
  const camera = new THREE.PerspectiveCamera(26, 1, 0.05, 40);

  // he stands before a wall of dim warm light
  if (backdrop) document.body.style.background = "radial-gradient(90% 46% at 50% 33%, #3b2d21 0%, #271d16 45%, #14100d 100%)";
  const turn = new THREE.Group(); scene.add(turn);
  const floor = pool(3.4, [[0, "rgba(150,112,74,0.34)"], [0.45, "rgba(110,80,52,0.16)"], [1, "rgba(60,40,24,0)"]]); floor.position.y = -0.004; scene.add(floor);
  const contact = pool(0.95, [[0, "rgba(0,0,0,0.62)"], [0.5, "rgba(0,0,0,0.34)"], [1, "rgba(0,0,0,0)"]]); contact.position.y = -0.002; scene.add(contact);
  const cast = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.ShadowMaterial({ opacity: 0.42 })); cast.rotation.x = -Math.PI / 2; cast.receiveShadow = true; scene.add(cast);

  let running = false, last = 0;
  const STEPS = [sharpness, 2, 1.5, 1.2];
  let graphics = "auto", level = 0, tick = 0, count = 0, spent = 0, before = 0, held = false, beat = 0, settled = false;
  let awake = true, half = false, busy = 0;
  const live = () => awake && !document.hidden;

  // ---------- the figure ----------
  const parts = {}, wanted = {}, lit = {}, looks = {}, changes = [];
  for (const g of Object.keys(GARMENTS)) { wanted[g] = g === "man" ? 1 : 0; lit[g] = 0; }
  const loaded = new GLTFLoader().loadAsync(asset("priest.glb")).then(({ scene: man }) => {
    const linen = texture(asset("linen-weave.webp")), wool = texture(asset("wool-weave.webp")), creases = texture(asset("creases.webp")), meshes = [];
    man.traverse(m => m.isMesh && meshes.push(m));
    const named = m => Object.keys(OF).find(n => m.name === n || m.parent?.name === n);
    for (const m of [...meshes]) {
      const n = named(m);
      // the onyx stones, with their settings and chains' beginnings, stand on the shoulders; the bells hang at the hem
      if (n === "gems") { const s = split(m, (x, y) => y > 1.36); s.name = "onyx"; s.userData.as = "gems"; meshes.push(s); }
      if (n === "gold") {
        const b = split(m, (x, y) => y < 0.6); b.name = "bells"; b.userData.as = "gold"; meshes.push(b);
        const s = split(m, (x, y, z) => y > 1.385); s.name = "onyx"; s.userData.as = "gold"; meshes.push(s);
      }
      if (n === "lace") { const b = split(m, (x, y) => y < 0.6); b.name = "bells"; b.userData.as = "lace"; meshes.push(b); }
    }
    const box = new THREE.Box3(), spans = {};
    for (const m of meshes) { const g = OF[m.userData.as && m.name in OF ? m.name : named(m)]; m.userData.garment = g; m.geometry.computeBoundingBox(); box.copy(m.geometry.boundingBox); const s = spans[g] = spans[g] || [9, -9]; s[0] = Math.min(s[0], box.min.y * 2); s[1] = Math.max(s[1], box.max.y * 2); }
    // one set of controls for each garment
    for (const g of Object.keys(GARMENTS)) parts[g] = { controls: controls(...(spans[g] || [0, 1.8])), meshes: [] };
    for (const m of meshes) {
      const garment = m.userData.garment, p = parts[garment], u = p.controls, n = m.userData.as || named(m), g = m.geometry, old = m.material, kind = old.name || "";
      p.meshes.push(m); m.frustumCulled = false; m.castShadow = m.receiveShadow = true;
      if (n === "body") { g.setAttribute("grow", g.attributes.color); g.setAttribute("shade", g.attributes.color_1); g.deleteAttribute("color"); g.deleteAttribute("color_1"); }
      else if (g.attributes.color && !g.userData.painted) { g.setAttribute("shade", g.attributes.color); g.deleteAttribute("color"); }
      const cloth = (o, key) => woven(u, { creases, crease: 0.27, weave: linen, repeat: 4.5, relief: 2.6, tone: 5, key, ...o });
      const make = {
        tunic: () => cloth({ color: 0xe9e1cf, fine: 1, shade: 0.34 }, "tunic"), breeches: () => cloth({ color: 0xe4dac6, shade: 0.36 }, "breeches"), bonnet: () => cloth({ color: 0xf0e9da, crease: 0.16, repeat: 7, shade: 0.3, relief: 2 }, "cap"), mitre: () => cloth({ color: 0xf2ecdf, crease: 0.16, repeat: 7, shade: 0.3, relief: 2 }, "cap"),
        drawstring: () => cloth({ color: 0xd8cbb0, repeat: 9 }, "string"), fringe: () => dyedPlain(u, 0xd9cdb2),
        mantle: () => woven(u, { creases, crease: 0.34, across: 1.5, weave: wool, color: 0x1f3f82, repeat: 5.5, relief: 2.2, tone: 2.6, sheen: 0.5, pile: 0.12, shade: 0.26, key: "mantle" }),
        collar: () => woven(u, { creases, crease: 0.1, weave: wool, color: 0x14264f, repeat: 14, relief: 1.6, tone: 2, sheen: 0.3, pile: 0.16, shade: 0.4, key: "collar" }),
        sash: () => figured(u, "girdle", { repeat: [5.4, 1], gold: false, shade: 0.36 }), band: () => figured(u, "girdle", { repeat: [5, 1], shade: 0.4 }),
        ephod: () => figured(u, "stuff", { repeat: [7, 7], shade: 0.34 }), breast: () => figured(u, "stuff", { repeat: [8.2, 8.2], shade: 0.5 }),
        cord: () => gold(u, { color: 0xd39a3c, rough: 0.36 }), gold: () => gold(u), plategold: () => gold(u), plate: () => plate(u), gems: () => stones(u, g), poms: () => dyed(u, g), lace: () => dyed(u, g), lacemitre: () => dyed(u, g)
      };
      if (make[n]) m.material = make[n]();
      // on the Day of Atonement the coat has no pattern and the girdle no colours: plain linen (Leviticus 16:4),
      // of the same cloths as the breeches and the caps, so there is nothing more to prepare
      if (n === "tunic") changes.push([m, m.material, cloth({ color: 0xe9e1cf, shade: 0.36 }, "breeches")]);
      if (n === "sash") changes.push([m, m.material, cloth({ color: 0xe2d8c2, crease: 0.16, repeat: 7, shade: 0.3, relief: 2 }, "cap")]);
      if (/^(cord|gold|plategold|plate|sash|band|ephod|breast)$/.test(n)) { m.material.envMap = shine; m.material.envMapIntensity = /^(cord|gold|plategold|plate)$/.test(n) ? 1.0 : 0.7; }
      else if (n === "body") p.skin = m;
      else if (n === "hair" || n === "beard" || n === "brows") { (p.hairs = p.hairs || []).push([m, n]); m.castShadow = n !== "brows"; }
      else if (n === "eyes") { old.map.repeat.set(8, 8); old.map.wrapS = old.map.wrapT = THREE.RepeatWrapping; const e = new THREE.MeshPhysicalMaterial({ name: "eye", map: old.map, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.02 }); m.material = plain(u, e); m.castShadow = false; }
      else if (n === "lashes") { old.map.repeat.set(8, 8); old.map.wrapS = old.map.wrapT = THREE.RepeatWrapping; m.material = plain(u, new THREE.MeshStandardMaterial({ name: "lash", map: old.map, alphaTest: 0.3, side: THREE.DoubleSide, color: 0x17100c })); m.castShadow = false; }
      if (/^(gems|gold|cord|lace|poms|fringe|lacemitre|plategold)$/.test(n)) m.castShadow = n === "poms" || garment === "bells";
    }
    for (const g in OVER) parts[g].controls.uOverSpan.value.copy(parts[OVER[g]].controls.uSpan.value);
    for (const p of Object.values(parts)) { const d = shadowOf(p.controls); for (const m of p.meshes) m.customDepthMaterial = d; }
    for (const p of Object.values(parts)) { const o = outlineOf(p.controls); for (const m of p.meshes) m.userData.outline = o; }
    turn.add(man); turn.rotation.y = 0; turn.updateMatrixWorld(true); layUrim(meshes.find(m => m.userData.garment === "breastplate" && named(m) === "gems"), meshes.filter(m => ["ephod", "robe"].includes(m.userData.garment)));
    // the same man in both callings; the high priest is older
    const body = parts.man.skin, map = body.material.map;
    for (const [who, o] of Object.entries({ ordinary: { tint: new THREE.Color(1.62, 1.50, 1.36), hair: 0x1a120d, grey: 0, cap: "bonnet" }, high: { tint: new THREE.Color(1.66, 1.52, 1.36), hair: 0x241b15, grey: 0.55, cap: "mitre" } })) {
      let low = 9; for (const m of parts[o.cap].meshes) low = Math.min(low, m.geometry.boundingBox.min.y * 2);
      looks[who] = { skin: skin(parts.man.controls, map, o), hairs: parts.man.hairs.map(([, n]) => strands(parts.man.controls, o.hair, { under: n === "hair" ? low + 0.022 : 9, grey: n === "brows" ? o.grey * 0.5 : o.grey })) };
    }
    // every garment and both callings are drawn once now, behind the app's loading mark, so that none of them has
    // to be prepared in the middle of a swipe
    const chosen = figure; for (const p of Object.values(parts)) for (const m of p.meshes) m.visible = true;
    for (const who of ["ordinary", "high"]) { figure = who; applyLook(); renderer.render(scene, camera); glow(Object.values(parts).flatMap(p => p.meshes), [floor, contact, cast], 1); }
    figure = chosen; applyLook(); apply(true); setTimeout(() => { settled = true; }, 600);
  });
  // The Urim and the Thummim, kept in the fold of the breastplate (Exodus 28:30). Scripture does not say what they looked
  // like. They are drawn up out of the fold and stand at its right and left.
  const urim = [];
  function layUrim(gems, behind) {
    // measured from the twelve stones, which lie evenly about the middle of it
    const box = new THREE.Box3(), v = new THREE.Vector3(), ix = gems.geometry.index.array, P = gems.geometry.attributes.position;
    for (const i of ix) box.expandByPoint(v.fromBufferAttribute(P, i).applyMatrix4(gems.matrixWorld));
    const ray = new THREE.Raycaster(), y = (box.min.y + box.max.y) / 2, half = (box.max.x - box.min.x) / 2, mid = (box.max.x + box.min.x) / 2;
    const face = (x, y) => { ray.set(new THREE.Vector3(x, y, 2), new THREE.Vector3(0, 0, -1)); const hit = ray.intersectObjects(behind, false)[0]; return hit ? hit.point.z : box.max.z - 0.02; };
    for (const side of [-1, 1]) {
      // a smooth, clear stone with light in the heart of it
      const g = new THREE.SphereGeometry(1, 48, 32); g.scale(0.0205, 0.028, 0.0135); g.computeVertexNormals();
      const mat = new THREE.MeshPhysicalMaterial({ color: side < 0 ? 0x9a5f1c : 0x2f5596, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.3 }), heart = new THREE.Color(side < 0 ? 0xffe2a6 : 0xdbe9ff), light = { value: 0.6 };
      mat.onBeforeCompile = sh => {
        sh.uniforms.uHeart = { value: heart }; sh.uniforms.uLight = light;
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vIn;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvIn = position;");
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vIn; uniform vec3 uHeart; uniform float uLight;")
          .replace("#include <opaque_fragment>", `{ float c = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0); float veil = 0.86 + 0.14 * sin(vIn.x * 210.0 + sin(vIn.y * 160.0) * 1.6 + vIn.y * 90.0);
            outgoingLight += uHeart * (pow(c, 5.0) * 0.95 + pow(c, 40.0) * 0.7) * veil * uLight; }
          #include <opaque_fragment>`);
      };
      mat.customProgramCacheKey = () => "attire-urim";
      const m = new THREE.Mesh(g, mat), x = mid + side * half * 1.62, top = box.max.y + 0.062, rise = mid + side * half * 0.42;
      m.userData = { to: new THREE.Vector3(x, y, face(x, y) + 0.015), from: new THREE.Vector3(rise, box.max.y - 0.012, face(rise, top) + 0.004), top, side, light, front: box.max.z + 0.022, garment: "urim" }; m.castShadow = true;
      m.userData.outline = new THREE.ShaderMaterial({ uniforms: { uLit: parts.urim.controls.uLit }, vertexShader: "void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "uniform float uLit; void main() { gl_FragColor = vec4(uLit, 0.0, 0.0, 1.0); }" });
      turn.add(m); urim.push(m); parts.urim.meshes.push(m);
    }
  }
  function placeUrim() {
    const t = parts.urim ? parts.urim.controls.uShow.value : 0; if (!t) return;
    const ease = k => k * k * (3 - 2 * k), up = ease(Math.min(1, t / 0.45)), out = ease(Math.max(0, (t - 0.45) / 0.55)), ahead = ease(Math.min(1, Math.max(0, (t - 0.40) / 0.14))), home = ease(Math.max(0, (out - 0.8) / 0.2)), time = motion.uTime.value, breath = motion.uAlive.value * (Math.sin(time * 1.25) * 0.5 + 0.5) * 0.004;
    for (const m of urim) {
      const { from, to, side, top, light, front } = m.userData, rise = from.y + (top - from.y) * up;
      m.position.set(from.x + (to.x - from.x) * out, rise + (to.y - rise) * out, from.z + (front - from.z) * ahead + (to.z - front) * home + breath);
      m.scale.setScalar(0.35 + 0.65 * ease(Math.min(1, t / 0.6))); m.rotation.z = side * -0.07;
      light.value = 0.62 + 0.14 * Math.sin(time * 1.1 + side);
    }
  }
  const dyedPlain = (u, color) => woven(u, { creases: texture(asset("creases.webp")), crease: 0.1, weave: texture(asset("wool-weave.webp")), color, repeat: 9, relief: 1, tone: 1, key: "fringe" });

  let glowing = "", since = 9; const glow = createGlow(renderer, scene, camera);
  let figure = "high", layers = [], page = "whole", strip = { top: 0.12, bottom: 0.55 };
  function applyLook() {
    for (const [m, usual, linen] of changes) m.material = figure === "atonement" ? linen : usual;
    const l = looks[figure === "ordinary" ? "ordinary" : "high"]; if (!l) return;
    parts.man.skin.material = l.skin; parts.man.hairs.forEach(([m], i) => { m.material = l.hairs[i]; });
  }
  // what he has on, and what is lit
  function apply(instant) {
    const has = new Set(["man"]);
    if (figure === "ordinary") { has.add("bonnet"); if (page === "linen-breeches") has.add("breeches"); else { has.add("tunic"); has.add("sash"); } }
    else {
      has.add("tunic"); has.add("mitre");
      for (const l of figure === "atonement" ? [] : layers) for (const g of LAYERS[l] || []) has.add(g);
      if (!has.has("robe")) has.add("sash");
      if (page === "urim-thummim") has.add("urim");
    }
    const read = READ[page] || [];
    if (page !== glowing) { glowing = page; since = 0; for (const g of read) if (parts[g]) parts[g].controls.uGlint.value = 0; }
    for (const g of Object.keys(GARMENTS)) { wanted[g] = has.has(g) ? 1 : 0; lit[g] = !read.length ? -1 : read.includes(g) ? 1 : 0; }
    const low = Math.min(...read.map(g => RANK[g])); for (const [g, p] of Object.entries(parts)) p.controls.uFront.value = g === "man" ? 0.72 : lit[g] === 0 && RANK[g] > low ? 1 : 0;
    if (instant) for (const [g, p] of Object.entries(parts)) { p.controls.uShow.value = wanted[g]; p.controls.uDim.value = lit[g] === 0 ? 1 : 0; p.controls.uLit.value = lit[g] === 1 ? 1 : 0; p.controls.uGlint.value = 1; if (OVER[g]) p.controls.uOver.value = wanted[OVER[g]]; }
    wake();
  }

  // ---------- the camera ----------
  const view = { at: new THREE.Vector3(...VIEWS.whole.at), dist: 5, yaw: 0 }, want = { at: view.at.clone(), dist: 5, yaw: 0 }, from = { at: view.at.clone(), dist: 5, yaw: 0 };
  let glide = 1, user = 0, spin = 0, dragging = false, lastX = 0, swing = 0, swingSpeed = 0, lastTurn = 0;
  function aim(instant) {
    const v = VIEWS[page] || VIEWS.whole, half = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2), room = Math.max(0.22, strip.bottom - strip.top);
    want.at.set(...v.at); want.yaw = v.yaw; want.dist = v.at[2] + Math.max(v.tall / (room * 2 * half), v.wide / (camera.aspect * 2 * half));
    if (instant) { view.at.copy(want.at); view.dist = want.dist; view.yaw = want.yaw; user = 0; glide = 1; }
    else { from.at.copy(view.at); from.dist = view.dist; from.yaw = view.yaw + user; user = 0; from.yaw -= Math.round((from.yaw - want.yaw) / (2 * Math.PI)) * 2 * Math.PI; glide = 0; }
    wake();
  }
  function show(next) {
    if (next.strip) strip = next.strip;
    figure = next.figure; layers = next.layers || []; page = next.garment; applyLook(); apply(next.instant); aim(next.instant);
  }
  canvas.addEventListener("pointerdown", e => { dragging = true; lastX = e.clientX; spin = 0; canvas.setPointerCapture(e.pointerId); wake(); });
  canvas.addEventListener("pointermove", e => { if (!dragging) return; spin = (e.clientX - lastX) * 0.011; lastX = e.clientX; user += spin; });
  for (const t of ["pointerup", "pointercancel"]) canvas.addEventListener(t, () => { dragging = false; });
  canvas.style.touchAction = "pan-y";

  function resize() {
    const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return;
    renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; camera.updateProjectionMatrix(); aim(true);
  }
  new ResizeObserver(resize).observe(canvas); resize();

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches; motion.uAlive.value = still ? 0 : 1;
  document.addEventListener("visibilitychange", () => wake());
  function wake() { if (running || !live()) return; running = true; last = performance.now(); requestAnimationFrame(frame); }
  const toward = (u, to, dt, time) => { const d = to - u.value; u.value = Math.abs(d) < 0.002 ? to : u.value + Math.sign(d) * Math.min(Math.abs(d), dt / time); };
  function frame(now) {
    if (!live()) { running = false; return; }
    // while he only stands and breathes, every other frame is enough
    busy = glide < 1 || dragging || spin || Math.abs(swing) > 0.002 || Object.entries(parts).some(([g, p]) => p.controls.uShow.value !== wanted[g] || p.controls.uGlint.value < 1 || p.controls.uDim.value !== (lit[g] === 0 ? 1 : 0)) ? now : busy;
    tune(now);
    half = !half; if (now - busy > 300 && half) { requestAnimationFrame(frame); return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now; motion.uTime.value += dt;
    if (glide < 1) {
      glide = still ? 1 : Math.min(1, glide + dt / 1.15); const k = glide * glide * glide * (glide * (6 * glide - 15) + 10);
      view.at.lerpVectors(from.at, want.at, k); view.dist = Math.exp(Math.log(from.dist) * (1 - k) + Math.log(want.dist) * k); view.yaw = from.yaw + (want.yaw - from.yaw) * k;
    }
    if (!dragging) { user += spin; spin *= Math.exp(-dt * 4.2); if (Math.abs(spin) < 1e-5) spin = 0; }
    turn.rotation.y = view.yaw + user;
    // the skirts swing after him and come to rest
    const turned = (turn.rotation.y - lastTurn) / Math.max(dt, 0.004); lastTurn = turn.rotation.y;
    swingSpeed += (-swing * 42 - swingSpeed * 7 + Math.max(-9, Math.min(9, turned)) * 1.5) * dt; swing = Math.max(-0.16, Math.min(0.16, swing + swingSpeed * dt)); motion.uSwing.value = still ? 0 : swing;
    since += dt; placeUrim();
    for (const [g, p] of Object.entries(parts)) {
      const u = p.controls;
      toward(u.uShow, wanted[g], dt, g === "urim" ? (wanted[g] ? 2.0 : 0.7) : wanted[g] ? 1.1 : 0.55); if (since > 0.55 && u.uGlint.value < 1) u.uGlint.value = still ? 1 : Math.min(1, u.uGlint.value + dt / 1.5); toward(u.uDim, lit[g] === 0 ? 1 : 0, dt, 0.7); toward(u.uLit, lit[g] === 1 ? 1 : 0, dt, 0.9);
      for (const m of p.meshes) m.visible = u.uShow.value > 0.001;
    }
    if (parts.tunic) {
      const shown = g => parts[g].controls.uShow.value;
      parts.tunic.controls.uHide.value = shown("robe") > 0.995 ? 1 : 0; parts.man.controls.uHide.value = shown("tunic") > 0.995 ? 1 : 0;
      for (const g in OVER) parts[g].controls.uOver.value = parts[OVER[g]].controls.uShow.value;
    }
    // the chosen garment stands in the middle of the strip of screen it has
    const reach = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2), up = (1 - (strip.top + strip.bottom)) * view.dist * reach, s = Math.sin(turn.rotation.y), c = Math.cos(turn.rotation.y);
    const x = view.at.x * c + view.at.z * s; camera.position.set(x, view.at.y - up + view.dist * 0.055, view.dist); camera.lookAt(x, view.at.y - up, 0);
    if (!renderer.shadowMap.autoUpdate) renderer.shadowMap.needsUpdate = ++beat % 3 === 0;
    renderer.render(scene, camera);
    // the glow swells as the page is reached, then rests and breathes
    let most = 0; const shown = []; for (const p of Object.values(parts)) { most = Math.max(most, p.controls.uLit.value * (p.controls.uShow.value > 0.001 ? 1 : 0)); if (p.controls.uShow.value > 0.001) shown.push(...p.meshes); }
    glow(shown, [floor, contact, cast], most * (0.54 + (still ? 0 : 0.07 * Math.sin(motion.uTime.value * 1.6) + 0.55 * Math.exp(-Math.pow((since - 1.1) / 0.55, 2)))));
    requestAnimationFrame(frame);
  }
  wake();
  // a finger drawn sideways over the app's cards turns him; `speed` is what it had when it let go
  const turnBy = dx => { dragging = true; spin = 0; user += dx * 0.011; wake(); };
  const letGo = speed => { dragging = false; spin = Math.max(-0.12, Math.min(0.12, speed * 0.011)); wake(); };
  // How finely he is drawn: fewer pixels and a coarser picture of the shadows at each step down. High stays at the first
  // and Low at the third. Auto begins with the best (a step lower on a phone with little memory) and goes down by itself
  // while the phone cannot keep up. A step that made it no faster (a phone saving battery holds every page to 30 frames a
  // second) is taken back, and there it stays, so the picture is never blurred for nothing and does not waver.
  function draw(to) {
    level = to; half = true; const size = to > 1 ? 1024 : 2048;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, STEPS[to]));
    if (key.shadow.mapSize.x !== size) { key.shadow.mapSize.set(size, size); key.shadow.map?.dispose(); key.shadow.map = null; }
    const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return;
    // the camera is left where it is; the picture is drawn again in this same frame, for resizing clears it
    renderer.setSize(r.width, r.height, false); renderer.shadowMap.needsUpdate = true;
  }
  function tune(now) {
    const gap = now - tick; tick = now;
    if (graphics !== "auto" || !settled || held) return;
    // one long pause is something loading, not a slow phone
    if (gap > 400) { count = spent = 0; return; }
    count++; spent += gap; if (spent < 900) return;
    const ms = spent / count; count = spent = 0;
    if (before && ms > before * 0.93) {
      // slower still than such a phone: it is the drawing itself, so his shadow is drawn afresh less often
      held = true; if (ms > 38) renderer.shadowMap.autoUpdate = false; draw(Math.max(0, level - 1)); return;
    }
    if (ms <= 21) { before = 0; return; }
    if (level === STEPS.length - 1) { held = true; if (ms > 38) renderer.shadowMap.autoUpdate = false; return; }
    before = ms; draw(level + 1);
  }
  const setGraphics = mode => {
    graphics = mode; count = spent = before = 0; held = false; renderer.shadowMap.autoUpdate = true;
    draw(mode === "low" ? 2 : mode === "high" ? 0 : (navigator.deviceMemory || 8) <= 4 ? 1 : 0); wake();
  };
  return { setGraphics, show, turnBy, letGo, active: on => { awake = on; wake(); }, strip: next => { strip = next; aim(false); }, loaded, turn, parts, setYaw: y => { view.yaw = want.yaw = y; user = 0; glide = 1; } };
}
