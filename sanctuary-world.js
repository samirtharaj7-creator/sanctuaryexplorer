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
        w = max(w, 1.05 * camp * (block > 51.6 ? 1.0 : smoothstep(0.55, 0.95, 0.5 - 0.5 * cos(6.28318 * block / 8.6 + wob.y * 1.6))));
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
  Promise.all([bakedTexture(renderer, "sand-color.webp", true), bakedTexture(renderer, "sand-normal.webp", false), ranges, bakedTexture(renderer, "footprint.webp", false)]).then(([map, normalMap, rock, print]) => {
    for (const [m, [rx, ry], k] of materials.map(m => [m, repeatOf(m), m.normalScale ? m.normalScale.x : 0.4])) {
      const cm = map.clone(), nm = normalMap.clone();
      for (const t of [cm, nm]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.needsUpdate = true; }
      m.map = cm; m.normalMap = nm; m.normalScale = new THREE.Vector2(k * 1.6, k * 1.6);
      m.onBeforeCompile = sh => {
        sh.uniforms.ways = { value: wornGround(renderer) };
        sh.uniforms.printTex = { value: print };
        if (rock) { sh.uniforms.rockColor = { value: rock.color }; sh.uniforms.rockSlope = { value: rock.slope }; }
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vGround; varying float vTall;")
          .replace("#include <project_vertex>", "#include <project_vertex>\nvec4 onEarth = modelMatrix * vec4(transformed, 1.0); vGround = onEarth.xz; vTall = onEarth.y;");
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", `#include <common>
            ${rock ? "uniform sampler2D rockColor; uniform sampler2D rockSlope; float bareRock = 0.0;" : ""}
            varying vec2 vGround; varying float vTall; uniform sampler2D ways; float trod = 0.0; vec2 dent = vec2(0.0);
            vec2 patchA, patchB, sandX, sandY; float patchMix;
            float sandHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
            float sandNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
              return mix(mix(sandHash(i), sandHash(i + vec2(1, 0)), f.x), mix(sandHash(i + vec2(0, 1)), sandHash(i + vec2(1, 1)), f.x), f.y); }
            // a footprint here and there, left or right: a sandal's print baked in Blender (bake_print.py), its slope
            // turned back to the ground's way (xy) and how deep and shaded it is pressed (z)
            uniform sampler2D printTex;
            vec3 footprint(vec2 p, vec2 px, vec2 py) {
              vec2 cell = floor(p / 0.95), f = p - (cell + 0.5) * 0.95; float pick = sandHash(cell + 3.7);
              f -= (vec2(sandHash(cell), sandHash(cell + 9.1)) - 0.5) * 0.35;
              float turn = pick * 40.0; mat2 m = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)); f = m * f;
              float side = sandHash(cell + 5.3) < 0.5 ? -1.0 : 1.0; f.x *= side;
              vec2 uv = f / vec2(0.32, 0.52) + 0.5; // the sole drawn slim, worn here a foot's width
              if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec3(0.0);
              // the picture's own size on screen is handed in: worked out inside a branch it comes out wrong, and the whole box shows
              vec3 t = textureGrad(printTex, uv, m * px / vec2(0.32, 0.52), m * py / vec2(0.32, 0.52)).rgb;
              vec2 rim = smoothstep(0.0, 0.16, 0.5 - abs(uv - 0.5)); float in_ = rim.x * rim.y;
              vec2 slope = (t.rg * 2.0 - 1.0) * vec2(1.0, 1.6); slope.x *= side;
              return vec3(slope * m, max(0.0, t.b - 0.1) * 2.2) * in_;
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
            // gravel washed down from different hills lies in patches: rose granite, buff limestone, grey
            float wash = broad * 0.35 + near_ * 0.35 + gritty * 0.3, bare_ = 1.0 - worn.r, open_ = smoothstep(0.0, 6.0, max(abs(vGround.x) - 50.0, abs(vGround.y) - 25.0));
            sandTone.rgb *= mix(vec3(1.0), vec3(1.05, 0.95, 0.90), smoothstep(0.46, 0.72, wash) * bare_ * open_);
            sandTone.rgb *= mix(vec3(1.0), vec3(0.88, 0.90, 0.94), (1.0 - smoothstep(0.30, 0.50, wash)) * bare_ * open_);
            float away = length(vViewPosition); vec2 groundX = dFdx(vGround), groundY = dFdy(vGround);
            trod = worn.r;
            // feet grind the crust to fine pale dust and press it smooth
            float plainness = dot(sandTone.rgb, vec3(0.33));
            sandTone.rgb = mix(sandTone.rgb * mix(0.8, 1.0, trod), vec3(1.0, 0.85, 0.66) * (0.28 + 0.78 * plainness) * 1.2, trod * 0.72);
            if (away < 70.0) {
              float close = (1.0 - smoothstep(30.0, 70.0, away)) * smoothstep(0.1, 0.45, trod + 0.25 * near_);
              vec3 fa = footprint(vGround, groundX, groundY), fb = footprint(vGround * 1.07 + 17.3, groundX * 1.07, groundY * 1.07);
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
            // beds of rose granite, buff sandstone and dark dykes, lying a little aslant and broken by the gullies
            float bed = vTall * 0.0105 + dot(vGround, vec2(0.00052, -0.00034)) + (sandNoise(vGround * 0.0031) - 0.5) * 1.9 + (g1 - 0.5) * 0.35;
            float lay = sandNoise(vec2(bed * 1.7, 3.0)), fine = sandNoise(vec2(bed * 7.0, 11.0));
            vec3 bedTone = mix(vec3(0.82, 0.60, 0.50), vec3(1.42, 0.96, 0.74), smoothstep(0.28, 0.52, lay));
            bedTone = mix(bedTone, vec3(1.56, 1.22, 0.88), smoothstep(0.60, 0.80, lay));
            granite.rgb *= bedTone * (0.86 + 0.28 * fine);
            // the ranges' own shadow, lit only by the sky
            diffuseColor.rgb = mix(diffuseColor.rgb, granite.rgb * mix(vec3(0.34, 0.37, 0.45), vec3(1.0), texture2D(rockSlope, vRange).b), bareRock);` : ""}`)
          .replace("#include <normal_fragment_maps>", `
            vec3 sandN = mix(textureGrad(normalMap, patchA, sandX, sandY).xyz, textureGrad(normalMap, patchB, sandX, sandY).xyz, patchMix) * 2.0 - 1.0;
            sandN.xy *= normalScale * (1.0 - 0.55 * trod);
            normal = normalize(tbn * sandN);
            normal = normalize(normal + (viewMatrix * vec4(dent.x, 0.0, dent.y, 0.0)).xyz * 0.55);
            ${rock ? `vec2 lean = texture2D(rockSlope, vRange).xy * 2.0 - 1.0;
            vec3 rockN = vec3(lean.x, sqrt(max(0.0, 1.0 - dot(lean, lean))), lean.y);
            // the worn slopes lean on the shape of the hill itself: taken whole, near cliffs look like crumpled paper
            normal = normalize(mix(normal, normalize((viewMatrix * vec4(rockN, 0.0)).xyz), bareRock * 0.5));` : ""}`);
        // dry desert air: the ranges stand clearer through the haze than the plain between
        if (rock) sh.fragmentShader = sh.fragmentShader.replace("#include <fog_fragment>", THREE.ShaderChunk.fog_fragment.replace("gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );", "gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor * mix(1.0, 0.62, bareRock));"));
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
// The pins ask every few frames whether a wall or covering hides them, and taps ask what they touched: both ask
// a coarse copy of the piece (the same shape in a few dozen triangles), not its thousands of folds
function coarseHits(piece, g) {
  const proxy = new THREE.Mesh(g, piece.material), found = [];
  piece.raycast = (rc, hits) => { proxy.matrixWorld = piece.matrixWorld; found.length = 0; THREE.Mesh.prototype.raycast.call(proxy, rc, found); for (const h of found) { h.object = piece; hits.push(h); } };
}
function drape(kind, s = 1, off = 0, HEM = 0.8, front = 0.62, flare = 0, coarse = false) {
  // coarse: the same shape in a few dozen triangles, for the scene's every-frame tests of what hides what
  // off lifts a layer clear of the one beneath it; HEM is how far down the walls it reaches
  const R = 0.9 + off, ZW = 5.9 + off, YT = 10.35 + off, BACK = -30.8 - off;
  const X0 = kind === "side" ? BACK - R : kind === "back" ? -ZW : BACK, X1 = kind === "back" ? ZW : front, nx = coarse ? (kind === "back" ? 6 : 12) : kind === "back" ? 40 : 96;
  const pulls = []; for (let x = -29; x <= -1; x += 4) pulls.push(x);
  const pull = x => Math.max(...pulls.map(p => Math.exp(-(((x - p) / 0.9) ** 2))));
  // the cross-section, by arclength t along the cloth, as [z, y] for the south side (mirrored for north)
  const sag = z => 0.3 * (1 - (z / (ZW - R)) ** 2);
  const pts = [];
  if (kind === "roof") {
    const nr = coarse ? 4 : 20; for (let i = 0; i <= nr; i++) { const z = -(ZW - R) + (2 * (ZW - R)) * i / nr; pts.push([z, YT - sag(z), 0]); }
  } else {
    const nw = coarse ? 3 : 18, ne = coarse ? 2 : 7;
    for (let i = 0; i <= nw; i++) { const y = HEM + (YT - R - HEM) * i / nw; pts.push([ZW, y, 1]); }
    for (let i = 1; i <= ne; i++) { const a = (Math.PI / 2) * i / ne; pts.push([ZW - R + R * Math.cos(a), YT - R + R * Math.sin(a), 2]); }
  }
  const pos = [], uv = [], uv1 = [], idx = [];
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
        // each covering is pegged out a little further than the one beneath, so at the front all four show edge on edge
        z += flare * (YT - R - y) / (YT - R - HEM);
      } else if (part === 0) {
        // the roof settles a little between the frames under it
        y -= 0.05 * Math.abs(Math.sin((x + 30.8) * Math.PI / 4.5));
      }
      if (kind === "back") pos.push(BACK - (z - (ZW - R)), y, x);
      else pos.push(x, y, (kind === "roof" ? 1 : s) * z);
      uv.push((x - X0) / 9, arcs[j] / 9);
      uv1.push(i / nx, arcs[j] / arc); // the whole piece as one picture, for the coverings baked in Blender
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
  g.setAttribute("uv1", new THREE.Float32BufferAttribute(uv1, 2));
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
          float band = exp(-pow(dot(d, normalize(vec3(0.62, 0.35, -0.7))) * 4.2, 2.0)) * (0.45 + 0.8 * fbm(vec2(dot(d, vec3(0.75, 0.0, 0.664)), d.y) * 5.0 + 3.0)), glow = 0.0;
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
// sparing: built for a weaker phone, with a plainer ground and lighter shapes for the pillars' fittings
export function buildWorld({ renderer, scene, layers, register, sparing = false }) {
  const tex = makeTextures(renderer);
  const nrm = makeNormals(renderer);
  const bump = (t, x, y, k) => ({ normalMap: rep(t, x, y), normalScale: new THREE.Vector2(k, k) });
  const env = new THREE.Group();
  scene.add(env);
  const occluders = [];
  const cutaway = [];
  const updaters = [];
  const flags = []; // the standards and ensigns of the camp, for the scene to tell which was tapped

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
  // then, once it loads, light and reflections from a real desert sky (make_sky_env.py: Poly Haven "goegap", CC0,
  // the sun disc taken out because the sun light below carries it). Stored at half strength, turned so its sun
  // lines up with SUN_DIR.
  bakedTexture(renderer, "sky-env.webp", false).then(t => {
    t.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = pmrem.fromEquirectangular(t).texture;
    scene.userData.envGain = 2 * 1.6; // the photo's own exposure is dim beside the sun light; matched by eye
    scene.environmentRotation.y = (38.9 * Math.PI / 180) - Math.atan2(SUN_DIR.z, SUN_DIR.x);
    t.dispose();
  }).catch(err => console.warn("desert sky not loaded", err));
  const hemi = new THREE.HemisphereLight(0xe4ecf6, 0xb08a60, 0.8);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe0b4, 2.7), sunDir = SUN_DIR.clone(); // where the sun stands now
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
    // outdoors the gilding is hand-beaten and dusty: a softer, warmer sheen, not bright stripes like a lamp
    gold: new THREE.MeshStandardMaterial({ color: 0xe0ac52, ...bump(nrm.hammered, 1, 1, 0.22), metalness: 1, roughness: 0.4, envMap: shine, envMapIntensity: 0.42 }),
    goldIn: new THREE.MeshStandardMaterial({ color: 0xffc55e, ...bump(nrm.hammered, 1, 1, 0.2), metalness: 1, roughness: 0.28, envMap: shine, envMapIntensity: 0.5 }),
    silver: new THREE.MeshStandardMaterial({ color: 0xe9e4da, ...bump(nrm.hammered, 1, 1, 0.3), metalness: 0.8, roughness: 0.42, envMapIntensity: 1.3 }),
    bronze: new THREE.MeshStandardMaterial({ map: tex.bronze, color: 0xffffff, ...bump(nrm.hammered, 2, 2, 0.45), metalness: 0.85, roughness: 0.5 }),
    wood: new THREE.MeshStandardMaterial({ map: tex.wood, ...bump(nrm.grain, 1, 1, 0.5), roughness: 0.8 }),
    skin: new THREE.MeshStandardMaterial({ map: rep(tex.skin, 4, 2), ...bump(nrm.hide, 8, 4, 0.7), roughness: 0.95, side: THREE.DoubleSide }),
    ram: new THREE.MeshStandardMaterial({ color: 0x7a2a20, roughness: 0.85, side: THREE.DoubleSide }),
    bread: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), // unleavened fine flour, baked pale (Leviticus 24:5)
    rope: new THREE.LineBasicMaterial({ color: 0x5b4a38, transparent: true, opacity: 0.7 })
  };

  // the altar fire as the thin cloth needs it: where it burns, and how strong its light is (its colour times its strength)
  const blaze = { at: { value: new THREE.Vector3(25, 5.4, 0) }, light: { value: new THREE.Color(0, 0, 0) } };
  // thin cloth glows with the light behind it, whichever way its folds turn
  function lightThrough(m, amount) {
    m.onBeforeCompile = sh => {
      if (sparing) sh.uniforms.through = { value: amount };
      sh.uniforms.blazeAt = blaze.at; sh.uniforms.blazeLight = blaze.light;
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 blazeAt, blazeLight;" + (sparing ? " uniform float through;" : "")).replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
        { vec3 to = (viewMatrix * vec4(blazeAt, 1.0)).xyz + vViewPosition; float far = length(to); // the fire beyond the cloth, by night
          reflectedLight.directDiffuse += blazeLight * diffuseColor.rgb * RECIPROCAL_PI * 0.5 * max(0.0, -dot(normal, to / far)) * pow(far, -1.3); }
        #if NUM_DIR_LIGHTS > 0
          { float facing = abs(dot(normal, directionalLights[0].direction));
            reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * RECIPROCAL_PI * ${sparing ? "through" : amount.toFixed(2)} * (0.35 + 0.65 * facing); }
        #endif`);
    };
    m.customProgramCacheKey = () => sparing ? "through" : `through-${amount}`;
  }

  // Each bay of the court's linen hangs by its hooks from the rail (Exodus 27:10-11), so its top edge dips a little
  // between them and the pull of the corners creases it; and no two lengths of cloth were bleached quite alike.
  function hungLinen(m) {
    const before = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = (sh, rr) => {
      before.call(m, sh, rr);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vHung; varying vec3 vAcross; varying vec2 vBay;")
        .replace("#include <project_vertex>", `transformed.y -= 0.11 * abs(sin(3.14159 * transformed.x)) * smoothstep(1.7, 2.4, position.y);
          vHung = position; vBay = vec2(0.0); vAcross = vec3(1.0, 0.0, 0.0);
          #ifdef USE_INSTANCING
            vec4 bayAt = modelMatrix * instanceMatrix[3]; vBay = vec2(fract(sin(dot(floor(bayAt.xz + 0.5), vec2(12.9898, 78.233))) * 4375.85), fract(sin(dot(floor(bayAt.xz + 0.5), vec2(39.346, 11.135))) * 2375.1));
            vAcross = normalize((viewMatrix * modelMatrix * instanceMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz);
          #endif
          #include <project_vertex>`);
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
          varying vec3 vHung; varying vec3 vAcross; varying vec2 vBay;
          float pull(vec2 p, float seed) { float d = length(p), a = atan(p.x, -p.y); return sin(a * 11.0 + seed * 6.0 + d * 0.7) * smoothstep(0.5, 1.5, d) * exp(-d * 0.5); }`)
        .replace("#include <map_fragment>", `#include <map_fragment>
          float crease = pull(vHung.xy - vec2(-2.5, 2.35), vBay.x) - pull(vHung.xy - vec2(2.5, 2.35), vBay.y);
          diffuseColor.rgb *= mix(vec3(0.90, 0.875, 0.83), vec3(1.05, 1.045, 1.03), vBay.x) * (1.0 + 0.06 * crease);
          diffuseColor.rgb *= mix(vec3(0.80, 0.72, 0.60), vec3(1.0), smoothstep(-2.5, -1.2 - 0.7 * vBay.y, vHung.y + 0.16 * sin(vHung.x * 2.3 + vBay.x * 9.0)));`)
        .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = normalize(normal + vAcross * crease * 0.3);");
    };
    m.customProgramCacheKey = () => `${key}-hung`;
  }

  // The breeze in the hangings. Each cloth is held along its rail and at the posts, so it bellies between them and moves most
  // toward the hem; gusts travel over the court from the north-west, one bay after another. The shadow moves with the cloth.
  // span: cubits from one held line to the next; top, tall: where the rail is and how far it hangs (in the cloth's own measure);
  // belly, ripple: how far it leans and how much it quivers, in cubits.
  const breeze = { value: 0 };
  updaters.push((dt, t) => { breeze.value = t; });
  function blown(target, { span, shift = 0, top, tall, belly, ripple }) {
    // a weaker phone makes one program for all the cloths, and is handed these measures as numbers
    const hang = { value: new THREE.Vector4(top, tall, shift, span) }, sway = { value: new THREE.Vector2(belly, ripple) };
    const f = n => n.toFixed(3), as = (name, n) => sparing ? name : f(n);
    const head = `
      uniform float breeze;${sparing ? " uniform vec4 hang; uniform vec2 sway;" : ""}
      float blow(vec3 p, mat4 place) {
        vec2 g = (place * vec4(p, 1.0)).xz; float at = dot(g, vec2(0.9, 0.42)), t = breeze;
        float down = clamp((${as("hang.x", top)} - p.y) / ${as("hang.y", tall)}, 0.0, 1.0), hold = sin(3.14159 * (p.x + ${as("hang.z", shift)}) / ${as("hang.w", span)});
        float gust = max(0.08, 0.5 + 0.38 * sin(t * 0.62 - at * 0.075) + 0.24 * sin(t * 1.13 - at * 0.16 + 1.7));
        float quiver = 0.62 * sin(at * 1.15 - t * 2.5 + p.y * 0.55) + 0.38 * sin(at * 2.4 - t * 4.3 - p.y * 0.9);
        return hold * hold * down * (1.35 - 0.35 * down) * gust * (${as("sway.x", belly)} + ${as("sway.y", ripple)} * quiver * (0.4 + 0.6 * down)) * dot(normalize(place[2].xyz), vec3(0.8, 0.0, 0.6));
      }`;
    const place = `
      #ifdef USE_INSTANCING
        mat4 hung = modelMatrix * instanceMatrix;
      #else
        mat4 hung = modelMatrix;
      #endif
      float lean = blow(position, hung);`;
    const move = (m, shaded) => {
      const before = m.onBeforeCompile, key = m.customProgramCacheKey();
      m.onBeforeCompile = (sh, rr) => {
        before.call(m, sh, rr); sh.uniforms.breeze = breeze;
        if (sparing) { sh.uniforms.hang = hang; sh.uniforms.sway = sway; }
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>" + head);
        if (shaded) sh.vertexShader = sh.vertexShader.replace("#include <beginnormal_vertex>", `${place}
          vec3 objectNormal = normalize(normal - normal.z * vec3((blow(position + vec3(0.1, 0.0, 0.0), hung) - lean) * 10.0, (blow(position + vec3(0.0, 0.1, 0.0), hung) - lean) * 10.0, 0.0));`)
          .replace("#include <begin_vertex>", "vec3 transformed = position; transformed.z += lean;");
        else sh.vertexShader = sh.vertexShader.replace("#include <begin_vertex>", `${place} vec3 transformed = position; transformed.z += lean;`);
      };
      m.customProgramCacheKey = () => sparing ? `${key}-blown` : `${key}-blown-${[span, shift, top, tall, belly, ripple].join()}`; m.needsUpdate = true;
      return m;
    };
    move(target.material, true);
    return { depth: move(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), false), distance: move(new THREE.MeshDistanceMaterial(), false) };
  }
  const castBlown = (m, s) => { m.customDepthMaterial = s.depth; m.customDistanceMaterial = s.distance; };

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

  // Cords drawn tight from the pillars to bronze pins in the ground (Exodus 27:19; 35:18): laid rope as thick as a
  // thumb, a loop of it round the pillar and round the pin, which is driven in leaning away from the pull.
  // `lines`: [from, to] pairs of points, `to` on the ground.
  let ropeMat = null;
  function cordsAndPins(lines, parent) {
    if (!ropeMat) {
      const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d");
      g.fillStyle = "#a98d66"; g.fillRect(0, 0, 64, 64);
      for (let i = -1; i < 3; i++) for (const [off, tone, wide] of [[0, "#86704f", 6], [12, "#b59a73", 8]]) { g.strokeStyle = tone; g.lineWidth = wide; g.beginPath(); g.moveTo(-8, i * 32 + off + 40); g.lineTo(72, i * 32 + off - 8); g.stroke(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 44); t.anisotropy = 4;
      ropeMat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 });
    }
    const n = lines.length, up = V(0, 1, 0), m = new THREE.Matrix4(), q = new THREE.Quaternion(), way = V();
    const cord = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.042, 0.042, 1, 6, 1, true), ropeMat, n);
    const pinGeo = new THREE.LatheGeometry([[0, -0.5], [0.05, -0.1], [0.06, 0.36], [0.11, 0.38], [0.11, 0.45], [0, 0.47]].map(([a, b]) => new THREE.Vector2(a, b)), 8);
    const pin = new THREE.InstancedMesh(pinGeo, M.bronze, n);
    const loop = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.2, 5, 12).rotateX(Math.PI / 2), ropeMat, n * 2);
    lines.forEach(([a, b], i) => {
      way.copy(a).sub(b); const long = way.length(); way.normalize();
      cord.setMatrixAt(i, m.compose(V().addVectors(a, b).multiplyScalar(0.5), q.setFromUnitVectors(up, way), V(1, long, 1)));
      const lean = V(-way.x, 1.9, -way.z).normalize(); q.setFromUnitVectors(up, lean);
      pin.setMatrixAt(i, m.compose(V(b.x, b.y, b.z), q, V(1, 1, 1)));
      loop.setMatrixAt(i * 2, m.compose(V(b.x, b.y + 0.12, b.z), q, V(0.09, 0.22, 0.09)));
      loop.setMatrixAt(i * 2 + 1, m.compose(V(a.x, a.y, a.z), q.identity(), V(0.24, 0.24, 0.24)));
    });
    for (const im of [cord, pin, loop]) { im.receiveShadow = true; im.raycast = () => {}; }
    cord.castShadow = pin.castShadow = true;
    const group = new THREE.Group(); group.add(cord, pin, loop); parent.add(group);
    if (sparing) for (const im of [pin, loop]) crowd(im, undefined, { margin: 1, smallest: 0.0028 });
    return group;
  }

  // Many copies of one thing (tents, trees, stones). Only those the camera can see are handed to the graphics
  // chip, and the further ones in a lighter shape, so a phone has the power to draw what is in view at full
  // sharpness. `lods` lists the shapes from near to far: [used from this distance, geometry].
  // On the low graphics setting the lighter shapes are taken sooner and small far things are left out.
  const crowds = [], thrift = { near: 1, small: 1 };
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
      // the sun's shadows reach only so far: those beyond are not sent to its picture at all (they lie last in the list)
      const all = { count: 0 }, before = im.onBeforeShadow, after = im.onAfterShadow;
      im.onBeforeShadow = function (...a) { all.count = this.count; if (a[3] === sun.shadow.camera) this.count = Math.min(this.count, this.userData.shaded ?? this.count); before.apply(this, a); };
      im.onAfterShadow = function (...a) { this.count = all.count; after.apply(this, a); };
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      if (im.instanceColor) im.instanceColor.setUsage(THREE.DynamicDrawUsage);
      return im;
    });
    crowds.push({ n, pick: new Int8Array(n), balls, margin, smallest, meshes, from: lods.map(l => l[0]), mats: source.instanceMatrix.array.slice(), cols: source.instanceColor?.array.slice() });
    return meshes;
  }
  // A lighter shape of a finely modelled thing, for when it stands further off: the points of each small cell (its size
  // along x, y and z) meet at one place, while each side of a fold or an edge keeps its own light and picture.
  function thinned(g, cx, cy = cx, cz = cx) {
    const P = g.attributes.position, N = g.attributes.normal, cells = new Map(), corners = new Map(), to = new Uint32Array(P.count), from = [], place = [];
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), cell = `${Math.round(x / cx)},${Math.round(y / cy)},${Math.round(z / cz)}`;
      let c = cells.get(cell); if (!c) cells.set(cell, c = { x: 0, y: 0, z: 0, n: 0 });
      c.x += x; c.y += y; c.z += z; c.n++;
      const uv = g.attributes.uv, corner = `${cell},${Math.round(N.getX(i))},${Math.round(N.getY(i))},${Math.round(N.getZ(i))},${uv ? `${Math.round(uv.getX(i) * 6)},${Math.round(uv.getY(i) * 6)}` : ""}`;
      if (!corners.has(corner)) { corners.set(corner, from.length); from.push(i); place.push(c); }
      to[i] = corners.get(corner);
    }
    const out = new THREE.BufferGeometry(), index = [];
    for (const [name, a] of Object.entries(g.attributes)) {
      const v = new Float32Array(from.length * a.itemSize);
      from.forEach((i, k) => { for (let e = 0; e < a.itemSize; e++) v[k * a.itemSize + e] = name === "position" ? place[k]["xyz"[e]] / place[k].n : a.getComponent(i, e); });
      out.setAttribute(name, new THREE.BufferAttribute(v, a.itemSize));
    }
    for (let t = 0; t < g.index.count; t += 3) {
      const [a, b, c] = [0, 1, 2].map(e => to[g.index.getX(t + e)]);
      if (place[a] !== place[b] && place[b] !== place[c] && place[a] !== place[c]) index.push(a, b, c);
    }
    out.setIndex(index); out.computeBoundingSphere();
    return out;
  }
  // The same for a hanging woven as a net of `wide` by `tall` squares: every second or fourth thread is left out.
  function thinnedCloth(g, wide, tall, sx, sy) {
    const uv = g.attributes.uv, at = new Map(), index = [];
    if (uv.count !== (wide + 1) * (tall + 1)) return g;
    for (let i = 0; i < uv.count; i++) at.set(Math.round(uv.getX(i) * wide) + Math.round(uv.getY(i) * tall) * 1000, i);
    if (at.size !== uv.count) return g;
    const rise = g.attributes.position.getY(at.get(1000 * tall)) > g.attributes.position.getY(at.get(0));
    for (let y = 0; y < tall; y += sy) for (let x = 0; x < wide; x += sx) {
      const X = Math.min(wide, x + sx), Y = Math.min(tall, y + sy), [a, b, c, d] = [[x, y], [X, y], [X, Y], [x, Y]].map(([u, v]) => at.get(u + v * 1000));
      index.push(...(rise ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
    }
    const out = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(g.attributes)) out.setAttribute(name, a);
    out.setIndex(index); out.computeBoundingSphere();
    return out;
  }
  const seen = { sun: new THREE.Vector3(), lit: new THREE.Vector3(1e9, 0, 0), half: 0, toSun: new THREE.Vector3(), at: new THREE.Vector3(1e9, 0, 0), eye: new THREE.Vector3(), turn: new THREE.Quaternion(), lens: new THREE.Matrix4(), frustum: new THREE.Frustum(), m: new THREE.Matrix4() };
  function thinCrowds(camera) {
    camera.updateMatrixWorld();
    const at = seen.eye.setFromMatrixPosition(camera.matrixWorld), turn = camera.quaternion;
    if (crowds.length === seen.count && at.distanceToSquared(seen.at) < 0.5 && Math.abs(turn.dot(seen.turn)) > 0.99996 && camera.projectionMatrix.equals(seen.lens)
      && sun.target.position.distanceToSquared(seen.lit) < 9 && sun.shadow.camera.right === seen.half && sunDir.distanceToSquared(seen.sun) < 0.0004) return;
    seen.sun.copy(sunDir);
    const lit = seen.lit.copy(sun.target.position), half = seen.half = sun.shadow.camera.right;
    const toSun = seen.toSun.copy(sun.position).sub(sun.target.position).normalize();
    seen.count = crowds.length;
    seen.at.copy(at); seen.turn.copy(turn); seen.lens.copy(camera.projectionMatrix);
    // a little wider than the real view, so nothing is missing at the edge before the next check
    const planes = seen.frustum.setFromProjectionMatrix(seen.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).planes;
    for (const c of crowds) {
      const counts = c.meshes.map(() => 0), b = c.balls, pick = c.pick, casts = c.meshes[0].castShadow;
      for (let i = 0; i < c.n; i++) {
        const x = b[i * 4], y = b[i * 4 + 1], z = b[i * 4 + 2], rad = b[i * 4 + 3];
        const d = Math.hypot(x - at.x, y - at.y, z - at.z);
        pick[i] = 0;
        if (rad < d * c.smallest * thrift.small) continue; // smaller than a dot
        const reach = -(rad + c.margin + d * 0.04);
        let out = false;
        for (let p = 0; p < 4 && !out; p++) { const q = planes[p]; out = q.normal.x * x + q.normal.y * y + q.normal.z * z + q.constant < reach; }
        if (out) continue;
        let k = c.from.length - 1;
        while (k && d * thrift.near < c.from[k]) k--;
        pick[i] = k + 1;
        if (!casts) continue;
        // how far it stands from the middle line of the sunlight that the shadow picture takes in
        const lx = x - lit.x, ly = y - lit.y, lz = z - lit.z, along = lx * toSun.x + ly * toSun.y + lz * toSun.z;
        if (Math.sqrt(Math.max(0, lx * lx + ly * ly + lz * lz - along * along)) < half * 1.56 + rad + 6) pick[i] = -k - 1;
      }
      for (const near of casts ? [true, false] : [false]) {
       for (let i = 0; i < c.n; i++) {
        if (!pick[i] || pick[i] < 0 !== near) continue;
        const k = Math.abs(pick[i]) - 1, im = c.meshes[k], to = counts[k]++;
        for (let e = 0; e < 16; e++) im.instanceMatrix.array[to * 16 + e] = c.mats[i * 16 + e];
        if (c.cols) for (let e = 0; e < 3; e++) im.instanceColor.array[to * 3 + e] = c.cols[i * 3 + e];
       }
       if (near) c.meshes.forEach((im, k) => { im.userData.shaded = counts[k]; });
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
    const size = RANGE, seg = sparing ? 288 : 384;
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
    // rock fallen from the cliffs, lying in heaps where the hills come down to the plain
    ranges.then(rock => {
      if (!rock) return;
      const n = 900, mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), sets = [0, 1, 2].map(k => new THREE.InstancedMesh(makeRock(k + 20, 1), mat, n / 3));
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); let i = 0;
      for (let tries = 0; i < n && tries < 60000; tries++) {
        const a = R() * 6.283, r = 1050 + R() * 1150, x = Math.cos(a) * r, z = Math.sin(a) * r, y = heightAt(x, z) ; const hill = rangeHeights(x, z);
        if (hill < 2 || hill > 70 || R() > 1.1 - hill / 80) continue;
        const s = 3 + Math.pow(R(), 3) * 17;
        sets[i % 3].setMatrixAt(Math.floor(i / 3), m.compose(V(x, y + s * 0.15, z), q.setFromEuler(new THREE.Euler(R() - 0.5, R() * 6, R() - 0.5)), V(s * (1 + R() * 0.6), s * (0.7 + R() * 0.5), s)));
        sets[i % 3].setColorAt(Math.floor(i / 3), c.setHSL(0.045 + R() * 0.03, 0.3 + R() * 0.15, 0.42 + R() * 0.25)); i++;
      }
      for (const im of sets) { im.count = Math.floor(i / 3); im.raycast = () => {}; env.add(im); crowd(im, undefined, { margin: 20 }); }
    });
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
  // the posts as Blender baked one (bake_post.py): acacia squared with an adze and rounded, its grain long and
  // wavy, a few drying checks, bleached by sun and dusty at the foot
  const postMat = new THREE.MeshStandardMaterial({ map: tex.wood, ...bump(nrm.grain, 1, 1, 0.5), roughness: 0.8 });
  Promise.all(["color", "normal", "orm"].map((k, i) => bakedTexture(renderer, `post-${k}.webp`, i === 0))).then(([map, normalMap, orm]) => {
    Object.assign(postMat, { map, normalMap, roughnessMap: orm, aoMap: orm, roughness: 1 }); postMat.normalScale.set(0.45, 0.45); postMat.needsUpdate = true;
  }).catch(err => console.warn("baked posts not loaded", err));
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
    // each socket cast in bronze: a squat block whose top slopes in to the post
    const socket = new THREE.LatheGeometry([[0, 0], [0.49, 0], [0.5, 0.04], [0.5, 0.27], [0.36, 0.45], [0, 0.45]].map(([a, b]) => new THREE.Vector2(a, b)), 4, Math.PI / 4).toNonIndexed();
    socket.computeVertexNormals();
    const postI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.22, 5, 16), postMat, n);
    const baseI = new THREE.InstancedMesh(socket, M.bronze, n);
    const capI = new THREE.InstancedMesh(new THREE.LatheGeometry([[0.205, -0.62], [0.25, -0.6], [0.25, -0.5], [0.205, -0.48], [0.205, -0.2], [0.27, -0.17], [0.28, -0.1], [0.225, -0.05], [0.25, 0.02], [0.33, 0.1], [0.335, 0.17], [0.27, 0.22], [0.2, 0.3], [0.1, 0.36], [0, 0.375]].map(([x, y]) => new THREE.Vector2(x, y)), 14), M.silver, n);
    const m4 = new THREE.Matrix4();
    const ropePts = [];
    posts.forEach(([x, z], i) => {
      postI.setMatrixAt(i, m4.makeTranslation(x, 2.6, z));
      baseI.setMatrixAt(i, m4.makeTranslation(x, -0.03, z));
      capI.setMatrixAt(i, m4.makeTranslation(x, 5.2, z));
      const ox = Math.abs(x) === 50 ? Math.sign(x) * 3.2 : 0, oz = Math.abs(z) === 25 ? Math.sign(z) * 3.2 : 0;
      ropePts.push([V(x, 4.45, z), V(x + ox, 0.12, z + oz)]);
    });
    for (const im of [postI, baseI, capI]) { im.castShadow = true; im.receiveShadow = true; court.add(im); register("posts", im); }
    if (sparing) { crowd(capI, [[0, capI.geometry], [40, thinned(capI.geometry, 0.17)]], { margin: 2 }); crowd(baseI, undefined, { margin: 2 }); }
    cordsAndPins(ropePts, court);

    const hangings = [];
    const hang = (w, x, z, ry) => { const m = mesh(fabric(w, 4.8, 0.07, 2.2), M.linen(w / 2.5, 1, true), x, 2.6, z, court, "posts"); m.rotation.y = ry; coarseHits(m, fabric(w, 4.8, 0, 2.2, 2)); occluders.push(m); hangings.push([m, w]); return m; };
    hang(100, 0, -25, 0); hang(100, 0, 25, Math.PI); hang(50, -50, 0, Math.PI / 2);
    hang(15, 50, -17.5, -Math.PI / 2); hang(15, 50, 17.5, -Math.PI / 2);
    // the baked bay (Blender: folds gathered under the hooks, a dusty foot) repeats once between each pair of pillars
    loadBaked(renderer, "hanging").then(({ geometry, material }) => {
      const linen = new THREE.MeshPhysicalMaterial({ map: material.map, normalMap: material.normalMap, aoMap: material.aoMap, roughnessMap: material.roughnessMap, normalScale: new THREE.Vector2(0.8, 0.8), aoMapIntensity: 0.55, roughness: 1, sheen: 0.35, sheenRoughness: 0.8, sheenColor: 0xfff3e0, side: THREE.DoubleSide });
      lightThrough(linen, 0.5); hungLinen(linen);
      const stir = blown({ material: linen }, { span: 5, shift: 2.5, top: 2.4, tall: 4.8, belly: 1.05, ripple: 0.46 });
      const half = thinnedCloth(geometry, 110, 10, 2, 1), quarter = thinnedCloth(geometry, 110, 10, 5, 2);
      for (const [m, w] of hangings) {
        const n = Math.round(w / 5), bays = new THREE.InstancedMesh(geometry, linen, n), at = new THREE.Matrix4();
        for (let i = 0; i < n; i++) bays.setMatrixAt(i, at.makeRotationY(hash(i * 3.7 + m.position.z, w) < 0.5 ? Math.PI : 0).setPosition((i - (n - 1) / 2) * 5, 0, 0)); // some hung the other way about, so no pattern shows along the row
        bays.castShadow = m.castShadow; bays.receiveShadow = true; castBlown(bays, stir);
        m.add(bays);
        m.material = hidden;
        for (const im of crowd(bays, [[0, geometry], [26, half], [62, quarter]], { margin: 8 })) castBlown(im, stir);
      }
    }).catch(err => console.warn("baked hanging not loaded", err));
    // the silver hooks the linen hangs by (Exodus 27:10-11), five to a bay, each looped over the rail
    {
      const at = new THREE.Matrix4(), spots = [];
      for (const [m, w] of hangings) { m.updateMatrix(); for (let b = 0; b < Math.round(w / 5); b++) for (let k = -2; k <= 2; k++) spots.push(m.matrix.clone().multiply(at.makeRotationY(Math.PI / 2 + 0.18 * Math.sin(b * 5 + k * 3)).setPosition((b - (w / 5 - 1) / 2) * 5 + k, 2.4, 0))); }
      const hooks = new THREE.InstancedMesh(new THREE.TorusGeometry(0.085, 0.016, 4, 10).scale(1, 1.25, 1), M.silver, spots.length);
      spots.forEach((p, i) => hooks.setMatrixAt(i, p)); hooks.raycast = () => {}; court.add(hooks); crowd(hooks, undefined, { margin: 1, smallest: 0.0028 }); // too fine to see from further
    }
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
    const doorCloth = cloth.clone();
    lightThrough(cloth, 0); // the gate glows from outside when the altar burns by night
    const gateStir = blown({ material: cloth }, { span: 20 / 3, top: 2.4, tall: 4.8, belly: 0.85, ripple: 0.42 });
    for (const m of gate.halves) { dressWith(m, g, cloth); castBlown(m.children[0], gateStir); }
    // the tent's door is the same needlework (Exodus 26:36): the bay narrowed to five cubits and raised to the full height
    const dg = geometry.clone().scale(0.5, 9.5 / 4.8, 1).translate(2.5, 0, 0);
    // sheltered by the tent and hung close behind its pillars, it only breathes, and inward
    const doorStir = blown({ material: doorCloth }, { span: 10, top: 4.75, tall: 9.5, belly: -0.34, ripple: 0.16 });
    for (const m of door.halves) { dressWith(m, dg, doorCloth); castBlown(m.children[0], doorStir); }
  }).catch(err => console.warn("baked screen not loaded", err));
  {
    // the four pillars of the gate, spanning its twenty cubits (Exodus 27:16)
    for (const z of [-10, -10 / 3, 10 / 3, 10]) register("gate", mesh(new THREE.CylinderGeometry(0.24, 0.26, 5.2, 16), postMat, 50.15, 2.6, z, court));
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
  let seamsMap = null; // drawn once: drawing it again would shift every random placement after it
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
    const logMat = new THREE.MeshStandardMaterial({ color: 0x17110d, roughness: 0.95, emissive: 0xff4a10, emissiveMap: (seamsMap = emberSeams()), emissiveIntensity: 0.9 });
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
  // by night the fire lights the court, and whoever stands near throws a long shadow that wavers with it
  altarLight.castShadow = true; altarLight.shadow.mapSize.set(512, 512); altarLight.shadow.radius = 2.5; altarLight.shadow.bias = -0.003; altarLight.shadow.normalBias = 0.06;
  altarLight.shadow.camera.near = 0.6; altarLight.shadow.autoUpdate = false; altarLight.shadow.needsUpdate = true;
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
            vec3 light = c * vec3(2.5, 2.6, 2.1) + vec3(0.4, 0.3, 0.12) * pow(c.r, 2.5);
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

  // ---------- what water and polished gold truly reflect ----------
  const pool = { map: { value: null }, day: { value: 1 }, ready: { value: 0 }, night: { value: null }, hasNight: { value: 0 }, water: null };
  // ---------- laver ----------
  {
    const laver = new THREE.Group(); laver.position.set(12, 0, 0); laver.scale.y = 0.8; furniture.add(laver); peel.courtFurniture.push(laver); // its rim at a man's waist, where hands reach the water
    const pts = [[1.15, 0], [1.1, 0.12], [0.45, 0.45], [0.3, 0.9], [0.28, 1.7], [0.45, 1.95], [1.25, 2.3], [1.7, 2.75], [1.78, 3.0], [1.66, 3.0], [1.55, 2.78]].map(([r, y]) => new THREE.Vector2(r, y));
    const mat = M.bronze.clone(); mat.side = THREE.DoubleSide; bronzeMats.push(mat);
    mesh(new THREE.LatheGeometry(pts, 48), mat, 0, 0, 0, laver, "laver");
    // clear water over dark bronze: the sky in it, broken by slow ripples, and the bowl's floor showing through in the middle
    // still water over dark bronze: it mirrors the sky, the hills and the tent as they truly stand round it (a picture taken once
    // from the water itself), more at a low angle and less from above, where the bowl's floor shows through
    const waterMat = new THREE.ShaderMaterial({ uniforms: { tRoom: pool.map, tNight: pool.night, uNight: pool.hasNight, uTime: fireTime, uDay: pool.day, uReady: pool.ready, uSun: { value: sunDir } },
      vertexShader: `varying vec3 vW; varying vec2 vPool; void main() { vPool = position.xy; vec4 p = modelMatrix * vec4(position, 1.0); vW = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
      fragmentShader: `uniform samplerCube tRoom, tNight; uniform float uTime, uDay, uReady, uNight; uniform vec3 uSun; varying vec3 vW; varying vec2 vPool;
        void main() {
          // seen low across the bowl the smallest ripple would tear the picture into patches, so it lies smoother there
          float calm = smoothstep(0.05, 0.75, normalize(cameraPosition - vW).y);
          vec2 rip = vec2(0.0);
          for (int i = 0; i < 5; i++) { float a = float(i) * 1.9 + 0.4, f = 3.0 + 3.1 * float(i); vec2 d = vec2(cos(a), sin(a)); rip += d * cos(dot(vPool, d) * f + uTime * (0.9 + 0.35 * float(i))) * 0.0075 * calm; }
          float ring = length(vPool - vec2(0.2, 0.7)); rip += normalize(vPool - vec2(0.2, 0.7) + 1e-4) * cos(ring * 17.0 - uTime * 3.0) * 0.011 * calm * exp(-ring * 1.6);
          vec3 n = normalize(vec3(rip.x, 1.0, -rip.y)), v = normalize(cameraPosition - vW);
          float c = max(dot(n, v), 0.0), fres = 0.04 + 0.96 * pow(1.0 - c, 3.6);
          vec3 r = reflect(-v, n); r.y = abs(r.y) + 0.01;
          // the picture was taken from one point: aim the ray at where it would strike things some 14 cubits off
          vec3 o = vec3(vPool.x, 0.0, -vPool.y); float b = dot(o, r); r = o + r * (-b + sqrt(b * b - dot(o, o) + 196.0));
          vec3 byDay = uReady > 0.5 ? textureCube(tRoom, r, 2.0).rgb : mix(vec3(0.62, 0.68, 0.72), vec3(0.3, 0.47, 0.7), r.y);
          vec3 byNight = uNight > 0.5 ? textureCube(tNight, r, 1.5).rgb : byDay * 0.05;
          vec3 sky = mix(byNight, byDay, clamp((uDay - 0.18) / 0.82, 0.0, 1.0));
          float far = length(vPool) / 1.62;
          vec2 q = vPool * 2.6 + rip * 24.0; float caustic = pow(0.5 + 0.5 * sin(q.x * 2.3 + sin(q.y * 2.9 + uTime * 0.8) * 1.5 + uTime * 0.5) * sin(q.y * 2.1 + sin(q.x * 2.4 - uTime * 0.6) * 1.4), 4.0);
          vec3 bed = mix(vec3(0.10, 0.095, 0.07), vec3(0.34, 0.24, 0.13), smoothstep(0.3, 1.0, far)) * (0.8 + 0.9 * caustic) * mix(0.06, 1.0, uDay);
          vec3 col = mix(bed, sky, clamp(fres * 1.15, 0.0, 0.94));
          col += vec3(9.0, 7.6, 5.4) * uDay * pow(max(dot(normalize(reflect(-v, n)), uSun), 0.0), 900.0);
          col *= 1.0 - 0.45 * smoothstep(0.93, 1.0, far);
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    const water = mesh(new THREE.CircleGeometry(1.62, 48), waterMat, 0, 2.86, 0, laver, "laver", false);
    water.rotation.x = -Math.PI / 2; pool.water = water;
  }

  // ---------- the tent ----------
  const coverings = layers.get("coverings");
  const veils = layers.get("veils");
  const structure = new THREE.Group(); env.add(structure); const roomWalls = [];
  {
    const wallMat = r => new THREE.MeshStandardMaterial({ map: rep(tex.goldBoard, r, 1), ...bump(nrm.board, r, 1, 1), metalness: 1, roughness: 0.4, envMap: shine, envMapIntensity: 0.5 });
    const north = mesh(new THREE.BoxGeometry(30.7, 9.5, 0.7), wallMat(20), -15.35, 5.25, -5.35, structure, "coverings");
    const south = mesh(new THREE.BoxGeometry(30.7, 9.5, 0.7), wallMat(20), -15.35, 5.25, 5.35, structure, "coverings");
    const west = mesh(new THREE.BoxGeometry(0.7, 9.5, 11.4), wallMat(7.5), -30.35, 5.25, 0, structure, "coverings");
    occluders.push(north, south, west); roomWalls.push(north, south, west);
    cutaway.push(south);
    // the boards as Blender baked one (bake_boards.py): beaten gold with hammer marks, the lapped edges of the sheets
    // with their nails, the wood's grain faint beneath, and the dark joint where each board meets the next
    Promise.all(["color", "normal", "orm"].map((k, i) => bakedTexture(renderer, `goldboard-${k}.webp`, i === 0))).then(([map, normalMap, orm]) => {
      for (const [wall, r] of [[north, 20], [south, 20], [west, 7.5]]) {
        const tiled = t => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(r, 1); c.needsUpdate = true; return c; };
        const m = wall.material;
        m.map = tiled(map); m.normalMap = tiled(normalMap); m.normalScale.set(0.5, 0.5); m.roughnessMap = tiled(orm); m.roughness = 1;
        m.aoMap = tiled(orm); m.aoMap.channel = 0; m.bumpMap = null;
        // beaten gold spreads a lamp's light; polished smoother than this it throws back one white glare
        m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = max(roughnessFactor, 0.5);"); };
        m.customProgramCacheKey = () => "gold-wall"; m.needsUpdate = true;
      }
    }).catch(err => console.warn("baked boards not loaded", err));
    mesh(new THREE.BoxGeometry(30.7, 0.5, 0.8), M.silver, -15.35, 0.25, -5.35, structure);
    cutaway.push(mesh(new THREE.BoxGeometry(30.7, 0.5, 0.8), M.silver, -15.35, 0.25, 5.35, structure));
    mesh(new THREE.BoxGeometry(0.8, 0.5, 11.4), M.silver, -30.35, 0.25, 0, structure);
    const floor = mesh(new THREE.PlaneGeometry(30, 10), new THREE.MeshStandardMaterial({ map: rep(tex.sand, 3, 1), color: 0xc9b089, roughness: 1 }), -15, 0.05, 0, structure, null, false);
    floor.rotation.x = -Math.PI / 2;
    scannedSand(renderer, [floor.material], () => [10, 3.3]);
    // the shade the walls and the furniture cast on the earth, baked in Blender (bake_floor.py): the lamps inside
    // cast no shadows of their own, so it is laid over the floor and multiplied in
    bakedTexture(renderer, "floor-orm.webp", false).then(t => {
      const shadeMat = new THREE.MeshBasicMaterial({ map: t, blending: THREE.MultiplyBlending, transparent: true, premultipliedAlpha: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, toneMapped: false });
      shadeMat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", "float occ = texture2D(map, vMapUv).r; occ = clamp((occ - 0.12) / 0.7, 0.0, 1.0); diffuseColor.rgb = vec3(0.25 + 0.75 * occ);"); };
      const shade = new THREE.Mesh(new THREE.PlaneGeometry(30, 10), shadeMat);
      shade.position.z = 0.012; shade.renderOrder = 1; floor.add(shade);
    }).catch(err => console.warn("floor shade not loaded", err));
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
      { name: "linen", off: 0.0, hem: 1.0, front: 0.5, flare: 0.15 },
      { name: "goat", off: 0.12, hem: 0.12, front: 0.64, flare: 0.6 },
      { name: "ram", off: 0.24, hem: 0.1, front: 0.78, flare: 1.05 },
      { name: "tachash", off: 0.36, hem: 0.08, front: 0.92, flare: 1.5 }
    ];
    const layerMat = {
      linen: new THREE.MeshStandardMaterial({ map: rep(tex.curtain, 9 / 4, 1), roughness: 0.9, side: THREE.DoubleSide }), // a curtain every four cubits
      goat: new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 1, side: THREE.DoubleSide }),
      ram: new THREE.MeshStandardMaterial({ color: 0x7a2418, roughness: 0.85, side: THREE.DoubleSide }),
      tachash: new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 0.9, side: THREE.DoubleSide })
    };
    const sides = { linen: [], goat: [], ram: [], tachash: [] }, roofs = { linen: [], goat: [], ram: [], tachash: [] }, backs = { linen: [], goat: [], ram: [], tachash: [] };
    for (const [i, L] of LAYERS.entries()) {
      const m = layerMat[L.name];
      const top = mesh(drape("roof", 1, L.off, L.hem, L.front, L.flare), m, 0, 0, 0, coverings, "coverings");
      coarseHits(top, drape("roof", 1, L.off, L.hem, L.front, L.flare, true));
      occluders.push(top); cutaway.push(top); peel[L.name].push(top); roofs[L.name].push(top);
      for (const s of [-1, 1]) {
        const side = mesh(drape("side", s, L.off, L.hem, L.front, L.flare), m, 0, 0, 0, coverings, "coverings");
        coarseHits(side, drape("side", s, L.off, L.hem, L.front, L.flare, true));
        occluders.push(side); peel[L.name].push(side); sides[L.name].push(side);
        if (s > 0) cutaway.push(side);
      }
      const back = mesh(drape("back", 1, L.off, L.hem, L.front, L.flare), m, 0, 0, 0, coverings, "coverings");
      coarseHits(back, drape("back", 1, L.off, L.hem, L.front, L.flare, true));
      occluders.push(back); peel[L.name].push(back); backs[L.name].push(back);
      // taking it apart lifts each covering clear of the one beneath, so all four can be seen at once
      for (const piece of peel[L.name]) exploded.push([piece, piece.position.y, i + 1]);
      for (const piece of peel[L.name]) if (piece !== top && piece !== ceil) hangsDown.add(piece);
    }
    // the sixth goats' hair curtain, doubled over the forefront of the tent (26:9)
    const valance = mesh(new THREE.PlaneGeometry(12.1, 1.6), layerMat.goat, 0.82, 9.65, 0, coverings, "coverings"); valance.rotation.y = Math.PI / 2;
    cutaway.push(valance); peel.goat.push(valance); exploded.push([valance, valance.position.y, 2]); hangsDown.add(valance);
    // the pins and cords of the tabernacle (Exodus 35:18), from the outer skin out past its flared hem; one set
    // a side, so the cutaway takes the near side's cords away along with the coverings they hold down
    for (const s of [-1, 1]) {
      const pts = [];
      for (let x = -29; x <= -1; x += 4) pts.push([V(x, 2.0, s * 7.6), V(x, 0.12, s * 11)]);
      const cords = cordsAndPins(pts, coverings); peel.boards.push(cords);
      if (s > 0) cutaway.push(cords);
    }

    // goats' hair from the baked tent cloth; the two skins as whole hides sewn edge to edge (make_hides.py)
    const textured = (files, m, rx, ry, normalScale, turn = 0) => Promise.all(files.map((f, i) => bakedTexture(renderer, f, i === 0))).then(([map, normalMap, orm]) => {
      for (const t of [map, normalMap, orm]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.rotation = turn; t.needsUpdate = true; }
      Object.assign(m, { map, normalMap, normalScale: new THREE.Vector2(normalScale, normalScale), aoMap: orm, roughnessMap: orm, roughness: 1 });
      m.color.set(0xffffff); m.needsUpdate = true;
    });
    textured(["goathair-color.webp", "goathair-normal.webp", "goathair-orm.webp"], layerMat.goat, 1.1, 1.1, 0.7, Math.PI / 2).then(() => layerMat.goat.color.setRGB(2.1, 1.9, 1.75)).catch(err => console.warn("goat hair not loaded", err)); // the curtains lie across the tent, so their seams do too
    textured(["ram-color.webp", "ram-normal.webp", "ram-orm.webp"], layerMat.ram, 1.4, 1.4, 0.6).catch(err => console.warn("ram skins not loaded", err));
    textured(["tachash-color.webp", "tachash-normal.webp", "tachash-orm.webp"], layerMat.tachash, 1.4, 1.4, 0.6).catch(err => console.warn("tachash skins not loaded", err));
    // the sides as Blender baked them (bake_coverings.py): the folds that fall from the eaves, the cloth drawn out at
    // each cord, and the shadow in every fold, as one picture over the whole side instead of a repeating tile
    const bakedCover = (name, pieces, tint = null) => Promise.all(["color", "normal", "orm"].map((k, i) => bakedTexture(renderer, `cover-${name}-${k}.webp`, i === 0))).then(([map, normalMap, orm]) => {
      for (const t of [map, normalMap, orm]) t.channel = 1;
      const m = new THREE.MeshStandardMaterial({ map, normalMap, aoMap: orm, aoMapIntensity: 1, roughnessMap: orm, roughness: 1, side: THREE.DoubleSide });
      if (tint) m.color.setRGB(...tint);
      for (const p of pieces) p.material = m;
    }).catch(err => console.warn(`${name} covering not loaded`, err));
    bakedCover("tachash-side", sides.tachash);
    bakedCover("ram-side", sides.ram);
    bakedCover("goat-side", sides.goat, [2.1, 1.9, 1.75]); // the goats' hair is as dark as the tiled one, lifted the same way
    bakedCover("tachash-roof", roofs.tachash);
    bakedCover("tachash-back", backs.tachash);
    bakedCover("ram-back", backs.ram);
    bakedCover("goat-back", backs.goat, [2.1, 1.9, 1.75]);

    // five gilded pillars at the door on brass sockets, standing out at the front with the screen hung
    // behind them; four at the veil on silver, clear of its folds on the side of the Holy Place
    const pil = new THREE.CylinderGeometry(0.2, 0.22, 9.6, 14);
    for (const z of [-4.2, -2.1, 0, 2.1, 4.2]) { mesh(pil, M.gold, 0.66, 5, z, veils, "entranceVeil"); mesh(new THREE.BoxGeometry(0.6, 0.4, 0.6), M.bronze, 0.66, 0.2, z, veils, "entranceVeil"); }
    for (const z of [-3.75, -1.25, 1.25, 3.75]) { mesh(pil, M.goldIn, -19.36, 5, z, veils, "innerVeil"); mesh(new THREE.BoxGeometry(0.6, 0.4, 0.6), M.silver, -19.36, 0.2, z, veils, "innerVeil"); }
  }
  const door = splitCurtain(10, 9.5, M.screen(2), 0.14, 4.95, 0, 0.12, veils, "entranceVeil"); // inside the pillars
  peel.veils.push(veils);
  const veil = splitCurtain(10, 9.6, new THREE.MeshPhysicalMaterial({ map: tex.veil, ...bump(nrm.weave, 24, 48, 0.6), roughness: 0.85, sheen: 0.8, sheenRoughness: 0.6, sheenColor: 0xc9b8ff, side: THREE.DoubleSide }), -19.8, 4.95, 0, 0.1, veils, "innerVeil", gathered(5, 9.6, 9, 0.13).translate(2.5, 0, 0).scale(1.014, 1, 1)); // the halves lie over one another where they meet
  { // the air within is nearly still: the veil barely stirs
    const cloth = veil.halves[0].children[0].material, stir = blown({ material: cloth }, { span: 10, top: 4.8, tall: 9.6, belly: -0.05, ripple: 0.06 });
    for (const m of veil.halves) castBlown(m.children[0], stir);
  }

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
    // one small oil flame: blue where it leaves the wick, a darker heart, then bright gold narrowing to a tip that sways
    const lampFlameGeo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
    const lampFlame = k => new THREE.ShaderMaterial({ uniforms: { uTime: fireTime, uSeed: { value: k * 2.37 + 9 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec3 u = normalize((modelViewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz); vec2 s = vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
        c.xyz += vec3(1.0, 0.0, 0.0) * position.x * s.x + u * position.y * s.y; gl_Position = projectionMatrix * c; }`,
      fragmentShader: `uniform float uTime, uSeed; varying vec2 vUv; void main() { float y = vUv.y, t = uTime + uSeed;
        float sway = (sin(t * 2.1) * 0.5 + sin(t * 5.3 + uSeed) * 0.3 + sin(t * 9.7) * 0.12) * 0.22 * y * y, tall = 0.9 + 0.06 * sin(t * 3.7) + 0.03 * sin(t * 11.0);
        float h = y / tall, x = (vUv.x - 0.5) * 2.0 - sway, w = 0.62 * pow(max(h, 0.0), 0.42) * pow(max(1.0 - h, 0.0), 0.72) * 1.35 + 0.001, r = abs(x) / w;
        float body = (1.0 - smoothstep(0.55, 1.0, r)) * step(h, 1.0) * smoothstep(0.0, 0.05, h);
        vec3 gold = mix(vec3(1.5, 0.58, 0.1), vec3(1.9, 1.12, 0.36), (1.0 - r) * smoothstep(0.12, 0.45, h)); gold = mix(gold, vec3(1.4, 0.42, 0.06), smoothstep(0.7, 1.0, h));
        float heart = (1.0 - smoothstep(0.1, 0.6, r)) * (1.0 - smoothstep(0.1, 0.36, h)); gold = mix(gold, vec3(1.3, 0.55, 0.2), heart * 0.7);
        vec3 c = mix(vec3(0.04, 0.1, 0.42), gold, smoothstep(0.03, 0.22, h)); gl_FragColor = vec4(c, body); }` });
    const halo = new THREE.SpriteMaterial({ map: flameSprite, color: new THREE.Color(0.9, 0.5, 0.2), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.35 });
    for (let i = -3; i <= 3; i++) {
      mesh(cup, G, i * 0.36, 3.33, 0, lampstand, id);
      const f = new THREE.Mesh(lampFlameGeo, lampFlame(i)); f.position.set(i * 0.36, 3.4, 0.04); f.scale.set(0.15, 0.34, 1); lampstand.add(f);
      const h = new THREE.Sprite(halo); h.position.set(i * 0.36, 3.52, 0.04); h.scale.set(0.62, 0.7, 1); lampstand.add(h);
      f.userData.seed = R() * 10; flames.push(f);
    }
  }
  const lampLight = new THREE.PointLight(0xffb066, 11, 24, 1.6); lampLight.position.set(0, 4.1, -2.0); lampstand.add(lampLight);
  // the lamps throw the shadows of what stands in the room; nothing there moves much, so they are redrawn only now and then
  lampLight.castShadow = true; lampLight.shadow.mapSize.set(1024, 1024); lampLight.shadow.radius = 5; lampLight.shadow.bias = -0.004; lampLight.shadow.normalBias = 0.03;
  lampLight.shadow.camera.near = 0.35; lampLight.shadow.camera.far = 24; lampLight.shadow.autoUpdate = false; lampLight.color.set(0xffba76);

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
    const seams = seamsMap || (seamsMap = emberSeams()); // the heat shows in the cracks, not over the whole coal
    [[0x2a2320, 0xff3a0c, 1.0, 34], [0x241a16, 0xff4d12, 3.6, 30], [0x331a10, 0xff6a20, 2.6, 14]].forEach(([color, emissive, emissiveIntensity, n], k) => {
      const set = new THREE.InstancedMesh(lump, new THREE.MeshStandardMaterial({ color, emissive, emissiveMap: k < 2 ? seams : null, emissiveIntensity, roughness: 1 }), n);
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
  const staves = []; let stavesIn = true;
  loadGLB("holy-furniture.glb").then(gltf => {
    const swap = (name, group, turn) => {
      const src = gltf.scene.getObjectByName(name);
      if (!src) return;
      for (const o of [...group.children]) if (o.isMesh && o.material === M.goldIn) o.material = hidden;
      const m = mesh(src.geometry, M.goldIn, 0, 0, 0, group, name === "table" ? "shewbread" : name);
      m.rotation.y = turn;
      // the staves are for the journey: they are drawn out while a priest serves (only the ark's stay in, Exodus 25:15)
      const bars = gltf.scene.getObjectByName(`${name}-staves`);
      if (bars) staves.push(mesh(bars.geometry, M.goldIn, 0, 0, 0, group, name === "table" ? "shewbread" : name));
    };
    swap("lampstand", lampstand, Math.PI); // the lamps give their light toward the table (Exodus 25:37)
    swap("table", table, 0);
    swap("incense", incense, 0);
    for (const b of staves) b.visible = stavesIn;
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
    crowd(tables, [[0, src.geometry], [24, thinned(src.geometry, 0.035)], [60, thinned(src.geometry, 0.09)]], { margin: 3 });
    // bowls and a knife lie ready on those that no story uses
    const bowl = new THREE.LatheGeometry([[0, 0], [0.1, 0], [0.17, 0.04], [0.23, 0.13], [0.245, 0.16], [0.232, 0.155], [0.16, 0.055], [0, 0.025]].map(([a, b]) => new THREE.Vector2(a, b)), 36);
    const metal = M.bronze.clone(); metal.side = THREE.DoubleSide; bronzeMats.push(metal);
    for (const [i, dx, dz, up] of [[0, -0.9, 0.2, 0], [0, -0.88, 0.22, 0.05], [2, 0.5, -0.25, 0], [3, -0.7, 0.1, 0], [3, -0.72, 0.1, 0.05], [3, -0.7, 0.12, 0.1]]) {
      const b = new THREE.Mesh(bowl, metal); b.position.set(along[i] + dx, heightAt(along[i], line) + 0.03 + top + up, line + dz); b.castShadow = b.receiveShadow = true; court.add(b);
    }
  }).catch(err => console.warn("tables not loaded", err));
  const shekinah = new THREE.PointLight(0xfff1d0, 7, 16, 1.4); shekinah.position.set(0, 5.4, 0); ark.add(shekinah);
  // the Shekinah between the cherubim (Exodus 25:22): a bright core, a wide soft halo and a faint column of light
  const glowTex = tex.glow();
  const glory = (color, opacity, sx, sy, y) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity }));
    sp.position.set(0, y, 0); sp.scale.set(sx, sy, 1); sp.userData = { sx, sy, opacity }; ark.add(sp); return sp;
  };
  let gloryDim = 1; // drawn back where a face is seen through it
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
    const mat = new THREE.MeshStandardMaterial({ color: 0x6a5c50, map: rep(tex.goat, 2, 1), ...bump(nrm.hair, 6, 3, 0.9), roughness: 1, side: THREE.DoubleSide });
    // The camp as Numbers 2-3 orders it. The Levites pitch in a ring next to the court: Moses, Aaron
    // and his sons on the east before the entrance, the Gershonites west, the Kohathites south, the
    // Merarites north. Beyond them the twelve tribes camp in four groups of three, each tribe by its
    // own standard and every group facing the tabernacle. East is +x (the gate), south is +z.
    const tents = []; // [x, z, turn, tribe]
    const campNight = { value: 0 }, campTime = { value: 0 };
    updaters.push((dt, t) => { campTime.value = t; campNight.value = smooth(0.35, 0.95, nightSky.now); });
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
            if (Math.hypot(x - 125.5, z - 13) < 6) continue; // the stories of the man of Judah are seen from this pitch
            tents.push([x + (hash(z, x) - 0.5) * 1.8, z + (hash(x, z) - 0.5) * 1.8, turnOf(side) + (h - 0.5) * 0.24, tone]);
          }
        }
      });
    }
    // the Levites' ring and the tribes' arms are separate meshes so a tap on each opens its own study
    const leviteCount = tents.findIndex(t => t[3] >= 4);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
    const tentMeshes = [];
    const sizeOf = (x, z) => [6.3 + Math.pow(hash(x * 0.37, z * 0.91), 1.3) * 3.0, 4.1 + hash(x, z * 3) * 1.15, 5.0 + hash(z * 2, x) * 1.25];
    const faced = (x, z) => hash(x * 11, z * 5) < 0.5; // half the tents are pitched the other way about
    const halves = [];
    for (const [id, list] of [["levites", tents.slice(0, leviteCount)], ["camp", tents.slice(leviteCount)]]) for (const turned of [false, true]) halves.push([id, list.filter(([x, z]) => faced(x, z) === turned), turned]);
    for (const [id, list, turned] of halves) {
      const im = new THREE.InstancedMesh(g, mat, list.length);
      list.forEach(([x, z, turn, tone], i) => {
        const h = hash(x * 0.37, z * 0.91);
        q.setFromAxisAngle(V(0, 1, 0), turn);
        s.set(...sizeOf(x, z));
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
      shapes.turned = turned; tentMeshes.push(shapes);
      for (const shape of shapes) register(id, shape);
    }
    // swap in the tent baked in Blender once it arrives; until then (or if it can't load) the simple one stands
    Promise.all([loadBaked(renderer, "tent"), loadShape("tent-mid"), loadShape("tent-far")]).then(([{ geometry, material }, mid, far]) => {
      // the same tent seen in a mirror
      const mirror = g => { const c = g.clone(), p = c.attributes.position, n = c.attributes.normal, i = c.index.array;
        for (let k = 0; k < p.count; k++) { p.setX(k, -p.getX(k)); n.setX(k, -n.getX(k)); }
        for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; }
        return c; };
      const plain = [geometry, mid, far], other = plain.map(mirror);
      // each leans and sags a little in its own way; some cloth is striped, some plain black or grey goats' hair;
      // and after dark a lamp burns in some of them and shows through the weave
      const pitch = sh => {
        sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>
            varying vec4 vOwn; varying vec3 vTent;
            float own(vec2 p, float k) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + k) * 4375.8545); }`)
          .replace("#include <begin_vertex>", `#include <begin_vertex>
            vec2 spot = floor(instanceMatrix[3].xz * 4.0) * 0.25; vOwn = vec4(own(spot, 1.0), own(spot, 2.7), own(spot, 4.1), own(spot, 6.3)); vTent = position;
            float up = max(transformed.y, 0.0);
            transformed.y *= 1.0 + clamp(transformed.x, -0.5, 0.5) * (vOwn.x - 0.5) * 0.5;
            transformed.y -= up * up * 0.13 * vOwn.y * (0.5 + 0.5 * sin(transformed.x * 11.0 + vOwn.z * 6.28));
            transformed.x += up * up * (vOwn.z - 0.5) * 0.16; transformed.z += up * up * (vOwn.w - 0.5) * 0.14;`);
      };
      const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); depth.onBeforeCompile = pitch;
      material.onBeforeCompile = sh => {
        pitch(sh); sh.uniforms.dark = campNight;
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec4 vOwn; varying vec3 vTent; uniform float dark; vec3 cloth;")
          .replace("#include <map_fragment>", `#include <map_fragment>
            float wool = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)), bare = smoothstep(0.3, 0.75, vOwn.z) * 0.85;
            vec3 hair = mix(vec3(1.05, 0.95, 0.86), vec3(1.5, 1.28, 1.0), step(0.8, vOwn.w)); // black, or faded by the sun
            diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.052), vec3(wool), 0.55) * hair, bare);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.34, 0.25), 0.34 * (1.0 - smoothstep(0.0, 0.32, vTent.y))); // dust thrown up round the foot
            cloth = diffuseColor.rgb;`)
          .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
            totalEmissiveRadiance += dark * step(0.62, vOwn.y) * (cloth + 0.03) * vec3(1.0, 0.42, 0.12) * 1.5 * exp(-2.6 * length((vTent - vec3(0.12, 0.25, 0.0)) * vec3(1.6, 1.3, 1.0)));`);
      };
      for (const shapes of tentMeshes) shapes.forEach((im, k) => { im.geometry = (shapes.turned ? other : plain)[k]; im.material = material; im.customDepthMaterial = depth; });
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
    // the people of the camp, about their day: some go to a neighbour's tent and stand talking at the door,
    // some walk out to the avenue and toward the court and back (women with water jars on their heads),
    // friends walk the streets together, some stand talking in twos and threes, and in many tents a family
    // sits on the rug just inside the open front. One light figure of each kind, standing or seated
    // (crowd_people.py), drawn many times, in more detail the nearer it is; the legs swing in the shader.
    {
      let seed = 7;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const pick = a => a[Math.floor(rnd() * a.length)];
      const dyes = ["#efe6d6", "#e8dcc4", "#d9c7a6", "#c9b08a", "#b89870", "#9c7a58", "#94735a", "#e9d9bd", "#a8806a", "#d0c2a8", "#9a7a5e", "#c2a27c", "#8a7260", "#b9a58e"];
      const people = []; // { who, sit, path?, pos?, yaw, speed, rest, phase, side (lateral offset), dye, stripe, jar }
      const person = (o) => { const who = o.who || (rnd() < 0.5 ? "woman" : "man"); people.push({ sit: false, side: 0, jar: false, phase: rnd() * 100, dye: pick(dyes), stripe: who === "man" && rnd() < 0.45, ...o, who }); return people[people.length - 1]; };
      // a way as a list of points, measured along, with the ground under each
      const way = pts => { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, L, len: L[L.length - 1], hs: pts.map(([x, z]) => heightAt(x, z)) }; };
      // each tribe's tent in its own arm's frame: where it is, which way it opens (toward the tabernacle) and along it
      const homes = tents.map(([x, z, turn], i) => {
        const fx = -Math.sin(turn), fz = -Math.cos(turn), ax = Math.cos(turn), az = -Math.sin(turn);
        const arm = Math.abs(x) * 0.5 > Math.abs(z) ? (x > 0 ? "east" : "west") : (z > 0 ? "south" : "north"), sd = sides[arm];
        return { x, z, fx, fz, ax, az, i, arm, u: x * sd.u[0] + z * sd.u[1], v: x * sd.v[0] + z * sd.v[1], levite: i < leviteCount };
      });
      const off = (h, f, a) => [h.x + h.fx * f + h.ax * a, h.z + h.fz * f + h.az * a];
      const tribe = homes.filter(h => !h.levite);
      const door = h => sizeOf(h.x, h.z)[2] * 0.55 + 0.75; // just outside the cloth
      // No one walks through a tent. The roof's edge hangs lower than a man is tall, so people stand and call at the
      // door and only sit inside; whoever is jostled against a tent, a fire or a woodpile is turned aside round it.
      const CELLS = 12, solid = new Map(), solidAt = (x, z) => Math.floor(x / CELLS) * 4096 + Math.floor(z / CELLS);
      const stand = o => { const r = o.r ?? Math.hypot(o.hw, o.hd), n = r + 1.6; const seenIn = new Set();
        for (const a of [-n, 0, n]) for (const b of [-n, 0, n]) { const k = solidAt(o.x + a, o.z + b); if (seenIn.has(k)) continue; seenIn.add(k); const c = solid.get(k); if (c) c.push(o); else solid.set(k, [o]); } };
      for (const h of homes) { const [w, , d] = sizeOf(h.x, h.z); stand({ x: h.x, z: h.z, fx: h.fx, fz: h.fz, ax: h.ax, az: h.az, hw: w * 0.54, hd: d * 0.55 }); }
      const keepOut = (o, m) => {
        let moved = false;
        for (let pass = 0; pass < 5; pass++) {
          const c = solid.get(solidAt(o.x, o.z)); if (!c) return moved;
          let hit = false;
          for (const e of c) {
            const dx = o.x - e.x, dz = o.z - e.z;
            if (e.r) { const d = Math.hypot(dx, dz), k = e.r + m - d; if (k > 1e-3) { const l = d || 1; o.x += dx / l * k; o.z += dz / l * k; hit = true; } continue; }
            const la = dx * e.ax + dz * e.az, lf = dx * e.fx + dz * e.fz, pa = e.hw + m - Math.abs(la), pf = e.hd + m - Math.abs(lf);
            if (pa <= 1e-3 || pf <= 1e-3) continue;
            hit = true;
            if (pass < 1 && pa < pf * 0.6) { const k = pa * Math.sign(la || 1); o.x += e.ax * k; o.z += e.az * k; } else { const k = pf * Math.sign(lf || 1); o.x += e.fx * k; o.z += e.fz * k; }
          }
          if (!hit) return moved; moved = true;
        }
        return moved;
      };
      // visiting a neighbour in the same row: out of the door, along the gap in front, to the other door
      for (let n = 0; n < 70; n++) {
        const A = pick(tribe), row = tribe.filter(h => h !== A && h.arm === A.arm && Math.abs(h.u - A.u) < 2.5 && Math.abs(h.v - A.v) < 40);
        if (!row.length) continue;
        const B = pick(row);
        person({ path: way([off(A, door(A), 0.6), off(A, 4.3, 0.6), off(B, 4.3, -0.6), off(B, door(B), -0.6)]), speed: 2.1 + rnd() * 0.7, rest: [6 + rnd() * 14, 8 + rnd() * 22] });
      }
      // People walking together do not march in a rank: a friend beside, a little ahead or behind, and a third
      // following the pair; each with a stride of their own.
      const keepCompany = (first, n, o) => {
        for (let k = 1; k <= n; k++) {
          const third = k === 2;
          person({ ...o, phase: first.phase, sideOf: first, gait: rnd() * 100,
            side: third ? (rnd() - 0.5) * 0.7 : (rnd() < 0.5 ? 1 : -1) * (0.75 + rnd() * 0.35),
            ahead: third ? -(1.3 + rnd() * 0.6) : (rnd() - 0.5) * 0.9 });
        }
      };
      // out to the avenue and some way toward the court, and home again; sometimes with company
      for (let n = 0; n < 50; n++) {
        const A = pick(tribe), sd = sides[A.arm], av = Math.sign(A.v) * (5.6 + rnd() * 1.6); // the middle of the avenue is left to the flocks
        const g = off(A, 4.2, 0), gu = g[0] * sd.u[0] + g[1] * sd.u[1];
        const end = Math.max(sd.near + 70, gu - 25 - rnd() * 70);
        const P = (u, v) => at(sd, u, v);
        const path = way([off(A, door(A), 0), g, P(gu, av), P(end, av)]);
        const speed = 2.0 + rnd() * 0.8, rest = [8 + rnd() * 20, 10 + rnd() * 25], company = rnd() < 0.35 ? (rnd() < 0.2 ? 2 : 1) : 0;
        const first = person({ path, speed, rest });
        keepCompany(first, company, { path, speed, rest });
      }
      // friends walking the cross streets and the avenues together
      for (let n = 0; n < 20; n++) {
        const sd = sides[pick(Object.keys(sides))], [v0, v1] = pick(blocks), r = pick([6, 12, 18]);
        const u = sd.near + 92 - sd.near + r * 8.6 + Math.floor(r / 6) * 6 - 7.3 - 2.1, a = v0 + rnd() * (v1 - v0 - 25); // the inner side of the street: the flocks take the outer
        const path = way([at(sd, u, a), at(sd, u, a + 20 + rnd() * 25)]), speed = 1.9 + rnd() * 0.6, rest = [5 + rnd() * 10, 5 + rnd() * 10];
        const first = person({ path, speed, rest });
        keepCompany(first, rnd() < 0.2 ? 2 : 1, { path, speed, rest });
      }
      // standing in twos and threes in the street, talking
      for (let n = 0; n < 20; n++) {
        const A = pick(tribe), c0 = off(A, 4.3, (rnd() - 0.5) * 4), k = 2 + Math.floor(rnd() * 2), a0 = rnd() * 6.3;
        for (let j = 0; j < k; j++) { const t = a0 + j * 6.283 / k, x = c0[0] + Math.cos(t) * 0.85, z = c0[1] + Math.sin(t) * 0.85; person({ pos: [x, heightAt(x, z), z], yaw: Math.atan2(c0[0] - x, c0[1] - z) + (rnd() - 0.5) * 0.5, speed: 0 }); }
      }
      // families seated on the rug just inside the open front of their tents
      for (const h of homes) {
        if (hash(h.x * 1.7, h.z * 2.3) > (h.levite ? 0.2 : 0.13)) continue;
        const m0 = off(h, 1.0, (hash(h.z, h.x) - 0.5) * 2.4), k = 2 + Math.floor(hash(h.x * 3, h.z) * 3), a0 = hash(h.z * 5, h.x) * 6.3;
        for (let j = 0; j < k; j++) {
          const t = a0 + j * 6.283 / k + (rnd() - 0.5) * 0.4, x = m0[0] + (h.ax * Math.cos(t) + h.fx * Math.sin(t)) * 1.05, z = m0[1] + (h.az * Math.cos(t) + h.fz * Math.sin(t)) * 1.05;
          person({ sit: true, pos: [x, heightAt(x, z) + 0.05, z], yaw: Math.atan2(m0[0] - x, m0[1] - z), speed: 0 });
        }
      }
      // the flocks and herds: every morning the shepherds drive the sheep and goats, and the herdsmen the cattle,
      // out of the camp by its streets to the pasture beyond, let them graze there a while and bring them home;
      // further out other flocks are already grazing, a shepherd standing by with his staff
      const herds = [], beasts = [];
      for (const f of people) f.jar = false; // a jar on the head wants a raised hand to steady it, which these figures cannot give
      const coats = {
        goat: ["#2a2420", "#3a2e26", "#1e1a18", "#4a3a2e", "#6a5442", "#2a2420", "#c8bca8"],
        sheep: ["#e8dfcf", "#ddd2bd", "#cfc2a8", "#e2d6c0", "#b9a78c", "#8c735a"],
        ox: ["#6b4a33", "#5a3a26", "#8a6a4c", "#3a2a20", "#a08060", "#4a3a30", "#7a5a40"]
      };
      const herdOf = (kind, n, path, speed, rest, spread) => {
        const h = { path, speed, rest, phase: rnd() * 100 };
        for (let i = 0; i < n; i++) {
          const r = Math.sqrt(rnd()) * spread, a = rnd() * 6.283;
          beasts.push({ kind: kind === "flock" ? (rnd() < 0.55 ? "sheep" : "goat") : "ox", herd: h, path, speed, rest, phase: h.phase,
            ahead: 1.5 + rnd() * spread * 1.6, side: (rnd() - 0.5) * spread * 0.9, scatter: [Math.cos(a) * r * 2.2, Math.sin(a) * r * 2.2], turn: rnd() * 6.283, step: rnd() * 6.283 });
        }
        for (const b of beasts.slice(-n)) { b.dye = pick(coats[b.kind]); b.room = b.kind === "ox" ? 1.3 : 0.6; }
        // the shepherd walks behind, sometimes with a boy or another herdsman beside
        person({ who: "man", path, speed, rest, phase: h.phase, ahead: -2.5, side: 0.4, staff: true, scatter: [spread * 0.8, -spread * 0.5] });
        if (rnd() < 0.4) person({ path, speed, rest, phase: h.phase, ahead: -1.5, side: -1.6, staff: rnd() < 0.5, scatter: [-spread * 0.9, spread * 0.4] });
        herds.push(h);
      };
      for (const [name, sd] of Object.entries(sides)) {
        const P = (u, v) => at(sd, u, v);
        // driven out: from beside the tents, along a cross street to the street between two tribes (or the camp's edge),
        // and out along it past the last tents to the pasture
        for (let n = 0; n < 5; n++) {
          const [v0, v1] = pick(blocks), r = pick([6, 12, 18]), ucs = 92 + r * 8.6 + Math.floor(r / 6) * 6 - 7.3 + 1.1;
          // the tribes' blocks stand almost tent to tent, so the way out is the avenue down the middle of the arm or the camp's outer edge
          const vs = v0 + 6 + rnd() * (v1 - v0 - 12), vx = v0 < 0 && v1 > 0 ? 0 : Math.sign(vs) * 93;
          const uo = 285 + rnd() * 45, kind = rnd() < 0.7 ? "flock" : "herd";
          const path = way([P(ucs, vs), P(ucs, vx), P(uo, vx), P(uo + 12, vx + (rnd() - 0.5) * 20)]);
          herdOf(kind, kind === "flock" ? 12 + Math.floor(rnd() * 16) : 3 + Math.floor(rnd() * 5), path, kind === "flock" ? 1.5 + rnd() * 0.4 : 1.3 + rnd() * 0.3, [20 + rnd() * 30, 50 + rnd() * 60], kind === "flock" ? 3.2 : 2.4);
        }
        // already at pasture, grazing slowly forward
        for (let n = 0; n < 4; n++) {
          const u = 300 + rnd() * 70, v = (rnd() - 0.5) * 170, a = rnd() * 6.283, kind = rnd() < 0.75 ? "flock" : "herd";
          const p0 = P(u, v), p1 = [p0[0] + Math.cos(a) * 9, p0[1] + Math.sin(a) * 9];
          herdOf(kind, kind === "flock" ? 18 + Math.floor(rnd() * 18) : 5 + Math.floor(rnd() * 6), way([p0, p1]), 0.45, [60 + rnd() * 60, 60 + rnd() * 60], kind === "flock" ? 4.5 : 3.5);
        }
      }
      // ---------- the things of daily life ----------
      // Cooking fires with their smoke, and by each tent what a household keeps at hand: jars, firewood, sacks of grain,
      // a millstone, cloaks hung out to air, a goat or two on a tether. Nothing stands in a path, a tent or another thing.
      {
        const luck = mulberry(4207), some = a => a[Math.floor(luck() * a.length)];
        const walks = [];
        for (const f of people) if (f.path) for (let i = 1; i < f.path.pts.length; i++) walks.push([...f.path.pts[i - 1], ...f.path.pts[i], 0.75 + Math.abs(f.side || 0)]);
        for (const h of herds) for (let i = 1; i < h.path.pts.length; i++) walks.push([...h.path.pts[i - 1], ...h.path.pts[i], 2.0]);
        const taken = people.filter(f => f.pos).map(f => [f.pos[0], f.pos[2], 0.7]);
        for (const [name, sd] of Object.entries(sides)) { taken.push([...at(sd, 104, 0), 1]); for (const [v0, v1] of blocks) taken.push([...at(sd, 84, (v0 + v1) / 2), 1]); }
        // what stands or passes near each patch of ground, so a place is tested against its neighbours only
        const PATCH = 12, patch = (x, z) => Math.floor(x / PATCH) * 4096 + Math.floor(z / PATCH), nearHomes = new Map(), nearWalks = new Map(), none = [];
        const mark = (map, o, x0, z0, x1, z1) => { for (let a = Math.floor(x0 / PATCH); a <= Math.floor(x1 / PATCH); a++) for (let b = Math.floor(z0 / PATCH); b <= Math.floor(z1 / PATCH); b++) { const k = a * 4096 + b, c = map.get(k); if (c) c.push(o); else map.set(k, [o]); } };
        for (const h of homes) mark(nearHomes, h, h.x - 9, h.z - 9, h.x + 9, h.z + 9);
        for (const s2 of walks) { const g = s2[4] + 2.5; mark(nearWalks, s2, Math.min(s2[0], s2[2]) - g, Math.min(s2[1], s2[3]) - g, Math.max(s2[0], s2[2]) + g, Math.max(s2[1], s2[3]) + g); }
        const nearThings = new Map(); let filed = 0;
        const free = (x, z, r) => {
          const here = patch(x, z);
          for (const h of nearHomes.get(here) || none) {
            const dx = x - h.x, dz = z - h.z; if (dx * dx + dz * dz > 80) continue;
            const [w, , d] = sizeOf(h.x, h.z);
            if (Math.abs(dx * h.ax + dz * h.az) < w / 2 + r && Math.abs(dx * h.fx + dz * h.fz) < d / 2 + r) return false;
          }
          for (const [x0, z0, x1, z1, wide] of nearWalks.get(here) || none) {
            const ux = x1 - x0, uz = z1 - z0, k = Math.min(1, Math.max(0, ((x - x0) * ux + (z - z0) * uz) / (ux * ux + uz * uz || 1)));
            if (Math.hypot(x - x0 - ux * k, z - z0 - uz * k) < wide + r) return false;
          }
          for (; filed < taken.length; filed++) { const e = taken[filed], g = e[2] + 2.5; mark(nearThings, e, e[0] - g, e[1] - g, e[0] + g, e[1] + g); }
          for (const [a, b, s2] of nearThings.get(here) || none) if (Math.hypot(x - a, z - b) < s2 + r) return false;
          return true;
        };
        // several shapes joined into one, each part with its own colour; `sway` lets a part move on the wind
        const join = parts => {
          const out = { position: [], normal: [], color: [], uv: [] }, n3 = new THREE.Matrix3(), col = new THREE.Color(), mm = new THREE.Matrix4();
          for (const { g, tint, at: [x, y, z] = [0, 0, 0], turn = [0, 0, 0], size = 1, sway } of parts) {
            const u = g.index ? g.toNonIndexed() : g, k = u.attributes.position.count, pv = new THREE.Vector3(), sz = Array.isArray(size) ? size : [size, size, size];
            mm.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...sz)); n3.getNormalMatrix(mm); col.set(tint);
            for (let i = 0; i < k; i++) {
              pv.fromBufferAttribute(u.attributes.position, i).applyMatrix4(mm); out.position.push(pv.x, pv.y, pv.z);
              const low = 0.72 + 0.28 * Math.min(1, Math.max(0, pv.y / 0.5)); // darker where it sits on the ground
              const own = u.attributes.color ? [u.attributes.color.getX(i), u.attributes.color.getY(i), u.attributes.color.getZ(i)] : [1, 1, 1], e = 0.9 + 0.2 * hash(pv.x * 9, pv.z * 9 + pv.y * 5);
              out.color.push(col.r * own[0] * low * e, col.g * own[1] * low * e, col.b * own[2] * low * e);
              pv.fromBufferAttribute(u.attributes.normal, i).applyMatrix3(n3).normalize(); out.normal.push(pv.x, pv.y, pv.z);
              out.uv.push(sway ? sway(u.attributes.uv.getY(i)) : 0, 0);
            }
          }
          const g = new THREE.BufferGeometry();
          for (const [k, n] of [["position", 3], ["normal", 3], ["color", 3], ["uv", 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(out[k], n));
          return g;
        };
        const lathe = (pts, n = 12) => new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), n);
        const rod = (r0, r1, l, n = 6) => new THREE.CylinderGeometry(r0, r1, l, n);
        const jar = lathe([[0, 0], [0.17, 0.02], [0.33, 0.25], [0.38, 0.5], [0.3, 0.8], [0.14, 0.98], [0.15, 1.12], [0.2, 1.16], [0.13, 1.14], [0.1, 0.98], [0, 0.9]], 14);
        const basket = lathe([[0, 0], [0.32, 0.01], [0.42, 0.18], [0.46, 0.42], [0.43, 0.44], [0.38, 0.2], [0, 0.16]], 12);
        const sack = new THREE.SphereGeometry(0.5, 10, 8); { const p = sack.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = y > 0.2 ? 1 - (y - 0.2) * 1.7 : 1 + 0.1 * Math.sin(x * 14 + z * 9); p.setXYZ(i, x * k, Math.max(y, -0.34) * 1.25, z * k); } sack.computeVertexNormals(); }
        const log = (x, y, z, yaw, l, r = 0.085, tint = "#6d5238") => ({ g: rod(r * 0.8, r, l), tint, at: [x, y, z], turn: [Math.PI / 2, yaw, 0] });
        const pebble = [makeRock(11, 1), makeRock(12, 1), makeRock(13, 1)];
        const ring = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * 6.283, d = 0.72 + 0.06 * Math.sin(i * 5); return { g: pebble[i % 3], tint: "#b5aaa0", at: [Math.cos(a) * d, 0.1, Math.sin(a) * d], turn: [0, i * 2.1, 0], size: [0.2 + 0.05 * Math.sin(i * 3), 0.17, 0.18] }; });
        const embers = [log(0, 0.15, 0, 0.3, 1.05, 0.08, "#231a15"), log(0.1, 0.2, 0.05, 1.5, 1.0, 0.07, "#2b201a"), log(-0.05, 0.27, 0, 2.5, 0.95, 0.07, "#1f1814")];
        const pot = lathe([[0, 0], [0.22, 0.02], [0.38, 0.2], [0.4, 0.38], [0.28, 0.56], [0.31, 0.64], [0.26, 0.62], [0.22, 0.5], [0, 0.46]], 14);
        const cloak = (w, h, x, y, tint) => ({ g: new THREE.PlaneGeometry(w, h, 8, 5), tint, at: [x, y - h / 2, 0.03], sway: v => 1 - v });
        const line = a => [{ g: rod(0.05, 0.07, 4.3), tint: "#5d4631", at: [-1.9, 2.1, 0], turn: [0, 0, 0.05] }, { g: rod(0.05, 0.07, 4.2), tint: "#6a5038", at: [1.9, 2.05, 0], turn: [0.04, 0, -0.04] }, { g: rod(0.018, 0.018, 3.85, 4), tint: "#a08a66", at: [0, 3.9, 0], turn: [0, 0, Math.PI / 2] }, ...a];
        const kits = {
          fire: [join([...ring, ...embers]), 0.005], kettle: [join([...ring, ...embers, { g: pot, tint: "#3a2c24", at: [0, 0.38, 0], size: 1.1 }]), 0.005],
          jars: [join([{ g: jar, tint: "#94704a" }, { g: jar, tint: "#7d5f40", at: [0.74, 0, 0.18], size: 0.82 }, { g: jar, tint: "#a88a5c", at: [0.28, 0.2, 0.7], size: 0.6, turn: [1.35, 0.5, 0] }]), 0.005],
          wood: [join([0, 1, 2, 3, 4].map(i => log(i * 0.17 - 0.34, 0.09, 0, 0.04 * Math.sin(i * 7), 1.5 + 0.2 * Math.sin(i * 4))).concat([0, 1, 2, 3].map(i => log(i * 0.17 - 0.26, 0.24, 0.05, 0.1 * Math.sin(i * 5), 1.4, 0.08, "#7d6045")), [0, 1].map(i => log(i * 0.2 - 0.1, 0.38, 0, 0.3 * i - 0.1, 1.3, 0.08, "#5c442f")))), 0.005],
          sacks: [join([{ g: sack, tint: "#b79c74", at: [0, 0.4, 0], size: 1.05 }, { g: sack, tint: "#9c8260", at: [0.9, 0.34, 0.2], size: 0.9, turn: [0, 1, 0.12] }, { g: basket, tint: "#b08a55", at: [0.45, 0, 0.95] }]), 0.005],
          mill: [join([{ g: pebble[0], tint: "#c9c0b4", at: [0, 0.16, 0], size: [0.62, 0.2, 0.4] }, { g: pebble[1], tint: "#a89e94", at: [0.05, 0.36, 0], size: [0.16, 0.1, 0.34] }, { g: basket, tint: "#a37c49", at: [0.95, 0, 0.1], size: 0.85 }, { g: basket, tint: "#c19c66", at: [0.5, 0, -0.75], size: 0.65 }]), 0.005],
          cloaks: [join(line([cloak(1.25, 2.1, -0.95, 3.9, "#b9a380"), cloak(0.9, 1.5, 0.25, 3.9, "#7c3b2c"), cloak(0.85, 1.9, 1.25, 3.9, "#dcd0b6")])), 0.004],
          rugs: [join(line([cloak(1.7, 1.7, -0.8, 3.9, "#5b3a2c"), cloak(1.35, 2.2, 0.95, 3.9, "#39506b")])), 0.004]
        };
        const places = Object.fromEntries(Object.keys(kits).map(k => [k, []])), hearths = [];
        const put = (kind, x, z, yaw, size = 1, r = 0.7) => { places[kind].push([x, z, yaw, size]); taken.push([x, z, r]); };
        for (const h of homes) {
          const [w, , d] = sizeOf(h.x, h.z), front = d / 2, yaw = Math.atan2(h.fx, h.fz);
          // a fire before the door where there is room, the household round it
          if (luck() < (h.levite ? 0.4 : 0.3)) for (let k = 0; k < 5; k++) {
            const [x, z] = off(h, front + 1.5 + luck() * 3.2, (luck() - 0.5) * 7);
            if (!free(x, z, 1.3)) continue;
            put(luck() < 0.5 ? "kettle" : "fire", x, z, luck() * 6.3, 0.9 + luck() * 0.3, 1.1); hearths.push([x, heightAt(x, z), z, luck()]);
            const a0 = luck() * 6.3, n = luck() < 0.75 ? 1 + Math.floor(luck() * 3) : 0;
            for (let j = 0; j < n; j++) { const a = a0 + j * 1.5 + luck() * 0.4, sx = x + Math.cos(a) * 1.75, sz = z + Math.sin(a) * 1.75; if (free(sx, sz, 0.35)) { person({ sit: true, pos: [sx, heightAt(sx, sz), sz], yaw: Math.atan2(x - sx, z - sz), speed: 0 }); taken.push([sx, sz, 0.6]); } }
            break;
          }
          // things set down by the door and along the sides
          for (let j = 0, n = Math.floor(luck() * 3.4); j < n; j++) for (let k = 0; k < 3; k++) {
            const side = luck() < 0.5 ? -1 : 1, [x, z] = luck() < 0.65 ? off(h, front + 0.75, side * (w * 0.5 - 0.3 - luck() * 1.2)) : off(h, (luck() - 0.5) * d * 0.8, side * (w / 2 + 0.8));
            if (!free(x, z, 0.55)) continue;
            put(some(["jars", "jars", "wood", "wood", "sacks", "mill"]), x, z, yaw + (luck() - 0.5) * 2, 0.8 + luck() * 0.35); break;
          }
          if (luck() < 0.14) for (let k = 0; k < 4; k++) {
            const [x, z] = off(h, front + 1.6 + luck() * 4, (luck() - 0.5) * 9), t = yaw + (luck() - 0.5) * 0.7;
            if (!free(x, z, 0.7) || !free(x + Math.cos(t) * 1.9, z - Math.sin(t) * 1.9, 0.3) || !free(x - Math.cos(t) * 1.9, z + Math.sin(t) * 1.9, 0.3)) continue;
            put(luck() < 0.6 ? "cloaks" : "rugs", x, z, t, 0.92 + luck() * 0.16, 2.0); break;
          }
          if (luck() < 0.1) for (let k = 0; k < 4; k++) {
            const [x, z] = off(h, front + 1.4 + luck() * 4, (luck() - 0.5) * 8); if (!free(x, z, 0.9)) continue;
            const kind = luck() < 0.65 ? "goat" : "sheep";
            beasts.push({ kind, pos: [x, heightAt(x, z), z], yaw: luck() * 6.3, speed: 0, phase: luck() * 100, step: luck() * 6.3, dye: some(coats[kind]), room: 0.6 }); taken.push([x, z, 1]); break;
          }
        }
        // By day the front cloth of some tents is let out and propped on poles for shade, as desert people still do: only
        // where no one walks, stands or has set anything down, and not where a story is told.
        {
          const shades = [];
          for (const h of homes) {
            if (hash(h.x * 2.9, h.z * 1.3) > 0.62 || Math.hypot(h.x - 131, h.z - 8) < 22 || (h.levite && h.x > 50)) continue;
            const [w, tall, d] = sizeOf(h.x, h.z), reach = 1.9 + hash(h.z, h.x * 3) * 0.7; let open_ = true;
            for (let a = -w / 2; a <= w / 2 + 0.01 && open_; a += w / 6) for (const f of [0.5, 1.2, reach + 0.1]) { const [x, z] = off(h, d / 2 + f, a); if (!free(x, z, 0.32)) { open_ = false; break; } }
            if (open_) shades.push([h, w, tall, d, reach]);
            // goats drift in out of the sun and stand about at the open side
            if (open_ && hash(h.z * 1.9, h.x * 2.3) < 0.4) for (let k = 0, n = 1 + Math.floor(hash(h.x, h.z * 7) * 3); k < n; k++) {
              const [x, z] = off(h, d / 2 + reach * 0.55 + hash(k * 5 + h.x, h.z) * 1.6, w * (k === 0 ? -0.26 : k === 1 ? 0.24 : 0.02) + hash(h.z, k * 3) * 0.5); if (!free(x, z, 0.6)) continue;
              const r = hash(x * 3, z * 7); beasts.push({ kind: "goat", pos: [x, heightAt(x, z), z], yaw: hash(z, x) * 6.3, speed: 0, phase: r * 100, step: r * 6.3, dye: coats.goat[Math.floor(hash(x * 13, z) * coats.goat.length)], room: 0.6 }); taken.push([x, z, 1]);
            }
          }
          // unit space: x along the tent, z out from its front edge (0 to 1), y in cubits
          const nx = 18, nz = 8, pos = [], uv = [], idx = [];
          for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
            const x = i / nx - 0.5, k = j / nz, slack = Math.pow(Math.abs(Math.sin(x * Math.PI * 2)), 0.8); // held up by three props, the middle and both ends, and slack between
            pos.push(x * (1 - 0.03 * k), k * (0.17 + 0.07 * (1 - Math.abs(x) * 2)) - 0.05 * Math.sin(Math.PI * k) - 0.1 * slack * k * k, k); uv.push(0.01 + 0.98 * (x + 0.5), 0.02 + 0.16 * k);
          }
          const w1 = nx + 1; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * w1 + i; idx.push(a, a + w1, a + 1, a + 1, a + w1, a + w1 + 1); }
          const cloth = new THREE.BufferGeometry(); cloth.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); cloth.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); cloth.setIndex(idx); cloth.computeVertexNormals();
          const clothMat = new THREE.MeshStandardMaterial({ color: 0x6a5c50, roughness: 1, side: THREE.DoubleSide, envMapIntensity: 1.5 });
          Promise.all([bakedTexture(renderer, "tent-color.webp", true), bakedTexture(renderer, "tent-normal.webp", false)]).then(([map, normalMap]) => { Object.assign(clothMat, { map, normalMap }); clothMat.color.set(0xffffff); clothMat.needsUpdate = true; }).catch(() => {});
          const awn = new THREE.InstancedMesh(cloth, clothMat, shades.length), propWood = new THREE.MeshStandardMaterial({ color: 0x6b5138, roughness: 0.9 });
          const props = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.055, 0.07, 1, 6), propWood, shades.length * 3), stays = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 4), propWood, shades.length * 3);
          const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), upY = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
          const rodBetween = (im, i, a, b) => { const dir = new THREE.Vector3().subVectors(b, a), l = dir.length(); im.setMatrixAt(i, M4.compose(new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5), Q.setFromUnitVectors(upY, dir.normalize()), new THREE.Vector3(1, l, 1))); };
          shades.forEach(([h, w, tall, d, reach], i) => {
            const y = heightAt(h.x, h.z) - 0.04, [ex, ez] = off(h, d / 2 - 0.06, 0), eave = tall * 0.685;
            awn.setMatrixAt(i, M4.compose(new THREE.Vector3(ex, y + eave, ez), Q.setFromAxisAngle(upY, Math.atan2(h.fx, h.fz)), new THREE.Vector3(w * 0.99, tall, reach)));
            const tone = 0.75 + hash(h.x * 7, h.z) * 0.6; awn.setColorAt(i, col.setRGB(tone * 1.06, tone, tone * 0.92));
            for (const k of [-1, 0, 1]) {
              const a = k * w * 0.47, rise = tall * (k ? 0.17 + 0.07 * 0.06 : 0.24), [x, z] = off(h, d / 2 + reach - 0.1, a), [gx, gz] = off(h, d / 2 + reach + 0.95, a * 1.06);
              const head = new THREE.Vector3(x, y + eave + rise + 0.05, z);
              rodBetween(props, i * 3 + k + 1, new THREE.Vector3(x, heightAt(x, z) - 0.1, z), head);
              rodBetween(stays, i * 3 + k + 1, new THREE.Vector3(gx, heightAt(gx, gz), gz), head);
              stand({ x, z, r: 0.2 });
            }
          });
          for (const im of [awn, props]) im.castShadow = im.receiveShadow = true;
          for (const im of [awn, props, stays]) { im.raycast = () => {}; camp.add(im); crowd(im, undefined, { margin: 4 }); }
        }
        for (const [kind, list] of Object.entries(places)) for (const [x, z, yaw, size] of list) {
          if (kind === "cloaks" || kind === "rugs") for (const k of [-1.6, -0.55, 0.55, 1.6]) stand({ x: x + Math.cos(yaw) * k * size, z: z - Math.sin(yaw) * k * size, r: 0.45 });
          else stand({ x, z, r: kind === "fire" || kind === "kettle" ? 0.95 * size : 0.6 * size });
        }
        const kitMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, side: THREE.DoubleSide });
        kitMat.onBeforeCompile = sh => {
          sh.uniforms.wind = campTime;
          sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float wind;").replace("#include <begin_vertex>", `#include <begin_vertex>
            float at1 = wind * 1.9 + instanceMatrix[3].x * 0.6 + position.x * 1.3;
            transformed.z += uv.x * uv.x * (0.3 + 0.28 * sin(at1) + 0.1 * sin(at1 * 2.3 + 1.0)) + uv.x * 0.07 * sin(position.x * 9.0);`);
        };
        kitMat.defines = { USE_UV: "" };
        for (const [kind, [geo, smallest]] of Object.entries(kits)) {
          const list = places[kind]; if (!list.length) continue;
          const im = new THREE.InstancedMesh(geo, kitMat, list.length);
          list.forEach(([x, z, yaw, size], i) => {
            im.setMatrixAt(i, m4.compose(p.set(x, heightAt(x, z), z), q.setFromAxisAngle(V(0, 1, 0), yaw), s.setScalar(size)));
            im.setColorAt(i, c.setRGB(0.78 + luck() * 0.42, 0.78 + luck() * 0.38, 0.78 + luck() * 0.34));
          });
          im.castShadow = im.receiveShadow = true; camp.add(im); crowd(im, undefined, { margin: 3, smallest });
        }
        // ash and soot on the sand about each fire, and after dark the light it throws there
        const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
        const spread = (material, size, lift, order) => {
          const im = new THREE.InstancedMesh(flat, material, hearths.length);
          hearths.forEach(([x, y, z, k], i) => im.setMatrixAt(i, m4.compose(p.set(x, y + lift, z), q.setFromAxisAngle(V(0, 1, 0), k * 6.3), s.set(size, 1, size))));
          im.renderOrder = order; im.frustumCulled = false; camp.add(im); return im;
        };
        spread(new THREE.MeshBasicMaterial({ map: contactTex(renderer), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, color: 0x15100d }), 3.4, 0.07, 1);
        const lit = spread(new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, blending: THREE.AdditiveBlending, color: 0xff7a2a, fog: false }), 13, 0.12, 2);
        const warm = new THREE.Color(1, 0.5, 0.2);
        updaters.push((dt, t) => { lit.visible = campNight.value > 0.02; lit.material.color.copy(warm).multiplyScalar(campNight.value * (0.36 + 0.05 * Math.sin(t * 9) + 0.04 * Math.sin(t * 14.3))); });
        // the flames, and a thread of smoke going up and off on the wind
        const square = (n, each) => {
          const g = new THREE.InstancedBufferGeometry(), a = new Float32Array(hearths.length * n * 4);
          g.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
          hearths.forEach(([x, y, z, k], i) => { for (let j = 0; j < n; j++) a.set([x, y, z, each(k, j)], (i * n + j) * 4); });
          g.setAttribute("place", new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = hearths.length * n; return g;
        };
        trackAsset(new THREE.TextureLoader().loadAsync(assetURL("fire-sheet.webp"))).then(sheet => {
          sheet.generateMipmaps = false; sheet.minFilter = THREE.LinearFilter;
          const f = new THREE.Mesh(square(1, k => k), new THREE.ShaderMaterial({
            uniforms: { uTime: campTime, dark: campNight, sheet: { value: sheet } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
            blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
            vertexShader: `attribute vec4 place; varying vec2 vUv; varying float vOwn; void main() {
              vUv = vec2(position.x + 0.5, position.y); vOwn = place.w; vec2 to = normalize(cameraPosition.xz - place.xz + 0.001);
              vec3 w = place.xyz + vec3(to.y, 0.0, -to.x) * position.x * 1.7 + vec3(0.0, 0.12 + position.y * (1.35 + 0.7 * place.w), 0.0);
              gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
            fragmentShader: `uniform float uTime, dark; uniform sampler2D sheet; varying vec2 vUv; varying float vOwn;
              vec3 frame(float n, vec2 p) { n = mod(n, 36.0); vec3 s = texture2D(sheet, (vec2(mod(n, 6.0), 5.0 - floor(n / 6.0)) + p) / 6.0).rgb; return s * s; }
              void main() { vec2 p = clamp(vUv, 0.012, 0.988); float t = uTime * 12.0 + vOwn * 36.0, n = floor(t);
                vec3 c = mix(frame(n, p), frame(n + 1.0, p), fract(t)) * smoothstep(0.03, 0.2, vUv.y);
                gl_FragColor = vec4((c * vec3(3.0, 3.4, 3.0) + vec3(0.5, 0.4, 0.2) * pow(c.r, 2.5)) * mix(0.8, 1.0, dark), clamp(c.r * 0.7, 0.0, 0.55));
                #include <tonemapping_fragment>
                #include <colorspace_fragment>
              }` }));
          f.frustumCulled = false; f.renderOrder = 4; camp.add(f);
        }).catch(err => console.warn("camp fires not loaded", err));
        // one ribbon of smoke to a fire, turned to the eye and broken up by drifting noise
        const ribbon = new THREE.InstancedBufferGeometry(), rp = [], ri = [], RISE = 14;
        for (let i = 0; i <= RISE; i++) { rp.push(-1, i / RISE, 0, 1, i / RISE, 0); if (i < RISE) ri.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); }
        ribbon.setAttribute("position", new THREE.Float32BufferAttribute(rp, 3)); ribbon.setIndex(ri);
        ribbon.setAttribute("place", new THREE.InstancedBufferAttribute(new Float32Array(hearths.flat()), 4)); ribbon.instanceCount = hearths.length;
        const smoke = new THREE.Mesh(ribbon, new THREE.ShaderMaterial({
          uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: campTime, dark: campNight }, transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide,
          vertexShader: `attribute vec4 place; uniform float uTime; varying vec2 vAt; varying float vOwn, vNear;
            #include <common>
            #include <fog_pars_vertex>
            vec3 way(float k) { float own = place.w * 40.0, t = uTime;
              return place.xyz + vec3(0.0, 0.9 + k * 17.0, 0.0) + vec3(0.85, 0.0, 0.5) * pow(k, 1.5) * (8.0 + 3.0 * sin(own + t * 0.11))
                + vec3(sin(k * 8.0 - t * 0.9 + own), 0.0, cos(k * 6.5 - t * 0.75 + own * 1.7)) * k * 0.8; }
            void main() {
              float k = position.y; vec3 w = way(k), up = normalize(way(k + 0.02) - w), side = normalize(cross(up, cameraPosition - w));
              vAt = vec2(position.x, k); vOwn = place.w * 17.0;
              vec4 mvPosition = viewMatrix * vec4(w + side * position.x * (0.22 + 2.1 * pow(k, 0.8)), 1.0);
              vNear = smoothstep(3.0, 11.0, -mvPosition.z);
              gl_Position = projectionMatrix * mvPosition;
              #include <fog_vertex>
            }`,
          fragmentShader: `uniform float dark, uTime; varying vec2 vAt; varying float vOwn, vNear;
            #include <common>
            #include <fog_pars_fragment>
            float hh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
            float nn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hh(i), hh(i + vec2(1, 0)), f.x), mix(hh(i + vec2(0, 1)), hh(i + vec2(1, 1)), f.x), f.y); }
            void main() {
              float k = clamp(vAt.y, 0.0, 1.0); vec2 p = vec2(vAt.x * (0.7 + 1.1 * k) + vOwn, k * 9.0 - uTime * 0.62 + vOwn * 3.0);
              float n = nn(p) * 0.55 + nn(p * 2.3 + 7.0) * 0.3 + nn(p * 4.9) * 0.15;
              float x = vAt.x + (nn(vec2(vOwn, k * 5.0 - uTime * 0.5)) - 0.5) * 0.7;
              float edge = max(0.0, 1.0 - x * x * 1.9); edge *= max(0.0, 1.0 - vAt.x * vAt.x);
              float a = edge * smoothstep(0.22 + 0.2 * k, 0.8, n + 0.22 * (1.0 - k)) * smoothstep(0.0, 0.07, k) * pow(1.0 - k, 1.2) * 0.42 * vNear;
              if (a < 0.004) discard;
              gl_FragColor = vec4(mix(vec3(0.66, 0.66, 0.68), vec3(0.018, 0.02, 0.028) + vec3(0.42, 0.15, 0.04) * exp(-k * 8.0), dark), a);
              #include <tonemapping_fragment>
              #include <colorspace_fragment>
              #include <fog_fragment>
            }` }));
        smoke.frustumCulled = false; smoke.renderOrder = 6; camp.add(smoke);
        console.info("camp life", hearths.length, Object.entries(places).map(([k, l]) => k + " " + l.length).join(", "));
      }
      // each walk is bent round whatever stands in it, so no one has to be turned aside on the way
      const bent = new Map();
      for (const f of people) if (f.path) {
        if (!bent.has(f.path)) {
          const { pts } = f.path, fine = [pts[0]];
          for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.2)); for (let k = 1; k <= n; k++) fine.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
          const clear = q => { const o = { x: q[0], z: q[1] }; keepOut(o, 0.8); return [o.x, o.z]; };
          let way2 = fine.map(clear);
          for (let k = 0; k < 4; k++) way2 = way2.map((q, i) => !i || i === way2.length - 1 ? q : clear([(way2[i - 1][0] + q[0] * 2 + way2[i + 1][0]) / 4, (way2[i - 1][1] + q[1] * 2 + way2[i + 1][1]) / 4]));
          bent.set(f.path, way(way2));
        }
        f.path = bent.get(f.path);
        if (f.path.shut ??= f.path.pts.some(q => keepOut({ x: q[0], z: q[1] }, 0.3))) f.lost = true; // a way with no way through
      }
      for (const f of people) if (f.pos && !f.sit) { const o = { x: f.pos[0], z: f.pos[2] }; if (keepOut(o, 0.62)) { f.pos = [o.x, heightAt(o.x, o.z), o.z]; f.lost = keepOut(o, 0.5); } }
      const still = people.filter(f => f.pos && !f.sit && !f.lost);
      still.forEach((f, i) => { if (still.some((e, j) => j < i && !e.lost && Math.hypot(e.pos[0] - f.pos[0], e.pos[2] - f.pos[2]) < 0.95)) f.lost = true; });
      for (let i = people.length - 1; i >= 0; i--) if (people[i].lost) people.splice(i, 1); // no room for them there
      // what the camera sees this frame, shared by the people and the beasts; only they are drawn
      const UP = new THREE.Vector3(0, 1, 0), viewBox = new THREE.Frustum(), viewM = new THREE.Matrix4(), viewS = new THREE.Sphere();
      let seeing = false;
      const crowdView = (camera, eye) => {
        seeing = !!camera; if (!camera) return;
        camera.updateMatrixWorld(); eye.setFromMatrixPosition(camera.matrixWorld);
        viewBox.setFromProjectionMatrix(viewM.copy(camera.matrixWorld).invert().premultiply(camera.projectionMatrix));
      };
      const inCrowdView = (x, y, z, r) => { if (!seeing) return true; viewS.center.set(x, y, z); viewS.radius = r; return viewBox.intersectsSphere(viewS); };
      // where a walker is at time t: out, a rest there, back, a rest at home
      // Near the eye, people and beasts give way to one another: a walker steps round a flock, and the sheep part
      // round a man. Each side files where it stood this frame in a coarse grid; the other reads it and is eased aside.
      const CELL = 3, NEAR = 90 * 90, beastGrid = new Map();
      let peopleGrid = new Map(), peopleNext = new Map(); // read last frame's while this frame's is filed
      const fileIn = (grid, o) => { const k = Math.floor(o.x / CELL) * 8192 + Math.floor(o.z / CELL); const c = grid.get(k); if (c) c.push(o); else grid.set(k, [o]); };
      const giveWay = (o, grid, reach, most, dt, kx = "ox", kz = "oz") => {
        let px = 0, pz = 0;
        const cx = Math.floor(o.x / CELL), cz = Math.floor(o.z / CELL);
        for (let a = cx - 1; a <= cx + 1; a++) for (let b = cz - 1; b <= cz + 1; b++) {
          const c = grid.get(a * 8192 + b); if (!c) continue;
          for (const e of c) {
            if (e === o || (e.path && e.path === o.path && e.phase === o.phase)) continue; // oneself, and one's own company
            const r = reach + (e.room || 0), dx = o.x - e.x, dz = o.z - e.z, d2 = dx * dx + dz * dz;
            if (d2 >= r * r || d2 < 1e-6) continue;
            const d = Math.sqrt(d2), k = (r - d) / d; px += dx * k; pz += dz * k;
          }
        }
        const l = Math.hypot(px, pz); if (l > most) { px *= most / l; pz *= most / l; }
        const ease = Math.min(1, dt * 3);
        o[kx] = (o[kx] || 0) + (px - (o[kx] || 0)) * ease; o[kz] = (o[kz] || 0) + (pz - (o[kz] || 0)) * ease;
      };
      const placeOf = (f, t, out) => {
        const w = f.path, [r0, r1] = f.rest, cyc = 2 * w.len / f.speed + r0 + r1;
        let q2 = (t + f.phase * 13) % cyc, d, back = false, moving = true;
        if (q2 < w.len / f.speed) d = q2 * f.speed;
        else if ((q2 -= w.len / f.speed) < r1) { d = w.len; moving = false; }
        else if ((q2 -= r1) < w.len / f.speed) { d = w.len - q2 * f.speed; back = true; }
        else { q2 -= w.len / f.speed; d = 0; moving = false; back = true; }
        const at2 = dd => { dd = Math.min(w.len, Math.max(0, dd)); let i = 1; while (i < w.L.length - 1 && w.L[i] < dd) i++; const k = (dd - w.L[i - 1]) / (w.L[i] - w.L[i - 1] || 1); return [w.pts[i - 1][0] + (w.pts[i][0] - w.pts[i - 1][0]) * k, w.hs[i - 1] + (w.hs[i] - w.hs[i - 1]) * k, w.pts[i - 1][1] + (w.pts[i][1] - w.pts[i - 1][1]) * k]; };
        // ahead of (or behind) the middle of a flock, and spread out over the ground while it rests
        let spreadK = 0;
        if (!moving) { const into = back ? q2 : q2, left = (back ? r0 : r1) - q2; spreadK = Math.min(1, into / 9, left / 9); spreadK = spreadK * spreadK * (3 - 2 * spreadK); }
        if (f.ahead) d = Math.min(w.len, Math.max(0, d + (back ? -f.ahead : f.ahead)));
        const here = at2(d), ahead = at2(d + (back ? -0.8 : 0.8)), behind = at2(d - (back ? -0.8 : 0.8));
        let hx = ahead[0] - behind[0], hz = ahead[2] - behind[2];
        if (Math.hypot(hx, hz) < 1e-3) { const e = at2(back ? 0.8 : w.len - 0.8); hx = (back ? -1 : 1) * (w.pts[back ? 1 : w.pts.length - 1][0] - w.pts[back ? 0 : w.pts.length - 2][0]); hz = (back ? -1 : 1) * (w.pts[back ? 1 : w.pts.length - 1][1] - w.pts[back ? 0 : w.pts.length - 2][1]); }
        const l = Math.hypot(hx, hz) || 1;
        out.x = here[0] + (hz / l) * f.side; out.y = here[1]; out.z = here[2] - (hx / l) * f.side;
        out.yaw = Math.atan2(hx, hz); out.moving = moving;
        if (spreadK > 0 && f.scatter) {
          const k = back ? 0.35 : 1; // folded close by the tents at home, spread wide at pasture
          // the ground where it ends up, found once for each end
          const hs = f.restY || (f.restY = []), e = back ? 0 : 1;
          if (hs[e] === undefined) hs[e] = heightAt(out.x + f.scatter[0] * k, out.z + f.scatter[1] * k) - here[1];
          out.x += f.scatter[0] * spreadK * k; out.z += f.scatter[1] * spreadK * k; out.y += hs[e] * spreadK;
          if (f.turn !== undefined) out.yaw += (f.turn + Math.sin(t * 0.05 + f.step) * 0.8 - out.yaw) * spreadK; // each grazing its own way
        }
      };
      loadGLB("crowd-people.glb").then(gltf => {
        const shapes = {};
        gltf.scene.traverse(o => { if (o.isMesh) shapes[o.name] = o.geometry; });
        const gait = { value: 0 }, eye = new THREE.Vector3(), here = {};
        for (const g of new Set(Object.values(shapes))) {
          // painted in sRGB and stored as 16-bit; the scene works in linear floats
          const col = g.attributes.color, lin = new Float32Array(col.count * 4);
          for (let i = 0; i < col.count; i++) { lin[i * 4] = Math.pow(col.getX(i), 2.2); lin[i * 4 + 1] = Math.pow(col.getY(i), 2.2); lin[i * 4 + 2] = Math.pow(col.getZ(i), 2.2); lin[i * 4 + 3] = col.getW(i); }
          g.setAttribute("color", new THREE.BufferAttribute(lin, 4));
        }
        const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
        m.onBeforeCompile = sh => {
          sh.uniforms.uGait = gait;
          sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aDye; attribute vec3 aStep; uniform float uGait; varying vec3 vBody; varying float vStripe;")
            .replace("#include <color_vertex>", `#include <color_vertex>
              // the dye keeps its hue, but no cloth goes darker than a mid tone: a woman's mantle covers her head to foot,
              // and a deep dye on all of it reads from a little way off as a black shape
              float dl = dot(aDye, vec3(0.3, 0.59, 0.11));
              vec3 tint = aDye / max(dl, 0.001) * clamp(dl * 1.25, 0.34, 1.0);
              vColor.rgb = mix(vColor.rgb * 1.3, vColor.rgb * tint, vColor.a); // skin (no dye) lifted out of the hood's shadow
              vBody = position; vStripe = aStep.z * step(0.9, vColor.a);`)
            .replace("#include <begin_vertex>", `#include <begin_vertex>
              float ph = uGait * aStep.y * 2.2 + aStep.x, moving = step(0.01, aStep.y);
              float leg = smoothstep(1.9, 0.2, transformed.y) * sign(transformed.x);
              transformed.z += moving * sin(ph) * leg * 0.42; // the stride, under the robe
              transformed.z += moving * sin(ph) * clamp((3.2 - transformed.y) / 1.4, 0.0, 1.0) * step(1.7, transformed.y) * smoothstep(0.62, 0.8, abs(transformed.x)) * -sign(transformed.x) * 0.3; // the arms swing against the legs
              transformed.y += moving * abs(cos(ph)) * 0.06;
              // at rest no one is quite still: a slow sway, a turn of the head and shoulders as they talk
              float idle = (1.0 - moving) * smoothstep(0.9, 3.6, transformed.y);
              transformed.x += idle * sin(uGait * 0.7 + aStep.x) * 0.05;
              transformed.z += idle * sin(uGait * 0.43 + aStep.x * 1.7) * 0.04 * transformed.x;`);
          // the woollen mantles: some plain, some woven in broad dark stripes, as desert weavers still make them
          sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vBody; varying float vStripe;")
            .replace("#include <color_fragment>", `#include <color_fragment>
              float band = smoothstep(0.42, 0.5, abs(fract(vBody.x * 1.15 + 0.25) - 0.5) * 2.0);
              diffuseColor.rgb *= 1.0 - vStripe * band * 0.45;`)
            // light thrown up from the sunlit sand, so a figure with its back to the sun is not a silhouette
            .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n reflectedLight.indirectDiffuse += diffuseColor.rgb * 0.07;");
        };
        // a clay water jar for the women who carry one on the head
        const jarGeo = new THREE.LatheGeometry([[0, 0], [0.16, 0.02], [0.3, 0.2], [0.33, 0.38], [0.24, 0.6], [0.12, 0.72], [0.13, 0.82], [0.16, 0.85], [0, 0.85]].map(([r, y]) => new THREE.Vector2(r, y)), 12);
        const jarCount = people.filter(f => f.jar).length;
        const jars = new THREE.InstancedMesh(jarGeo, new THREE.MeshStandardMaterial({ color: 0xa8653e, roughness: 0.9 }), Math.max(1, jarCount));
        jars.frustumCulled = false; jars.count = 0; camp.add(jars);
        // the shepherds' staffs, held upright beside them
        const staffGeo = new THREE.CylinderGeometry(0.045, 0.06, 4.6, 5).translate(0, 2.3, 0);
        const staffs = new THREE.InstancedMesh(staffGeo, new THREE.MeshStandardMaterial({ color: 0x5a4430, roughness: 0.9 }), Math.max(1, people.filter(f => f.staff).length));
        staffs.frustumCulled = false; staffs.count = 0; camp.add(staffs);
        // every kind and fineness gets its own batch, as big as the people who could ever be in it
        const batches = {};
        const kinds = { man: people.filter(f => f.who === "man" && !f.sit).length, woman: people.filter(f => f.who === "woman" && !f.sit).length, "man-sit": people.filter(f => f.who === "man" && f.sit).length, "woman-sit": people.filter(f => f.who === "woman" && f.sit).length };
        for (const [kind, size] of Object.entries(kinds)) for (const lod of kind.endsWith("sit") ? ["", "-far"] : ["", "-mid", "-far"]) {
          const g = shapes[kind + lod] || shapes[kind]; if (!g || !size) continue;
          const geo = g.clone(); // its own per-person attributes, so the same shape can serve two batches
          geo.setAttribute("aDye", new THREE.InstancedBufferAttribute(new Float32Array(size * 3), 3));
          geo.setAttribute("aStep", new THREE.InstancedBufferAttribute(new Float32Array(size * 3), 3));
          const im = new THREE.InstancedMesh(geo, m, size); im.frustumCulled = false; im.receiveShadow = true; im.count = 0;
          camp.add(im); batches[kind + lod] = im;
        }
        for (const f of people) { c.set(f.dye); f.rgb = [c.r, c.g, c.b]; }
        for (const f of people) if (!f.path) { [f.x, f.y, f.z] = f.pos; f.moving = false; }
        const list = Object.values(batches), staffTurn = new THREE.Euler();
        let frame = 0;
        updaters.push((dt, t, camera) => {
          gait.value = t;
          if (!camp.visible) return;
          crowdView(camera, eye);
          for (const im of list) im.count = 0;
          jars.count = 0; staffs.count = 0; frame++;
          peopleNext.clear();
          for (let i = 0; i < people.length; i++) {
            const f = people[i];
            // a walker far off is moved four times a second, one near by every frame; those seated never move
            if (f.path) {
              const far = f.x === undefined || (f.x - eye.x) ** 2 + (f.z - eye.z) ** 2 > 70 * 70;
              if (!far || (frame + i) % 4 === 0 || f.x === undefined) {
                const x0 = f.x, z0 = f.z;
                placeOf(f, t, here); f.x = here.x; f.y = here.y; f.z = here.z; f.yaw = here.yaw; f.moving = here.moving;
                if (!far) {
                  giveWay(f, beastGrid, 0.75, 4, dt); giveWay(f, peopleGrid, 1.1, 1.6, dt, "px", "pz");
                  f.x += f.ox + f.px; f.z += f.oz + f.pz; f.y = heightAt(f.x, f.z);
                }
                else f.ox = f.oz = f.px = f.pz = 0;
                if (keepOut(f, 0.62)) f.y = heightAt(f.x, f.z);
                // a step is never longer than a quick pace, as when a friend crosses to the other side on turning back
                if (!far) { const dx = f.x - x0, dz = f.z - z0, l = Math.hypot(dx, dz), most = 4.2 * dt; if (l > most && l < 4) { f.x = x0 + dx / l * most; f.z = z0 + dz / l * most; f.y = heightAt(f.x, f.z); } }
              }
            }
            if (f.x !== undefined && (f.x - eye.x) ** 2 + (f.z - eye.z) ** 2 < NEAR) fileIn(peopleNext, f);
            const x = f.x, y = f.y, z = f.z, yaw = f.yaw;
            if (!inCrowdView(x, y + 2, z, 2.6)) continue; // off the screen: not drawn at all
            const d2 = (x - eye.x) ** 2 + (y - eye.y) ** 2 + (z - eye.z) ** 2;
            const kind = f.sit ? f.who + "-sit" : f.who, lod = f.sit ? (d2 < 45 * 45 ? "" : "-far") : d2 < 24 * 24 ? "" : d2 < 65 * 65 ? "-mid" : "-far";
            const im = batches[kind + lod] || batches[kind]; if (!im) continue;
            const j = im.count++;
            q.setFromAxisAngle(UP, yaw);
            im.setMatrixAt(j, m4.compose(p.set(x, y, z), q, s.set(1, 1, 1)));
            const dye = im.geometry.attributes.aDye.array, st = im.geometry.attributes.aStep.array;
            dye[j * 3] = f.rgb[0]; dye[j * 3 + 1] = f.rgb[1]; dye[j * 3 + 2] = f.rgb[2];
            st[j * 3] = f.gait ?? f.phase; st[j * 3 + 1] = f.moving ? f.speed : 0; st[j * 3 + 2] = f.stripe ? 1 : 0;
            if (f.jar) jars.setMatrixAt(jars.count++, m4.compose(p.set(x, y + 3.98, z), q, s.set(1, 1, 1)));
            if (f.staff) { const sx = Math.cos(yaw) * 0.85, sz = -Math.sin(yaw) * 0.85; q.setFromEuler(staffTurn.set(0.08, yaw, -0.06)); staffs.setMatrixAt(staffs.count++, m4.compose(p.set(x + sx + Math.sin(yaw) * 0.3, y, z + sz + Math.cos(yaw) * 0.3), q, s.set(1, 1, 1))); }
          }
          for (const im of list) { if (!im.count) continue; im.instanceMatrix.needsUpdate = true; im.geometry.attributes.aDye.needsUpdate = true; im.geometry.attributes.aStep.needsUpdate = true; }
          jars.instanceMatrix.needsUpdate = true; staffs.instanceMatrix.needsUpdate = true;
          [peopleGrid, peopleNext] = [peopleNext, peopleGrid];
        });
        console.info("camp people", people.length, kinds);
      }).catch(err => console.warn("camp people not loaded", err));
      // the flocks and herds themselves (crowd_animals.py): the coat's light and shade baked in Blender, its colour
      // given here beast by beast; the legs step in the shader, two diagonal pairs at a time
      loadGLB("crowd-animals.glb").then(gltf => {
        const shapes = {};
        gltf.scene.traverse(o => { if (o.isMesh) shapes[o.name] = o.geometry; });
        const LEGS = { ox: 1.55, goat: 1.05, sheep: 0.95 };
        for (const g of new Set(Object.values(shapes))) {
          const col = g.attributes.color, lin = new Float32Array(col.count * 4);
          let sum = 0, n = 0;
          for (let i = 0; i < col.count; i++) { const l = Math.pow(col.getX(i), 2.2); lin.set([l, Math.pow(col.getY(i), 2.2), Math.pow(col.getZ(i), 2.2), col.getW(i)], i * 4); if (col.getW(i) > 0.5) { sum += l; n++; } }
          // the coat's shading only: its average comes to one, so the colour given is the colour seen
          for (let i = 0; i < col.count; i++) if (lin[i * 4 + 3] > 0.5) for (let k = 0; k < 3; k++) lin[i * 4 + k] /= (sum / Math.max(1, n));
          g.setAttribute("color", new THREE.BufferAttribute(lin, 4));
        }
        const gait = { value: 0 }, eye = new THREE.Vector3(), here = {};
        const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
        m.onBeforeCompile = sh => {
          sh.uniforms.uGait = gait;
          sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aDye; attribute vec3 aStep; uniform float uGait;")
            .replace("#include <color_vertex>", "#include <color_vertex>\n vColor.rgb = mix(vColor.rgb, vColor.rgb * aDye, vColor.a);")
            .replace("#include <begin_vertex>", `#include <begin_vertex>
              float legTop = aStep.z, ph = uGait * aStep.y * 3.4 + aStep.x, moving = step(0.01, aStep.y);
              float leg = clamp((legTop - transformed.y) / legTop, 0.0, 1.0) * sign(transformed.x) * sign(transformed.z);
              transformed.z += moving * sin(ph) * leg * legTop * 0.38;
              transformed.y += moving * abs(cos(ph)) * 0.04 * legTop;
              // grazing: the head goes down to the ground now and then and comes up again
              float front = smoothstep(0.25, 0.55, transformed.z / (legTop * 2.6));
              float graze = (1.0 - moving) * smoothstep(-0.2, 0.6, sin(uGait * 0.21 + aStep.x * 3.0));
              transformed.y -= graze * front * (transformed.y - legTop * 0.15) * 0.55;
              transformed.z += graze * front * legTop * 0.25;`);
        };
        const batches = {};
        for (const kind of ["ox", "goat", "sheep"]) {
          const size = beasts.filter(b => b.kind === kind).length;
          for (const lod of ["", "-far"]) {
            const g0 = shapes[kind + lod] || shapes[kind]; if (!g0 || !size) continue;
            const geo = g0.clone();
            geo.setAttribute("aDye", new THREE.InstancedBufferAttribute(new Float32Array(size * 3), 3));
            geo.setAttribute("aStep", new THREE.InstancedBufferAttribute(new Float32Array(size * 3), 3));
            const im = new THREE.InstancedMesh(geo, m, size); im.frustumCulled = false; im.receiveShadow = true; im.count = 0;
            camp.add(im); batches[kind + lod] = im;
          }
        }
        for (const b of beasts) { c.set(b.dye); b.rgb = [c.r, c.g, c.b]; if (b.pos) { [b.x, b.y, b.z] = b.pos; b.moving = false; } }
        const list = Object.values(batches);
        let frame = 0;
        updaters.push((dt, t, camera) => {
          gait.value = t;
          if (!camp.visible) return;
          crowdView(camera, eye);
          for (const im of list) im.count = 0;
          frame++;
          beastGrid.clear();
          for (let i = 0; i < beasts.length; i++) {
            const b = beasts[i];
            const far = b.x === undefined || (b.x - eye.x) ** 2 + (b.z - eye.z) ** 2 > 70 * 70;
            if (b.path && (!far || (frame + i) % 4 === 0 || b.x === undefined)) {
              placeOf(b, t, here); b.x = here.x; b.y = here.y; b.z = here.z; b.yaw = here.yaw; b.moving = here.moving;
              if (!far) { giveWay(b, peopleGrid, b.kind === "ox" ? 1.5 : 1.05, 2.2, dt); b.x += b.ox; b.z += b.oz; b.y = heightAt(b.x, b.z); }
              else b.ox = b.oz = 0;
              if (keepOut(b, b.kind === "ox" ? 1.2 : 0.85)) b.y = heightAt(b.x, b.z);
            }
            if ((b.x - eye.x) ** 2 + (b.z - eye.z) ** 2 < NEAR) fileIn(beastGrid, b);
            if (!inCrowdView(b.x, b.y + 1, b.z, 2.6)) continue;
            const d2 = (b.x - eye.x) ** 2 + (b.z - eye.z) ** 2;
            const im = batches[b.kind + (d2 < 40 * 40 ? "" : "-far")] || batches[b.kind]; if (!im) continue;
            const j = im.count++;
            q.setFromAxisAngle(UP, b.yaw);
            im.setMatrixAt(j, m4.compose(p.set(b.x, b.y, b.z), q, s.set(1, 1, 1)));
            const dye = im.geometry.attributes.aDye.array, st = im.geometry.attributes.aStep.array;
            dye[j * 3] = b.rgb[0]; dye[j * 3 + 1] = b.rgb[1]; dye[j * 3 + 2] = b.rgb[2];
            st[j * 3] = b.step; st[j * 3 + 1] = b.moving ? b.speed : 0; st[j * 3 + 2] = LEGS[b.kind];
          }
          for (const im of list) { if (!im.count) continue; im.instanceMatrix.needsUpdate = true; im.geometry.attributes.aDye.needsUpdate = true; im.geometry.attributes.aStep.needsUpdate = true; }
        });
        console.info("camp beasts", beasts.length);
      }).catch(err => console.warn("camp animals not loaded", err));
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
        sh.uniforms.wind = wind; if (sparing) sh.uniforms.reach = { value: long };
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float wind;" + (sparing ? " uniform float reach;" : ""))
          .replace("#include <beginnormal_vertex>", `float out1 = uv.x, at1 = modelMatrix[3].x * 0.7 + modelMatrix[3].z * 0.3;
            float ph = out1 * 7.5 - wind * 4.2 + at1 + uv.y * 1.3, ph2 = out1 * 13.0 - wind * 6.7 + at1 - uv.y * 2.1;
            vec3 objectNormal = normalize(vec3(-out1 * (cos(ph) * 0.95 + cos(ph2) * 0.5), 0.12 * cos(ph2), 1.0));`)
          .replace("#include <begin_vertex>", `vec3 transformed = position;
            transformed.z = ${sparing ? "reach" : long.toFixed(2)} * out1 * (0.115 * sin(ph) + 0.035 * sin(ph2));
            transformed.x -= ${sparing ? "reach" : long.toFixed(2)} * out1 * out1 * 0.05;
            transformed.y -= ${sparing ? "reach" : long.toFixed(2)} * out1 * out1 * (0.10 + 0.03 * sin(wind * 1.3 + at1));`);
      };
      m.customProgramCacheKey = () => sparing ? "flag" : `flag-${long}`;
      return m;
    };
    // the leading tribe pitches in the middle, behind its group's standard, with the other two on either side of it
    const ensigns = { east: ["issachar", "judah", "zebulun"], south: ["simeon", "reuben", "gad"], west: ["manasseh", "ephraim", "benjamin"], north: ["asher", "dan", "naphtali"] };
    for (const [name, side] of Object.entries(sides)) {
      const col = standards[name];
      const [x, z] = at(side, 104, 0); // in the avenue, a little way into the arm
      const y = heightAt(x, z);
      register("camp", mesh(new THREE.CylinderGeometry(0.11, 0.19, 20, 12), M.wood, x, y + 10, z, camp));
      const flag = mesh(new THREE.PlaneGeometry(6, 3.6, 28, 8), flagMat(col, 6), x, y + 17.8, z, camp);
      flag.rotation.y = turnOf(side) + Math.PI / 2; flag.translateX(3); register("camp", flag);
      flags.push({ id: `standard-${ensigns[name][1]}`, mesh: flag, x, y, z, tall: 19.6, wide: 6, drop: 3.6 });
      for (const [b, [v0, v1]] of blocks.entries()) {
        const [ex, ez] = at(side, 84, (v0 + v1) / 2); // before the tribe's first row
        const ey = heightAt(ex, ez);
        mesh(new THREE.CylinderGeometry(0.1, 0.14, 11, 6), M.wood, ex, ey + 5.5, ez, camp);
        const ens = mesh(new THREE.PlaneGeometry(3, 2, 18, 6), flagMat(col, 3), ex, ey + 9.8, ez, camp);
        ens.rotation.y = turnOf(side) + Math.PI / 2; ens.translateX(1.5); register("camp", ens);
        flags.push({ id: ensigns[name][b], mesh: ens, x: ex, y: ey, z: ez, tall: 10.8, wide: 3, drop: 2 });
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
    // date palms, a few together where water lies near the surface, in the open corners beyond the tents
    const trunkGeo = new THREE.CylinderGeometry(0.42, 0.62, 1, 8, 14).translate(0, 0.5, 0), tp = trunkGeo.attributes.position;
    for (let i = 0; i < tp.count; i++) { const y = tp.getY(i), r = 1 + (Math.round(y * 14) % 2 ? 0.16 : 0); tp.setXYZ(i, tp.getX(i) * r + 0.9 * y * y, y, tp.getZ(i) * r); } // ringed by old leaf stumps, and leaning
    trunkGeo.computeVertexNormals();
    // a frond: a long rib arching over, with leaflets hanging to either side
    const pos = [], col = [], idx = [], c = new THREE.Color();
    for (let f = 0; f < 26; f++) {
      const dry = f > 20, a = f * 2.39996, lift = dry ? -0.75 : 1.05 - (f / 21) * 1.25, long = (dry ? 3.2 : 5.6) * (0.85 + R() * 0.3), ax = Math.cos(a), az = Math.sin(a), n = 9;
      const rib = t => { const out = long * t * (1 - 0.18 * t), y = long * (lift * t * 0.8 - 0.75 * t * t); return [0.9 + ax * out, y, az * out]; };
      for (let k = 0; k < n; k++) for (const side of [-1, 1]) {
        const t0 = 0.12 + 0.88 * k / n, t1 = t0 + 0.085, A = rib(t0), B = rib(t1), wide = 1.15 * Math.sin(Math.PI * (0.16 + 0.8 * t0)), tip = rib(Math.min(1.08, t0 + 0.17)), b = pos.length / 3;
        pos.push(...A, ...B, tip[0] - az * side * wide, tip[1] - wide * 0.42, tip[2] + ax * side * wide);
        c.set(dry ? "#8a6f47" : "#5d6b38").multiplyScalar(0.7 + 0.5 * t0 + R() * 0.15); for (let q = 0; q < 3; q++) col.push(c.r, c.g, c.b);
        idx.push(b, b + 1, b + 2);
      }
    }
    const headGeo = new THREE.BufferGeometry(); headGeo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); headGeo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); headGeo.setIndex(idx); headGeo.computeVertexNormals();
    const spots = []; for (const [gx, gz, many, wide] of [[-215, -205, 15, 24], [-250, 222, 11, 20], [232, -238, 9, 18]]) for (let i = 0; i < many; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * wide; spots.push([gx + Math.cos(a) * r, gz + Math.sin(a) * r * 0.7]); }
    const stems = new THREE.InstancedMesh(trunkGeo, new THREE.MeshStandardMaterial({ color: 0x7a6248, ...bump(nrm.grain, 2, 6, 0.8), roughness: 0.95 }), spots.length), heads = new THREE.InstancedMesh(headGeo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), spots.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    spots.forEach(([x, z], i) => {
      const young = R() < 0.25, tall = young ? 3 + R() * 4 : 11 + R() * 15, wide = (young ? 0.7 : 0.9) + R() * 0.3; q.setFromAxisAngle(V(0, 1, 0), R() * 6.283);
      stems.setMatrixAt(i, m4.compose(V(x, heightAt(x, z) - 0.2, z), q, V(wide, tall, wide)));
      heads.setMatrixAt(i, m4.compose(V(x, heightAt(x, z) - 0.2 + tall, z), q, V(wide, wide, wide)));
    });
    for (const im of [stems, heads]) { im.castShadow = im.receiveShadow = true; im.raycast = () => {}; env.add(im); crowd(im, undefined, { margin: 8 }); }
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
      if (x > -33 && x < 3 && Math.abs(z) < 8) continue; // none on the floor of the tabernacle or at its door
      const s = Math.min(0.13, 0.04 + Math.pow(R(), 3) * 0.35); // the larger stones were cleared away when the tents were pitched
      pebbleSets[i % 4].setMatrixAt(i >> 2, m4.compose(V(x, heightAt(x, z) - s * 0.1, z), q.setFromEuler(new THREE.Euler(0, R() * 6, 0)), V(s * (1 + R() * 0.6), s * (0.6 + R() * 0.4), s * (1 + R() * 0.4))));
      pebbleSets[i % 4].setColorAt(i >> 2, c.setHSL(0.07 + R() * 0.05, 0.1 + R() * 0.12, 0.55 + R() * 0.3));
      i++;
    }
    // stones of a hand's breadth and more: kicked up against the foot of the court's hangings, in drifts over the
    // open ground round it, and packed round the foot of the altar and the laver to bed them in
    // worn round by wind and water: each corner takes the mean of the faces that meet there
    const wornRound = g => {
      const p = g.attributes.position, n = g.attributes.normal, sum = new Map(), key = i => `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`;
      for (let i = 0; i < p.count; i++) { const k = key(i), v = sum.get(k) || sum.set(k, V()).get(k); v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); }
      const own = V(); for (let i = 0; i < p.count; i++) { own.fromBufferAttribute(n, i).multiplyScalar(0.35).add(sum.get(key(i)).clone().normalize()).normalize(); n.setXYZ(i, own.x, own.y, own.z); }
      return g;
    };
    const handShapes = [0, 1, 2, 3].map(k => wornRound(makeRock(k + 8, 2))), handSets = handShapes.map(g => new THREE.InstancedMesh(g, rockMat, 600));
    const tones = [[0.045, 0.2, 0.66], [0.085, 0.2, 0.8], [0.08, 0.05, 0.66], [0.05, 0.14, 0.5]];
    const lay = (i, x, z, s, sink) => {
      handSets[i % 4].setMatrixAt(i >> 2, m4.compose(V(x, (Math.abs(x) < 50 && Math.abs(z) < 25 ? 0.03 : heightAt(x, z)) + s * sink, z), q.setFromEuler(new THREE.Euler((R() - 0.5) * 0.5, R() * 6, (R() - 0.5) * 0.5)), V(s * (1 + R() * 0.7), s * (0.55 + R() * 0.45), s * (1 + R() * 0.5))));
      const [h, sat, l] = tones[Math.floor(R() * 4)]; handSets[i % 4].setColorAt(i >> 2, c.setHSL(h + R() * 0.02, sat, l + (R() - 0.5) * 0.2));
    };
    let laid = 0;
    for (let i = 0; i < 74; i++) { // the altar, five cubits square, open on the south where the ramp meets it
      const side = i % 4, t = (R() - 0.5) * 5.4, out = 2.62 + Math.pow(R(), 2) * 0.55, x = side < 2 ? t : side === 2 ? out : -out, z = side === 0 ? -out : side === 1 ? out : t;
      if (z > 2 && Math.abs(x) < 1.5) { lay(laid++, 25 + Math.sign(x || 1) * (1.6 + R() * 0.9), out, 0.1 + R() * 0.1, 0.1); continue; }
      lay(laid++, 25 + x, z, 0.1 + R() * 0.13, 0.12);
    }
    for (let i = 0; i < 26; i++) { const a = R() * 6.283, d = 1.0 + R() * 0.45; lay(laid++, 12 + Math.cos(a) * d, Math.sin(a) * d, 0.08 + R() * 0.1, 0.1); }
    for (let i = 0; i < 620; i++) { // along the hangings, most on the weather side, none in the gate
      const along = R() * 250, off = 0.35 + Math.pow(R(), 1.4) * 4.5;
      const [x, z] = along < 100 ? [along - 50, 25 + off] : along < 200 ? [along - 150, -25 - off] : [-50 - off, along - 225];
      lay(laid++, x, z, 0.06 + Math.pow(R(), 2) * 0.16, 0.05);
    }
    while (laid < 2400) { // in drifts on the open ground round the court, off the ways people walk
      const a = R() * 6.283, d = R(), mx = Math.cos(a) * (62 + d * 60), mz = Math.sin(a) * (40 + d * 60);
      const many = Math.min(2400 - laid, 8 + Math.floor(R() * 14)), wide = 1.5 + R() * 4;
      if (courtDist(mx, mz) < 8 || (Math.abs(mz) < 11 && mx > 0)) continue;
      for (let k = 0; k < many; k++) {
        const b = R() * 6.283, e = Math.sqrt(R()) * wide, x = mx + Math.cos(b) * e, z = mz + Math.sin(b) * e;
        lay(laid++, x, z, 0.05 + Math.pow(R(), 3) * 0.24, 0.02);
      }
    }
    for (const im of handSets) { im.castShadow = true; im.receiveShadow = true; env.add(im); }
    handSets.forEach((im, k) => crowd(im, [[0, im.geometry], [16, wornRound(makeRock(k + 8, 1))]], { margin: 1 }));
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
    cloud.push({ y, a: R() * Math.PI * 2, r: Math.sqrt(R()) * (5 + y * 0.04), sp: (0.02 + R() * 0.05) * (R() < 0.5 ? -1 : 1), size: 30 + y * 0.1 + R() * 14, roll: (R() - 0.5) * 0.8, tile: i % 8, flip: R() < 0.5 ? -1 : 1, at: new THREE.Vector3(), far: 0 });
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
  // Following one day: the sun keeps to the hour. It rises over the gate in the east (+x), stands high in the
  // south (+z) at noon and sets behind the tent in the west. `on` while a story tells the hour, `k` how far the
  // light has gone over from its usual place to the hour's, so neither beginning nor leaving is sudden.
  const hours = { now: 12, want: 12, on: false, k: 0 };
  const hourDir = new THREE.Vector3();
  for (const u of [sky.material.uniforms.sunDir, cloudMat.uniforms.sunWay]) u.value = sunDir;
  const RISE = 5.3, SET = 18.7; // the light is the sun's between these, and the moon's otherwise
  const darkAt = h => h < 12 ? 1 - 0.5 * smooth(4.3, 6, h) - 0.5 * smooth(6, 7.8, h) : 0.5 * smooth(16, 18, h) + 0.5 * smooth(18, 19.8, h);
  const isSun = h => h > RISE && h < SET;
  let sunGain = 1, noon = 0;
  function placeSun() {
    const h = hours.now, a = (h - 6) / 12 * Math.PI, up = Math.max(0, Math.sin(a));
    // never quite level with the ground, or every shadow would run on without end
    if (isSun(h)) hourDir.set(Math.cos(a), Math.max(0.085, up * 0.84), 0.06 + up * 0.5).normalize(); else hourDir.copy(SUN_DIR);
    sunDir.copy(SUN_DIR).lerp(hourDir, hours.k).normalize();
    // the one fades out before the other comes
    sunGain = 1 - hours.k * (1 - smooth(0.02, 0.5, Math.min(Math.abs(h - RISE), Math.abs(h - SET))));
    noon = isSun(h) ? hours.k * up * up : 0;
    scene.environmentRotation.y = (38.9 * Math.PI / 180) - Math.atan2(sunDir.z, sunDir.x);
  }
  // the hour of the day, 0 to 24
  function setHour(value, instant = false) {
    if (!hours.on && hours.k < 0.01) hours.now = value;
    hours.on = true; hours.want = value; nightSky.want = darkAt(value);
    if (instant) { hours.now = value; hours.k = 1; nightSky.now = nightSky.want; placeSun(); applyNight(nightSky.now); }
  }
  function passHours(dt) {
    if (!hours.on && !hours.k) return;
    const goal = hours.on ? 1 : 0, way = ((hours.want - hours.now + 36) % 24) - 12; // the shorter way round the clock
    if (hours.k === goal && Math.abs(way) < 0.004) return;
    hours.k += (goal - hours.k) * Math.min(1, dt * 1.6); if (Math.abs(goal - hours.k) < 0.004) hours.k = goal;
    if (hours.on) {
      hours.now = (hours.now + way * Math.min(1, dt * 0.9) + 24) % 24;
      nightSky.now += (darkAt(hours.now) - nightSky.now) * Math.min(1, dt * 4);
    }
    placeSun(); applyNight(nightSky.now);
  }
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
    sun.color.lerp(cB.set(0xfff3e0), noon * 0.7); // whiter as it climbs
    sun.intensity = 2.7 * (1 - 0.94 * smooth(0.25, 0.95, n)) * sunGain * (1 + 0.12 * noon);
    const fire = smooth(0.45, 1, n);
    fireLight.intensity = 28 * fire; // the court itself is the altar fire's to light
    cloudMat.uniforms.sunTint.value.copy(mixPalette("light", n)).lerp(cloudDay, 0.45).multiplyScalar(1.02 * (1 - 0.95 * smooth(0.25, 0.95, n)));
    cloudMat.uniforms.skyTint.value.copy(mixPalette("mid", n)).multiplyScalar(0.62 * (1 - 0.75 * smooth(0.3, 1, n)));
    cloudMat.uniforms.fireTint.value.copy(cloudFire).multiplyScalar(0.95 * fire);
    for (const f of fireCore) f.visible = fire > 0.01;
  }
  applyNight(0);
  // how much daylight is left, for the scene's sky light and reflections
  const daylight = () => 1 - 0.82 * smooth(0.2, 1, nightSky.now);
  function setNight(value, instant = false) {
    hours.on = false; if (instant && hours.k) { hours.k = 0; placeSun(); }
    nightSky.want = THREE.MathUtils.clamp(value, 0, 1);
    if (instant) { nightSky.now = nightSky.want; applyNight(nightSky.now); }
  }

  // ---------- smoke and fire ----------
  const smokeSprite = tex.puff();
  function emitter(parent, { origin, count, map, color, size, life, rise, spread, opacity, additive = false, grow = 1.8, drift = 0.6, wind = 0, spin = 1, fade = false, even = false }) {
    // every puff is one copy of the same square, turned to the camera on the graphics chip, so a whole plume is
    // a single thing to draw (it was one for each puff, some 250 in all)
    const items = Array.from({ length: count }, (_, i) => { const a = R(); return { age: (even ? i / count : a) * life, seed: R() }; }); // even: one unbroken thread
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
    emitter(incense, { origin: V(0, 2.15, 0), count: 110, map: smokeSprite, color: 0xf3eee6, size: 0.2, life: 6.5, rise: 6, spread: 0.08, opacity: 0.09, grow: 7, drift: 0.8, spin: 0.4, fade: true, even: true })
  ];

  // ---------- the standing priest (Priest layer) ----------
  // created by the scene with the figures module; this marks where he stands
  // beside the laver on the door side, clear of the walk-through's view of the basin and half turned to it
  const priestSpot = { position: V(10.2, 0, 1.9), lookAt: V(13, 0, 1.2) };

  // The gold inside the tent mirrors the room it stands in: the seven lamps, the dark floor, the coloured ceiling and veil.
  // One picture is taken in each room once everything has loaded, and bent to the room's walls so each board shows what is opposite it.
  const ROOMS = { holy: { at: V(-10.5, 4.4, 0), lo: V(-19.8, 0, -5), hi: V(0, 10, 5) }, most: { at: V(-24.2, 4.2, 2.6), lo: V(-30, 0, -5), hi: V(-19.8, 10, 5) } };
  function mirrors(material, room, gain) {
    const before = material.onBeforeCompile;
    material.onBeforeCompile = (sh, r) => {
      before.call(material, sh, r);
      Object.assign(sh.uniforms, { roomAt: { value: room.at }, roomLo: { value: room.lo }, roomHi: { value: room.hi }, roomMap: { value: room.map }, roomGain: { value: gain } });
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vRoomP;").replace("#include <project_vertex>", "#include <project_vertex>\nvRoomP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vRoomP; uniform vec3 roomAt, roomLo, roomHi; uniform sampler2D roomMap; uniform float roomGain;")
        .replace("#include <envmap_physical_pars_fragment>", THREE.ShaderChunk.envmap_physical_pars_fragment.replace("vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );", `
          vec3 p = clamp(vRoomP, roomLo + 0.05, roomHi - 0.05), inv = 1.0 / (reflectVec + vec3(1e-5)), far3 = max((roomHi - p) * inv, (roomLo - p) * inv);
          vec3 hit = p + reflectVec * min(min(far3.x, far3.y), far3.z) - roomAt;
          vec3 seen = textureCubeUV( roomMap, normalize(hit), roughness ).rgb;
          seen = mix(vec3(dot(seen, vec3(0.3, 0.55, 0.15))), seen, 0.4) * vec3(1.05, 1.0, 0.88); // gold seen in gold grows redder each time; held back
          vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness ) * 0.62 + vec4(seen * roomGain / envMapIntensity, 0.0);`));
    };
    material.customProgramCacheKey = () => "room-mirror"; material.needsUpdate = true;
  }
  function photograph(from, size, hide = []) {
    const rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    const eye = new THREE.CubeCamera(0.1, 4000, rt); eye.position.copy(from);
    const was = hide.map(o => o.visible), tone = renderer.toneMapping; hide.forEach(o => { o.visible = false; });
    eye.update(renderer, scene); hide.forEach((o, i) => { o.visible = was[i]; }); renderer.toneMapping = tone; return rt;
  }
  // the water keeps one picture of the day and one of the night, each taken the first time it is fully that hour, and fades between them
  let eyesOpen = false;
  let poolWaits = sparing; // a weaker phone takes that picture only when all else is ready
  function mirrorPool() {
    if (poolWaits) return;
    const n = nightSky.now, [map, has] = n < 0.02 ? [pool.map, pool.ready] : n > 0.98 ? [pool.night, pool.hasNight] : [];
    if (!has || has.value) return;
    map.value = photograph(V(12, 2.45, 0), sparing ? 128 : 512, [pool.water]).texture; has.value = 1;
  }
  // called once by the scene when all is loaded
  function openEyes() {
    lampLight.shadow.needsUpdate = true; renderer.shadowMap.needsUpdate = true;
    const was = [cutawayOn, scene.environmentIntensity, hemi.intensity, veil.halves.map(m => m.scale.x)];
    eyesOpen = true; mirrorPool();
    if (sparing) { M.goldIn.roughness = 0.46; M.goldIn.color.multiplyScalar(0.8); return; } // the gold keeps the sky's light, held back a little: the rooms' own pictures cost a weaker phone too long a wait
    cutawayOn = false; for (const m of cutaway) showPiece(m);
    scene.environmentIntensity = 0.15 * (scene.userData.envGain ?? 1); hemi.intensity = 0.08; for (const m of veil.halves) m.scale.x = 1;
    for (const r of Object.values(ROOMS)) { const c = photograph(r.at, 256, [gloryColumn]); r.map = pmrem.fromCubemap(c.texture).texture; c.dispose(); }
    cutawayOn = was[0]; for (const m of cutaway) showPiece(m); [, scene.environmentIntensity, hemi.intensity] = was; veil.halves.forEach((m, i) => { m.scale.x = was[3][i]; });
    const most = M.goldIn.clone(); most.name = "goldMost"; ark.traverse(o => { if (o.material === M.goldIn) o.material = most; });
    M.goldIn.roughness = most.roughness = 0.27; for (const m of roomWalls) m.material.roughness = 0.8; // smoother, so the lamps and the pillars can be made out in it
    mirrors(M.goldIn, ROOMS.holy, GOLD_GAIN); mirrors(most, ROOMS.most, GOLD_GAIN);
    const [north, south, west] = roomWalls; mirrors(north.material, ROOMS.holy, WALL_GAIN); mirrors(south.material, ROOMS.holy, WALL_GAIN); mirrors(west.material, ROOMS.most, WALL_GAIN);
  }
  const GOLD_GAIN = 1.2, WALL_GAIN = 1.2;
  let lampBeat = 0;

  // The altar fire's shadows take six drawings, so they are kept cheap: only what stands in the court is drawn (the linen hides the
  // rest), every third frame, by night and within sight. By then the moon's own shadows are faint and are redrawn less often.
  const drawShadows = renderer.shadowMap.render.bind(renderer.shadowMap);
  let moonBeat = 0;
  renderer.shadowMap.render = (lights, what, eye) => {
    const map = renderer.shadowMap, mine = lights.includes(altarLight);
    if (!mine) return drawShadows(lights, what, eye);
    const ask = map.needsUpdate || map.autoUpdate;
    if (ask && nightSky.now > 0.97 && nightSky.want > 0.97 && ++moonBeat % 4 && !lampLight.shadow.needsUpdate) map.needsUpdate = false;
    if (ask) drawShadows(lights.filter(l => l !== altarLight), what, eye);
    if (!altarLight.shadow.needsUpdate) return;
    const away = [...env.children.filter(o => o !== structure), ...camp.children.filter(o => o.isInstancedMesh)].filter(o => o.visible);
    for (const o of away) o.visible = false;
    map.needsUpdate = true; drawShadows([altarLight], what, eye);
    for (const o of away) o.visible = true;
  };
  const fireDay = new THREE.Color(0xffb352), fireNight = new THREE.Color(0xff9a48);
  let fireBeat = 0;
  function burn(t, camera) {
    const n = smooth(0.4, 1, nightSky.now), gust = Math.sin(t * 2.1) * 0.5 + Math.sin(t * 3.7 + 1.2) * 0.3 + Math.sin(t * 0.83 + 4) * 0.2;
    const lick = 1 + Math.sin(t * 11) * 0.05 + Math.sin(t * 17.3 + gust * 2) * 0.04 + gust * 0.11;
    altarLight.intensity = THREE.MathUtils.lerp(20 * (1 + Math.sin(t * 11) * 0.08 + Math.sin(t * 5.3) * 0.06), NIGHT_FIRE * lick, n);
    altarLight.distance = 18 + 72 * n; altarLight.decay = 1.8 - 0.5 * n; altarLight.color.lerpColors(fireDay, fireNight, n);
    blaze.light.value.copy(altarLight.color).multiplyScalar(altarLight.intensity * n);
    const near = camera && n > 0.02 && (camera.position.x - 25) ** 2 + camera.position.z ** 2 < 130 * 130;
    if (near ? ++fireBeat % 3 === 1 : fireBeat && n < 0.02) {
      if (!near) fireBeat = 0;
      altarLight.position.set(n * (Math.sin(t * 5.1) * 0.22 + Math.sin(t * 8.7 + 2) * 0.1), 4.6 + n * (1.3 + gust * 0.3), n * (Math.sin(t * 4.3 + 1) * 0.22 + Math.sin(t * 9.9) * 0.1));
      altarLight.shadow.needsUpdate = true;
    }
  }
  const NIGHT_FIRE = 95;

  // While the tent stands whole and its curtains are drawn, nobody can see in: the golden things within are not drawn.
  let unseen = [false, false];
  function closedRooms(eye) {
    const whole = !cutawayOn && !peeled && explode.now < 0.002 && explode.want === 0 && layers.get("veils").visible && layers.get("coverings").visible;
    const inside = eye.x < 1.2 && eye.x > -31 && Math.abs(eye.z) < 6 && eye.y < 11;
    const shut = [whole && !inside && door.open < 0.004 && door.want === 0, whole && !(inside && eye.x < -18.5) && veil.open < 0.004 && veil.want === 0];
    if (shut[0] === unseen[0] && shut[1] === unseen[1]) return;
    unseen = shut;
    for (const [off, groups] of [[shut[0], [lampstand, table, incense]], [shut[0] || shut[1], [ark]]]) for (const g of groups) g.traverse(o => { if (o.isMesh) o.visible = !off && (stavesIn || !staves.includes(o)); });
    lampLight.shadow.needsUpdate = true;
  }

  function update(dt, t, camera = null) {
    pool.day.value = daylight();
    if (camera && eyesOpen) {
      mirrorPool();
      const inRoom = camera.position.x < 1 && camera.position.x > -31 && Math.abs(camera.position.z) < 12;
      if (inRoom && ++lampBeat % 6 === 0) lampLight.shadow.needsUpdate = true; // those who serve there move their shadows
    }
    if (camera) thinCrowds(camera);
    if (camera && eyesOpen) closedRooms(camera.position);
    passHours(dt);
    if (!hours.on && Math.abs(nightSky.want - nightSky.now) > 0.001) {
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
    for (const f of flames) { const k = 1 + Math.sin(t * 13 + f.userData.seed) * 0.08 + Math.sin(t * 7.3 + f.userData.seed * 2) * 0.06; f.scale.set(0.15, 0.36 * k, 1); }
    lampLight.intensity = 10.5 * (1 + Math.sin(t * 9) * 0.03 + Math.sin(t * 13.7) * 0.02);
    burn(t, camera);
    const pulse = 1 + Math.sin(t * 0.9) * 0.08;
    glow.scale.set(1.8 * pulse, 1.8 * pulse, 1);
    shekinah.intensity = 3.4 * pulse; // the glory fills the room: the floor and the walls catch it, not only the ark
    for (const [sp, k] of [[gloryCore, pulse], [gloryHalo, 1 + Math.sin(t * 0.6 + 1) * 0.06], [gloryColumn, 1 + Math.sin(t * 0.45 + 2) * 0.1]]) {
      sp.scale.set(sp.userData.sx * k, sp.userData.sy * k, 1);
      sp.material.opacity = sp.userData.opacity * (0.85 + 0.15 * k) * gloryDim;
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
      billowLook.setXYZW(i, 0.55 * ends * near * below * (1 - 0.25 * smooth(0.45, 1, nightSky.now)) * (1 - 0.9 * explode.now), u.roll, u.tile, u.flip);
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
    for (const u of updaters) u(dt, t, camera);
  }

  // the low graphics setting: a coarser picture of the sun's shadows, and the altar's fire casts none
  // (a world built sparing goes further still)
  function setLight(on) {
    Object.assign(thrift, sparing ? { near: 4, small: 4 } : on ? { near: 2.2, small: 2.6 } : { near: 1, small: 1 }); seen.count = -1;
    const size = on ? 1024 : 2048, shadow = sun.shadow;
    if (shadow.mapSize.x !== size) { shadow.mapSize.set(size, size); shadow.map?.dispose(); shadow.map = null; }
    altarLight.castShadow = !on; altarLight.shadow.needsUpdate = !on;
    renderer.shadowMap.needsUpdate = true;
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

  return { serve(on, dim = 1) { stavesIn = !on; for (const b of staves) b.visible = stavesIn; gloryDim = dim; }, update, openEyes, openPool() { poolWaits = false; }, thinned, setLight, clearRail, setPeel, setExplode, peelOrder: PEEL_ORDER, setCutaway, setNight, setHour, sunDir, daylight, occluders, flags, pillar: { at: new THREE.Vector3(-25, 0, 0), geometry: billowGeo, fire: fireCore }, curtains: { gate, door, veil }, hemi, sun, priestSpot, updaters };
}
