// Copied from the app (web3d/attire). Edit it there, then copy it here again.
// What the Attire figure is made of: woven linen and wool, figured weaving with threads of gold, gold, stones, skin, hair.
// Every material shares one set of controls: `show` (the garment is laid on from the top down), `dim` (the rest of the
// figure steps back while one garment is read about), `over` (how much of it lies under other garments) and the slow
// movement of a man standing still.
import * as THREE from "three";

export const motion = { uTime: { value: 0 }, uAlive: { value: 1 }, uSwing: { value: 0 } };

// The whole figure moves by one field of space, so the layers never pass through one another.
const MOVE = `
  uniform float uTime, uAlive, uSwing;
  vec3 stir(vec3 p) {
    float chest = exp(-pow((p.y - 1.30) / 0.17, 2.0)) * smoothstep(0.30, 0.12, abs(p.x));
    float breath = sin(uTime * 1.25) * 0.5 + 0.5;
    float high = smoothstep(0.1, 1.7, p.y);
    vec3 d = vec3(sin(uTime * 0.55) * 0.0045 * high * high, chest * breath * 0.0016, chest * breath * 0.0042 + sin(uTime * 0.41 + 1.0) * 0.0025 * high * high);
    // the skirts follow a turn a moment late
    float low = smoothstep(0.98, 0.12, p.y) * smoothstep(0.03, 0.14, p.y), a = -uSwing * low;
    vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xz;
    return d * uAlive + vec3(q.x - p.x, 0.0, q.y - p.z);
  }`;
const NOISE = `
  float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y); }`;

// `part` holds the uniforms of one garment: show, dim, over, hide and the heights it spans
export const controls = (low, high) => ({ uShow: { value: 1 }, uDim: { value: 0 }, uLit: { value: 0 }, uGlint: { value: 1 }, uFront: { value: 0 }, uOver: { value: 0 }, uHide: { value: 0 }, uSpan: { value: new THREE.Vector2(low, high) }, uOverSpan: { value: new THREE.Vector2(0, 1.8) } });

// where a garment being laid on has got to: it comes down him from the top, with a ragged, woven edge
const LAID = `
  bool bare(vec3 p, vec2 span, float show) { return (span.y - p.y) / max(0.02, span.y - span.x) + (noise2(p.xy * 38.0 + p.z * 23.0) * 0.6 + hash2(floor(gl_FragCoord.xy)) * 0.4) * 0.16 > show * 1.17; }`;

// `shade`: how dark the folds go; `color` and `normal`: more GLSL for a kind of cloth
function finish(mat, part, { shade = 0.3, head = "", color = "", normal = null, vertex = "", shaded = true, key, rim = 0.38 }) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, motion, part, mat.userData.uniforms || {});
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>
      ${shaded ? "attribute vec4 shade;" : ""} varying vec4 vShade; varying vec2 vCloth; varying vec3 vAt; ${MOVE} ${vertex.head || ""}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
      vShade = ${shaded ? "shade" : "vec4(1.0, 1.0, 0.0, 1.0)"}; vCloth = uv * 8.0; vAt = position * 2.0;
      ${vertex.body || ""}
      transformed += stir(vAt) * 0.5;`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
      varying vec4 vShade; varying vec2 vCloth; varying vec3 vAt;
      uniform float uShow, uDim, uLit, uGlint, uOver, uHide; uniform vec2 uSpan, uOverSpan; ${NOISE} ${LAID} ${head}`)
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
      if (uHide > 0.5 && vShade.b > 0.5) discard;
      if (uShow < 0.999 && bare(vAt, uSpan, uShow)) discard;
      // the shade of a garment laid over this one comes down with it
      float under = uOver > 0.999 ? 1.0 : smoothstep(-0.10, 0.02, uOver * 1.17 - (uOverSpan.y - vAt.y) / max(0.02, uOverSpan.y - uOverSpan.x)) * step(0.001, uOver);
      float settled = mix(vShade.r, vShade.g, under);`)
      .replace("#include <color_fragment>", `#include <color_fragment>
      ${color}
      diffuseColor.rgb *= mix(${shade.toFixed(2)}, 1.0, smoothstep(0.05, 0.95, settled));`)
      .replace("#include <aomap_fragment>", `#include <aomap_fragment>
      { float ao = mix(0.35, 1.0, settled); reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= ao * ao; }`)
      .replace("#include <opaque_fragment>", `
      { vec3 toEye = normalize(vViewPosition); float edge = pow(1.0 - clamp(abs(dot(normalize(normal), toEye)), 0.0, 1.0), 3.0);
        outgoingLight += vec3(1.0, 0.70, 0.34) * edge * uLit * ${rim.toFixed(2)} * (0.3 + 0.7 * settled);
        // a band of light passes down the garment once, as its page is reached
        float down = (uSpan.y - vAt.y) / max(0.05, uSpan.y - uSpan.x) + vAt.x * 0.5, at = mix(-0.35, 1.35, uGlint);
        outgoingLight += (outgoingLight * 1.1 + 0.05) * vec3(1.0, 0.86, 0.58) * exp(-pow((down - at) / 0.11, 2.0)) * uLit * step(uGlint, 0.999);
        float grey = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722)); outgoingLight = mix(outgoingLight, mix(vec3(grey), outgoingLight, 0.62) * 0.33, uDim); }
      #include <opaque_fragment>`);
    if (normal) sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_maps>", normal);
  };
  mat.customProgramCacheKey = () => `attire-${key}`;
  return mat;
}

const texture = url => { const t = new THREE.TextureLoader().load(url); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
// Woven cloth: a photographed weave (its slope in red and green, its tone in blue) laid out in metres, over a slub of
// thicker threads, uneven in its dye, and softly lit along its edges as fibres are.
export function woven(part, { creases, crease = 0.5, across = 2.2, weave, color, repeat, relief, tone, sheen = 0.5, shade = 0.3, pile = 0.35, key, fine = 0 }) {
  const c = new THREE.Color(color);
  const mat = new THREE.MeshPhysicalMaterial({ color: c, normalMap: weave, normalScale: new THREE.Vector2(relief, relief), roughness: 0.95, specularIntensity: 0.45, side: THREE.DoubleSide, sheen, sheenRoughness: 0.8, sheenColor: c.clone().lerp(new THREE.Color(0xffffff), pile) });
  mat.userData.uniforms = { uCreases: { value: creases } };
  return finish(mat, part, {
    key: `woven-${key}`, shade, rim: 0.06, head: "uniform sampler2D uCreases;",
    color: `
      // creases pressed into it by wearing, large and small
      vec2 lie = vCloth * ${across.toFixed(2)}; vec3 big = texture2D(uCreases, lie * 0.43 + 0.31).xyz, small = texture2D(uCreases, vec2(lie.y, -lie.x) * 1.37).xyz;
      vec2 bent = ((big.xy - 0.5) * 1.15 + (small.xy - 0.5) * 0.55) * ${(crease / relief).toFixed(3)};
      diffuseColor.rgb *= 1.0 + (big.z - 0.35) * ${(crease * 0.10).toFixed(3)};
      vec2 threads = vCloth * ${repeat.toFixed(2)};
      float near = 1.0 - smoothstep(0.25, 0.9, length(fwidth(vCloth)) * 260.0);
      float cloth = (texture2D(normalMap, threads).b * 2.0 - 1.0) * ${tone.toFixed(2)};
      float slub = noise2(vCloth * vec2(14.0, 420.0)) * 0.5 + noise2(vCloth * vec2(420.0, 14.0)) * 0.5 - 0.5;
      float worn = noise2(vCloth * 4.0) * 0.6 + noise2(vCloth * 11.0) * 0.4;
      diffuseColor.rgb *= (1.0 + cloth * 0.5) * (1.0 + slub * 0.22 * near) * (0.93 + 0.14 * worn);
      ${fine ? `{ // a small chequer woven into the coat of fine linen (Exodus 28:4, 39)
        vec2 q = vCloth * 62.0; q = mat2(0.7071, 0.7071, -0.7071, 0.7071) * q; vec2 g = abs(fract(q) - 0.5); float line = smoothstep(0.40, 0.47, max(g.x, g.y)), dot_ = smoothstep(0.13, 0.07, length(fract(q) - 0.5));
        // not where the cut of the shoulder has drawn the weave out of shape
        float drawn = length(vec4(dFdx(vCloth), dFdy(vCloth))) / max(1e-6, length(vec2(length(dFdx(vAt)), length(dFdy(vAt))))), clear = (1.0 - smoothstep(0.3, 1.0, length(fwidth(q)))) * smoothstep(0.55, 0.85, drawn) * smoothstep(1.7, 1.3, drawn); vec2 cell = floor(q); float turnd = mod(cell.x + cell.y, 2.0) * 2.0 - 1.0; diffuseColor.rgb *= 1.0 - (line * 0.09 - dot_ * 0.04 - turnd * 0.02) * clear; }` : ""}`,
    normal: THREE.ShaderChunk.normal_fragment_maps.replaceAll("texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0", "vec3(texture2D(normalMap, threads).xy * 2.0 - 1.0 + bent, 1.0)")
  });
}

// ---------- figured weaving ----------
// "Of gold, of blue, and of purple, and of scarlet, and fine twined linen, with cunning work" (Exodus 28:6; the gold
// beaten thin and cut into threads, 39:3). Drawn once, thread by thread.
const WOOL = { blue: [34, 58, 132], purple: [86, 36, 104], scarlet: [150, 30, 40], linen: [226, 216, 192], gold: [206, 156, 58] };
const made = new Map();
function weaveTexture(id, W, H, pick) {
  if (made.has(id)) return made.get(id);
  // pick(x, y) -> [thread, raised?]; each thread is four points wide and rounded, over and under in turn
  const color = new Uint8ClampedArray(W * H * 4), height = new Uint8ClampedArray(W * H * 4), metal = new Uint8ClampedArray(W * H * 4);
  const rnd = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, tx = x >> 2, ty = y >> 2, [name, raised] = pick(x, y), c = WOOL[name], over = (tx + ty) % 2;
    const u = ((x & 3) - 1.5) / 2, v = ((y & 3) - 1.5) / 2, round = 1 - (over ? v * v : u * u) * 0.9, vary = 0.88 + 0.24 * rnd(tx * (over ? 0.02 : 1), ty * (over ? 1 : 0.02)) + 0.08 * (rnd(tx, ty) - 0.5);
    const l = (0.66 + 0.40 * round) * vary * (over ? 1.04 : 0.94); color[i] = c[0] * l; color[i + 1] = c[1] * l; color[i + 2] = c[2] * l; color[i + 3] = 255;
    height[i] = height[i + 1] = height[i + 2] = 70 + round * 70 + (raised ? 70 : 0); height[i + 3] = 255;
    const g = name === "gold"; metal[i] = 0; metal[i + 1] = g ? 92 : 232; metal[i + 2] = g ? 235 : 0; metal[i + 3] = 255;
  }
  const tex = (data, srgb) => {
    const k = document.createElement("canvas"); k.width = W; k.height = H; k.getContext("2d").putImageData(new ImageData(data, W, H), 0, 0);
    const t = new THREE.CanvasTexture(k); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const out = { map: tex(color, true), bump: tex(height), metal: tex(metal) };
  made.set(id, out);
  return out;
}
const frac = x => x - Math.floor(x);
// the stuff of the ephod and the breastplate: broad stripes, each with a lozenge and a bud up its length
const STRIPES = [["linen", 12], ["gold", 12], ["blue", 100], ["gold", 12], ["linen", 8], ["gold", 12], ["purple", 100], ["gold", 12], ["linen", 8], ["gold", 12], ["scarlet", 100], ["gold", 12], ["linen", 12], ["gold", 12], ["purple", 28], ["gold", 8], ["blue", 28], ["gold", 24]];
const stuff = () => {
  const at = []; STRIPES.forEach(([c, w], k) => { for (let i = 0; i < w; i++) at.push([c, w, i, k]); });
  return weaveTexture("stuff", 512, 512, (x, y) => {
    const [c, w, i, k] = at[Math.min(at.length - 1, x)];
    if (w === 100) {
      const u = (i - 50) / 50, v = frac(y / 102.4) * 2 - 1, d = Math.abs(u) * 1.12 + Math.abs(v), q = Math.hypot(u * 1.05, v * 1.0);
      if (d > 0.80 && d < 0.93) return ["gold", true];
      if (q < 0.15) return ["gold", true];
      if (q < 0.42 && Math.abs(Math.abs(Math.atan2(v, u * 1.05)) % (Math.PI / 2) - Math.PI / 4) < 0.34 && q > 0.2) return ["linen", true];
      if (d > 1.22 && Math.hypot(Math.abs(u) - 0.86, Math.abs(v) - 0.86) < 0.18) return [k % 4 === 2 ? "scarlet" : "linen", true];
    } else if (w === 28 && frac(y / 32 + (i - 14) / 64 * (i < 14 ? 1 : -1)) < 0.32) return ["linen", true];
    else if (c === "gold" && w === 24 && frac(y / 16) < 0.4 && i > 6 && i < 18) return ["scarlet", false];
    return [c, c === "gold"];
  });
};
// for a girdle, the figures run along its length: `gold` or plain needlework in coloured wool on linen
const girdle = gold => weaveTexture(`girdle-${gold}`, 512, 256, (x, y) => {
  const v = Math.abs(y - 127.5) / 128, line = gold ? "gold" : "linen", u = frac(x / 128) * 2 - 1, n = Math.floor(x / 128) % 3, field = ["blue", "purple", "scarlet"][n];
  if (v > 0.93) return [line, true];
  if (v > 0.84) return ["scarlet", false];
  if (v > 0.78) return [line, true];
  if (v > 0.66) return [frac(x / 32) < 0.5 ? "blue" : line, false];
  if (v > 0.60) return [line, true];
  const w = v / 0.60, d = Math.abs(u) + w;
  if (Math.abs(u) > 0.955) return [line, true];
  if (d > 0.74 && d < 0.88) return [line, true];
  if (Math.hypot(u, w) < 0.17) return [line, true];
  if (d < 0.5 && d > 0.36) return [gold ? "scarlet" : "linen", true];
  return d < 0.74 ? [["purple", "scarlet", "blue"][n], false] : [field, false];
});
export function figured(part, kind, { repeat, gold = true, shade = 0.3 }) {
  const t = kind === "stuff" ? stuff() : girdle(gold), fit = x => { const c = x.clone(); c.repeat.set(repeat[0] * 8, repeat[1] * 8); c.needsUpdate = true; return c; };
  return finish(new THREE.MeshPhysicalMaterial({ map: fit(t.map), bumpMap: fit(t.bump), bumpScale: 1.1, roughnessMap: fit(t.metal), metalnessMap: fit(t.metal), metalness: 1, roughness: 1, sheen: 0.22, sheenRoughness: 0.5, sheenColor: 0xffe9cf, side: THREE.DoubleSide, envMapIntensity: 1.15 }), part, { key: "figured", shade, rim: 0.12,
    // woven by hand: its lines waver, and one length of dyed yarn is never quite the colour of the next
    vertex: { body: "{ vec2 waver = vec2(sin(uv.y * 310.0 + sin(uv.x * 130.0)) + 0.6 * sin(uv.y * 790.0), sin(uv.x * 270.0 + 1.0) + 0.6 * sin(uv.x * 640.0)) * 0.0022; vMapUv += waver; vBumpMapUv += waver; vRoughnessMapUv += waver; vMetalnessMapUv += waver; }" },
    color: "{ float batch = noise2(vec2(vCloth.x * 9.0, vCloth.y * 46.0)) * 0.6 + noise2(vCloth * vec2(160.0, 11.0)) * 0.4; diffuseColor.rgb *= 0.80 + 0.36 * batch; }" });
}

// ---------- gold, stones, wool ----------
// gold worked by hand: faintly uneven under the hammer, rubbed bright where it stands out, browner where it lies deep
const BEATEN = "diffuseColor.rgb *= mix(vec3(0.80, 0.60, 0.42), vec3(1.0), smoothstep(0.05, 0.6, settled));";
const DINTED = `{ vec3 p = vAt * 260.0; float e = 0.35, n0 = noise2(p.xy + p.z * 0.7);
  vec2 d = vec2(noise2(p.xy + vec2(e, 0.0) + p.z * 0.7), noise2(p.xy + vec2(0.0, e) + p.z * 0.7)) - n0;
  normal = normalize(normal - vec3(d, 0.0) * 0.32 * (1.0 - smoothstep(0.3, 1.2, length(fwidth(p))))); }`;
export const gold = (part, { color = 0xf3c46a, rough = 0.24 } = {}) => finish(new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: rough, envMapIntensity: 1.35, side: THREE.DoubleSide }), part, { key: "gold", shade: 0.72, rim: 0.1, color: BEATEN, normal: DINTED });
// sardius, topaz, carbuncle; emerald, sapphire, diamond; ligure, agate, amethyst; beryl, onyx, jasper (Exodus 28:17-20); then the two onyx of the shoulders
const STONES = [0x9c1c14, 0xd08a14, 0x8c0a1e, 0x06703a, 0x16329a, 0xdfe8ee, 0xc8501a, 0x8d6248, 0x5f2494, 0x5fae9a, 0x121316, 0x4c7030, 0x0d0f12, 0x0d0f12];
const DYES = [0x22408f, 0x5b2a70, 0x9c2430];
function paint(geometry, colors, key) {
  if (geometry.userData.painted === key) return;
  const uv = geometry.attributes.uv, c = new Float32Array(uv.count * 3), k = new THREE.Color();
  for (let i = 0; i < uv.count; i++) k.setHex(colors[Math.min(colors.length - 1, Math.floor(uv.getX(i) * 8 * colors.length))]).toArray(c, i * 3);
  geometry.setAttribute("color", new THREE.BufferAttribute(c, 3)); geometry.userData.painted = key;
}
export function stones(part, geometry) {
  paint(geometry, STONES, "stones");
  return finish(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03, ior: 1.75, envMapIntensity: 1.5 }), part, {
    key: "stones", shade: 0.6,
    // light that has gone in and come back: brighter in the heart of a stone, with veins and clouds in it
    color: `{ float body = pow(clamp(abs(dot(normalize(vNormal), normalize(vViewPosition))), 0.0, 1.0), 1.6), cloud = noise2(vAt.xy * 190.0 + vAt.z * 90.0) * 0.6 + noise2(vAt.xy * 460.0) * 0.4;
      diffuseColor.rgb *= (0.34 + 0.72 * body) * (0.62 + 0.55 * cloud); }`
  });
}
export function dyed(part, geometry) {
  paint(geometry, DYES, "dyes");
  return finish(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.9, sheen: 0.18, sheenRoughness: 0.6, sheenColor: 0xffe8d8, side: THREE.DoubleSide }), part, { key: "dyed", shade: 0.45, color: "{ float yarn = sin((vAt.y * 2.2 + atan(vAt.x, vAt.z) * 0.6) * 1500.0) * 0.5 + 0.5; diffuseColor.rgb *= 0.86 + 0.2 * yarn * (1.0 - smoothstep(0.2, 0.9, length(fwidth(vAt)) * 1500.0)); }" });
}
// the plate of pure gold, graven "like the engravings of a signet, HOLINESS TO THE LORD" (28:36)
export function plate(part) {
  const W = 1024, H = 312, draw = (bg, ink) => {
    const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    if (ink.dints) for (let i = 0; i < 900; i++) { const x = Math.random() * W, y = Math.random() * H, q = 14 + Math.random() * 22, k = g.createRadialGradient(x, y, 0, x, y, q); k.addColorStop(0, "rgba(120,120,120,0.22)"); k.addColorStop(1, "rgba(170,170,170,0)"); g.fillStyle = k; g.fillRect(x - q, y - q, q * 2, q * 2); }
    g.strokeStyle = ink.line; g.lineWidth = 7; g.strokeRect(20, 20, W - 40, H - 40); g.lineWidth = 3; g.strokeRect(34, 34, W - 68, H - 68);
    g.font = "bold 176px 'Times New Roman', 'Arial Hebrew', serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.direction = "rtl"; g.filter = ink.soft ? "blur(1.5px)" : "none"; g.fillStyle = ink.letters; g.fillText("\u05e7\u05d3\u05e9 \u05dc\u05d9\u05d4\u05d5\u05d4", W / 2, H / 2 + 12); return c;
  };
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.repeat.set(8, 8); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return finish(new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex(draw("#f2c468", { line: "#8f6020", letters: "#4a2a08" }), true), bumpMap: tex(draw("#c0c0c0", { line: "#404040", letters: "#101010", dints: true, soft: true })), bumpScale: 2.2, metalness: 1, roughness: 0.25, envMapIntensity: 1.3 }), part, { key: "plate", shade: 0.6, rim: 0.1 });
}

// ---------- the man ----------
export function skin(part, map, { tint, hair, beard = 1 }) {
  const mat = new THREE.MeshPhysicalMaterial({ map, color: tint, roughness: 0.56, specularIntensity: 0.55, sheen: 0.25, sheenRoughness: 0.5, sheenColor: 0xff9a70 });
  mat.map.repeat.set(8, 8); mat.map.wrapS = mat.map.wrapT = THREE.RepeatWrapping;
  mat.userData.uniforms = { uHair: { value: new THREE.Color(hair) } };
  return finish(mat, part, {
    key: "skin", shade: 0.42, vertex: { head: "attribute vec4 grow; varying vec3 vGrow;", body: "vGrow = grow.rgb;" }, head: `varying vec3 vGrow; uniform vec3 uHair;
      float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float stub(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y), mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z); }`,
    // where hair grows the skin itself is dark, in close stubble at the edges; elsewhere it is lightly mottled
    color: `{ float fine = 1.0 - smoothstep(0.25, 0.8, length(fwidth(vAt)) * 700.0), pore = stub(vAt * 1500.0);
      diffuseColor.rgb *= 1.0 + (stub(vAt * 55.0) - 0.5) * 0.10 + (pore - 0.5) * 0.16 * fine;
      float g = max(vGrow.r * ${beard.toFixed(1)}, vGrow.g); if (g > 0.004) { float s = mix(0.5, stub(vAt * vec3(900.0, 420.0, 900.0)), fine);
        diffuseColor.rgb = mix(diffuseColor.rgb, uHair * (0.5 + 0.3 * s), smoothstep(0.0, 1.0, g * 1.5 - (1.0 - g) * s * 0.7) * 0.94); } }`
  });
}
// hair of single strands: each a thin ribbon lit as part of the rounded whole, paler to the tip, some of them grey
export function strands(part, color, { under = 9, grey = 0 }) {
  return finish(new THREE.MeshStandardMaterial({ color, roughness: 0.5, side: THREE.DoubleSide }), part, {
    key: `strands-${under}-${grey}`, shade: 1, shaded: true,
    color: `if (vAt.y > ${under.toFixed(3)}) discard;
      { float tone = vShade.r * 2.0; diffuseColor.rgb = mix(diffuseColor.rgb * tone, vec3(0.34, 0.32, 0.30) * (0.5 + 0.5 * tone), ${grey.toFixed(2)} * smoothstep(0.50, 0.85, noise2(vec2(vAt.x * 380.0 + vAt.z * 260.0, vAt.y * 9.0)))); settled = 1.0; }`,
    normal: "normal = normalize(vNormal);"
  });
}
export const plain = (part, base) => finish(base, part, { key: `plain-${base.name}`, shade: 1, shaded: false });
export { texture };

// the shadow of a garment grows with it
// The outline of the garment being read about, for the glow around it: white where it can be seen, black where
// something lies in front of it; green says how much of the glow to keep off whatever lies over it.
export function outlineOf(part) {
  return new THREE.ShaderMaterial({
    uniforms: { ...motion, ...part }, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 shade; varying float vHidden; varying vec3 vAt; ${MOVE}
      void main() { vAt = position * 2.0; vHidden = shade.b; gl_Position = projectionMatrix * modelViewMatrix * vec4(position + stir(vAt) * 0.5, 1.0); }`,
    fragmentShader: `varying float vHidden; varying vec3 vAt; uniform float uShow, uLit, uHide, uFront; uniform vec2 uSpan; ${NOISE} ${LAID}
      void main() { if (uHide > 0.5 && vHidden > 0.5) discard; if (uShow < 0.999 && bare(vAt, uSpan, uShow)) discard; gl_FragColor = vec4(uLit, uFront, 0.0, 1.0); }`
  });
}
export function shadowOf(part) {
  const mat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, motion, part);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vAt; ${MOVE}`).replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt = position * 2.0; transformed += stir(vAt) * 0.5;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vAt; uniform float uShow; uniform vec2 uSpan; ${NOISE} ${LAID}`).replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif (uShow < 0.999 && bare(vAt, uSpan, uShow)) discard;");
  };
  mat.customProgramCacheKey = () => "attire-shadow";
  return mat;
}
