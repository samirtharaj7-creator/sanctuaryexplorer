// The tabernacle in the wilderness and Israel's camp, built in cubits (1 unit = 1 cubit).
// +x is east (the gate), -x is west (the Most Holy Place), -z is north, +z is south.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { STATIONS } from "./content/scene-staging.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const R = Math.random;

export const SUN_DIR = V(0.62, 0.3, 0.6).normalize();

// where each article sits, for pins and focus
export const ARTICLE_POINTS = {
  gate: V(50.4, 6.4, 0),
  posts: V(20, 6.2, -25),
  altar: V(25, 5.4, 0),
  laver: V(12, 4.3, 0),
  priest: V(16.5, 5.0, 4.2),
  entranceVeil: V(0.6, 8.6, 0),
  coverings: V(-15, 12.2, 0),
  lampstand: V(-11, 3.9, 3.2),
  shewbread: V(-11, 2.7, -3.2),
  incense: V(-18.5, 3.0, 0),
  innerVeil: V(-19.8, 8.2, 0),
  ark: V(-25, 3.3, 0)
};

// ---------- baked models ----------
// Pieces modelled and baked in Blender (sanctuary-blender/web): a light mesh in a small binary file and
// three maps, colour, normal and ORM (R occlusion, G roughness). Detail too fine for the mesh lives in the maps.
// Where the baked models and textures are. The website serves them beside this file; the app has no
// server, so it embeds them and lists each one in globalThis.sanctuaryAssets (name -> blob URL) first.
function assetURL(name) {
  const embedded = globalThis.sanctuaryAssets && globalThis.sanctuaryAssets[name];
  if (embedded) return embedded;
  try { return new URL("./assets/3d/" + name, import.meta.url).href; } catch { return "assets/3d/" + name; }
}
// Every baked piece is tracked, so the page can hold its poster until the finished scene is ready
// instead of showing the plain stand-in shapes first.
const pendingAssets = [];
let settledAssets = 0;
function trackAsset(p) { pendingAssets.push(p.catch(() => {}).finally(() => { settledAssets++; })); return p; }
export function assetsSettled() { return Promise.all(pendingAssets.slice()); }
// how much of the baked scene has arrived, 0 to 1, for a loading bar
export function assetProgress() { return pendingAssets.length ? settledAssets / pendingAssets.length : 0; }
function loadGLB(name) { return trackAsset(new GLTFLoader().loadAsync(assetURL(name))); }
const texLoader = new THREE.TextureLoader();
function bakedTexture(renderer, name, colour) {
  return trackAsset(new Promise((resolve, reject) => texLoader.load(assetURL(name), t => {
    t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    resolve(t);
  }, undefined, reject)));
}
async function loadShape(name) {
  const buf = await trackAsset(fetch(assetURL(`${name}.bin`))).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
  const head = new DataView(buf, 0, 12), nv = head.getUint32(4, true), ni = head.getUint32(8, true);
  const v = new Float32Array(buf, 12, nv * 8);
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2);
  for (let i = 0; i < nv; i++) {
    pos.set(v.subarray(i * 8, i * 8 + 3), i * 3);
    nor.set(v.subarray(i * 8 + 3, i * 8 + 6), i * 3);
    uv.set(v.subarray(i * 8 + 6, i * 8 + 8), i * 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf.slice(12 + nv * 32, 12 + nv * 32 + ni * 2)), 1));
  g.computeBoundingSphere();
  return g;
}
async function loadBaked(renderer, name) {
  const [geometry, map, normalMap, orm] = await Promise.all([
    loadShape(name),
    bakedTexture(renderer, `${name}-color.webp`, true),
    bakedTexture(renderer, `${name}-normal.webp`, false),
    bakedTexture(renderer, `${name}-orm.webp`, false)
  ]);
  const material = new THREE.MeshStandardMaterial({ map, normalMap, aoMap: orm, roughnessMap: orm, roughness: 1, side: THREE.DoubleSide });
  return { geometry, material };
}

// How the ground of the camp is worn, seen from above and drawn once: red is how trodden it is, green, blue and
// alpha are changes of tone from broad to fine. Covers WAYS cubits each way, with the sanctuary at the middle.
const WAYS = 640;
let waysMap = null;
function wornGround(renderer) {
  if (waysMap) return waysMap;
  const target = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  target.texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: `varying vec2 vP; void main() { vP = position.xy * ${(WAYS / 2).toFixed(1)}; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `precision highp float; varying vec2 vP;
    float sandHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float sandNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(sandHash(i), sandHash(i + vec2(1, 0)), f.x), mix(sandHash(i + vec2(0, 1)), sandHash(i + vec2(1, 1)), f.x), f.y); }
    // where a people of six hundred thousand has walked: the way from the gate to the altar and the tent,
    // round the court, down the avenues, and between the rows of tents
    float trodden(vec2 p) {
      vec2 a = abs(p), wob = vec2(sandNoise(p * 0.11), sandNoise(p * 0.11 + 31.0)) - 0.5;
      float fray = sandNoise(p * 0.35) * 0.5 + sandNoise(p * 0.9) * 0.5, w = 0.0;
      if (a.x < 50.0 && a.y < 25.0) {
        w = (1.0 - smoothstep(2.2, 7.5, abs(p.y + wob.y * 5.0))) * smoothstep(-3.0, 4.0, p.x);
        w = max(w, 1.0 - smoothstep(6.5, 11.5, length(p - vec2(25.0, 0.0)) + wob.x * 4.0));
        w = max(w, 0.8 * (1.0 - smoothstep(3.0, 6.0, length(p - vec2(12.0, 0.0)) + wob.y * 2.0)));
        w = max(w, 0.55 * (1.0 - smoothstep(1.2, 3.2, abs(a.y - 12.0 + wob.x * 5.0))) * step(a.x, 44.0));
      } else {
        vec2 q = a.x - 50.0 > a.y - 25.0 ? vec2(a.x, a.y) : vec2(a.y, a.x); // out from the court, and across
        float from = a.x - 50.0 > a.y - 25.0 ? 50.0 : 25.0, out_ = q.x - from;
        w = (1.0 - smoothstep(4.0, 10.0, q.y + wob.x * 7.0)) * (1.0 - smoothstep(220.0, 305.0, q.x));
        w = max(w, 0.8 * (1.0 - smoothstep(2.0, 5.5, abs(max(a.x - 50.0, a.y - 25.0) - 6.5 + wob.y * 5.0))));
        w = max(w, 0.7 * (1.0 - smoothstep(3.0, 9.0, abs(max(a.x - 50.0, a.y - 25.0) - 38.0 + wob.x * 8.0))));
        float row = q.x - 92.0, block = mod(row, 57.6);
        float camp = smoothstep(-8.0, 2.0, row) * (1.0 - smoothstep(165.0, 176.0, row)) * (1.0 - smoothstep(88.0, 96.0, q.y));
        w = max(w, 0.75 * camp * (block > 51.6 ? 1.0 : smoothstep(0.55, 0.95, 0.5 - 0.5 * cos(6.28318 * block / 8.6 + wob.y * 1.6))));
      }
      return clamp(w * (0.55 + 0.75 * fray), 0.0, 1.0);
    }
    void main() { gl_FragColor = vec4(trodden(vP), sandNoise(vP * 0.045 + 8.0), sandNoise(vP * 0.16 + 4.0), sandNoise(vP * 0.23 + 40.0)); }` }));
  quad.frustumCulled = false;
  const scene = new THREE.Scene(); scene.add(quad);
  const before = renderer.getRenderTarget();
  renderer.setRenderTarget(target); renderer.render(scene, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)); renderer.setRenderTarget(before);
  quad.geometry.dispose(); quad.material.dispose();
  return (waysMap = target.texture);
}

// Scanned sand (Poly Haven, CC0) on the ground. One scan laid side by side shows as a pattern across a plain, so
// each patch of ground takes its own shifted piece of the scan, and neighbouring patches melt into each other.
// `ranges`: the baked granite of the mountains round the plain (see loadRanges), laid over the sand where it stands.
function scannedSand(renderer, materials, repeatOf, ranges = null) {
  Promise.all([bakedTexture(renderer, "sand-color.webp", true), bakedTexture(renderer, "sand-normal.webp", false), ranges]).then(([map, normalMap, rock]) => {
    for (const [m, [rx, ry], k] of materials.map(m => [m, repeatOf(m), m.normalScale ? m.normalScale.x : 0.4])) {
      const cm = map.clone(), nm = normalMap.clone();
      for (const t of [cm, nm]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.needsUpdate = true; }
      m.map = cm; m.normalMap = nm; m.normalScale = new THREE.Vector2(k * 1.6, k * 1.6);
      m.onBeforeCompile = sh => {
        sh.uniforms.ways = { value: wornGround(renderer) };
        if (rock) { sh.uniforms.rockColor = { value: rock.color }; sh.uniforms.rockSlope = { value: rock.slope }; }
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vGround;")
          .replace("#include <project_vertex>", "#include <project_vertex>\nvGround = (modelMatrix * vec4(transformed, 1.0)).xz;");
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", `#include <common>
            ${rock ? "uniform sampler2D rockColor; uniform sampler2D rockSlope; float bareRock = 0.0;" : ""}
            varying vec2 vGround; uniform sampler2D ways; float trod = 0.0; vec2 dent = vec2(0.0);
            vec2 patchA, patchB, sandX, sandY; float patchMix;
            float sandHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
            float sandNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
              return mix(mix(sandHash(i), sandHash(i + vec2(1, 0)), f.x), mix(sandHash(i + vec2(0, 1)), sandHash(i + vec2(1, 1)), f.x), f.y); }
            // a footprint here and there: how deep (z) and which way its sides lean (xy)
            vec3 footprint(vec2 p) {
              vec2 cell = floor(p / 0.95), f = p - (cell + 0.5) * 0.95; float pick = sandHash(cell + 3.7);
              f -= (vec2(sandHash(cell), sandHash(cell + 9.1)) - 0.5) * 0.35;
              float turn = pick * 40.0; mat2 m = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)); f = m * f;
              vec2 e = f / vec2(0.095 + 0.025 * smoothstep(-0.2, 0.2, f.y), 0.25); float d = length(e), deep = 1.0 - smoothstep(0.65, 1.15, d);
              float rim = smoothstep(0.6, 0.85, d) * (1.0 - smoothstep(0.95, 1.3, d));
              return vec3((e / max(d, 0.01)) * m * rim, deep);
            }`)
          .replace("#include <map_fragment>", `
            sandX = dFdx(vMapUv); sandY = dFdy(vMapUv);
            float piece = sandNoise(vMapUv * 0.47) * 9.0, whole = floor(piece);
            patchA = vMapUv + sin(vec2(3.1, 7.7) * whole) * 0.5; patchB = vMapUv + sin(vec2(3.1, 7.7) * (whole + 1.0)) * 0.5;
            patchMix = smoothstep(0.25, 0.75, piece - whole);
            vec4 sandTone = mix(textureGrad(map, patchA, sandX, sandY), textureGrad(map, patchB, sandX, sandY), patchMix);
            // drifts of finer, paler sand and darker gravel, some paces across
            float drift = sandNoise(vMapUv * 0.06 + 5.0) * 0.6 + sandNoise(vMapUv * 0.17) * 0.4;
            sandTone.rgb = pow(sandTone.rgb, vec3(0.92)) * (1.16 + 0.36 * drift);
            // broad sweeps of ochre, pale and grey ground, hundreds of paces across and tens
            float broad = sandNoise(vGround * 0.011 + 2.0);
            vec4 worn = texture2D(ways, vGround / ${WAYS.toFixed(1)} + 0.5);
            // past the camp's map the fine changes of tone are too far off to see, and settle to their average
            worn = mix(worn, vec4(0.0, 0.5, 0.5, 0.5), smoothstep(295.0, 316.0, max(abs(vGround.x), abs(vGround.y))));
            float near_ = worn.g, gritty = worn.b;
            sandTone.rgb *= mix(vec3(0.86, 0.80, 0.74), vec3(1.10, 1.05, 0.98), smoothstep(0.2, 0.8, broad * 0.55 + near_ * 0.45));
            sandTone.rgb = mix(sandTone.rgb, vec3(dot(sandTone.rgb, vec3(0.33))) * vec3(0.96, 0.87, 0.76), smoothstep(0.55, 0.85, gritty * 0.6 + near_ * 0.4) * 0.55);
            float away = length(vViewPosition);
            trod = worn.r;
            // feet grind the crust to fine pale dust and press it smooth
            float plainness = dot(sandTone.rgb, vec3(0.33));
            sandTone.rgb = mix(sandTone.rgb * mix(0.86, 1.0, trod), vec3(1.0, 0.85, 0.66) * (0.28 + 0.78 * plainness) * 1.2, trod * 0.72);
            if (away < 70.0) {
              float close = (1.0 - smoothstep(30.0, 70.0, away)) * smoothstep(0.1, 0.45, trod + 0.25 * near_);
              vec3 fa = footprint(vGround), fb = footprint(vGround * 1.07 + 17.3);
              float busy = smoothstep(0.35, 0.75, worn.a);
              fa *= step(0.9 - 0.45 * busy, sandHash(floor(vGround / 0.95) + 1.3)) * (0.35 + 0.65 * sandHash(floor(vGround / 0.95) + 8.8)); fb *= step(0.96 - 0.35 * busy, sandHash(floor((vGround * 1.07 + 17.3) / 0.95) + 6.1)) * 0.6;
              dent = (fa.xy + fb.xy) * close; sandTone.rgb *= 1.0 - 0.17 * max(fa.z, fb.z) * close;
            }
            // ash carried out from the altar darkens the ground round it
            sandTone.rgb = mix(sandTone.rgb, vec3(0.30, 0.28, 0.26), 0.45 * (1.0 - smoothstep(4.5, 9.5, length(vGround - vec2(25.0, 0.0)) + 3.0 * gritty)));
            diffuseColor *= sandTone;
            ${rock ? `
            vec2 vRange = vGround / ${RANGE.toFixed(1)} + 0.5;
            vec4 granite = texture2D(rockColor, vRange);
            // the grain of the stone, finer than the picture of the whole range can hold
            vec2 grain = vRange * 10000.0;
            float g1 = sandNoise(grain * 0.11), g2 = sandNoise(grain * 0.37 + 9.0), g3 = sandNoise(grain * 1.3 + 4.0);
            granite.rgb *= 0.72 + 0.28 * g1 + 0.2 * g2 + 0.12 * g3;
            bareRock = smoothstep(0.05, 0.7, granite.a);
            // the ranges' own shadow, lit only by the sky
            diffuseColor.rgb = mix(diffuseColor.rgb, granite.rgb * mix(vec3(0.34, 0.37, 0.45), vec3(1.0), texture2D(rockSlope, vRange).b), bareRock);` : ""}`)
          .replace("#include <normal_fragment_maps>", `
            vec3 sandN = mix(textureGrad(normalMap, patchA, sandX, sandY).xyz, textureGrad(normalMap, patchB, sandX, sandY).xyz, patchMix) * 2.0 - 1.0;
            sandN.xy *= normalScale * (1.0 - 0.55 * trod);
            normal = normalize(tbn * sandN);
            normal = normalize(normal + (viewMatrix * vec4(dent.x, 0.0, dent.y, 0.0)).xyz * 0.55);
            ${rock ? `vec2 lean = texture2D(rockSlope, vRange).xy * 2.0 - 1.0;
            vec3 rockN = vec3(lean.x, sqrt(max(0.0, 1.0 - dot(lean, lean))), lean.y);
            normal = normalize(mix(normal, normalize((viewMatrix * vec4(rockN, 0.0)).xyz), bareRock));` : ""}`);
      };
      m.customProgramCacheKey = () => `sand-${!!rock}`;
      m.needsUpdate = true;
    }
  }).catch(err => console.warn("scanned sand not loaded", err));
}

// The granite ranges and Sinai (sanctuary-blender/web/ranges.py): mountains raised from noise and worn by rain, as a
// field of heights, with pictures of their colour and slopes over the whole ground.
const RANGE = 10000;
let rangeHeights = null;
async function loadRanges(renderer) {
  const [buf, color, slope] = await Promise.all([
    trackAsset(fetch(assetURL("ranges.bin")).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })),
    bakedTexture(renderer, "ranges-color.webp", true), bakedTexture(renderer, "ranges-normal.webp", false)
  ]);
  color.flipY = slope.flipY = false;
  color.needsUpdate = slope.needsUpdate = true;
  const n = new DataView(buf).getUint32(0, true), top = new DataView(buf).getFloat32(4, true), q = new Uint16Array(buf, 8, n * n);
  rangeHeights = (x, z) => {
    const u = Math.min(n - 1.001, Math.max(0, (x / RANGE + 0.5) * n - 0.5)), v = Math.min(n - 1.001, Math.max(0, (z / RANGE + 0.5) * n - 0.5));
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * n + i;
    return ((q[k] * (1 - a) + q[k + 1] * a) * (1 - b) + (q[k + n] * (1 - a) + q[k + n + 1] * a) * b) / 65535 * top;
  };
  return { color, slope };
}

// A rock: a subdivided ball pushed in and out by layered noise, with cracks, a flat bedded base, and
// vertex colours that darken the hollows and lighten the sun-bleached top where windblown sand collects.
function makeRock(seed, detail = 2) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.attributes.position, v = new THREE.Vector3();
  const rnd = mulberry(seed * 977 + 13);
  const dirs = Array.from({ length: 9 }, () => [new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), 1 + rnd() * 6, rnd() * 6]);
  const disp = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    let d = 0, amp = 0.22;
    for (const [dir, f, ph] of dirs) { d += Math.sin(v.dot(dir) * f * 2 + ph) * amp / Math.sqrt(f); amp *= 0.92; }
    // a crack or two: sharp V-shaped grooves
    d -= 0.12 * Math.pow(Math.max(0, 1 - Math.abs(Math.sin(v.dot(dirs[0][0]) * 5 + dirs[1][2])) * 6), 2);
    // faceted: blocky rocks break along planes
    d += 0.08 * Math.max(...dirs.slice(0, 4).map(([dir]) => Math.abs(v.dot(dir))));
    disp[i] = d;
    v.multiplyScalar(1 + d);
    v.y = Math.max(v.y, -0.35);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  const n = g.attributes.normal, col = new Float32Array(p.count * 3), c = new THREE.Color();
  const base = new THREE.Color("#8a7766"), dark = new THREE.Color("#4e4238"), bleach = new THREE.Color("#b9a891"), sand = new THREE.Color("#cdb58f");
  for (let i = 0; i < p.count; i++) {
    c.copy(base).lerp(dark, Math.min(1, Math.max(0, -disp[i] * 4)));
    c.lerp(bleach, Math.max(0, n.getY(i)) * 0.45);
    if (n.getY(i) > 0.75) c.lerp(sand, (n.getY(i) - 0.75) * 2.4);
    if (p.getY(i) < -0.28) c.lerp(sand, 0.5);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return g;
}
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// The tabernacle's outer covering as cloth. x runs from the back (west, -30.8) to the door (0.62).
// "roof": across the top between the rounded eaves. "side": one side (s = -1 north, 1 south), from the
// hem up the wall and over the eave. "back": the west end, the same way. UVs are in tiles of nine cubits.
function drape(kind, s = 1, off = 0, HEM = 0.8, front = 0.62) {
  // off lifts a layer clear of the one beneath it; HEM is how far down the walls it reaches
  const R = 0.9 + off, ZW = 5.9 + off, YT = 10.35 + off, BACK = -30.8 - off;
  const X0 = kind === "side" ? BACK - R : kind === "back" ? -ZW : BACK, X1 = kind === "back" ? ZW : front, nx = kind === "back" ? 40 : 96;
  const pulls = []; for (let x = -29; x <= -1; x += 4) pulls.push(x);
  const pull = x => Math.max(...pulls.map(p => Math.exp(-(((x - p) / 0.9) ** 2))));
  // the cross-section, by arclength t along the cloth, as [z, y] for the south side (mirrored for north)
  const sag = z => 0.3 * (1 - (z / (ZW - R)) ** 2);
  const pts = [];
  if (kind === "roof") {
    for (let i = 0; i <= 20; i++) { const z = -(ZW - R) + (2 * (ZW - R)) * i / 20; pts.push([z, YT - sag(z), 0]); }
  } else {
    for (let i = 0; i <= 18; i++) { const y = HEM + (YT - R - HEM) * i / 18; pts.push([ZW, y, 1]); }
    for (let i = 1; i <= 7; i++) { const a = (Math.PI / 2) * i / 7; pts.push([ZW - R + R * Math.cos(a), YT - R + R * Math.sin(a), 2]); }
  }
  const pos = [], uv = [], idx = [];
  let arc = 0; const arcs = [0];
  for (let j = 1; j < pts.length; j++) { arc += Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]); arcs.push(arc); }
  for (let j = 0; j < pts.length; j++) {
    const [z0, y0, part] = pts[j];
    for (let i = 0; i <= nx; i++) {
      const x = X0 + (X1 - X0) * i / nx;
      let z = z0, y = y0;
      if (part === 1) {
        // low on the wall the cords draw the cloth out, most at each cord; folds run down from the eave
        const low = Math.max(0, 1 - (y - HEM) / 3.2) * Math.max(0, 1 - HEM / 3);
        z += low * low * (0.18 + (kind === "side" ? 0.22 * pull(x) : 0.1));
        z += 0.1 * Math.sin(x * 1.9 + Math.sin(x * 0.37) * 2) * (0.3 + 0.7 * (1 - (y - HEM) / 9.6));
        z += 0.04 * Math.sin(x * 4.3 + y * 0.6);
      } else if (part === 0) {
        // the roof settles a little between the frames under it
        y -= 0.05 * Math.abs(Math.sin((x + 30.8) * Math.PI / 4.5));
      }
      if (kind === "back") pos.push(BACK - (z - (ZW - R)), y, x);
      else pos.push(x, y, (kind === "roof" ? 1 : s) * z);
      uv.push((x - X0) / 9, arcs[j] / 9);
    }
  }
  const row = nx + 1;
  for (let j = 0; j < pts.length - 1; j++) for (let i = 0; i < nx; i++) {
    const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
    if ((kind === "side" && s < 0) || kind === "back" || kind === "roof") idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ---------- noise and terrain ----------
function hash(i, j) { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453123; return s - Math.floor(s); }
function vnoise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
function fbm(x, y, o = 5) { let v = 0, a = 0.5, f = 1; for (let k = 0; k < o; k++) { v += a * vnoise(x * f, y * f); f *= 2.03; a *= 0.5; } return v; }
function ridged(x, y, o = 5) { let v = 0, a = 0.5, f = 1; for (let k = 0; k < o; k++) { const n = 1 - Math.abs(vnoise(x * f, y * f) * 2 - 1); v += a * n * n; f *= 2.1; a *= 0.5; } return v; }
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const courtDist = (x, z) => Math.max(Math.max(Math.abs(x) - 50, 0), Math.max(Math.abs(z) - 25, 0));
export function heightAt(x, z) {
  const near = smooth(12, 160, courtDist(x, z));
  let h = near * (fbm(x * 0.006 + 3, z * 0.006 - 7, 4) - 0.45) * 12;
  if (rangeHeights) return h + rangeHeights(x, z);
  const r = Math.hypot(x, z);
  h += smooth(1300, 3000, r) * (ridged(x * 0.0011, z * 0.0011, 5) * 760 + 30);
  const sd = Math.hypot(x + 2600, z + 950); // Sinai, beyond the tabernacle to the west
  // a broken granite massif rather than a smooth cone: sharp ridges, with finer crags near the summit
  const massif = Math.exp(-((sd / 620) ** 2));
  h += 1350 * massif * (0.42 + 0.85 * ridged(x * 0.003 + 9, z * 0.003, 5)) + 220 * Math.exp(-((sd / 900) ** 2)) * ridged(x * 0.011 + 2, z * 0.011 - 5, 3);
  return h;
}

// ---------- textures ----------
function canvasTex(renderer, w, h, draw, srgb = true) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}
// A normal map from a height drawing: `draw` paints greys (white is high) and the slopes between
// neighbouring pixels become the bumps that catch the sun. Tiles, so it repeats like the colour maps.
function normalTex(renderer, w, h, draw, strength = 2) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  // a draw that sets every pixel writes heights straight into an array with px(x, y, v), which is far
  // faster than painting the canvas one pixel at a time; one that paints shapes uses the canvas
  const field = new Float32Array(w * h);
  let usedPx = false;
  const px = (x, y, v) => { usedPx = true; field[y * w + x] = Math.min(1, Math.max(0, v)); };
  draw(g, w, h, px);
  if (!usedPx) { const src = g.getImageData(0, 0, w, h).data; for (let i = 0; i < w * h; i++) field[i] = src[i * 4] / 255; }
  const out = g.createImageData(w, h), o = out.data;
  const H = (x, y) => field[((y + h) % h) * w + ((x + w) % w)];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x - 1, y) - H(x + 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    o[i] = (dx / l * 0.5 + 0.5) * 255; o[i + 1] = (dy / l * 0.5 + 0.5) * 255; o[i + 2] = (1 / l * 0.5 + 0.5) * 255; o[i + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}
const grey = v => { const k = Math.round(Math.min(1, Math.max(0, v)) * 255); return `rgb(${k},${k},${k})`; };
function makeNormals(renderer) {
  const N = (w, h, d, s) => normalTex(renderer, w, h, d, s);
  return {
    // wind ripples in the sand, with loose grains over them
    sand: N(256, 256, (g, w, h, px) => {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const tau = Math.PI * 2, warp = 5 * Math.sin(x * tau / 128) + 3 * Math.sin((x + y) * tau / 64);
        px(x, y, 0.5 + 0.28 * Math.sin((y + warp) * tau / 21.333) + (R() - 0.5) * 0.35);
      }
    }, 1.6),
    // woven threads, over and under
    weave: N(128, 128, (g, w, h, px) => {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const warp = Math.sin((x % 4) / 4 * Math.PI), weft = Math.sin((y % 4) / 4 * Math.PI);
        const over = ((x >> 2) + (y >> 2)) % 2 ? warp : weft;
        px(x, y, 0.25 + 0.6 * over + (R() - 0.5) * 0.12);
      }
    }, 2.2),
    // coarse goat hair, spun and woven in long strips
    hair: N(128, 128, (g, w, h, px) => {
      for (let x = 0; x < w; x++) { const b = 0.4 + R() * 0.3; for (let y = 0; y < h; y++) { px(x, y, b + Math.sin(y * 0.8 + x) * 0.1 + (R() - 0.5) * 0.25 + ((y % 32) < 2 ? -0.3 : 0)); } }
    }, 1.8),
    // acacia grain running along the board
    grain: N(64, 256, (g, w, h, px) => {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { px(x, y, 0.5 + 0.3 * Math.sin(x * 0.9 + fbm(x * 0.1, y * 0.02, 3) * 9) + (R() - 0.5) * 0.1); }
    }, 1.4),
    // metal beaten out by hand: shallow overlapping dents
    hammered: N(128, 128, (g, w, h) => {
      g.fillStyle = grey(0.5); g.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) {
        const x = R() * w, y = R() * h, r = 4 + R() * 9;
        for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) {
          const grd = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
          grd.addColorStop(0, "rgba(0,0,0,.22)"); grd.addColorStop(1, "rgba(0,0,0,0)");
          g.fillStyle = grd; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
        }
      }
    }, 2.4),
    // a board's rounded edges and the slow swell of gold sheet beaten over wood
    board: N(256, 1024, (g, w, h, px) => {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const e = Math.min(x, w - 1 - x) / w, round = Math.sqrt(Math.min(1, e / 0.07) * (2 - Math.min(1, e / 0.07)));
        px(x, y, 0.1 + 0.5 * round + 0.34 * vnoise(x * 0.022, y * 0.011) + 0.1 * vnoise(x * 0.05 + 7, y * 0.027));
      }
    }, 5),
    // tanned skins: creased and uneven
    hide: N(128, 128, (g, w, h, px) => {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { px(x, y, ridged(x * 0.05, y * 0.05, 4) + (R() - 0.5) * 0.08); }
    }, 2.6)
  };
}
// a soft dark patch for the ground under things that stand on it
function contactTex(renderer) {
  return canvasTex(renderer, 64, 64, (g, w, h) => {
    const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    grd.addColorStop(0, "rgba(0,0,0,.62)"); grd.addColorStop(0.55, "rgba(0,0,0,.3)"); grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  });
}

// Soft sprite textures: a canvas keeps colours premultiplied by alpha, so near-transparent pixels come
// back with random colours, which iPhones show as coloured speckles in smoke, cloud and glow. Rebuild
// the texture from the canvas with one steady colour wherever it is nearly clear.
function cleanSprite(t, [r, g, b]) {
  const c = t.image, w = c.width, h = c.height;
  const src = c.getContext("2d").getImageData(0, 0, w, h).data;
  const data = new Uint8Array(src.length);
  for (let i = 0; i < src.length; i += 4) {
    const a = src[i + 3], k = Math.min(1, a / 48);
    data[i] = src[i] * k + r * (1 - k); data[i + 1] = src[i + 1] * k + g * (1 - k); data[i + 2] = src[i + 2] * k + b * (1 - k); data[i + 3] = a;
  }
  const d = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  d.colorSpace = t.colorSpace;
  d.magFilter = THREE.LinearFilter;
  d.minFilter = THREE.LinearMipmapLinearFilter;
  d.generateMipmaps = true;
  d.needsUpdate = true;
  t.dispose();
  return d;
}
const rgbOf = css => (css.match(/[\d.]+/g) || [255, 255, 255]).slice(0, 3).map(Number);
function rep(tex, x, y) { const t = tex.clone(); t.repeat.set(x, y); t.needsUpdate = true; return t; }
function weave(g, w, h, a = 0.08) {
  for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(0,0,0,${R() * a})`; g.fillRect(0, y, w, 1); }
  for (let x = 0; x < w; x += 2) { g.fillStyle = `rgba(255,255,255,${R() * a})`; g.fillRect(x, 0, 1, h); }
}
const BLUE = "#27407f", PURPLE = "#5a2a68", SCARLET = "#a3292b", LINEN = "#ece4d3", GOLDTHREAD = "#d7b25a";
// A cherub in needlework: a robed figure between two lifted wings, each feather its own row of gold thread,
// worked over a backing of the curtain's colours. `s` is half the figure's height.
function cherubMotif(g, cx, cy, s, color) {
  const gold = ["#8f6420", "#c8983c", "#ecca78", "#fbe6ab"], old = g.lineCap;
  g.lineCap = "round"; g.lineJoin = "round";
  const feather = (x, y, a, l, w, tone) => {
    g.save(); g.translate(x, y); g.rotate(a);
    g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * 0.3, -w, l * 0.8, -w * 0.9, l, 0); g.bezierCurveTo(l * 0.8, w * 0.65, l * 0.3, w * 0.7, 0, 0);
    g.fillStyle = gold[tone]; g.fill(); g.lineWidth = Math.max(0.8, s * 0.014); g.strokeStyle = "#5c3c10"; g.stroke();
    g.beginPath(); g.moveTo(l * 0.06, 0); g.lineTo(l * 0.9, 0); g.strokeStyle = gold[Math.min(3, tone + 1)]; g.stroke();
    g.restore();
  };
  for (const d of [-1, 1]) {
    g.save(); g.translate(cx, cy - s * 0.28); g.scale(d, 1);
    // long flight feathers fanned from the shoulder, then two shorter rows over them
    for (const [n, from, to, l, w, tone, out] of [[9, -1.28, 0.62, 1.22, 0.085, 1, 0.16], [8, -1.2, 0.5, 0.82, 0.08, 2, 0.14], [6, -1.1, 0.35, 0.48, 0.075, 3, 0.12]])
      for (let i = n - 1; i >= 0; i--) { const t = i / (n - 1), a = from + (to - from) * t; feather(Math.cos(a) * s * out, Math.sin(a) * s * out * 0.6, a, s * l * (1 - 0.34 * t * t), s * w, tone); }
    g.restore();
  }
  // the robe, falling in folds to a banded hem
  g.beginPath(); g.moveTo(cx - s * 0.15, cy - s * 0.42); g.bezierCurveTo(cx - s * 0.24, cy, cx - s * 0.24, cy + s * 0.5, cx - s * 0.36, cy + s * 0.98);
  g.quadraticCurveTo(cx, cy + s * 1.08, cx + s * 0.36, cy + s * 0.98); g.bezierCurveTo(cx + s * 0.24, cy + s * 0.5, cx + s * 0.24, cy, cx + s * 0.15, cy - s * 0.42); g.closePath();
  g.fillStyle = color === GOLDTHREAD ? "#e9dcc0" : color; g.fill(); g.lineWidth = Math.max(1, s * 0.03); g.strokeStyle = gold[1]; g.stroke();
  g.lineWidth = Math.max(0.8, s * 0.018); g.strokeStyle = "rgba(60,36,20,.5)";
  for (const k of [-0.6, -0.25, 0.1, 0.45, 0.75]) { g.beginPath(); g.moveTo(cx + k * s * 0.14, cy - s * 0.1); g.quadraticCurveTo(cx + k * s * 0.2, cy + s * 0.5, cx + k * s * 0.34, cy + s * 0.96); g.stroke(); }
  g.strokeStyle = gold[2]; g.lineWidth = s * 0.06; g.beginPath(); g.moveTo(cx - s * 0.33, cy + s * 0.9); g.quadraticCurveTo(cx, cy + s * 1.0, cx + s * 0.33, cy + s * 0.9); g.stroke();
  g.strokeStyle = color === GOLDTHREAD ? SCARLET : gold[2]; g.lineWidth = s * 0.07; g.beginPath(); g.moveTo(cx - s * 0.18, cy - s * 0.02); g.lineTo(cx + s * 0.18, cy - s * 0.02); g.stroke();
  // sleeves brought together before the breast
  g.strokeStyle = color === GOLDTHREAD ? "#f5ebd4" : color; g.lineWidth = s * 0.12;
  for (const d of [-1, 1]) { g.beginPath(); g.moveTo(cx + d * s * 0.16, cy - s * 0.34); g.quadraticCurveTo(cx + d * s * 0.24, cy - s * 0.12, cx + d * s * 0.03, cy - s * 0.2); g.stroke(); }
  // head and hair
  g.fillStyle = "#4a2f16"; g.beginPath(); g.ellipse(cx, cy - s * 0.62, s * 0.155, s * 0.185, 0, 0, 7); g.fill();
  g.fillStyle = "#d9a877"; g.beginPath(); g.ellipse(cx, cy - s * 0.59, s * 0.105, s * 0.145, 0, 0, 7); g.fill();
  g.strokeStyle = gold[2]; g.lineWidth = s * 0.035; g.beginPath(); g.arc(cx, cy - s * 0.64, s * 0.14, Math.PI * 1.12, Math.PI * 1.88); g.stroke();
  g.lineCap = old;
}
// a running border of palm leaves and buds in gold thread, between two cords
function palmBorder(g, w, y, h, ground) {
  g.fillStyle = ground; g.fillRect(0, y, w, h);
  g.fillStyle = "#c8983c"; g.fillRect(0, y + h * 0.05, w, h * 0.06); g.fillRect(0, y + h * 0.89, w, h * 0.06);
  const n = Math.round(w / (h * 1.1)), step = w / n;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * step;
    for (let k = -3; k <= 3; k++) { g.save(); g.translate(x, y + h * 0.8); g.rotate(k * 0.36); g.fillStyle = k % 2 ? "#c8983c" : "#ecca78"; g.beginPath(); g.ellipse(0, -h * 0.3, h * 0.055, h * 0.27, 0, 0, 7); g.fill(); g.restore(); }
    g.fillStyle = "#e9dcc0"; g.beginPath(); g.arc(x + step / 2, y + h * 0.62, h * 0.1, 0, 7); g.fill();
  }
}

function makeTextures(renderer) {
  const T = (w, h, d, srgb) => canvasTex(renderer, w, h, d, srgb);
  return {
    linen: T(256, 256, (g, w, h) => {
      g.fillStyle = "#efe8da"; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(120,100,70,${R() * 0.07})`; g.fillRect(0, y, w, 1); }
      for (let x = 0; x < w; x += 2) { g.fillStyle = `rgba(255,255,255,${R() * 0.12})`; g.fillRect(x, 0, 1, h); }
    }),
    // the same linen hung out of doors: dust blown up from the sand settles along the hem
    linenDusty: T(256, 256, (g, w, h) => {
      g.fillStyle = "#efe8da"; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(120,100,70,${R() * 0.07})`; g.fillRect(0, y, w, 1); }
      for (let x = 0; x < w; x += 2) { g.fillStyle = `rgba(255,255,255,${R() * 0.12})`; g.fillRect(x, 0, 1, h); }
      const grd = g.createLinearGradient(0, h, 0, h * 0.62);
      grd.addColorStop(0, "rgba(176,142,98,.62)"); grd.addColorStop(0.35, "rgba(190,160,118,.22)"); grd.addColorStop(1, "rgba(200,170,130,0)");
      g.fillStyle = grd; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) { const x = R() * w, l = h * (0.05 + R() * 0.22); g.fillStyle = `rgba(150,118,80,${R() * 0.12})`; g.fillRect(x, h - l, 1 + R() * 3, l); }
    }),
    screen: T(512, 512, (g, w, h) => {
      const cols = [BLUE, LINEN, PURPLE, LINEN, SCARLET, LINEN];
      const bw = w / cols.length;
      cols.forEach((c, i) => { g.fillStyle = c; g.fillRect(i * bw, 0, bw + 1, h); });
      g.strokeStyle = "rgba(215,178,90,.55)"; g.lineWidth = 2;
      for (let i = 0; i < cols.length; i += 2) for (let y = 18; y < h; y += 40) {
        const cx = i * bw + bw / 2;
        g.beginPath(); g.moveTo(cx, y - 12); g.lineTo(cx + 12, y); g.lineTo(cx, y + 12); g.lineTo(cx - 12, y); g.closePath(); g.stroke();
      }
      weave(g, w, h, 0.09);
    }),
    veil: T(1024, 2048, (g, w, h) => {
      // blue, with purple and scarlet worked through it in wide soft bands
      const ground = g.createLinearGradient(0, 0, w, 0);
      for (const [k, c] of [[0, "#263f86"], [0.3, "#2b4690"], [0.5, "#4c2c6c"], [0.7, "#2b4690"], [1, "#263f86"]]) ground.addColorStop(k, c);
      g.fillStyle = ground; g.fillRect(0, 0, w, h);
      palmBorder(g, w, 0, 130, "#8e2328"); palmBorder(g, w, h - 170, 170, "#8e2328");
      g.fillStyle = "#4f2763"; g.fillRect(0, 130, w, 46); g.fillRect(0, h - 216, w, 46);
      // the bands fall behind the four pillars, and the cherubim stand whole in the bays between them
      for (const x of [w / 4, w * 3 / 4]) { g.fillStyle = "rgba(150,38,42,.9)"; g.fillRect(x - 12, 176, 24, h - 392); g.fillStyle = "#c8983c"; g.fillRect(x - 16, 176, 4, h - 392); g.fillRect(x + 12, 176, 4, h - 392); }
      const rows = 4, top = 176, tall = (h - 392) / rows;
      for (let j = 0; j < rows; j++) for (const x of [0, w / 2, w]) cherubMotif(g, x, top + (j + 0.52) * tall, tall * 0.36, GOLDTHREAD);
      for (let j = 0; j <= rows; j++) for (const x of [w / 4, w * 3 / 4]) { g.fillStyle = "#ecca78"; g.beginPath(); g.arc(x, top + j * tall, 15, 0, 7); g.fill(); }
      weave(g, w, h, 0.13);
    }),
    ceiling: T(512, 512, (g, w, h) => {
      g.fillStyle = "#e7dcc6"; g.fillRect(0, 0, w, h);
      const c = [BLUE, PURPLE, SCARLET];
      for (let i = 0; i < 4; i++) { g.fillStyle = c[i % 3]; g.fillRect(0, i * 128 + 54, w, 20); }
      for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) cherubMotif(g, x * 256 + 128 + (y % 2) * 128, y * 128 + 50, 34, c[(x + y) % 3]);
      weave(g, w, h, 0.07);
    }),
    // one of the ten linen curtains seen from above (Exodus 26:1-6): four cubits across, blue loops along
    // both edges where they were coupled, and cherubim worked in blue, purple and scarlet
    curtain: T(512, 512, (g, w, h) => {
      g.fillStyle = LINEN; g.fillRect(0, 0, w, h);
      for (const x of [0, w - 34]) {
        g.fillStyle = BLUE; g.fillRect(x, 0, 34, h);
        g.strokeStyle = "rgba(236,228,211,.7)"; g.lineWidth = 3;
        for (let y = 8; y < h; y += 28) { g.beginPath(); g.arc(x + 17, y + 10, 8, 0, Math.PI * 2); g.stroke(); }
      }
      const c = [BLUE, PURPLE, SCARLET];
      g.fillStyle = PURPLE; g.fillRect(34, 0, 14, h); g.fillRect(w - 48, 0, 14, h);
      g.fillStyle = SCARLET; g.fillRect(48, 0, 8, h); g.fillRect(w - 56, 0, 8, h);
      for (let y = 0; y < 3; y++) for (let x = 0; x < 2; x++) cherubMotif(g, 170 + x * 172, 110 + y * 170 + (x % 2) * 60, 62, c[(x + y) % 3]);
      weave(g, w, h, 0.08);
    }),
    goldBoard: T(256, 1024, (g, w, h) => {
      g.fillStyle = "#ffdf92"; g.fillRect(0, 0, w, h);
      // thin sheets lapped over the wood, each beaten a little differently
      for (let y = 0, k = 0; y < h; k++) { const t = 120 + hash(k, 3) * 90, v = hash(k, 8); g.fillStyle = v < 0.5 ? `rgba(150,92,20,${0.05 + v * 0.16})` : `rgba(255,236,180,${(v - 0.5) * 0.3})`; g.fillRect(0, y, w, t); g.fillStyle = "rgba(110,64,10,.35)"; g.fillRect(0, y, w, 2); y += t; }
      for (let i = 0; i < 500; i++) { const r = 6 + R() * 34; g.fillStyle = R() < 0.5 ? `rgba(255,240,200,${R() * 0.07})` : `rgba(140,84,18,${R() * 0.08})`; g.beginPath(); g.ellipse(R() * w, R() * h, r * 0.6, r, 0, 0, 7); g.fill(); }
      const edge = g.createLinearGradient(0, 0, w, 0);
      for (const [k, c] of [[0, "rgba(30,14,2,.95)"], [0.02, "rgba(60,32,6,.7)"], [0.07, "rgba(90,50,10,0)"], [0.93, "rgba(90,50,10,0)"], [0.98, "rgba(60,32,6,.7)"], [1, "rgba(30,14,2,.95)"]]) edge.addColorStop(k, c);
      g.fillStyle = edge; g.fillRect(0, 0, w, h);
    }),
    skin: T(512, 512, (g, w, h) => {
      g.fillStyle = "#3a3029"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 1400; i++) {
        const r = 4 + R() * 26; g.fillStyle = R() < 0.5 ? `rgba(90,72,58,${R() * 0.12})` : `rgba(15,10,8,${R() * 0.14})`;
        g.beginPath(); g.ellipse(R() * w, R() * h, r, r * (0.4 + R() * 0.6), R() * 3, 0, 7); g.fill();
      }
      g.strokeStyle = "rgba(20,14,10,.7)"; g.lineWidth = 2;
      for (let y = 0; y < h; y += 128) { g.beginPath(); g.moveTo(0, y + 64); g.lineTo(w, y + 64); g.stroke(); }
      g.fillStyle = "rgba(160,140,115,.35)";
      for (let y = 0; y < h; y += 128) for (let x = 0; x < w; x += 9) g.fillRect(x, y + 61, 4, 2);
    }),
    goat: T(256, 256, (g, w, h) => {
      g.fillStyle = "#e2d9cc"; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 32) { g.fillStyle = `rgba(${R() < 0.5 ? "200,180,150" : "0,0,0"},${0.05 + R() * 0.08})`; g.fillRect(x, 0, 6 + R() * 10, h); }
      weave(g, w, h, 0.12);
    }),
    bronze: T(256, 256, (g, w, h) => {
      g.fillStyle = "#9a6634"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 700; i++) {
        const r = 2 + R() * 16; g.fillStyle = R() < 0.6 ? `rgba(60,35,15,${R() * 0.18})` : `rgba(230,170,100,${R() * 0.15})`;
        g.beginPath(); g.arc(R() * w, R() * h, r, 0, 7); g.fill();
      }
    }),
    wood: T(64, 256, (g, w, h) => {
      g.fillStyle = "#7a5434"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${R() < 0.5 ? "40,25,12" : "160,120,80"},${R() * 0.2})`; g.fillRect(R() * w, 0, 1 + R() * 3, h); }
    }),
    sand: T(512, 512, (g, w, h) => {
      g.fillStyle = "#c9ad84"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 26000; i++) {
        g.fillStyle = R() < 0.5 ? `rgba(120,95,65,${R() * 0.25})` : `rgba(250,235,210,${R() * 0.25})`;
        g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2);
      }
      for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(140,110,75,${R() * 0.08})`; g.beginPath(); g.ellipse(R() * w, R() * h, 30 + R() * 80, 10 + R() * 30, R() * 3, 0, 7); g.fill(); }
    }),
    // a billowy puff of smoke: overlapping soft lobes, darker underneath, no hard edge anywhere
    puff: () => cleanSprite(T(128, 128, g => {
      for (let i = 0; i < 9; i++) {
        const a = R() * Math.PI * 2, d = R() * 22, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, r = 26 + R() * 16;
        const grd = g.createRadialGradient(x, y - r * 0.2, 0, x, y, r);
        grd.addColorStop(0, "rgba(255,255,255,.55)"); grd.addColorStop(0.55, "rgba(236,232,228,.28)"); grd.addColorStop(1, "rgba(220,215,210,0)");
        g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
      }
    }), [226, 222, 218]),
    // a smooth glow with a bright core
    glow: () => cleanSprite(T(128, 128, g => {
      const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      grd.addColorStop(0, "rgba(255,255,255,1)"); grd.addColorStop(0.12, "rgba(255,246,220,.85)"); grd.addColorStop(0.4, "rgba(255,222,160,.28)"); grd.addColorStop(1, "rgba(255,210,140,0)");
      g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    }), [255, 214, 150]),
    soft: (inner, outer, noise = 0) => cleanSprite(T(128, 128, (g, w, h) => {
      const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      grd.addColorStop(0, inner); grd.addColorStop(0.45, outer); grd.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = grd; g.fillRect(0, 0, w, h);
      if (noise) {
        g.globalCompositeOperation = "destination-out";
        for (let i = 0; i < noise; i++) { g.fillStyle = `rgba(0,0,0,${R() * 0.25})`; g.beginPath(); g.arc(R() * w, R() * h, 4 + R() * 14, 0, 7); g.fill(); }
      }
    }), rgbOf(outer))
  };
}

// a hanging with soft vertical folds
function fabric(w, h, amp = 0.08, freq = 2.4, seg) {
  const g = new THREE.PlaneGeometry(w, h, seg || Math.max(8, Math.ceil(w * 3)), 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin(x * freq) * amp + Math.sin(x * freq * 0.37 + 1.3) * amp * 0.6); }
  g.computeVertexNormals();
  return g;
}

// a heavy curtain gathered along its top: pleats of uneven width that open and soften as they fall
function gathered(w, h, pleats, deep) {
  const g = new THREE.PlaneGeometry(w, h, 150, 26), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / w + 0.5, v = 0.5 - p.getY(i) / h;
    const a = (u * pleats + 0.35 * Math.sin(u * 9.1) + 0.22 * Math.sin(u * 23 + 1)) * Math.PI * 2 + 0.5 * Math.sin(v * 3 + u * 7) * v;
    const wave = Math.sin(a), fold = Math.sign(wave) * Math.pow(Math.abs(wave), 0.75);
    p.setZ(i, fold * deep * (0.55 + 0.45 * v) * (0.75 + 0.25 * Math.sin(u * 13 + 2)) + Math.sin(a * 2 + 1) * deep * 0.16 * (1 - v));
    p.setX(i, p.getX(i) + Math.cos(a) * deep * 0.3 * Math.min(1, u * 12, (1 - u) * 12));
  }
  g.computeVertexNormals();
  return g;
}

// a simple sky dome: deep blue above, warm haze at the horizon, a glow around the sun
function makeSky() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new THREE.Color(0x4f82c4) },
      mid: { value: new THREE.Color(0x9dbbd8) },
      horizon: { value: new THREE.Color(0xdad8cf) },
      sunColor: { value: new THREE.Color(0xfff1d6) },
      sunDir: { value: SUN_DIR.clone() },
      cloudColor: { value: new THREE.Color(0xfbf6ee) },
      stars: { value: 0 }
    },
    vertexShader: "varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }",
    // a deep sky overhead that pales toward a hazy horizon, a soft glow round the sun and a thin
    // layer of high wispy cloud, the way a dry desert sky looks
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform vec3 sunColor; uniform vec3 sunDir; uniform vec3 cloudColor; uniform float stars; varying vec3 vDir;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int k = 0; k < 5; k++) { v += a * noise(p); p *= 2.07; a *= 0.5; } return v; }
      void main(){ vec3 d = normalize(vDir); float h = clamp(d.y, -0.2, 1.0);
        vec3 c = mix(horizon, mid, smoothstep(0.0, 0.22, h)); c = mix(c, top, smoothstep(0.22, 0.85, h));
        float s = max(dot(d, normalize(sunDir)), 0.0);
        if (h > 0.0) {
          vec2 uv = d.xz / (d.y + 0.12) * 1.4;
          float wisp = fbm(uv * vec2(1.0, 3.2) + vec2(3.1, 7.7));
          float cl = smoothstep(0.52, 0.82, wisp) * smoothstep(0.02, 0.2, h) * 0.55;
          c = mix(c, cloudColor * (0.92 + 0.35 * pow(s, 4.0)), cl);
        }
        if (stars > 0.01 && d.y > 0.0) { // the stars of a desert night, a few bright and many faint, and the pale band across them
          vec3 a = abs(d); vec2 f = a.y > a.x && a.y > a.z ? d.xz / a.y : a.x > a.z ? d.yz / a.x + 7.0 : d.xy / a.z + 19.0;
          float band = exp(-pow(dot(d, normalize(vec3(0.62, 0.35, -0.7))) * 4.2, 2.0)) * (0.45 + 0.8 * fbm(f * 5.0 + 3.0)), glow = 0.0;
          for (int k = 0; k < 2; k++) {
            float size = k == 0 ? 46.0 : 105.0; vec2 g = f * size, i = floor(g), q = fract(g) - 0.5;
            float pick = hash(i + float(k) * 31.0);
            vec2 off = (vec2(hash(i + 5.3), hash(i + 9.1)) - 0.5) * 0.7;
            float big = k == 0 ? 0.1 : 0.15, there = step(k == 0 ? 0.80 : 0.74 - band * 0.22, pick);
            glow += there * smoothstep(big, 0.0, length(q - off)) * (k == 0 ? 0.5 + 1.6 * pow(hash(i + 2.7), 5.0) : 0.35 + 0.3 * hash(i + 1.9));
          }
          c += stars * smoothstep(0.0, 0.25, d.y) * (vec3(0.92, 0.95, 1.05) * glow + vec3(0.085, 0.085, 0.12) * band);
        }
        c += sunColor * (pow(s, 900.0) * 3.0 + pow(s, 64.0) * 0.18 + pow(s, 8.0) * 0.16);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(9000, 32, 16), mat);
  sky.frustumCulled = false;
  sky.renderOrder = -1;
  return sky;
}

/**
 * Builds the whole world into `scene`. `layers` maps the site's layer ids to groups.
 * `register(articleId, object)` marks an object as clickable.
 */
export function buildWorld({ renderer, scene, layers, register }) {
  const tex = makeTextures(renderer);
  const nrm = makeNormals(renderer);
  const bump = (t, x, y, k) => ({ normalMap: rep(t, x, y), normalScale: new THREE.Vector2(k, k) });
  const env = new THREE.Group();
  scene.add(env);
  const occluders = [];
  const cutaway = [];
  const updaters = [];

  // sky, haze and light
  const sky = makeSky();
  scene.add(sky);
  // the haze thickens with distance, so the far ranges fade blue-grey into the sky as they do in dry air
  scene.fog = new THREE.FogExp2(0xcbd0d2, 0.00026);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(makeSky());
  scene.environment = pmrem.fromScene(envScene, 0.02).texture;
  scene.environmentIntensity = 0.55;
  const hemi = new THREE.HemisphereLight(0xe4ecf6, 0xb08a60, 0.8);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe0b4, 2.7);
  sun.position.copy(SUN_DIR).multiplyScalar(300);
  sun.target.position.set(-2, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 20, far: 700 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.06;
  scene.add(sun, sun.target);

  // What polished metal sees: a warm room of light with bright openings and dark corners. Gold lit only by an even
  // sky looks like brown paint; it is the contrast in its reflections that makes it gold.
  const shine = (() => {
    const room = new THREE.Scene();
    const wall = (c, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c[0], c[1], c[2]), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: "varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "varying vec3 d; void main() { float h = normalize(d).y; vec3 c = mix(vec3(0.17, 0.12, 0.07), vec3(0.80, 0.70, 0.50), smoothstep(-0.5, 0.05, h)); c = mix(c, vec3(0.36, 0.33, 0.29), smoothstep(0.1, 0.7, h)); gl_FragColor = vec4(c, 1.0); }" }));
    room.add(dome);
    wall([5.5, 4.4, 2.9], 14, 26, 30, 8, 12); wall([4.2, 3.3, 2.2], 9, 22, -28, 10, 16); wall([3.4, 2.9, 2.2], 26, 8, 4, 30, -8);
    wall([4.4, 3.4, 2.1], 10, 24, -14, 6, -30); wall([3.2, 2.4, 1.5], 8, 18, 22, 4, -24); wall([0.05, 0.03, 0.02], 10, 30, 8, 6, 32); wall([0.05, 0.03, 0.02], 12, 30, -32, 4, -8);
    return pmrem.fromScene(room, 0.03).texture;
  })();
  const M = {
    // cloth has a soft sheen at grazing angles and a visible weave; metals are hand-beaten, not machined
    linen: (rx, ry, dusty = false) => new THREE.MeshPhysicalMaterial({ map: rep(dusty ? tex.linenDusty : tex.linen, rx, ry), ...bump(nrm.weave, rx * 8, ry * 8, 0.55), roughness: 0.92, sheen: 0.6, sheenRoughness: 0.75, sheenColor: 0xfff6e6, side: THREE.DoubleSide }),
    screen: rx => new THREE.MeshPhysicalMaterial({ map: rep(tex.screen, rx, 1), ...bump(nrm.weave, rx * 16, 16, 0.6), roughness: 0.88, sheen: 0.7, sheenRoughness: 0.7, sheenColor: 0xf3e6d0, side: THREE.DoubleSide }),
    gold: new THREE.MeshStandardMaterial({ color: 0xffc55e, ...bump(nrm.hammered, 1, 1, 0.22), metalness: 1, roughness: 0.27, envMap: shine, envMapIntensity: 0.85 }),
    goldIn: new THREE.MeshStandardMaterial({ color: 0xffc55e, ...bump(nrm.hammered, 1, 1, 0.2), metalness: 1, roughness: 0.28, envMap: shine, envMapIntensity: 0.5 }),
    silver: new THREE.MeshStandardMaterial({ color: 0xe9e4da, ...bump(nrm.hammered, 1, 1, 0.3), metalness: 0.8, roughness: 0.42, envMapIntensity: 1.3 }),
    bronze: new THREE.MeshStandardMaterial({ map: tex.bronze, color: 0xffffff, ...bump(nrm.hammered, 2, 2, 0.45), metalness: 0.85, roughness: 0.5 }),
    wood: new THREE.MeshStandardMaterial({ map: tex.wood, ...bump(nrm.grain, 1, 1, 0.5), roughness: 0.8 }),
    skin: new THREE.MeshStandardMaterial({ map: rep(tex.skin, 4, 2), ...bump(nrm.hide, 8, 4, 0.7), roughness: 0.95, side: THREE.DoubleSide }),
    ram: new THREE.MeshStandardMaterial({ color: 0x7a2a20, roughness: 0.85, side: THREE.DoubleSide }),
    bread: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), // unleavened fine flour, baked pale (Leviticus 24:5)
    rope: new THREE.LineBasicMaterial({ color: 0x5b4a38, transparent: true, opacity: 0.7 })
  };

  // thin cloth glows with the light behind it, whichever way its folds turn
  function lightThrough(m, amount) {
    m.onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader.replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
          { float facing = abs(dot(normal, directionalLights[0].direction));
            reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * RECIPROCAL_PI * ${amount.toFixed(2)} * (0.35 + 0.65 * facing); }
        #endif`);
    };
    m.customProgramCacheKey = () => `through-${amount}`;
  }

  // aged bronze (make_bronze.py): hammered, sooted from the fire above, patina in the dents; metal only where it is clean
  const bronzeMats = [M.bronze];
  Promise.all(["bronze-color.webp", "bronze-normal.webp", "bronze-orm.webp"].map((f, i) => bakedTexture(renderer, f, i === 0))).then(([map, normalMap, orm]) => {
    for (const m of bronzeMats) {
      Object.assign(m, { map, normalMap, aoMap: orm, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, color: new THREE.Color(0xffffff) });
      m.normalScale.set(0.55, 0.55);
      m.needsUpdate = true;
    }
  }).catch(err => console.warn("bronze textures not loaded", err));

  // Show a detailed baked mesh in place of a simple one. The simple one stays, unseen, for the scene's
  // per-frame tests (is a marker behind a wall? what was clicked?), which would be slow against the folds.
  // double-sided so taps (raycasts) still find the plain stand-in from either side once a baked piece covers it
  const hidden = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide });
  function dressWith(m, geometry, material) {
    const d = new THREE.Mesh(geometry, material);
    d.castShadow = m.castShadow; d.receiveShadow = true;
    m.add(d);
    m.material = hidden;
  }

  // Many copies of one thing (tents, trees, stones). Only those the camera can see are handed to the graphics
  // chip, and the further ones in a lighter shape, so a phone has the power to draw what is in view at full
  // sharpness. `lods` lists the shapes from near to far: [used from this distance, geometry].
  const crowds = [];
  function crowd(source, lods = [[0, source.geometry]], { margin = 6, smallest = 0.0011 } = {}) {
    source.updateWorldMatrix(true, false);
    source.geometry.computeBoundingSphere();
    const ball = source.geometry.boundingSphere, n = source.count, m = new THREE.Matrix4(), c = new THREE.Vector3();
    const balls = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      m.fromArray(source.instanceMatrix.array, i * 16).premultiply(source.matrixWorld);
      c.copy(ball.center).applyMatrix4(m);
      balls.set([c.x, c.y, c.z, ball.radius * m.getMaxScaleOnAxis()], i * 4);
    }
    const everywhere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const meshes = lods.map(([, geometry], k) => {
      const im = k ? new THREE.InstancedMesh(geometry, source.material, n) : source;
      if (k) {
        im.castShadow = source.castShadow; im.receiveShadow = source.receiveShadow;
        im.position.copy(source.position); im.quaternion.copy(source.quaternion); im.scale.copy(source.scale);
        if (source.instanceColor) im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
        source.parent.add(im);
      }
      im.frustumCulled = false; im.boundingSphere = everywhere;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      if (im.instanceColor) im.instanceColor.setUsage(THREE.DynamicDrawUsage);
      return im;
    });
    crowds.push({ n, balls, margin, smallest, meshes, from: lods.map(l => l[0]), mats: source.instanceMatrix.array.slice(), cols: source.instanceColor?.array.slice() });
    return meshes;
  }
  const seen = { at: new THREE.Vector3(1e9, 0, 0), eye: new THREE.Vector3(), turn: new THREE.Quaternion(), lens: new THREE.Matrix4(), frustum: new THREE.Frustum(), m: new THREE.Matrix4() };
  function thinCrowds(camera) {
    camera.updateMatrixWorld();
    const at = seen.eye.setFromMatrixPosition(camera.matrixWorld), turn = camera.quaternion;
    if (crowds.length === seen.count && at.distanceToSquared(seen.at) < 0.5 && Math.abs(turn.dot(seen.turn)) > 0.99996 && camera.projectionMatrix.equals(seen.lens)) return;
    seen.count = crowds.length;
    seen.at.copy(at); seen.turn.copy(turn); seen.lens.copy(camera.projectionMatrix);
    // a little wider than the real view, so nothing is missing at the edge before the next check
    const planes = seen.frustum.setFromProjectionMatrix(seen.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).planes;
    for (const c of crowds) {
      const counts = c.meshes.map(() => 0), b = c.balls;
      for (let i = 0; i < c.n; i++) {
        const x = b[i * 4], y = b[i * 4 + 1], z = b[i * 4 + 2], rad = b[i * 4 + 3];
        const d = Math.hypot(x - at.x, y - at.y, z - at.z);
        if (rad < d * c.smallest) continue; // smaller than a dot
        const reach = -(rad + c.margin + d * 0.04);
        let out = false;
        for (let p = 0; p < 4 && !out; p++) { const q = planes[p]; out = q.normal.x * x + q.normal.y * y + q.normal.z * z + q.constant < reach; }
        if (out) continue;
        let k = c.from.length - 1;
        while (k && d < c.from[k]) k--;
        const im = c.meshes[k], to = counts[k]++;
        for (let e = 0; e < 16; e++) im.instanceMatrix.array[to * 16 + e] = c.mats[i * 16 + e];
        if (c.cols) for (let e = 0; e < 3; e++) im.instanceColor.array[to * 3 + e] = c.cols[i * 3 + e];
      }
      c.meshes.forEach((im, k) => {
        im.count = counts[k]; im.visible = counts[k] > 0;
        for (const [a, size] of [[im.instanceMatrix, 16], [im.instanceColor, 3]]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, counts[k] * size); a.needsUpdate = true; }
      });
    }
  }

  function mesh(geo, mat, x = 0, y = 0, z = 0, parent = env, id = null, shadow = true) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = true;
    parent.add(m);
    if (id) register(id, m);
    return m;
  }

  // ---------- terrain ----------
  {
    const size = RANGE, seg = 384;
    const g = new THREE.PlaneGeometry(size, size, seg, seg);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    // closer points where the mountains stand, fewer beyond them
    const half = seg / 2, steps = [0];
    for (let k = 1; k <= half; k++) { const d = steps[k - 1]; steps.push(d + (d < 1250 ? 25 : d < 3700 ? 22 : 80)); }
    const fit = size / 2 / steps[half], place = k => (k < half ? -steps[half - k] : steps[k - half]) * fit;
    const ug = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = place(i % (seg + 1)), z = place(Math.floor(i / (seg + 1)));
      p.setX(i, x); p.setZ(i, z); ug.setXY(i, x / size + 0.5, 0.5 - z / size);
    }
    for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    const n = g.attributes.normal;
    const col = new Float32Array(p.count * 3);
    // pale sand, darker gravel plains, and granite ranges whose layers show as bands on the slopes
    const sand = new THREE.Color("#d4c8b2"), dune = new THREE.Color("#c2b39a"), gravel = new THREE.Color("#978a7a");
    const rock = new THREE.Color("#7c6a5e"), rockDark = new THREE.Color("#584a42"), hi = new THREE.Color("#a49a90"), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      c.copy(sand).lerp(dune, fbm(x * 0.01, z * 0.01, 3));
      c.lerp(gravel, smooth(0.55, 0.8, fbm(x * 0.0025 + 11, z * 0.0025 - 4, 4)) * 0.55);
      const steep = 1 - n.getY(i);
      const strata = 0.5 + 0.5 * Math.sin(y * 0.045 + fbm(x * 0.004, z * 0.004, 3) * 6);
      c.lerp(rock.clone().lerp(rockDark, strata * 0.7), Math.min(1, smooth(20, 160, y) * 0.8 + steep * 2.2));
      c.lerp(hi, smooth(380, 900, y) * 0.55 * (1 - steep));
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const t = mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, map: rep(tex.sand, 520, 520), ...bump(nrm.sand, 1040, 1040, 0.42), roughness: 1 }), 0, 0, 0, env, null, false);
    t.receiveShadow = true;
    // cut into squares that share one set of points, so the squares behind the camera are never drawn
    const cut = 12, side = seg / cut, all = g.index.array, v = V(), squares = [];
    for (let a = 0; a < cut; a++) for (let b = 0; b < cut; b++) {
      const own = new Uint32Array(side * side * 6);
      for (let row = 0; row < side; row++) {
        const start = ((a * side + row) * seg + b * side) * 6;
        own.set(all.subarray(start, start + side * 6), row * side * 6);
      }
      const square = new THREE.BufferGeometry();
      for (const name of ["position", "normal", "uv", "color"]) square.setAttribute(name, g.attributes[name]);
      square.setIndex(new THREE.BufferAttribute(own, 1));
      const measure = () => {
        const box = new THREE.Box3();
        for (const i of own) box.expandByPoint(v.fromBufferAttribute(p, i));
        square.boundingBox = box;
        square.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
      };
      measure(); squares.push(measure);
      const part = new THREE.Mesh(square, t.material);
      part.receiveShadow = true;
      t.add(part);
    }
    // a scan tile of about three cubits: a metre and a half of real ground
    const ranges = loadRanges(renderer).then(rock => {
      for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)));
      g.computeVertexNormals();
      p.needsUpdate = g.attributes.normal.needsUpdate = true;
      for (const measure of squares) measure();
      return rock;
    }).catch(err => { console.warn("ranges not loaded", err); return null; });
    scannedSand(renderer, [t.material], () => [3300, 3300], ranges);
  }

  // ---------- the court ----------
  // the sanctuary taken apart from the outside in, one layer at a time (see setPeel)
  const peel = { camp: [], court: [], tachash: [], ram: [], goat: [], linen: [], boards: [], veils: [], courtFurniture: [], holyFurniture: [] };
  // the coverings drawn apart: [piece, resting height, place in the stack from the linen up]
  const exploded = [];
  const explode = { want: 0, now: 0 };
  const EXPLODE_GAP = 3.4;
  // drawn apart, each covering shows as its roof alone, a sheet over the one beneath; the parts that hang
  // down the walls are put away so they do not hide the layers inside
  const hangsDown = new Set();
  let cutawayOn = false, sheetsOnly = false;
  const showPiece = m => { m.visible = !(cutawayOn && cutaway.includes(m)) && !(sheetsOnly && hangsDown.has(m)); };
  const court = layers.get("court"); peel.court.push(court);
  let gateRail;
  {
    const ground = mesh(new THREE.PlaneGeometry(100, 50), new THREE.MeshStandardMaterial({ map: rep(tex.sand, 8, 4), color: 0xeee6d8, ...bump(nrm.sand, 7, 3.5, 0.12), roughness: 1 }), 0, 0.03, 0, env, null, false);
    scannedSand(renderer, [ground.material], () => [33, 16.5]);
    ground.rotation.x = -Math.PI / 2;

    // pillars with brass sockets and silver chapiters (Exodus 27:10-17; 38:17)
    const posts = [];
    for (let x = -50; x <= 50; x += 5) posts.push([x, -25], [x, 25]);
    for (let z = -20; z <= 20; z += 5) posts.push([-50, z]);
    // east: three pillars for each fifteen-cubit hanging, counting the corner (Exodus 27:14-15); the gate's own four follow
    for (const z of [-20, -15, 15, 20]) posts.push([50, z]);
    const n = posts.length;
    const postI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.22, 5, 10), M.wood, n);
    const baseI = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.45, 0.7), M.bronze, n);
    const capI = new THREE.InstancedMesh(new THREE.LatheGeometry([[0.205, -0.62], [0.25, -0.6], [0.25, -0.5], [0.205, -0.48], [0.205, -0.2], [0.27, -0.17], [0.28, -0.1], [0.225, -0.05], [0.25, 0.02], [0.33, 0.1], [0.335, 0.17], [0.27, 0.22], [0.2, 0.3], [0.1, 0.36], [0, 0.375]].map(([x, y]) => new THREE.Vector2(x, y)), 14), M.silver, n);
    const m4 = new THREE.Matrix4();
    const ropePts = [];
    posts.forEach(([x, z], i) => {
      postI.setMatrixAt(i, m4.makeTranslation(x, 2.6, z));
      baseI.setMatrixAt(i, m4.makeTranslation(x, 0.22, z));
      capI.setMatrixAt(i, m4.makeTranslation(x, 5.2, z));
      const ox = Math.abs(x) === 50 ? Math.sign(x) * 3.2 : 0, oz = Math.abs(z) === 25 ? Math.sign(z) * 3.2 : 0;
      ropePts.push(x, 4.6, z, x + ox, 0.05, z + oz);
    });
    for (const im of [postI, baseI, capI]) { im.castShadow = true; im.receiveShadow = true; court.add(im); register("posts", im); }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute("position", new THREE.Float32BufferAttribute(ropePts, 3));
    court.add(new THREE.LineSegments(rg, M.rope));

    const hangings = [];
    const hang = (w, x, z, ry) => { const m = mesh(fabric(w, 4.8, 0.07, 2.2), M.linen(w / 2.5, 1, true), x, 2.6, z, court, "posts"); m.rotation.y = ry; occluders.push(m); hangings.push([m, w]); return m; };
    hang(100, 0, -25, 0); hang(100, 0, 25, Math.PI); hang(50, -50, 0, Math.PI / 2);
    hang(15, 50, -17.5, -Math.PI / 2); hang(15, 50, 17.5, -Math.PI / 2);
    // the baked bay (Blender: folds gathered under the hooks, a dusty foot) repeats once between each pair of pillars
    loadBaked(renderer, "hanging").then(({ geometry, material }) => {
      const linen = new THREE.MeshPhysicalMaterial({ map: material.map, normalMap: material.normalMap, aoMap: material.aoMap, roughnessMap: material.roughnessMap, normalScale: new THREE.Vector2(0.8, 0.8), aoMapIntensity: 0.55, roughness: 1, sheen: 0.35, sheenRoughness: 0.8, sheenColor: 0xfff3e0, side: THREE.DoubleSide });
      lightThrough(linen, 0.5);
      for (const [m, w] of hangings) {
        const n = Math.round(w / 5), bays = new THREE.InstancedMesh(geometry, linen, n), at = new THREE.Matrix4();
        for (let i = 0; i < n; i++) bays.setMatrixAt(i, at.makeTranslation((i - (n - 1) / 2) * 5, 0, 0));
        bays.castShadow = m.castShadow; bays.receiveShadow = true;
        m.add(bays);
        m.material = hidden;
        crowd(bays, undefined, { margin: 8 });
      }
    }).catch(err => console.warn("baked hanging not loaded", err));
    const rod = new THREE.CylinderGeometry(0.05, 0.05, 1, 6);
    for (const [l, x, z, ry] of [[100, 0, -25, 0], [100, 0, 25, 0], [50, -50, 0, Math.PI / 2], [15, 50, -17.5, Math.PI / 2], [15, 50, 17.5, Math.PI / 2], [20, 50, 0, Math.PI / 2]]) {
      const r = mesh(rod, M.silver, x, 5.02, z, court, "posts"); r.scale.y = l; r.rotation.set(0, ry, Math.PI / 2);
      // the rail over the gate thins away while the eye passes close above or below it
      if (l === 20) { r.material = M.silver.clone(); r.material.transparent = true; gateRail = r; }
    }
  }

  function clearRail(eye) {
    const far = Math.hypot(eye.x - 50, eye.y - 5.02, Math.max(0, Math.abs(eye.z) - 10));
    gateRail.material.opacity = THREE.MathUtils.smoothstep(far, 3, 8);
    gateRail.visible = gateRail.material.opacity > 0.01;
  }

  // curtains that can be drawn aside: two halves on pivots
  function splitCurtain(width, height, mat, x, y, z, folds, parent, id, heavy = null) {
    const halves = [];
    for (const side of [-1, 1]) {
      const geo = fabric(width / 2, height, folds, 3.2, 60);
      geo.translate(width / 4, 0, 0);
      const pivot = new THREE.Group();
      pivot.position.set(x, y, z + side * width / 2);
      parent.add(pivot);
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = true; m.receiveShadow = true;
      m.rotation.y = side < 0 ? -Math.PI / 2 : Math.PI / 2;
      if (heavy) dressWith(m, heavy, mat);
      pivot.add(m);
      register(id, m);
      occluders.push(m);
      halves.push(m);
    }
    return { halves, open: 0, want: 0 };
  }
  const gate = splitCurtain(20, 4.8, M.screen(4), 50.15, 2.6, 0, 0.09, court, "gate");
  // the baked screen (Blender: the still's embroidered design on linen, gathered in folds) for both halves
  loadBaked(renderer, "screen").then(({ geometry, material }) => {
    const cloth = new THREE.MeshPhysicalMaterial({ map: material.map, normalMap: material.normalMap, normalScale: new THREE.Vector2(1.3, 1.3), aoMap: material.aoMap, roughnessMap: material.roughnessMap, roughness: 1, sheen: 0.6, sheenRoughness: 0.7, sheenColor: 0xf3e6d0, side: THREE.DoubleSide });
    const g = geometry.clone().translate(5, 0, 0);
    for (const m of gate.halves) dressWith(m, g, cloth);
    // the tent's door is the same needlework (Exodus 26:36): the bay narrowed to five cubits and raised to the full height
    const dg = geometry.clone().scale(0.5, 9.5 / 4.8, 1).translate(2.5, 0, 0);
    for (const m of door.halves) dressWith(m, dg, cloth);
  }).catch(err => console.warn("baked screen not loaded", err));
  {
    // the four pillars of the gate, spanning its twenty cubits (Exodus 27:16)
    for (const z of [-10, -10 / 3, 10 / 3, 10]) register("gate", mesh(new THREE.CylinderGeometry(0.24, 0.26, 5.2, 12), M.wood, 50.15, 2.6, z, court));
  }

  // ---------- altar of burnt offering ----------
  const furniture = layers.get("furniture");
  // ---------- fire materials (altar) ----------
  const FIRE_NOISE = `
    float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return v; }
    vec2 cells(vec2 p) { vec2 i = floor(p), f = fract(p); float d1 = 8.0, d2 = 8.0;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y); vec2 o = vec2(h21(i + g), h21(i + g + 7.7));
        float d = length(g + o - f); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
      return vec2(d1, d2); }`;
  const fireTime = { value: 0 };
  const coalMaterial = new THREE.ShaderMaterial({
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: fireTime },
    fog: true,
    vertexShader: `varying vec2 vUv;
      #include <fog_pars_vertex>
      void main() { vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform float uTime; varying vec2 vUv;
      #include <common>
      #include <fog_pars_fragment>
      ${FIRE_NOISE}
      void main() {
        // warp the cells so the lumps are irregular, not a tiled pattern
        vec2 w = vUv * 7.0 + (vec2(fbm(vUv * 4.0), fbm(vUv * 4.0 + 9.3)) - 0.5) * 2.4;
        vec2 c = cells(w);
        vec2 c2 = cells(w * 2.3 + 4.1);
        float seam = (1.0 - smoothstep(0.0, 0.09, c.y - c.x)) * (0.4 + 0.6 * fbm(w * 1.7));
        seam = max(seam, 0.55 * (1.0 - smoothstep(0.0, 0.06, c2.y - c2.x)));
        float lump = 1.0 - smoothstep(0.05, 0.75, c.x);
        float n = fbm(vUv * 6.0 + vec2(0.0, uTime * 0.04));
        float heat = smoothstep(0.38, 0.8, fbm(vUv * 2.2 + vec2(uTime * 0.03, -uTime * 0.06)));
        float edge = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
        float inner = smoothstep(0.03, 0.26, edge);
        heat *= inner;
        vec3 coal = vec3(0.035, 0.028, 0.025) * (0.5 + 1.1 * lump * n);
        float ash = smoothstep(0.62, 0.82, n) * (1.0 - heat) * (0.35 + 0.65 * (1.0 - inner));
        coal = mix(coal, vec3(0.17, 0.16, 0.15) * (0.6 + 0.6 * n), ash * 0.8);
        float flick = 0.8 + 0.2 * sin(uTime * 4.0 + n * 23.0);
        vec3 hot = mix(vec3(0.5, 0.05, 0.0), vec3(2.2, 0.75, 0.14), heat);
        vec3 col = coal + hot * (seam * heat * 1.5 + seam * 0.08 + lump * heat * heat * 0.35) * flick * (1.0 - ash);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  });
  // tongues of flame: noise rising through a tapering shape, white-gold at the root, red at the tips
  const flameGeo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  function flameMaterial(seed) {
    return new THREE.ShaderMaterial({
      uniforms: { uTime: fireTime, uSeed: { value: seed }, uOpacity: { value: 1 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float uTime, uSeed, uOpacity; varying vec2 vUv;
        ${FIRE_NOISE}
        void main() {
          float t = uTime * 1.7 + uSeed * 13.0;
          vec2 uv = vUv;
          float n1 = fbm(vec2(uv.x * 2.6 + uSeed * 7.0, uv.y * 2.0 - t * 1.6));
          float n2 = fbm(vec2(uv.x * 5.5 - uSeed * 3.0, uv.y * 3.6 - t * 2.4));
          float x = (uv.x - 0.5) * 2.0 + (n1 - 0.5) * 1.1 * uv.y;
          float width = mix(0.8, 0.04, pow(uv.y, 0.75));
          float body = 1.0 - smoothstep(width * 0.45, width, abs(x));
          float h = uv.y + (n2 - 0.5) * 0.45;
          body *= 1.0 - smoothstep(0.45, 0.95, h);
          body *= smoothstep(0.0, 0.1, uv.y);
          body *= smoothstep(0.18, 0.5, n2 + (1.0 - uv.y) * 0.55);
          float core = (1.0 - smoothstep(0.05, 0.55, h)) * (1.0 - smoothstep(0.0, width * 0.6, abs(x)));
          vec3 col = mix(vec3(0.85, 0.1, 0.01), vec3(1.6, 0.6, 0.1), smoothstep(0.0, 0.7, body));
          col = mix(col, vec3(2.4, 1.7, 0.85), core);
          gl_FragColor = vec4(col, body * uOpacity);
        }`
    });
  }
  // glowing seams in charred wood
  function emberSeams() {
    const c = document.createElement("canvas"); c.width = 256; c.height = 64;
    const g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, 256, 64);
    for (let i = 0; i < 34; i++) {
      const x = R() * 256, y = 30 + R() * 34, w = 4 + R() * 18, b = 90 + R() * 165;
      g.strokeStyle = `rgba(${b},${b * 0.45},${b * 0.12},${0.5 + R() * 0.5})`; g.lineWidth = 0.8 + R() * 1.8;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y + (R() - 0.5) * 6); g.stroke();
    }
    g.fillStyle = "rgba(255,110,30,0.16)"; g.fillRect(0, 54, 256, 10); // the hot underside
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }
  const altarFlames = [];

  const altar = new THREE.Group(); altar.position.set(25, 0, 0); furniture.add(altar); peel.courtFurniture.push(altar);
  {
    mesh(new THREE.BoxGeometry(5, 3, 5), M.bronze, 0, 1.5, 0, altar, "altar");
    mesh(new THREE.BoxGeometry(5.35, 0.22, 5.35), M.bronze, 0, 1.5, 0, altar, "altar");
    const grate = new THREE.MeshStandardMaterial({ color: 0x3a2412, metalness: 0.6, roughness: 0.6 });
    for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) {
      mesh(new THREE.BoxGeometry(0.08, 1.2, 0.06), grate, i * 0.9, 0.75, s * 2.52, altar, "altar");
      mesh(new THREE.BoxGeometry(0.06, 1.2, 0.08), grate, s * 2.52, 0.75, i * 0.9, altar, "altar");
    }
    const horn = new THREE.ConeGeometry(0.28, 0.7, 10);
    for (const [x, z] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]]) mesh(horn, M.bronze, x, 3.35, z, altar, "altar");
    const pole = new THREE.CylinderGeometry(0.1, 0.1, 8, 8);
    for (const s of [-1, 1]) { const p = mesh(pole, M.bronze, 0, 1.5, s * 2.85, altar, "altar"); p.rotation.z = Math.PI / 2; }
    // the ramp rises on the south side, centred on it: it starts against the altar's face (z 2.5) and
    // its top is level with the top of the ledge (1.61), so the priest steps straight onto the ledge
    const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.lineTo(9, 0); shape.lineTo(0, 1.61); shape.closePath();
    // the ramp is packed earth, the same ground as the court floor, a little darker where feet have worn it
    const ramp = mesh(new THREE.ExtrudeGeometry(shape, { depth: 2.4, bevelEnabled: false }), new THREE.MeshStandardMaterial({ map: rep(tex.sand, 0.33, 0.33), color: 0xcdb898, ...bump(nrm.sand, 0.33, 0.33, 0.5), roughness: 1 }), 1.2, 0, 2.5, altar, "altar");
    // an unseen box over the fire, so pointing at the flames names the altar, not the fence behind it
    mesh(new THREE.BoxGeometry(4.4, 2, 4.4), hidden, 0, 4, 0, altar, "altar", false);
    scannedSand(renderer, [ramp.material], () => [0.33, 0.33]);
    ramp.rotation.y = -Math.PI / 2;
    // the bed of the fire: lumps of charcoal with heat glowing in the cracks between them, grey ash
    // at the edges, the glow breathing slowly (a shader, so it never reads as one orange sheet)
    const coals = mesh(new THREE.PlaneGeometry(4.4, 4.4), coalMaterial, 0, 3.06, 0, altar, "altar", false);
    coals.rotation.x = -Math.PI / 2;
    // split wood laid in order on the grate (Leviticus 1:7), charred black and split by glowing seams
    const logGeo = new THREE.CylinderGeometry(1, 1, 1, 9, 1);
    const logMat = new THREE.MeshStandardMaterial({ color: 0x17110d, roughness: 0.95, emissive: 0xff4a10, emissiveMap: emberSeams(), emissiveIntensity: 0.9 });
    for (let i = 0; i < 9; i++) {
      const layer = i < 5 ? 0 : 1, r = 0.11 + R() * 0.06, len = 2.2 + R() * 1.4;
      const log = mesh(logGeo, logMat, (R() - 0.5) * 2.6, 3.12 + layer * 0.2 + r, (R() - 0.5) * 2.6, altar, "altar", false);
      log.scale.set(r, len, r);
      log.rotation.set(0, (layer ? Math.PI / 2 : 0) + (R() - 0.5) * 0.6, Math.PI / 2); // laid flat, the top layer across the bottom
      log.castShadow = true; log.userData.fire = true;
    }
    // the modelled altar (bake_altar.py): network grate over the sooty hollow, the ledge, riveted boards,
    // horns of one piece with it, rings and poles. The simple pieces above stay, unseen, for clicks.
    loadBaked(renderer, "altar").then(({ geometry, material }) => {
      material.metalnessMap = material.aoMap; material.metalness = 0.6; material.color.setScalar(1.35); // under this sky, full metal reads as black iron material.side = THREE.FrontSide; material.needsUpdate = true;
      for (const o of [...altar.children]) if (o.isMesh && o !== ramp && o !== coals && !o.userData.fire) o.material = hidden;
      const m = mesh(geometry, material, 0, 0, 0, altar, "altar");
      m.castShadow = true;
    }).catch(err => console.warn("baked altar not loaded", err));
  }
  const altarLight = new THREE.PointLight(0xffb352, 13, 18, 1.8); altarLight.position.set(0, 4.6, 0); altar.add(altarLight);
  for (let i = 0; i < 11; i++) {
    const f = new THREE.Mesh(flameGeo, flameMaterial(R()));
    const big = i < 4;
    f.position.set((R() - 0.5) * (big ? 1.6 : 3.2), 3.08, (R() - 0.5) * (big ? 1.6 : 3.2));
    f.scale.set(big ? 1.3 + R() * 0.4 : 0.7 + R() * 0.4, big ? 2.1 + R() * 0.6 : 1.1 + R() * 0.6, 1);
    f.renderOrder = 5; f.frustumCulled = false; f.userData.fire = true;
    altar.add(f); altarFlames.push(f);
  }

  // The film's fire in place of the drawn one: a gas simulation seen from the side (bake_fire.py), 36 frames
  // that loop, each melting into the next; two sheets at different moments give it depth. Under it, the wood laid
  // in order (Leviticus 1:7), real bark charred black with the heat glowing in its cracks.
  const simFlames = [];
  trackAsset(Promise.all([
    new THREE.TextureLoader().loadAsync(assetURL("fire-sheet.webp")),
    new THREE.TextureLoader().loadAsync(assetURL("bark-normal.webp")),
    new GLTFLoader().loadAsync(assetURL("altar-wood.glb"))
  ])).then(([sheet, bark, crib]) => {
    const M_ = 1 / 0.457; // metres to cubits
    for (const o of [...altar.children]) if (o.userData.fire) altar.remove(o);
    altarFlames.length = 0;
    bark.wrapS = bark.wrapT = THREE.RepeatWrapping; bark.anisotropy = 4;
    const char = new THREE.MeshStandardMaterial({ color: 0x1d1613, roughness: 0.95, normalMap: bark, normalScale: new THREE.Vector2(1.6, 1.6) });
    char.onBeforeCompile = sh => {
      sh.uniforms.uTime = fireTime;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWood;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvWood = position;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vWood; uniform float uTime;\n${FIRE_NOISE}`)
        .replace("#include <emissivemap_fragment>", `
          // hottest low down and in the middle; grey ash on the tops that have burned longest
          float low = 1.0 - smoothstep(0.08, 0.42, vWood.y), mid = 1.0 - smoothstep(0.35, 0.8, length(vWood.xz));
          vec2 g = vNormalMapUv * vec2(9.0, 7.0);
          vec2 cr = cells(g + (fbm(g * 0.6) - 0.5) * 1.5);
          float crack = (1.0 - smoothstep(0.0, 0.07, cr.y - cr.x)) * smoothstep(0.35, 0.65, fbm(g * 0.45 + 7.0));
          float breath = fbm(vWood.xz * 4.0 + vec2(uTime * 0.12, -uTime * 0.09));
          float hot = crack * smoothstep(0.4, 0.95, breath + 0.4 * low + 0.25 * mid - 0.15) + 0.35 * low * mid * smoothstep(0.45, 0.8, breath);
          totalEmissiveRadiance += mix(vec3(0.5, 0.05, 0.005), vec3(2.6, 0.75, 0.12), hot) * hot * 1.1;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.24, 0.225, 0.21), smoothstep(0.55, 0.8, fbm(vWood.xz * 9.0 + 3.0)) * (1.0 - hot) * 0.55);`);
    };
    let wood = null;
    crib.scene.traverse(o => { if (o.isMesh) wood = o.geometry; });
    const pile = mesh(wood, char, 0, 3.0, 0, altar, "altar", false);
    pile.scale.setScalar(M_); pile.castShadow = true; pile.receiveShadow = true; pile.userData.fire = true;
    sheet.generateMipmaps = false; sheet.minFilter = THREE.LinearFilter;
    for (const [depth, shift, flip, size] of [[-0.55, 11, -1, 0.96], [0.35, 0, 1, 1.0]]) {
      const f = new THREE.Mesh(flameGeo, new THREE.ShaderMaterial({
        uniforms: { uTime: fireTime, sheet: { value: sheet }, shift: { value: shift }, flip: { value: flip } },
        transparent: true, depthWrite: false, side: THREE.DoubleSide,
        blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, // light over a little of its own haze
        vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform float uTime, shift, flip; uniform sampler2D sheet; varying vec2 vUv;
          vec3 frame(float n, vec2 p) { n = mod(n, 36.0); float c = mod(n, 6.0), r = floor(n / 6.0);
            vec3 s = texture2D(sheet, (vec2(c, 5.0 - r) + p) / 6.0).rgb; return s * s; }
          void main() {
            vec2 p = vec2(0.5 + (vUv.x - 0.5) * flip, vUv.y);
            p = clamp(p, 0.012, 0.988);
            float t = uTime * 12.0 + shift, n = floor(t);
            vec3 c = mix(frame(n, p), frame(n + 1.0, p), fract(t));
            c *= smoothstep(0.03, 0.2, vUv.y);
            // the brightest parts run to yellow and white, as fire does to the eye
            vec3 light = c * vec3(3.0, 3.5, 3.2) + vec3(0.5, 0.45, 0.22) * pow(c.r, 2.5);
            gl_FragColor = vec4(light, clamp(c.r * 0.75, 0.0, 0.6));
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`
      }));
      f.position.set(0, 2.86, 0); f.scale.set(1.76 * M_ * size, 1.76 * M_ * size, 1);
      f.userData = { fire: true, depth }; f.renderOrder = 5; f.frustumCulled = false;
      altar.add(f); simFlames.push(f);
    }
  }).catch(err => console.warn("altar fire not loaded", err));

  // ---------- laver ----------
  {
    const laver = new THREE.Group(); laver.position.set(12, 0, 0); laver.scale.y = 0.8; furniture.add(laver); peel.courtFurniture.push(laver); // its rim at a man's waist, where hands reach the water
    const pts = [[1.15, 0], [1.1, 0.12], [0.45, 0.45], [0.3, 0.9], [0.28, 1.7], [0.45, 1.95], [1.25, 2.3], [1.7, 2.75], [1.78, 3.0], [1.66, 3.0], [1.55, 2.78]].map(([r, y]) => new THREE.Vector2(r, y));
    const mat = M.bronze.clone(); mat.side = THREE.DoubleSide; bronzeMats.push(mat);
    mesh(new THREE.LatheGeometry(pts, 48), mat, 0, 0, 0, laver, "laver");
    // clear water over dark bronze: the sky in it, broken by slow ripples, and the bowl's floor showing through in the middle
    const waterMat = new THREE.MeshPhysicalMaterial({ color: 0x5d6f6a, roughness: 0.05, metalness: 0, envMapIntensity: 1.5, clearcoat: 1, clearcoatRoughness: 0.02 });
    waterMat.onBeforeCompile = sh => {
      sh.uniforms.uTime = fireTime;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vPool;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvPool = position.xy;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vPool; uniform float uTime;")
        .replace("#include <color_fragment>", "#include <color_fragment>\n float far = length(vPool) / 1.62; diffuseColor.rgb = mix(vec3(0.05, 0.075, 0.07), vec3(0.2, 0.165, 0.105), smoothstep(0.45, 1.0, far));")
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
          vec2 rip = vec2(0.0);
          for (int i = 0; i < 4; i++) { float a = float(i) * 1.9 + 0.4, f = 5.0 + 3.7 * float(i); vec2 d = vec2(cos(a), sin(a)); rip += d * cos(dot(vPool, d) * f + uTime * (1.1 + 0.3 * float(i))) * 0.035; }
          float ring = length(vPool - vec2(0.2, 0.7)); rip += normalize(vPool - vec2(0.2, 0.7) + 1e-4) * cos(ring * 17.0 - uTime * 3.0) * 0.05 * exp(-ring * 1.3);
          normal = normalize(normal + (viewMatrix * vec4(rip.x, 0.0, -rip.y, 0.0)).xyz);`).replace("#include <clearcoat_normal_fragment_maps>", "clearcoatNormal = normal;\n#include <clearcoat_normal_fragment_maps>");
    };
    const water = mesh(new THREE.CircleGeometry(1.62, 48), waterMat, 0, 2.86, 0, laver, "laver", false);
    water.rotation.x = -Math.PI / 2;
  }

  // ---------- the tent ----------
  const coverings = layers.get("coverings");
  const veils = layers.get("veils");
  const structure = new THREE.Group(); env.add(structure);
  {
    const wallMat = r => new THREE.MeshStandardMaterial({ map: rep(tex.goldBoard, r, 1), ...bump(nrm.board, r, 1, 1), metalness: 1, roughness: 0.4, envMap: shine, envMapIntensity: 0.5 });
    const north = mesh(new THREE.BoxGeometry(30.7, 9.5, 0.7), wallMat(20), -15.35, 5.25, -5.35, structure, "coverings");
    const south = mesh(new THREE.BoxGeometry(30.7, 9.5, 0.7), wallMat(20), -15.35, 5.25, 5.35, structure, "coverings");
    const west = mesh(new THREE.BoxGeometry(0.7, 9.5, 11.4), wallMat(7.5), -30.35, 5.25, 0, structure, "coverings");
    occluders.push(north, south, west);
    cutaway.push(south);
    mesh(new THREE.BoxGeometry(30.7, 0.5, 0.8), M.silver, -15.35, 0.25, -5.35, structure);
    cutaway.push(mesh(new THREE.BoxGeometry(30.7, 0.5, 0.8), M.silver, -15.35, 0.25, 5.35, structure));
    mesh(new THREE.BoxGeometry(0.8, 0.5, 11.4), M.silver, -30.35, 0.25, 0, structure);
    const floor = mesh(new THREE.PlaneGeometry(30, 10), new THREE.MeshStandardMaterial({ map: rep(tex.sand, 3, 1), color: 0xc9b089, roughness: 1 }), -15, 0.05, 0, structure, null, false);
    floor.rotation.x = -Math.PI / 2;
    scannedSand(renderer, [floor.material], () => [10, 3.3]);
    for (const o of structure.children) if (o !== floor) peel.boards.push(o);

    // the inner linen curtain with cherubim, seen from inside as the ceiling
    const ceilTex = rep(tex.ceiling, 6, 2);
    const ceil = mesh(new THREE.PlaneGeometry(30, 10), new THREE.MeshStandardMaterial({ map: ceilTex, roughness: 0.9, emissive: 0xffffff, emissiveMap: ceilTex, emissiveIntensity: 0.06 }), -15, 9.98, 0, coverings, "coverings");
    ceil.rotation.x = Math.PI / 2;
    cutaway.push(ceil); peel.linen.push(ceil);

    // The four coverings of Exodus 26, each its own layer over the last:
    //   fine twined linen of blue, purple and scarlet with cherubim (26:1), stopping a cubit short of the ground (26:8, 13);
    //   goats' hair, a cubit longer on each side so it reaches the ground (26:7, 13), its sixth curtain doubled over the front (26:9);
    //   rams' skins dyed red, and over them the tachash skins (26:14). Their size is not given; here they cover the roof
    //   and the upper walls, so from outside one sees the skins above, a band of red, and the black goats' hair below.
    // Each is built as a north side, a roof and a south side, so the side cutaway can lift the roof and the south side.
    const LAYERS = [
      { name: "linen", off: 0.0, hem: 1.5, front: 0.5 },
      { name: "goat", off: 0.07, hem: 0.25, front: 0.8 },
      { name: "ram", off: 0.14, hem: 3.0, front: 0.66 },
      { name: "tachash", off: 0.21, hem: 5.0, front: 0.58 }
    ];
    const layerMat = {
      linen: new THREE.MeshStandardMaterial({ map: rep(tex.curtain, 9 / 4, 1), roughness: 0.9, side: THREE.DoubleSide }), // a curtain every four cubits
      goat: new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 1, side: THREE.DoubleSide }),
      ram: new THREE.MeshStandardMaterial({ color: 0x7a2418, roughness: 0.85, side: THREE.DoubleSide }),
      tachash: new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 0.9, side: THREE.DoubleSide })
    };
    for (const [i, L] of LAYERS.entries()) {
      const m = layerMat[L.name];
      const top = mesh(drape("roof", 1, L.off, L.hem, L.front), m, 0, 0, 0, coverings, "coverings");
      occluders.push(top); cutaway.push(top); peel[L.name].push(top);
      for (const s of [-1, 1]) {
        const side = mesh(drape("side", s, L.off, L.hem, L.front), m, 0, 0, 0, coverings, "coverings");
        occluders.push(side); peel[L.name].push(side);
        if (s > 0) cutaway.push(side);
      }
      const back = mesh(drape("back", 1, L.off, L.hem, L.front), m, 0, 0, 0, coverings, "coverings");
      occluders.push(back); peel[L.name].push(back);
      // taking it apart lifts each covering clear of the one beneath, so all four can be seen at once
      for (const piece of peel[L.name]) exploded.push([piece, piece.position.y, i + 1]);
      for (const piece of peel[L.name]) if (piece !== top && piece !== ceil) hangsDown.add(piece);
    }
    // the sixth goats' hair curtain, doubled over the forefront of the tent (26:9)
    const valance = mesh(new THREE.PlaneGeometry(12.1, 1.6), layerMat.goat, 0.82, 9.65, 0, coverings, "coverings"); valance.rotation.y = Math.PI / 2;
    cutaway.push(valance); peel.goat.push(valance); exploded.push([valance, valance.position.y, 2]); hangsDown.add(valance);
    const pts = [];
    for (let x = -29; x <= -1; x += 4) for (const s of [-1, 1]) pts.push(x, 0.9, s * 6.1, x, 0.05, s * 9.5);
    const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    const cords = new THREE.LineSegments(rg, M.rope); coverings.add(cords); peel.boards.push(cords); // the pins and cords of the tabernacle (Exodus 35:18)

    // goats' hair from the baked tent cloth; the two skins as whole hides sewn edge to edge (make_hides.py)
    const textured = (files, m, rx, ry, normalScale, turn = 0) => Promise.all(files.map((f, i) => bakedTexture(renderer, f, i === 0))).then(([map, normalMap, orm]) => {
      for (const t of [map, normalMap, orm]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.rotation = turn; t.needsUpdate = true; }
      Object.assign(m, { map, normalMap, normalScale: new THREE.Vector2(normalScale, normalScale), aoMap: orm, roughnessMap: orm, roughness: 1 });
      m.color.set(0xffffff); m.needsUpdate = true;
    });
    textured(["goathair-color.webp", "goathair-normal.webp", "goathair-orm.webp"], layerMat.goat, 1.1, 1.1, 0.7, Math.PI / 2).then(() => layerMat.goat.color.setRGB(2.1, 1.9, 1.75)).catch(err => console.warn("goat hair not loaded", err)); // the curtains lie across the tent, so their seams do too
    textured(["ram-color.webp", "ram-normal.webp", "ram-orm.webp"], layerMat.ram, 1.4, 1.4, 0.6).catch(err => console.warn("ram skins not loaded", err));
    textured(["tachash-color.webp", "tachash-normal.webp", "tachash-orm.webp"], layerMat.tachash, 1.4, 1.4, 0.6).catch(err => console.warn("tachash skins not loaded", err));

    // five gilded pillars at the door on brass sockets, standing out at the front with the screen hung
    // behind them; four at the veil on silver, clear of its folds on the side of the Holy Place
    const pil = new THREE.CylinderGeometry(0.2, 0.22, 9.6, 14);
    for (const z of [-4.2, -2.1, 0, 2.1, 4.2]) { mesh(pil, M.gold, 0.66, 5, z, veils, "entranceVeil"); mesh(new THREE.BoxGeometry(0.6, 0.4, 0.6), M.bronze, 0.66, 0.2, z, veils, "entranceVeil"); }
    for (const z of [-3.75, -1.25, 1.25, 3.75]) { mesh(pil, M.goldIn, -19.36, 5, z, veils, "innerVeil"); mesh(new THREE.BoxGeometry(0.6, 0.4, 0.6), M.silver, -19.36, 0.2, z, veils, "innerVeil"); }
  }
  const door = splitCurtain(10, 9.5, M.screen(2), 0.14, 4.95, 0, 0.12, veils, "entranceVeil"); // inside the pillars
  peel.veils.push(veils);
  const veil = splitCurtain(10, 9.6, new THREE.MeshPhysicalMaterial({ map: tex.veil, ...bump(nrm.weave, 24, 48, 0.6), roughness: 0.85, sheen: 0.8, sheenRoughness: 0.6, sheenColor: 0xc9b8ff, side: THREE.DoubleSide }), -19.8, 4.95, 0, 0.1, veils, "innerVeil", gathered(5, 9.6, 9, 0.13).translate(2.5, 0, 0).scale(1.014, 1, 1)); // the halves lie over one another where they meet

  // ---------- holy place ----------
  const flameSprite = tex.soft("rgba(255,240,200,1)", "rgba(255,140,40,.6)");
  const lampstand = new THREE.Group(); lampstand.position.set(-11, 0, 3.2); furniture.add(lampstand); peel.holyFurniture.push(lampstand);
  const flames = [];
  {
    const G = M.goldIn, id = "lampstand";
    mesh(new THREE.CylinderGeometry(0.1, 0.55, 0.35, 24), G, 0, 0.18, 0, lampstand, id);
    mesh(new THREE.CylinderGeometry(0.07, 0.07, 3, 16), G, 0, 1.75, 0, lampstand, id);
    for (const y of [0.9, 1.6, 2.3, 2.65]) mesh(new THREE.SphereGeometry(0.12, 16, 12), G, 0, y, 0, lampstand, id);
    for (let i = 1; i <= 3; i++) {
      const r = 0.36 * i;
      const curve = new THREE.CatmullRomCurve3(Array.from({ length: 17 }, (_, k) => { const t = Math.PI + (k / 16) * Math.PI; return V(r * Math.cos(t), 3.25 + r * Math.sin(t), 0); }));
      mesh(new THREE.TubeGeometry(curve, 40, 0.055, 8), G, 0, 0, 0, lampstand, id);
      for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.08, 12, 10), G, s * r * 0.707, 3.25 - r * 0.707, 0, lampstand, id);
    }
    const cup = new THREE.CylinderGeometry(0.13, 0.05, 0.2, 14);
    const fmat = new THREE.SpriteMaterial({ map: flameSprite, color: new THREE.Color(5, 2.6, 1.1), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
    const halo = new THREE.SpriteMaterial({ map: flameSprite, color: new THREE.Color(0.9, 0.5, 0.2), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.35 });
    for (let i = -3; i <= 3; i++) {
      mesh(cup, G, i * 0.36, 3.33, 0, lampstand, id);
      const f = new THREE.Sprite(fmat); f.position.set(i * 0.36, 3.5, 0.04); f.scale.set(0.16, 0.3, 1); lampstand.add(f);
      const h = new THREE.Sprite(halo); h.position.set(i * 0.36, 3.5, 0.04); h.scale.set(0.7, 0.7, 1); lampstand.add(h);
      f.userData.seed = R() * 10; flames.push(f);
    }
  }
  const lampLight = new THREE.PointLight(0xffb066, 11, 24, 1.6); lampLight.position.set(0, 4.2, -2.6); lampstand.add(lampLight);

  const table = new THREE.Group(); table.position.set(-11, 0, -3.2); furniture.add(table); peel.holyFurniture.push(table);
  {
    const G = M.goldIn, id = "shewbread";
    mesh(new THREE.BoxGeometry(2, 0.08, 1), G, 0, 1.5, 0, table, id);
    mesh(new THREE.BoxGeometry(1.9, 0.16, 0.9), G, 0, 1.36, 0, table, id);
    for (const [x, z] of [[-0.9, -0.42], [0.9, -0.42], [-0.9, 0.42], [0.9, 0.42]]) mesh(new THREE.CylinderGeometry(0.05, 0.04, 1.46, 10), G, x, 0.73, z, table, id);
    for (const [w, d, x, z] of [[2, 0.04, 0, -0.5], [2, 0.04, 0, 0.5], [0.04, 1, -1, 0], [0.04, 1, 1, 0]]) mesh(new THREE.BoxGeometry(w, 0.08, d), G, x, 1.57, z, table, id);
    // four rings by the border, and staves overlaid with gold to carry it (Exodus 25:26-28)
    for (const s of [-1, 1]) {
      const stave = mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.4, 10), G, 0.3, 1.18, s * 0.56, table, id); stave.rotation.z = Math.PI / 2;
      for (const x of [-0.82, 0.82]) { const r = mesh(new THREE.TorusGeometry(0.07, 0.018, 8, 16), G, x, 1.18, s * 0.5, table, id); r.rotation.y = Math.PI / 2; }
    }
    // round flat loaves, risen a little in the middle, the crust browner at the rim
    const loafOf = seed => { // each shaped by hand, so never quite round; the crust darker at the rim and blistered from the fire
      const g = loaf.clone(), P = g.attributes.position, c = new Float32Array(P.count * 3);
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i), y = P.getY(i), z = P.getZ(i), w = Math.atan2(z, x), r = Math.hypot(x, z);
        const k = 1 + 0.035 * Math.sin(w * 2 + seed) + 0.02 * Math.sin(w * 5 + seed * 3), up = y > 0 ? 0.006 * Math.sin(x * 23 + seed) * Math.sin(z * 27 + seed * 2) : 0;
        P.setXYZ(i, x * k, y + up, z * k);
        const brown = THREE.MathUtils.clamp(0.12 + 0.6 * THREE.MathUtils.smoothstep(r, 0.22, 0.35) + 0.3 * Math.sin(x * 31 + seed * 5) * Math.sin(z * 29 + seed), 0, 1);
        c.set([0.78 - 0.3 * brown, 0.57 - 0.29 * brown, 0.32 - 0.205 * brown], i * 3);
      }
      g.setAttribute("color", new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
    };
    const loaf = new THREE.LatheGeometry([[0, 0], [0.3, 0.004], [0.345, 0.025], [0.35, 0.05], [0.33, 0.075], [0.25, 0.09], [0.18, 0.095], [0.12, 0.098], [0.06, 0.1], [0, 0.1]].map(([r, y]) => new THREE.Vector2(r, y - 0.045)), 40);
    for (const x of [-0.48, 0.48]) {
      for (let k = 0; k < 6; k++) { const l = mesh(loafOf(k * 1.7 + x * 5), M.bread, x + 0.018 * Math.sin(k * 2.3 + x), 1.59 + k * 0.09, 0.018 * Math.cos(k * 3.1 + x), table, id); l.rotation.set(0.012 * Math.sin(k * 4), k * 1.3, 0.012 * Math.cos(k * 5)); }
      mesh(new THREE.CylinderGeometry(0.11, 0.07, 0.07, 16), G, x, 2.15, 0, table, id);
    }
  }

  const incense = new THREE.Group(); incense.position.set(-18.5, 0, 0); furniture.add(incense); peel.holyFurniture.push(incense);
  {
    const G = M.goldIn, id = "incense";
    mesh(new THREE.BoxGeometry(1, 2, 1), G, 0, 1, 0, incense, id);
    mesh(new THREE.BoxGeometry(1.12, 0.1, 1.12), G, 0, 2.0, 0, incense, id);
    for (const [x, z] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) mesh(new THREE.ConeGeometry(0.1, 0.24, 8), G, x, 2.17, z, incense, id);
    // a bed of live coals, ash on the cooler ones, with grains of incense on them
    mesh(new THREE.BoxGeometry(0.82, 0.03, 0.82), new THREE.MeshStandardMaterial({ color: 0x1c1512, roughness: 1 }), 0, 2.065, 0, incense, id, false);
    const lump = new THREE.IcosahedronGeometry(0.062, 1), P = lump.attributes.position, v = new THREE.Vector3(), at = new THREE.Object3D();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); v.multiplyScalar(1 + 0.26 * Math.sin(v.x * 95) * Math.sin(v.y * 110 + 1) * Math.sin(v.z * 88 + 2)); P.setXYZ(i, v.x, v.y * 0.8, v.z); }
    lump.computeVertexNormals();
    [[0x2a2320, 0xff3a0c, 0.35, 34], [0x1c1310, 0xff4d12, 1.5, 30], [0x2a130a, 0xff7426, 3.0, 14]].forEach(([color, emissive, emissiveIntensity, n], k) => {
      const set = new THREE.InstancedMesh(lump, new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity, roughness: 1, flatShading: true }), n);
      for (let i = 0; i < n; i++) {
        const t = R() * Math.PI * 2, d = Math.sqrt(R()) * [0.36, 0.31, 0.22][k];
        at.position.set(Math.cos(t) * d, 2.09 + (0.36 - d) * 0.16 + R() * 0.03, Math.sin(t) * d); at.rotation.set(R() * 6, R() * 6, R() * 6); at.scale.setScalar(0.7 + R() * 0.55); at.updateMatrix(); set.setMatrixAt(i, at.matrix);
      }
      incense.add(set);
    });
    // two golden rings under the crown on each side, for the staves that carried it (Exodus 30:4-5)
    for (const s of [-1, 1]) {
      const stave = mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.8, 10), G, 0.2, 1.72, s * 0.58, incense, id); stave.rotation.z = Math.PI / 2;
      for (const x of [-0.32, 0.32]) { const r = mesh(new THREE.TorusGeometry(0.07, 0.018, 8, 16), G, x, 1.72, s * 0.52, incense, id); r.rotation.y = Math.PI / 2; }
    }
  }

  // The lampstand, the table and the altar of incense, modelled in Blender with their almond cups,
  // knops and flowers, crowns, borders, horns and rings (sanctuary-blender/web/build_furniture.py).
  loadGLB("holy-furniture.glb").then(gltf => {
    const swap = (name, group, turn) => {
      const src = gltf.scene.getObjectByName(name);
      if (!src) return;
      for (const o of [...group.children]) if (o.isMesh && o.material === M.goldIn) o.material = hidden;
      const m = mesh(src.geometry, M.goldIn, 0, 0, 0, group, name === "table" ? "shewbread" : name);
      m.rotation.y = turn;
    };
    swap("lampstand", lampstand, Math.PI); // the lamps give their light toward the table (Exodus 25:37)
    swap("table", table, 0);
    swap("incense", incense, 0);
  }).catch(err => console.warn("holy furniture not loaded", err));

  // ---------- most holy place ----------
  // the ark stands across the room, its long side to the veil, so the two cherubim kneel at the north
  // and south ends facing each other (Exodus 25:20) and are seen side by side from the veil
  const ark = new THREE.Group(); ark.position.set(-25, 0, 0); ark.rotation.y = Math.PI / 2; furniture.add(ark);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameSprite, color: new THREE.Color(1.6, 1.45, 1.1), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.25 }));
  {
    const G = M.goldIn, id = "ark";
    mesh(new THREE.BoxGeometry(2.5, 1.5, 1.5), G, 0, 0.95, 0, ark, id);
    mesh(new THREE.BoxGeometry(2.62, 0.1, 1.62), G, 0, 1.72, 0, ark, id);
    mesh(new THREE.BoxGeometry(2.62, 0.1, 1.62), G, 0, 0.25, 0, ark, id);
    for (const [x, z] of [[-1.15, -0.7], [1.15, -0.7], [-1.15, 0.7], [1.15, 0.7]]) mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.2, 8), G, x, 0.1, z, ark, id);
    const pole = new THREE.CylinderGeometry(0.06, 0.06, 5.2, 10);
    for (const s of [-1, 1]) {
      const p = mesh(pole, G, 0.2, 0.7, s * 0.86, ark, id); p.rotation.z = Math.PI / 2;
      for (const x of [-0.9, 0.9]) { const r = mesh(new THREE.TorusGeometry(0.11, 0.03, 8, 16), G, x, 0.7, s * 0.8, ark, id); r.rotation.y = Math.PI / 2; }
    }
    mesh(new THREE.BoxGeometry(2.5, 0.1, 1.5), G, 0, 1.8, 0, ark, id);
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.bezierCurveTo(0.2, 0.42, 0.62, 0.78, 1.18, 0.74);
    wingShape.bezierCurveTo(0.95, 0.62, 0.98, 0.5, 0.78, 0.44);
    wingShape.bezierCurveTo(0.9, 0.34, 0.6, 0.26, 0.5, 0.22);
    wingShape.bezierCurveTo(0.4, 0.1, 0.2, -0.05, 0.05, -0.12);
    wingShape.lineTo(0, 0);
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.025, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 2, curveSegments: 18 });
    for (const s of [-1, 1]) {
      const c = new THREE.Group(); c.position.set(s * 0.95, 1.85, 0); c.rotation.y = s > 0 ? Math.PI : 0; ark.add(c);
      const body = mesh(new THREE.CapsuleGeometry(0.15, 0.32, 6, 14), G, -0.02, 0.33, 0, c, id); body.rotation.z = -0.35;
      mesh(new THREE.SphereGeometry(0.12, 18, 14), G, 0.14, 0.66, 0, c, id);
      mesh(new THREE.CapsuleGeometry(0.06, 0.25, 4, 8), G, 0.08, 0.18, 0, c, id).rotation.z = 1.2;
      for (const side of [-1, 1]) mesh(wingGeo, G, -0.08, 0.5, side * 0.12, c, id).rotation.set(0, side * 0.42, 0.12);
    }
    glow.position.set(0, 2.6, 0); glow.scale.set(1.8, 1.8, 1); ark.add(glow);
  }
  // the ark, the mercy seat and the two cherubim, modelled in Blender (sanctuary-blender/web/build_ark.py)
  loadGLB("ark.glb").then(gltf => {
    const src = gltf.scene.getObjectByProperty("isMesh", true);
    if (!src) return;
    ark.traverse(o => { if (o.isMesh && o.material === M.goldIn) o.material = hidden; });
    // a softer polish than the other gold, or the light above it burns a white spot on the mercy seat
    const g = M.goldIn.clone(); g.roughness = 0.44;
    mesh(src.geometry, g, 0, 0, 0, ark, "ark");
  }).catch(err => console.warn("ark not loaded", err));
  // the tables of slaying north of the altar, built in Blender (sanctuary-blender/web/station.py)
  loadGLB("station.glb").then(gltf => {
    const src = gltf.scene.getObjectByProperty("isMesh", true);
    if (!src) return;
    const wood = new THREE.MeshStandardMaterial({ vertexColors: true, normalMap: nrm.grain, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.82, color: new THREE.Color(1.25, 1.2, 1.15) });
    const { x: along, z: line, top } = STATIONS, at = new THREE.Object3D();
    const tables = new THREE.InstancedMesh(src.geometry, wood, along.length);
    const shade = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: contactTex(renderer), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, opacity: 0.8 }), along.length);
    along.forEach((x, i) => {
      at.position.set(x, heightAt(x, line) + 0.02, line); at.rotation.y = [0.03, 0, -0.04, 0.05, -0.02][i]; at.scale.setScalar(1); at.updateMatrix();
      tables.setMatrixAt(i, at.matrix);
      at.position.y += 0.03; at.scale.set(4.4, 1, 2.5); at.updateMatrix(); shade.setMatrixAt(i, at.matrix);
    });
    tables.castShadow = tables.receiveShadow = true; shade.renderOrder = 1;
    court.add(tables, shade);
    // bowls and a knife lie ready on those that no story uses
    const bowl = new THREE.LatheGeometry([[0, 0], [0.1, 0], [0.17, 0.04], [0.23, 0.13], [0.245, 0.16], [0.232, 0.155], [0.16, 0.055], [0, 0.025]].map(([a, b]) => new THREE.Vector2(a, b)), 36);
    const metal = M.bronze.clone(); metal.side = THREE.DoubleSide; bronzeMats.push(metal);
    for (const [i, dx, dz, up] of [[0, -0.9, 0.2, 0], [0, -0.88, 0.22, 0.05], [2, 0.5, -0.25, 0], [3, -0.7, 0.1, 0], [3, -0.72, 0.1, 0.05], [3, -0.7, 0.12, 0.1]]) {
      const b = new THREE.Mesh(bowl, metal); b.position.set(along[i] + dx, heightAt(along[i], line) + 0.03 + top + up, line + dz); b.castShadow = b.receiveShadow = true; court.add(b);
    }
  }).catch(err => console.warn("tables not loaded", err));
  const shekinah = new THREE.PointLight(0xfff1d0, 7, 12, 1.6); shekinah.position.set(0, 5.4, 0); ark.add(shekinah);
  // the Shekinah between the cherubim (Exodus 25:22): a bright core, a wide soft halo and a faint column of light
  const glowTex = tex.glow();
  const glory = (color, opacity, sx, sy, y) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity }));
    sp.position.set(0, y, 0); sp.scale.set(sx, sy, 1); sp.userData = { sx, sy, opacity }; ark.add(sp); return sp;
  };
  const gloryCore = glory(new THREE.Color(1.0, 0.92, 0.75), 0.7, 1.1, 1.1, 2.55); // bright, but not so bright that the cherubim vanish
  const gloryHalo = glory(new THREE.Color(0.95, 0.8, 0.55), 0.3, 5.2, 4.4, 2.7);
  const gloryColumn = glory(new THREE.Color(1.2, 1.05, 0.8), 0.45, 2.6, 9, 4.8);

  // ---------- the camp of Israel ----------
  const camp = layers.get("camp"); peel.camp.push(camp);
  {
    // A tent of black goat hair, as desert people still pitch them: a low roof drawn up over a row of
    // poles and sagging between them, short side walls staked out at the foot, and closed ends.
    // In unit space: x along the tent, z across it, y up; each tent is scaled to its own size.
    const g = new THREE.BufferGeometry();
    {
      const nx = 24, nz = 26, pos = [], uv = [], idx = [];
      const poles = [-0.32, 0, 0.32];
      const top = x => {
        if (Math.abs(x) > 0.42) return 0.78 + 0.1 * (0.5 - Math.abs(x)) / 0.08; // tied down at the ends
        const d = Math.min(...poles.map(px => Math.abs(x - px)));
        return 1 - 0.24 * Math.pow(Math.min(1, d / 0.16), 0.75); // pulled to a point at each pole, sagging between
      };
      const EAVE = 0.5, WALL = 0.41;
      const profile = (x, z) => {
        const a = Math.abs(z);
        if (a >= WALL) return 0.04 + (EAVE - 0.04) * (0.5 - a) / (0.5 - WALL); // the side wall
        return EAVE + (top(x) - EAVE) * Math.pow(1 - a / WALL, 1.15); // the roof, pulled taut
      };
      for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
        const x = -0.5 + i / nx, z = -0.5 + j / nz;
        pos.push(x, profile(x, z), z); uv.push(i / nx, j / nz);
      }
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const a = i * (nz + 1) + j, b = a + nz + 1;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
      // the two ends, hung from the roof line down to the ground
      for (const x of [-0.5, 0.5]) for (let j = 0; j < nz; j++) {
        const z0 = -0.5 + j / nz, z1 = -0.5 + (j + 1) / nz, base = pos.length / 3;
        pos.push(x, profile(x, z0), z0, x, profile(x, z1), z1, x, 0, z1, x, 0, z0);
        uv.push(j / nz, 1, (j + 1) / nz, 1, (j + 1) / nz, 0, j / nz, 0);
        idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
    }
    g.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ map: rep(tex.goat, 2, 1), ...bump(nrm.hair, 6, 3, 0.9), roughness: 1, side: THREE.DoubleSide });
    // The camp as Numbers 2-3 orders it. The Levites pitch in a ring next to the court: Moses, Aaron
    // and his sons on the east before the entrance, the Gershonites west, the Kohathites south, the
    // Merarites north. Beyond them the twelve tribes camp in four groups of three, each tribe by its
    // own standard and every group facing the tabernacle. East is +x (the gate), south is +z.
    const tents = []; // [x, z, turn, tribe]
    const tribeTones = [];
    // side: unit vectors for "outward" (u) and "across" (v); tents stand in rows across the side
    const sides = {
      east: { u: [1, 0], v: [0, 1], near: 50 },
      west: { u: [-1, 0], v: [0, -1], near: 50 },
      south: { u: [0, 1], v: [-1, 0], near: 25 },
      north: { u: [0, -1], v: [1, 0], near: 25 }
    };
    const at = (side, u, v) => [side.u[0] * u + side.v[0] * v, side.u[1] * u + side.v[1] * v];
    const turnOf = side => Math.atan2(side.v[0], side.v[1]) + Math.PI / 2;
    // the Levites: two rows a little way out from each side of the court, leaving the corners and,
    // on the east, the way to the gate open
    // tents of goats' hair, dark as the tents of Kedar (Song of Songs 1:5), each clan's a little different
    const levites = { east: "#fff3e6", west: "#f0e2d6", south: "#fbe9d4", north: "#e6dcd4" };
    for (const [name, side] of Object.entries(sides)) {
      const half = name === "east" || name === "west" ? 22 : 47;
      const tone = tribeTones.push(levites[name]) - 1;
      for (const row of [16, 27]) for (let v = -half; v <= half + 0.1; v += 10.5) {
        if (name === "east" && Math.abs(v) < 14) continue; // a broad open way before the gate (Numbers 3:38)
        const [x, z] = at(side, side.near + row, v);
        tents.push([x, z, turnOf(side), tone]);
      }
    }
    // the tribes: Judah, Issachar and Zebulun east; Reuben, Simeon and Gad south; Ephraim, Manasseh
    // and Benjamin west; Dan, Asher and Naphtali north. Each tribe is a block of tents in straight rows,
    // with lanes between the rows, a wider street between tribes and an avenue toward the court.
    const camps = {
      east: ["#f6dfca", "#e2d3c8", "#fff0dc"],
      south: ["#d8cbc2", "#f3dcc4", "#e8cdb6"],
      west: ["#fdebd2", "#eadac8", "#dccbbf"],
      north: ["#d9cec8", "#efdcc6", "#f8e6d6"]
    };
    // three tribes side by side across each arm; the arms leave the corners open, so the camp is a cross
    // the arms start 92 out from the centre, so every tent stays inside |v| < 91 and neighbouring arms never share a corner
    const blocks = [[-86, -32], [-23, 23], [32, 86]];
    for (const [name, side] of Object.entries(sides)) {
      const outFrom = 92 - side.near, rows = 19;
      blocks.forEach(([v0, v1], b) => {
        const tone = tribeTones.push(camps[name][b]) - 1;
        for (let r = 0; r < rows; r++) {
          const u = side.near + outFrom + r * 8.6 + Math.floor(r / 6) * 6;
          for (let v = v0; v <= v1 + 0.1; v += (v1 - v0) / Math.round((v1 - v0) / 9.6)) {
            if (Math.abs(v) < 9) continue; // the avenue to the court
            const [x, z] = at(side, u, v);
            const h = hash(x * 0.37, z * 0.91);
            if (h < 0.06) continue; // a few gaps, as in any real camp
            tents.push([x + (hash(z, x) - 0.5) * 1.2, z + (hash(x, z) - 0.5) * 1.2, turnOf(side) + (h - 0.5) * 0.08, tone]);
          }
        }
      });
    }
    // the Levites' ring and the tribes' arms are separate meshes so a tap on each opens its own study
    const leviteCount = tents.findIndex(t => t[3] >= 4);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
    const tentMeshes = [];
    for (const [id, list] of [["levites", tents.slice(0, leviteCount)], ["camp", tents.slice(leviteCount)]]) {
      const im = new THREE.InstancedMesh(g, mat, list.length);
      list.forEach(([x, z, turn, tone], i) => {
        const h = hash(x * 0.37, z * 0.91);
        q.setFromAxisAngle(V(0, 1, 0), turn);
        s.set(7.9 + h * 1.1, 4.25 + hash(x, z * 3) * 0.6, 5.6 + hash(z * 2, x) * 0.7);
        p.set(x, heightAt(x, z) - 0.04, z);
        im.setMatrixAt(i, m4.compose(p, q, s));
        // each tribe's tents share a colour, a little lighter or darker from tent to tent
        // and, as in any real camp, not every flock is black: some cloth is brown, some grey, some undyed wool
        const flock = hash(z * 3, x * 9), shade = 0.82 + hash(x * 5, z * 7) * 0.42;
        c.set(tribeTones[tone]).multiplyScalar(shade);
        if (flock < 0.4) c.multiplyScalar(1.9);
        else if (flock < 0.68) { c.r *= 2.9; c.g *= 2.25; c.b *= 1.7; }
        else if (flock < 0.84) c.multiplyScalar(2.8);
        else { c.r *= 4.3; c.g *= 3.8; c.b *= 3.15; }
        im.setColorAt(i, c);
      });
      im.castShadow = true; im.receiveShadow = true;
      camp.add(im);
      // the nearest tents in full; further ones wear the same cloth on a lighter shape
      const shapes = crowd(im, [[0, g], [75, g], [210, g]], { margin: 8 });
      tentMeshes.push(shapes);
      for (const shape of shapes) register(id, shape);
    }
    // swap in the tent baked in Blender once it arrives; until then (or if it can't load) the simple one stands
    Promise.all([loadBaked(renderer, "tent"), loadShape("tent-mid"), loadShape("tent-far")]).then(([{ geometry, material }, mid, far]) => {
      for (const shapes of tentMeshes) shapes.forEach((im, k) => { im.geometry = [geometry, mid, far][k]; im.material = material; });
      material.side = THREE.FrontSide; material.envMapIntensity = 1.5;
    }).catch(err => console.warn("baked tent not loaded", err));
    // where a tent meets the sand the ground is darker: shade the light from the sky can't reach
    {
      const blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: contactTex(renderer), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, color: 0x2a1c10 }), tents.length);
      tents.forEach(([x, z, turn], i) => {
        q.setFromAxisAngle(V(0, 1, 0), turn);
        blobs.setMatrixAt(i, m4.compose(p.set(x, heightAt(x, z) + 0.06, z), q, s.set(10.5, 1, 8.5)));
      });
      blobs.renderOrder = 1;
      camp.add(blobs);
    }
    // a standard over each group of three (Judah, Reuben, Ephraim, Dan) at the head of its avenue,
    // and an ensign over each tribe (Numbers 2:2)
    const standards = { east: 0xa3292b, south: 0x27407f, west: 0xd7b25a, north: 0x2f6b4a };
    // dyed wool on the wind: each flag is held at the pole and swings wider toward its free edge
    const flagCloth = canvasTex(renderer, 256, 160, (g, w, h) => {
      g.fillStyle = "#fff"; g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(70,45,25,.55)"; g.fillRect(0, 9, w, 5); g.fillRect(0, h - 14, w, 5); g.fillRect(w - 16, 0, 5, h);
      for (let y = 0; y < h; y += 2) for (let x = (y / 2 % 2) * 2; x < w; x += 4) { g.fillStyle = `rgba(0,0,0,${0.08 + R() * 0.16})`; g.fillRect(x, y, 2, 2); }
      g.fillStyle = "rgba(90,70,45,.10)"; for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(R() * w, R() * h, 10 + R() * 30, 6 + R() * 14, R() * 3, 0, 7); g.fill(); }
      for (let x = 0; x < w; x += 5) { g.clearRect(w - R() * 5, x, 6, 3); }
    });
    const wind = { value: 0 };
    updaters.push((dt, t) => { wind.value = t; });
    const flagMat = (color, long) => {
      const m = new THREE.MeshStandardMaterial({ color, map: flagCloth, alphaTest: 0.5, roughness: 0.95, side: THREE.DoubleSide });
      m.onBeforeCompile = sh => {
        sh.uniforms.wind = wind;
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float wind;")
          .replace("#include <beginnormal_vertex>", `float out1 = uv.x, at1 = modelMatrix[3].x * 0.7 + modelMatrix[3].z * 0.3;
            float ph = out1 * 7.5 - wind * 4.2 + at1 + uv.y * 1.3, ph2 = out1 * 13.0 - wind * 6.7 + at1 - uv.y * 2.1;
            vec3 objectNormal = normalize(vec3(-out1 * (cos(ph) * 0.95 + cos(ph2) * 0.5), 0.12 * cos(ph2), 1.0));`)
          .replace("#include <begin_vertex>", `vec3 transformed = position;
            transformed.z = ${long.toFixed(2)} * out1 * (0.115 * sin(ph) + 0.035 * sin(ph2));
            transformed.x -= ${long.toFixed(2)} * out1 * out1 * 0.05;
            transformed.y -= ${long.toFixed(2)} * out1 * out1 * (0.10 + 0.03 * sin(wind * 1.3 + at1));`);
      };
      m.customProgramCacheKey = () => `flag-${long}`;
      return m;
    };
    for (const [name, side] of Object.entries(sides)) {
      const col = standards[name];
      const [x, z] = at(side, 104, 0); // in the avenue, a little way into the arm
      const y = heightAt(x, z);
      register("camp", mesh(new THREE.CylinderGeometry(0.11, 0.19, 20, 12), M.wood, x, y + 10, z, camp));
      const flag = mesh(new THREE.PlaneGeometry(6, 3.6, 28, 8), flagMat(col, 6), x, y + 17.8, z, camp);
      flag.rotation.y = turnOf(side) + Math.PI / 2; flag.translateX(3); register("camp", flag);
      for (const [v0, v1] of blocks) {
        const [ex, ez] = at(side, 84, (v0 + v1) / 2); // before the tribe's first row
        const ey = heightAt(ex, ez);
        mesh(new THREE.CylinderGeometry(0.1, 0.14, 11, 6), M.wood, ex, ey + 5.5, ez, camp);
        const ens = mesh(new THREE.PlaneGeometry(3, 2, 18, 6), flagMat(col, 3), ex, ey + 9.8, ez, camp);
        ens.rotation.y = turnOf(side) + Math.PI / 2; ens.translateX(1.5); register("camp", ens);
      }
    }
  }
  // Leaves: small sprays of them drawn on cards that stand at every angle through the clump, lit as one rounded
  // mass, so the light falls on the tree and not on each card. Plain shading: leaves do not mirror the sky.
  const foliage = new THREE.MeshLambertMaterial({ map: canvasTex(renderer, 256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const leaf = (x, y, a, l, tone) => { g.fillStyle = `rgb(${tone},${tone},${tone * 0.9 | 0})`; g.beginPath(); g.ellipse(x + Math.cos(a) * l / 2, y + Math.sin(a) * l / 2, l / 2, l / 5.5, a, 0, 7); g.fill(); };
    for (let t = 0; t < 46; t++) { // twigs out from the middle, with leaflets in pairs along each
      const a = R() * 6.28, far = 40 + R() * 80;
      for (let d = 0; d < far; d += 5) {
        const x = w / 2 + Math.cos(a + d * 0.004) * d, y = h / 2 + Math.sin(a + d * 0.004) * d, tone = 130 + R() * 125;
        leaf(x, y, a + 1.1, 9 + R() * 6, tone); leaf(x, y, a - 1.1, 9 + R() * 6, tone);
      }
    }
  }), alphaTest: 0.35, side: THREE.DoubleSide });
  // both faces of a card take the light of the whole clump
  foliage.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal *= faceDirection;"); };
  function spray(cards, size) {
    const pos = [], nor = [], uv = [], idx = [], v = V(), n = V(), q = new THREE.Quaternion();
    for (let i = 0; i < cards; i++) {
      const a = R() * 6.28, rr = Math.sqrt(R()) * 0.78, at = V(Math.cos(a) * rr, (R() - 0.25) * 0.9 * (1 - rr * 0.6), Math.sin(a) * rr);
      q.setFromEuler(new THREE.Euler((R() - 0.5) * 2.4, R() * 6.28, (R() - 0.5) * 2.4));
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        v.set(x * size, 0, y * size).applyQuaternion(q).add(at);
        n.copy(v).setY(v.y * 1.5 + 0.55).normalize();
        pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); uv.push(x / 2 + 0.5, y / 2 + 0.5);
      }
      idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  }
  {
    // acacia (shittim) trees across the plain: a short trunk that forks into leaning limbs under a
    // flat, ragged umbrella of foliage, the shape the desert acacia takes
    const n = 320, puffs = 5;
    const bark = new THREE.MeshStandardMaterial({ color: 0x4e3a2c, map: tex.wood, ...bump(nrm.grain, 1, 1, 0.8), roughness: 0.95 });
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.4, 1, 7), bark, n);
    const limbs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.2, 1, 6), bark, n * 2);
    // a lumpy, flattened clump of leaves; the lumps break up the outline
    const leaves = detail => {
      const leafGeo = new THREE.IcosahedronGeometry(1, detail);
      const lp = leafGeo.attributes.position, v = V();
      for (let i = 0; i < lp.count; i++) {
        v.fromBufferAttribute(lp, i);
        const k = 0.72 + 0.5 * vnoise(v.x * 2.3 + 5, v.z * 2.3 + v.y * 1.7);
        lp.setXYZ(i, v.x * k, v.y * k * (v.y < 0 ? 0.35 : 1), v.z * k);
      }
      leafGeo.computeVertexNormals();
      return leafGeo;
    };
    const far = leaves(1), white = new Float32Array(far.attributes.position.count * 2).fill(0.5);
    far.setAttribute("uv", new THREE.BufferAttribute(white, 2)); // the middle of the picture, solid leaf
    const leafGeo = spray(22, 0.62);
    const crown = new THREE.InstancedMesh(leafGeo, foliage, n * puffs);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), up = V(0, 1, 0);
    let k = 0;
    while (k < n) {
      const a = R() * Math.PI * 2, r = 70 + Math.pow(R(), 0.7) * 900;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (courtDist(x, z) < 20) continue;
      // none among the tents or between the arms: the camp stands on open ground
      if (Math.abs(x) < 300 && Math.abs(z) < 300) continue;
      const y = heightAt(x, z), h = 4.5 + R() * 4.5, w = 4 + R() * 4, th = h * 0.42;
      trunk.setMatrixAt(k, m4.compose(V(x, y + th / 2, z), q.setFromEuler(new THREE.Euler((R() - 0.5) * 0.2, 0, (R() - 0.5) * 0.2)), V(1, th, 1)));
      const turn = R() * Math.PI;
      for (let l = 0; l < 2; l++) {
        const side = l ? 1 : -1, reach = w * 0.38;
        const tip = V(x + Math.cos(turn) * reach * side, y + h, z + Math.sin(turn) * reach * side);
        const base = V(x, y + th * 0.95, z), dir = tip.clone().sub(base), len = dir.length();
        limbs.setMatrixAt(k * 2 + l, m4.compose(base.clone().addScaledVector(dir, 0.5), q.setFromUnitVectors(up, dir.normalize()), V(1, len, 1)));
      }
      const tone = c.setHSL(0.145 + R() * 0.045, 0.34 + R() * 0.1, 0.4 + R() * 0.08).clone();
      for (let j = 0; j < puffs; j++) {
        const pa = (j / puffs) * Math.PI * 2 + R(), pr = j ? w * (0.3 + R() * 0.25) : 0, ps = w * (j ? 0.42 + R() * 0.15 : 0.55);
        crown.setMatrixAt(k * puffs + j, m4.compose(V(x + Math.cos(pa) * pr, y + h + 0.3 + R() * 0.4, z + Math.sin(pa) * pr), q.setFromEuler(new THREE.Euler(0, R() * 6, 0)), V(ps, ps * 0.26, ps * (0.85 + R() * 0.3))));
        crown.setColorAt(k * puffs + j, c.copy(tone).multiplyScalar(0.85 + R() * 0.3));
      }
      k++;
    }
    trunk.castShadow = limbs.castShadow = crown.castShadow = true;
    env.add(trunk, limbs, crown);
    crowd(trunk); crowd(limbs); crowd(crown, [[0, leafGeo], [420, far]]);
  }
  {
    // the floor of the plain: stones of every size, and low grey-green desert shrubs, out on the open ground
    // four weathered rock shapes: lumpy and cracked, a flat base bedded in the sand, sand caught on the top
    const rockMat = new THREE.MeshStandardMaterial({ vertexColors: true, ...bump(nrm.hammered, 3, 3, 0.9), roughness: 0.92 });
    const rockShapes = [0, 1, 2, 3].map(k => makeRock(k));
    const stoneSets = rockShapes.map(g => new THREE.InstancedMesh(g, rockMat, 260));
    const stones = { count: 1040, setMatrixAt: (i, m) => stoneSets[i % 4].setMatrixAt(i >> 2, m), setColorAt: (i, c) => stoneSets[i % 4].setColorAt(i >> 2, c) };
    const shrubGeo = new THREE.IcosahedronGeometry(1, 1);
    const shrubs = new THREE.InstancedMesh(spray(9, 0.7), foliage, 1400); // low desert broom, grey and half dry
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    // keep clear of the court, the Levites' ring and the rows of tents
    const inCamp = (x, z) => Math.max(Math.abs(x) - 50, Math.abs(z) - 25) < 34 || (Math.min(Math.abs(x), Math.abs(z)) < 92 && Math.max(Math.abs(x), Math.abs(z)) < 285);
    for (let i = 0; i < stones.count;) {
      const a = R() * Math.PI * 2, r = 30 + Math.pow(R(), 0.8) * 600, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (inCamp(x, z)) continue;
      const s = 0.12 + Math.pow(R(), 4) * 1.3;
      stones.setMatrixAt(i, m4.compose(V(x, heightAt(x, z) + s * 0.08, z), q.setFromEuler(new THREE.Euler((R() - 0.5) * 0.4, R() * 6, (R() - 0.5) * 0.4)), V(s * (1 + R()), s * (0.5 + R() * 0.4), s * (1 + R() * 0.6))));
      stones.setColorAt(i, c.setHSL(0.07 + R() * 0.04, 0.12 + R() * 0.1, 0.62 + R() * 0.2));
      i++;
    }
    // pebbles and small stones all through the camp's lanes and around the court, where the old scatter left none
    const pebbleShapes = [0, 1, 2, 3].map(k => makeRock(k + 4, 1));
    const pebbleSets = pebbleShapes.map(g => new THREE.InstancedMesh(g, rockMat, 500));
    for (let i = 0; i < 2000;) {
      const x = (R() - 0.5) * 240, z = (R() - 0.5) * 200;
      if (Math.abs(x) < 50.5 && Math.abs(z) < 25.5 && R() < 0.85) continue; // swept thinner inside the court
      const s = 0.04 + Math.pow(R(), 3) * 0.35;
      pebbleSets[i % 4].setMatrixAt(i >> 2, m4.compose(V(x, heightAt(x, z) - s * 0.1, z), q.setFromEuler(new THREE.Euler(0, R() * 6, 0)), V(s * (1 + R() * 0.6), s * (0.6 + R() * 0.4), s * (1 + R() * 0.4))));
      pebbleSets[i % 4].setColorAt(i >> 2, c.setHSL(0.07 + R() * 0.05, 0.1 + R() * 0.12, 0.55 + R() * 0.3));
      i++;
    }
    for (const im of stoneSets) { im.castShadow = true; im.receiveShadow = true; env.add(im); }
    for (const im of pebbleSets) { im.receiveShadow = true; env.add(im); } // too small to need shadows of their own
    stoneSets.forEach((im, k) => crowd(im, [[0, im.geometry], [45, makeRock(k, 1)]], { margin: 2 }));
    for (const im of pebbleSets) crowd(im, undefined, { margin: 0.5 });
    for (let i = 0; i < shrubs.count;) {
      const a = R() * Math.PI * 2, r = 30 + Math.pow(R(), 0.7) * 800, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (inCamp(x, z)) continue;
      const s = 0.4 + R() * 0.9;
      shrubs.setMatrixAt(i, m4.compose(V(x, heightAt(x, z) + s * 0.2, z), q.setFromEuler(new THREE.Euler(0, R() * 6, 0)), V(s * (1 + R() * 0.5), s * 0.5, s)));
      shrubs.setColorAt(i, c.setHSL(0.12 + R() * 0.05, 0.24 + R() * 0.1, 0.46 + R() * 0.12));
      i++;
    }
    shrubs.castShadow = true;
    shrubs.receiveShadow = true;
    env.add(shrubs);
    crowd(shrubs, undefined, { margin: 2 });
  }

  // ---------- pillar of cloud over the tabernacle (Exodus 40:34-38) ----------
  // Billows of real vapour (sanctuary-blender/web/billows.py), each kept with the light that soaks through it from
  // the left, from above and from the right, so the column is lit from wherever the sun stands. Drawn as one thing.
  const cloud = [], cloudLook = new THREE.Vector3(), BILLOWS = 120;
  for (let i = 0; i < BILLOWS; i++) {
    const y = 24 + (i + R()) / BILLOWS * 430;
    cloud.push({ y, a: R() * Math.PI * 2, r: Math.sqrt(R()) * (5 + y * 0.04), sp: (0.02 + R() * 0.05) * (R() < 0.5 ? -1 : 1), size: 34 + y * 0.12 + R() * 16, roll: (R() - 0.5) * 0.8, tile: i % 8, flip: R() < 0.5 ? -1 : 1, at: new THREE.Vector3(), far: 0 });
  }
  const billowGeo = new THREE.InstancedBufferGeometry();
  billowGeo.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
  billowGeo.setIndex([0, 1, 2, 0, 2, 3]);
  const billowPlace = new THREE.InstancedBufferAttribute(new Float32Array(BILLOWS * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const billowLook = new THREE.InstancedBufferAttribute(new Float32Array(BILLOWS * 4), 4).setUsage(THREE.DynamicDrawUsage); // clear, roll, tile, mirrored
  billowGeo.setAttribute("place", billowPlace); billowGeo.setAttribute("look", billowLook);
  billowGeo.instanceCount = 0;
  const cloudMat = new THREE.ShaderMaterial({
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), map: { value: null }, sunWay: { value: SUN_DIR.clone() }, sunTint: { value: new THREE.Color() }, skyTint: { value: new THREE.Color() }, fireTint: { value: new THREE.Color(0, 0, 0) } },
    transparent: true, depthWrite: false, fog: true,
    vertexShader: `attribute vec4 place; attribute vec4 look; uniform vec3 sunWay; varying vec2 vUv; varying float vClear, vHigh; varying vec4 vFrom;
      #include <common>
      #include <fog_pars_vertex>
      void main() {
        vec2 c = position.xy + 0.5; if (look.w < 0.0) c.x = 1.0 - c.x;
        vUv = (vec2(mod(look.z, 4.0), 1.0 - floor(look.z / 4.0)) + clamp(c, 0.01, 0.99)) / vec2(4.0, 2.0);
        vClear = look.x; vHigh = place.y;
        float co = cos(look.y), si = sin(look.y);
        // the sun as this billow sees it: from the left, above, the right, and through it from behind
        vec3 s = normalize((viewMatrix * vec4(sunWay, 0.0)).xyz);
        s.xy = mat2(co, -si, si, co) * s.xy; if (look.w < 0.0) s.x = -s.x;
        vFrom = vec4(max(-s.x, 0.0), max(s.y, 0.0), max(s.x, 0.0), s.z); vFrom.xyz *= vFrom.xyz; vFrom.w *= abs(vFrom.w);
        vec4 mvPosition = modelViewMatrix * vec4(place.xyz, 1.0);
        mvPosition.xy += mat2(co, si, -si, co) * position.xy * place.w;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 sunTint, skyTint, fireTint; varying vec2 vUv; varying float vClear, vHigh; varying vec4 vFrom;
      #include <common>
      #include <fog_pars_fragment>
      void main() {
        vec4 t = texture2D(map, vUv);
        float a = t.a * vClear; if (a < 0.004) discard;
        float mean = dot(t.rgb, vec3(0.3333));
        float lit = dot(t.rgb, vFrom.xyz) + max(vFrom.w, 0.0) * (0.35 + 0.65 * mean) + max(-vFrom.w, 0.0) * (pow(1.0 - t.a, 1.5) * 1.6 + 0.25 * mean);
        vec3 c = sunTint * lit + skyTint * (0.55 + 0.45 * t.g);
        // by night the fire burns within: brightest in the folds and low in the column
        c += fireTint * (1.15 - 0.75 * mean) * mix(1.0, 0.3, smoothstep(40.0, 380.0, vHigh));
        gl_FragColor = vec4(c, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  });
  const cloudMesh = new THREE.Mesh(billowGeo, cloudMat);
  cloudMesh.frustumCulled = false; cloudMesh.raycast = () => {};
  env.add(cloudMesh);
  bakedTexture(renderer, "billows.webp", false).then(t => { cloudMat.uniforms.map.value = t; billowGeo.instanceCount = BILLOWS; }).catch(err => console.warn("billows not loaded", err));

  // ---------- evening and night ----------
  // 0 is day, 0.5 sunset, 1 night. At night the cloud over the tent shines as fire (Numbers 9:15-16).
  const palette = (top, mid, horizon, sunGlow, fog, light, cloud) => ({ top, mid, horizon, sunGlow, fog, light, cloud });
  const DAY = palette(0x4f82c4, 0x9dbbd8, 0xdad8cf, 0xfff1d6, 0xcbd0d2, 0xffe0b4, 0xfbf6ee);
  const DUSK = palette(0x31446b, 0x8c7b8e, 0xf09a5c, 0xffb070, 0xb89a84, 0xff9a5a, 0xf6a46e);
  const NIGHT = palette(0x060a17, 0x111a2e, 0x2a2633, 0x000000, 0x171922, 0x7083b8, 0x1a1f2c);
  const nightSky = { now: 0, want: 0 };
  const fireLight = new THREE.PointLight(0xff8a3a, 0, 520, 1);
  fireLight.position.set(-25, 70, 0);
  env.add(fireLight);
  const cloudDay = new THREE.Color(0xfffaf2), cloudFire = new THREE.Color(0.95, 0.44, 0.16);
  // the fire itself: soft glowing light up the middle of the column, seen only after dark
  const fireCore = [];
  for (let i = 0; i < 14; i++) {
    const y = 26 + i * i * 2.1;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(1, 0.5, 0.16), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, fog: false }));
    const size = 30 + y * 0.22;
    sp.userData = { y, size, seed: R() * 6 };
    sp.scale.set(size * 0.7, size, 1);
    sp.position.set(-25, y, 0);
    sp.visible = false;
    env.add(sp); fireCore.push(sp);
  }
  const cA = new THREE.Color(), cB = new THREE.Color();
  function mixPalette(key, n) {
    const [a, b, k] = n < 0.5 ? [DAY, DUSK, n * 2] : [DUSK, NIGHT, (n - 0.5) * 2];
    return cA.set(a[key]).lerp(cB.set(b[key]), k);
  }
  function applyNight(n) {
    const u = sky.material.uniforms;
    u.top.value.copy(mixPalette("top", n));
    u.mid.value.copy(mixPalette("mid", n));
    u.horizon.value.copy(mixPalette("horizon", n));
    u.sunColor.value.copy(mixPalette("sunGlow", n));
    u.cloudColor.value.copy(mixPalette("cloud", n));
    u.stars.value = smooth(0.6, 1, n);
    scene.fog.color.copy(mixPalette("fog", n));
    sun.color.copy(mixPalette("light", n));
    sun.intensity = 2.7 * (1 - 0.94 * smooth(0.25, 0.95, n));
    const fire = smooth(0.45, 1, n);
    fireLight.intensity = 34 * fire;
    cloudMat.uniforms.sunTint.value.copy(mixPalette("light", n)).lerp(cloudDay, 0.45).multiplyScalar(1.02 * (1 - 0.95 * smooth(0.25, 0.95, n)));
    cloudMat.uniforms.skyTint.value.copy(mixPalette("mid", n)).multiplyScalar(0.62 * (1 - 0.75 * smooth(0.3, 1, n)));
    cloudMat.uniforms.fireTint.value.copy(cloudFire).multiplyScalar(0.95 * fire);
    for (const f of fireCore) f.visible = fire > 0.01;
  }
  applyNight(0);
  // how much daylight is left, for the scene's sky light and reflections
  const daylight = () => 1 - 0.82 * smooth(0.2, 1, nightSky.now);
  function setNight(value, instant = false) {
    nightSky.want = THREE.MathUtils.clamp(value, 0, 1);
    if (instant) { nightSky.now = nightSky.want; applyNight(nightSky.now); }
  }

  // ---------- smoke and fire ----------
  const smokeSprite = tex.puff();
  function emitter(parent, { origin, count, map, color, size, life, rise, spread, opacity, additive = false, grow = 1.8, drift = 0.6, wind = 0, spin = 1, fade = false }) {
    // every puff is one copy of the same square, turned to the camera on the graphics chip, so a whole plume is
    // a single thing to draw (it was one for each puff, some 250 in all)
    const items = Array.from({ length: count }, () => ({ age: R() * life, seed: R() }));
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const place = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(THREE.DynamicDrawUsage); // where, and how large
    const look = new THREE.InstancedBufferAttribute(new Float32Array(count * 2), 2).setUsage(THREE.DynamicDrawUsage); // how clear, and turned how far
    g.setAttribute("place", place); g.setAttribute("look", look);
    g.instanceCount = count;
    const puffs = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), map: { value: map }, tint: { value: new THREE.Color(color) } },
      transparent: true, depthWrite: false, fog: true, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: `attribute vec4 place; attribute vec2 look; varying vec2 vUv; varying float vClear;
        #include <common>
        #include <fog_pars_vertex>
        void main() {
          vUv = position.xy + 0.5; vClear = look.x;
          vec4 mvPosition = modelViewMatrix * vec4(place.xyz, 1.0);
          float c = cos(look.y), s = sin(look.y);
          mvPosition.xy += mat2(c, s, -s, c) * position.xy * place.w * length(modelMatrix[0].xyz);
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 tint; varying vec2 vUv; varying float vClear;
        #include <common>
        #include <fog_pars_fragment>
        void main() {
          vec4 t = texture2D(map, vUv);
          gl_FragColor = vec4(t.rgb * tint, t.a * vClear);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`
    }));
    puffs.frustumCulled = false; puffs.raycast = () => {};
    puffs.userData.puffs = true;
    parent.add(puffs);
    return (dt, t) => {
      items.forEach((u, i) => {
        u.age += dt;
        if (u.age > life) { u.age -= life; u.seed = R(); }
        const k = u.age / life;
        // rising smoke slows as it climbs and leans with the wind
        const lift = fade ? 1 - Math.pow(1 - k, 1.6) : k;
        place.setXYZW(i, origin.x + (u.seed - 0.5) * spread + Math.sin(t * 0.6 + u.seed * 6) * k * drift * spread + k * k * wind, origin.y + lift * rise, origin.z + (hash(u.seed, 1) - 0.5) * spread + k * drift * 1.5,
          size * Math.max(0.1, 1 + k * grow));
        look.setXY(i, opacity * (fade ? smooth(0, 0.12, k) * Math.pow(1 - k, 1.4) : Math.sin(Math.PI * k)), u.seed * 6 + k * spin);
      });
      place.needsUpdate = look.needsUpdate = true;
    };
  }
  const fx = [
    // many small tongues of flame licking up from the wood on the grate, not one ball of fire
    // sparks thrown up from the wood
    emitter(altar, { origin: V(0, 3.3, 0), count: 28, map: glowTex, color: new THREE.Color(3, 1.3, 0.35), size: 0.07, life: 1.7, rise: 4.8, spread: 2.6, opacity: 1, additive: true, grow: -0.6, drift: 0.6 }),
    // the altar's smoke: warm where the fire lights it, then a pale plume that leans downwind and thins
    emitter(altar, { origin: V(0, 3.6, 0), count: 16, map: smokeSprite, color: 0xc99467, size: 1.8, life: 2.4, rise: 4, spread: 2.2, opacity: 0.6, grow: 1.4, drift: 0.4, fade: true }),
    emitter(altar, { origin: V(0, 4.4, 0), count: 72, map: smokeSprite, color: 0xb9b2aa, size: 2.2, life: 9, rise: 26, spread: 1.8, opacity: 0.7, grow: 4.5, drift: 0.9, wind: 9, spin: 0.6, fade: true }),
    // incense: a thin, bright thread that opens into a soft cloud
    // motes of light rising slowly from the mercy seat
    emitter(ark, { origin: V(0, 2.3, 0), count: 30, map: glowTex, color: new THREE.Color(1.6, 1.3, 0.8), size: 0.2, life: 5, rise: 3.6, spread: 1.6, opacity: 0.8, additive: true, grow: -0.5, drift: 0.25, fade: true }),
    emitter(incense, { origin: V(0, 2.15, 0), count: 110, map: smokeSprite, color: 0xf3eee6, size: 0.2, life: 6.5, rise: 6, spread: 0.08, opacity: 0.09, grow: 7, drift: 0.8, spin: 0.4, fade: true })
  ];

  // ---------- the standing priest (Priest layer) ----------
  // created by the scene with the figures module; this marks where he stands
  // beside the laver on the door side, clear of the walk-through's view of the basin and half turned to it
  const priestSpot = { position: V(10.2, 0, 1.9), lookAt: V(13, 0, 1.2) };

  function update(dt, t, camera = null) {
    if (camera) thinCrowds(camera);
    if (Math.abs(nightSky.want - nightSky.now) > 0.001) {
      nightSky.now += (nightSky.want - nightSky.now) * Math.min(1, dt * 0.9);
      applyNight(nightSky.now);
    }
    for (const f of fx) f(dt, t);
    if (peeled && (peelCheck += dt) > 1) { peelCheck = 0; applyPeel(); }
    if (Math.abs(explode.want - explode.now) > 0.001) {
      explode.now += (explode.want - explode.now) * Math.min(1, dt * 3);
      if (Math.abs(explode.want - explode.now) < 0.002) explode.now = explode.want;
      const e = explode.now * explode.now * (3 - 2 * explode.now);
      for (const [piece, y, k] of exploded) piece.position.y = y + e * k * EXPLODE_GAP;
      const only = explode.now > 0.04;
      if (only !== sheetsOnly) { sheetsOnly = only; hangsDown.forEach(showPiece); }
    }
    fireTime.value = t;
    // each tongue of flame turns about its upright to face the viewer
    if (camera) for (const f of altarFlames) f.rotation.y = Math.atan2(camera.position.x - 25 - f.position.x, camera.position.z - f.position.z);
    if (camera) for (const f of simFlames) {
      const a = Math.atan2(camera.position.x - 25, camera.position.z);
      f.rotation.y = a;
      f.position.x = Math.sin(a) * f.userData.depth; f.position.z = Math.cos(a) * f.userData.depth;
    }
    for (const f of flames) { const k = 1 + Math.sin(t * 13 + f.userData.seed) * 0.08 + Math.sin(t * 7.3 + f.userData.seed * 2) * 0.06; f.scale.set(0.18 * k, 0.34 * k, 1); }
    lampLight.intensity = 12 * (1 + Math.sin(t * 9) * 0.03 + Math.sin(t * 13.7) * 0.02);
    altarLight.intensity = 20 * (1 + Math.sin(t * 11) * 0.08 + Math.sin(t * 5.3) * 0.06);
    const pulse = 1 + Math.sin(t * 0.9) * 0.08;
    glow.scale.set(1.8 * pulse, 1.8 * pulse, 1);
    shekinah.intensity = 1.6 * pulse;
    for (const [sp, k] of [[gloryCore, pulse], [gloryHalo, 1 + Math.sin(t * 0.6 + 1) * 0.06], [gloryColumn, 1 + Math.sin(t * 0.45 + 2) * 0.1]]) {
      sp.scale.set(sp.userData.sx * k, sp.userData.sy * k, 1);
      sp.material.opacity = sp.userData.opacity * (0.85 + 0.15 * k);
    }
    // looking straight down from above (the top view), the column would sit between the eye and the court: clear the part below the camera
    const down = camera ? smooth(0.55, 0.85, -camera.getWorldDirection(cloudLook).y) : 0;
    for (const u of cloud) {
      u.a += dt * u.sp; u.y += dt * 1.2; if (u.y > 454) u.y = 24;
      u.at.set(-25 + Math.cos(u.a) * u.r, u.y, Math.sin(u.a) * u.r);
      u.far = camera ? u.at.distanceTo(camera.position) : u.y;
    }
    cloud.sort((a, b) => b.far - a.far); // the furthest drawn first
    for (let i = 0; i < BILLOWS; i++) {
      const u = cloud[i];
      // thin the cloud where the camera is looking through it
      const near = camera ? smooth(u.size * 0.5, u.size * 1.5, u.far) : 1;
      const below = camera && camera.position.y > u.y - 20 ? 1 - down : 1;
      // it gathers out of the air over the tent and thins away high up
      const ends = smooth(24, 70, u.y) * (1 - smooth(330, 454, u.y));
      // while the coverings are drawn apart the column would veil them, so it thins away
      billowPlace.setXYZW(i, u.at.x, u.y, u.at.z, u.size);
      billowLook.setXYZW(i, 0.92 * ends * near * below * (1 - 0.25 * smooth(0.45, 1, nightSky.now)) * (1 - 0.9 * explode.now), u.roll, u.tile, u.flip);
    }
    billowPlace.needsUpdate = billowLook.needsUpdate = true;
    if (fireCore[0].visible) {
      const fire = smooth(0.45, 1, nightSky.now);
      for (const f of fireCore) {
        const u = f.userData, flicker = 1 + Math.sin(t * 1.3 + u.seed) * 0.12 + Math.sin(t * 3.1 + u.seed * 2) * 0.06;
        f.material.opacity = 0.42 * fire * flicker * (camera ? smooth(u.size * 0.4, u.size * 1.2, f.position.distanceTo(camera.position)) : 1);
        f.scale.set(u.size * 0.7 * flicker, u.size * flicker, 1);
      }
    }
    for (const c of [gate, door, veil]) {
      c.open += (c.want - c.open) * Math.min(1, dt * 2.6);
      for (const m of c.halves) m.scale.x = 1 - c.open * 0.86;
    }
    for (const u of updaters) u(dt, t);
  }

  // Take the sanctuary apart: the first `count` layers of PEEL_ORDER are lifted away (moved off the
  // render layer, so they also cast no shadow, give no light and take no taps); the cutaway's own
  // hiding is left alone. Pieces loaded later are caught by the check in update.
  const PEEL_ORDER = ["camp", "court", "tachash", "ram", "goat", "linen", "boards", "veils", "courtFurniture", "holyFurniture"];
  let peeled = 0, peelCheck = 0;
  function applyPeel() {
    PEEL_ORDER.forEach((name, i) => {
      const off = i < peeled;
      for (const root of peel[name]) root.traverse(o => { if (off) o.layers.disable(0); else o.layers.enable(0); });
    });
  }
  function setPeel(count) {
    peeled = THREE.MathUtils.clamp(Math.round(count), 0, PEEL_ORDER.length);
    applyPeel();
  }
  function setCutaway(on) {
    cutawayOn = on;
    for (const m of cutaway) showPiece(m);
  }
  // lift the four coverings apart (true) or let them settle back onto the tent
  function setExplode(on) { explode.want = on ? 1 : 0; }

  return { update, clearRail, setPeel, setExplode, peelOrder: PEEL_ORDER, setCutaway, setNight, daylight, occluders, curtains: { gate, door, veil }, hemi, sun, priestSpot, updaters };
}
