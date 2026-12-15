// The tabernacle in the wilderness and Israel's camp, built in cubits (1 unit = 1 cubit).
// +x is east (the gate), -x is west (the Most Holy Place), -z is north, +z is south.
import * as THREE from "three";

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
  const r = Math.hypot(x, z);
  h += smooth(1300, 3000, r) * (ridged(x * 0.0011, z * 0.0011, 5) * 760 + 30);
  const sd = Math.hypot(x + 2600, z + 950); // Sinai, beyond the tabernacle to the west
  h += 1350 * Math.exp(-((sd / 620) ** 2)) * (0.6 + 0.55 * ridged(x * 0.003 + 9, z * 0.003, 4));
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
function cherubMotif(g, cx, cy, s, color) {
  g.strokeStyle = color; g.lineWidth = Math.max(2, s * 0.09); g.lineCap = "round";
  for (const d of [-1, 1]) {
    g.beginPath(); g.moveTo(cx + d * s * 0.12, cy);
    g.bezierCurveTo(cx + d * s * 0.5, cy - s * 0.9, cx + d * s * 1.2, cy - s * 0.7, cx + d * s * 1.35, cy - s * 0.15); g.stroke();
    g.beginPath(); g.moveTo(cx + d * s * 0.15, cy + s * 0.1);
    g.bezierCurveTo(cx + d * s * 0.5, cy - s * 0.4, cx + d * s * 0.95, cy - s * 0.35, cx + d * s * 1.05, cy + s * 0.05); g.stroke();
  }
  g.beginPath(); g.arc(cx, cy - s * 0.12, s * 0.14, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.moveTo(cx, cy + s * 0.05); g.lineTo(cx, cy + s * 0.7); g.stroke();
}

function makeTextures(renderer) {
  const T = (w, h, d, srgb) => canvasTex(renderer, w, h, d, srgb);
  return {
    linen: T(256, 256, (g, w, h) => {
      g.fillStyle = "#efe8da"; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(120,100,70,${R() * 0.07})`; g.fillRect(0, y, w, 1); }
      for (let x = 0; x < w; x += 2) { g.fillStyle = `rgba(255,255,255,${R() * 0.12})`; g.fillRect(x, 0, 1, h); }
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
    veil: T(512, 1024, (g, w, h) => {
      g.fillStyle = BLUE; g.fillRect(0, 0, w, h);
      g.fillStyle = PURPLE; g.fillRect(0, 0, w, 60); g.fillRect(0, h - 60, w, 60);
      g.fillStyle = SCARLET; g.fillRect(0, 60, w, 18); g.fillRect(0, h - 78, w, 18);
      for (let y = 210; y < h - 120; y += 250) for (let x = 128; x < w; x += 256) cherubMotif(g, x, y, 70, GOLDTHREAD);
      weave(g, w, h, 0.1);
    }),
    ceiling: T(512, 512, (g, w, h) => {
      g.fillStyle = "#e7dcc6"; g.fillRect(0, 0, w, h);
      const c = [BLUE, PURPLE, SCARLET];
      for (let i = 0; i < 4; i++) { g.fillStyle = c[i % 3]; g.fillRect(0, i * 128 + 54, w, 20); }
      for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) cherubMotif(g, x * 256 + 128 + (y % 2) * 128, y * 128 + 50, 34, c[(x + y) % 3]);
      weave(g, w, h, 0.07);
    }),
    goldBoard: T(128, 512, (g, w, h) => {
      const grd = g.createLinearGradient(0, 0, w, 0);
      grd.addColorStop(0, "#a87c2a"); grd.addColorStop(0.08, "#e4bd60"); grd.addColorStop(0.5, "#f1d27e"); grd.addColorStop(0.92, "#d6aa4c"); grd.addColorStop(1, "#8e6520");
      g.fillStyle = grd; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 240; i++) { g.fillStyle = R() < 0.5 ? `rgba(255,240,200,${R() * 0.1})` : `rgba(110,70,15,${R() * 0.1})`; g.fillRect(R() * w, 0, 1 + R() * 2, h); }
      g.fillStyle = "rgba(50,32,8,.85)"; g.fillRect(0, 0, 2, h); g.fillRect(w - 2, 0, 2, h);
      g.fillStyle = "rgba(80,50,10,.35)"; g.fillRect(0, h * 0.5 - 6, w, 12);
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

// a simple sky dome: deep blue above, warm haze at the horizon, a glow around the sun
function makeSky() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new THREE.Color(0x5f8fc9) },
      mid: { value: new THREE.Color(0xa9c3df) },
      horizon: { value: new THREE.Color(0xe6dccb) },
      sunColor: { value: new THREE.Color(0xfff1d6) },
      sunDir: { value: SUN_DIR.clone() }
    },
    vertexShader: "varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }",
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform vec3 sunColor; uniform vec3 sunDir; varying vec3 vDir;
      void main(){ float h = clamp(vDir.y, -0.2, 1.0);
        vec3 c = mix(horizon, mid, smoothstep(0.0, 0.18, h)); c = mix(c, top, smoothstep(0.18, 0.75, h));
        float s = max(dot(normalize(vDir), normalize(sunDir)), 0.0);
        c += sunColor * (pow(s, 600.0) * 2.5 + pow(s, 12.0) * 0.28);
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
  const env = new THREE.Group();
  scene.add(env);
  const occluders = [];
  const cutaway = [];
  const updaters = [];

  // sky, haze and light
  const sky = makeSky();
  scene.add(sky);
  scene.fog = new THREE.FogExp2(0xd9d5ce, 0.00028);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(makeSky());
  scene.environment = pmrem.fromScene(envScene, 0.02).texture;
  scene.environmentIntensity = 0.55;
  const hemi = new THREE.HemisphereLight(0xe4ecf6, 0x9a7650, 0.55);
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

  const M = {
    linen: (rx, ry) => new THREE.MeshStandardMaterial({ map: rep(tex.linen, rx, ry), roughness: 0.95, side: THREE.DoubleSide }),
    screen: rx => new THREE.MeshStandardMaterial({ map: rep(tex.screen, rx, 1), roughness: 0.9, side: THREE.DoubleSide }),
    gold: new THREE.MeshStandardMaterial({ color: 0xe6b95a, metalness: 1, roughness: 0.24, envMapIntensity: 0.9 }),
    goldIn: new THREE.MeshStandardMaterial({ color: 0xe8bb5c, metalness: 1, roughness: 0.28, envMapIntensity: 0.32 }),
    silver: new THREE.MeshStandardMaterial({ color: 0xd8dade, metalness: 1, roughness: 0.3 }),
    bronze: new THREE.MeshStandardMaterial({ map: tex.bronze, color: 0xffffff, metalness: 0.85, roughness: 0.45 }),
    wood: new THREE.MeshStandardMaterial({ map: tex.wood, roughness: 0.8 }),
    skin: new THREE.MeshStandardMaterial({ map: rep(tex.skin, 4, 2), roughness: 0.95, side: THREE.DoubleSide }),
    ram: new THREE.MeshStandardMaterial({ color: 0x7a2a20, roughness: 0.85, side: THREE.DoubleSide }),
    bread: new THREE.MeshStandardMaterial({ color: 0xc8955a, roughness: 0.85 }),
    rope: new THREE.LineBasicMaterial({ color: 0x5b4a38, transparent: true, opacity: 0.7 })
  };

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
    const size = 10000, seg = 360;
    const g = new THREE.PlaneGeometry(size, size, seg, seg);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    const n = g.attributes.normal;
    const col = new Float32Array(p.count * 3);
    const sand = new THREE.Color("#e2cca6"), dune = new THREE.Color("#cdae84"), rock = new THREE.Color("#8c6a55"), hi = new THREE.Color("#a9927e"), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      c.copy(sand).lerp(dune, fbm(x * 0.01, z * 0.01, 3));
      c.lerp(rock, Math.min(1, smooth(20, 160, y) * 0.8 + (1 - n.getY(i)) * 2.2));
      c.lerp(hi, smooth(380, 900, y) * 0.6);
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const t = mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, map: rep(tex.sand, 520, 520), roughness: 1 }), 0, 0, 0, env, null, false);
    t.receiveShadow = true;
  }

  // ---------- the court ----------
  const court = layers.get("court");
  {
    const ground = mesh(new THREE.PlaneGeometry(100, 50), new THREE.MeshStandardMaterial({ map: rep(tex.sand, 8, 4), color: 0xf6e8cc, roughness: 1 }), 0, 0.03, 0, env, null, false);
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
    const capI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.24, 0.35, 12), M.silver, n);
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

    const hang = (w, x, z, ry) => { const m = mesh(fabric(w, 4.8, 0.07, 2.2), M.linen(w / 2.5, 1), x, 2.6, z, court, "posts"); m.rotation.y = ry; occluders.push(m); return m; };
    hang(100, 0, -25, 0); hang(100, 0, 25, Math.PI); hang(50, -50, 0, Math.PI / 2);
    hang(15, 50, -17.5, -Math.PI / 2); hang(15, 50, 17.5, -Math.PI / 2);
    const rod = new THREE.CylinderGeometry(0.05, 0.05, 1, 6);
    for (const [l, x, z, ry] of [[100, 0, -25, 0], [100, 0, 25, 0], [50, -50, 0, Math.PI / 2], [15, 50, -17.5, Math.PI / 2], [15, 50, 17.5, Math.PI / 2], [20, 50, 0, Math.PI / 2]]) {
      const r = mesh(rod, M.silver, x, 5.02, z, court, "posts"); r.scale.y = l; r.rotation.set(0, ry, Math.PI / 2);
    }
  }

  // curtains that can be drawn aside: two halves on pivots
  function splitCurtain(width, height, mat, x, y, z, folds, parent, id) {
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
      pivot.add(m);
      register(id, m);
      occluders.push(m);
      halves.push(m);
    }
    return { halves, open: 0, want: 0 };
  }
  const gate = splitCurtain(20, 4.8, M.screen(4), 50.15, 2.6, 0, 0.09, court, "gate");
  {
    // the four pillars of the gate, spanning its twenty cubits (Exodus 27:16)
    for (const z of [-10, -10 / 3, 10 / 3, 10]) register("gate", mesh(new THREE.CylinderGeometry(0.24, 0.26, 5.2, 12), M.wood, 50.15, 2.6, z, court));
  }

  // ---------- altar of burnt offering ----------
  const furniture = layers.get("furniture");
  const altar = new THREE.Group(); altar.position.set(25, 0, 0); furniture.add(altar);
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
    const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.lineTo(9, 0); shape.lineTo(0, 1.55); shape.closePath();
    const ramp = mesh(new THREE.ExtrudeGeometry(shape, { depth: 2.4, bevelEnabled: false }), new THREE.MeshStandardMaterial({ map: rep(tex.sand, 0.3, 0.3), color: 0xb89870, roughness: 1 }), -1.2, 0, 2.6, altar, "altar");
    ramp.rotation.y = -Math.PI / 2;
    mesh(new THREE.BoxGeometry(4.4, 0.12, 4.4), new THREE.MeshStandardMaterial({ color: 0x1c120c, emissive: 0xff5a1a, emissiveIntensity: 0.9, roughness: 1 }), 0, 3.02, 0, altar, "altar", false);
  }
  const altarLight = new THREE.PointLight(0xff8a3a, 40, 22, 1.8); altarLight.position.set(0, 4.6, 0); altar.add(altarLight);

  // ---------- laver ----------
  {
    const laver = new THREE.Group(); laver.position.set(12, 0, 0); furniture.add(laver);
    const pts = [[1.15, 0], [1.1, 0.12], [0.45, 0.45], [0.3, 0.9], [0.28, 1.7], [0.45, 1.95], [1.25, 2.3], [1.7, 2.75], [1.78, 3.0], [1.66, 3.0], [1.55, 2.78]].map(([r, y]) => new THREE.Vector2(r, y));
    const mat = M.bronze.clone(); mat.side = THREE.DoubleSide;
    mesh(new THREE.LatheGeometry(pts, 48), mat, 0, 0, 0, laver, "laver");
    const water = mesh(new THREE.CircleGeometry(1.62, 48), new THREE.MeshStandardMaterial({ color: 0x40505a, metalness: 0.2, roughness: 0.04, envMapIntensity: 1.4 }), 0, 2.86, 0, laver, "laver", false);
    water.rotation.x = -Math.PI / 2;
  }

  // ---------- the tent ----------
  const coverings = layers.get("coverings");
  const veils = layers.get("veils");
  const structure = new THREE.Group(); env.add(structure);
  {
    const wallMat = r => new THREE.MeshStandardMaterial({ map: rep(tex.goldBoard, r, 1), metalness: 0.95, roughness: 0.33, envMapIntensity: 0.35 });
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

    // the inner linen curtain with cherubim, seen from inside as the ceiling
    const ceilTex = rep(tex.ceiling, 6, 2);
    const ceil = mesh(new THREE.PlaneGeometry(30, 10), new THREE.MeshStandardMaterial({ map: ceilTex, roughness: 0.9, emissive: 0xffffff, emissiveMap: ceilTex, emissiveIntensity: 0.06 }), -15, 9.98, 0, coverings, "coverings");
    ceil.rotation.x = Math.PI / 2;
    cutaway.push(ceil);

    // the outer coverings: badgers' skins over rams' skins dyed red
    const top = mesh(fabric(31.6, 11.8, 0.05, 1.3), M.skin, -15.2, 10.35, 0, coverings, "coverings");
    top.rotation.x = -Math.PI / 2;
    occluders.push(top);
    cutaway.push(top);
    for (const s of [-1, 1]) {
      const side = mesh(fabric(31.6, 9.6, 0.13, 1.7), M.skin, -15.2, 5.6, s * 5.9, coverings, "coverings");
      side.rotation.y = s < 0 ? Math.PI : 0;
      occluders.push(side);
      const hem = mesh(new THREE.PlaneGeometry(31.6, 0.35), M.ram, -15.2, 0.72, s * 5.86, coverings, "coverings");
      hem.rotation.y = side.rotation.y;
      if (s > 0) cutaway.push(side, hem);
    }
    const back = mesh(fabric(11.8, 9.6, 0.13, 1.7), M.skin, -30.8, 5.6, 0, coverings, "coverings"); back.rotation.y = -Math.PI / 2; occluders.push(back);
    const valance = mesh(new THREE.PlaneGeometry(11.8, 1.25), M.skin, 0.62, 9.75, 0, coverings, "coverings"); valance.rotation.y = Math.PI / 2;
    const redBand = mesh(new THREE.PlaneGeometry(11.6, 0.4), M.ram, 0.55, 9.0, 0, coverings, "coverings"); redBand.rotation.y = Math.PI / 2;
    cutaway.push(valance, redBand);
    const pts = [];
    for (let x = -29; x <= -1; x += 4) for (const s of [-1, 1]) pts.push(x, 1.2, s * 6, x, 0.05, s * 9.5);
    const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    coverings.add(new THREE.LineSegments(rg, M.rope));

    // five gilded pillars at the door on brass sockets; four at the veil on silver
    const pil = new THREE.CylinderGeometry(0.2, 0.22, 9.6, 14);
    for (const z of [-4.2, -2.1, 0, 2.1, 4.2]) { mesh(pil, M.gold, 0.25, 5, z, veils, "entranceVeil"); mesh(new THREE.BoxGeometry(0.6, 0.4, 0.6), M.bronze, 0.25, 0.2, z, veils, "entranceVeil"); }
    for (const z of [-3.75, -1.25, 1.25, 3.75]) { mesh(pil, M.goldIn, -20, 5, z, veils, "innerVeil"); mesh(new THREE.BoxGeometry(0.6, 0.4, 0.6), M.silver, -20, 0.2, z, veils, "innerVeil"); }
  }
  const door = splitCurtain(10, 9.5, M.screen(2), 0.55, 4.95, 0, 0.12, veils, "entranceVeil");
  const veil = splitCurtain(10, 9.6, new THREE.MeshStandardMaterial({ map: tex.veil, roughness: 0.85, side: THREE.DoubleSide }), -19.8, 4.95, 0, 0.1, veils, "innerVeil");

  // ---------- holy place ----------
  const flameSprite = tex.soft("rgba(255,240,200,1)", "rgba(255,140,40,.6)");
  const lampstand = new THREE.Group(); lampstand.position.set(-11, 0, 3.2); furniture.add(lampstand);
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
      const f = new THREE.Sprite(fmat); f.position.set(i * 0.36, 3.55, 0); f.scale.set(0.18, 0.34, 1); lampstand.add(f);
      const h = new THREE.Sprite(halo); h.position.set(i * 0.36, 3.55, 0); h.scale.set(0.7, 0.7, 1); lampstand.add(h);
      f.userData.seed = R() * 10; flames.push(f);
    }
  }
  const lampLight = new THREE.PointLight(0xffb066, 16, 24, 1.6); lampLight.position.set(0, 4.2, -2.6); lampstand.add(lampLight);

  const table = new THREE.Group(); table.position.set(-11, 0, -3.2); furniture.add(table);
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
    const loaf = new THREE.CylinderGeometry(0.33, 0.35, 0.085, 28);
    for (const x of [-0.48, 0.48]) {
      for (let k = 0; k < 6; k++) { const l = mesh(loaf, M.bread, x, 1.59 + k * 0.088, 0, table, id); l.rotation.y = k; }
      mesh(new THREE.CylinderGeometry(0.11, 0.07, 0.07, 16), G, x, 2.15, 0, table, id);
    }
  }

  const incense = new THREE.Group(); incense.position.set(-18.5, 0, 0); furniture.add(incense);
  {
    const G = M.goldIn, id = "incense";
    mesh(new THREE.BoxGeometry(1, 2, 1), G, 0, 1, 0, incense, id);
    mesh(new THREE.BoxGeometry(1.12, 0.1, 1.12), G, 0, 2.0, 0, incense, id);
    for (const [x, z] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) mesh(new THREE.ConeGeometry(0.1, 0.24, 8), G, x, 2.17, z, incense, id);
    mesh(new THREE.BoxGeometry(0.6, 0.05, 0.6), new THREE.MeshStandardMaterial({ color: 0x1a0f08, emissive: 0xff4a10, emissiveIntensity: 1.2 }), 0, 2.07, 0, incense, id, false);
    // two golden rings under the crown on each side, for the staves that carried it (Exodus 30:4-5)
    for (const s of [-1, 1]) {
      const stave = mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.8, 10), G, 0.2, 1.72, s * 0.58, incense, id); stave.rotation.z = Math.PI / 2;
      for (const x of [-0.32, 0.32]) { const r = mesh(new THREE.TorusGeometry(0.07, 0.018, 8, 16), G, x, 1.72, s * 0.52, incense, id); r.rotation.y = Math.PI / 2; }
    }
  }

  // ---------- most holy place ----------
  const ark = new THREE.Group(); ark.position.set(-25, 0, 0); furniture.add(ark);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameSprite, color: new THREE.Color(1.6, 1.45, 1.1), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55 }));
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
  const shekinah = new THREE.PointLight(0xfff1d0, 9, 11, 1.6); shekinah.position.set(0, 3, 0); ark.add(shekinah);
  // the Shekinah between the cherubim (Exodus 25:22): a bright core, a wide soft halo and a faint column of light
  const glowTex = tex.glow();
  const glory = (color, opacity, sx, sy, y) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity }));
    sp.position.set(0, y, 0); sp.scale.set(sx, sy, 1); sp.userData = { sx, sy, opacity }; ark.add(sp); return sp;
  };
  const gloryCore = glory(new THREE.Color(1.7, 1.55, 1.25), 1, 1.6, 1.6, 2.45);
  const gloryHalo = glory(new THREE.Color(1.3, 1.1, 0.75), 0.75, 5.6, 4.8, 2.7);
  const gloryColumn = glory(new THREE.Color(1.2, 1.05, 0.8), 0.45, 2.6, 9, 4.8);

  // ---------- the camp of Israel ----------
  const camp = layers.get("camp");
  {
    const g = new THREE.BufferGeometry();
    const P = [[-0.5, 0, -0.5], [0.5, 0, -0.5], [0.5, 1, 0], [-0.5, 1, 0], [-0.5, 0, 0.5], [-0.5, 1, 0], [0.5, 1, 0], [0.5, 0, 0.5]];
    const pos = [], uv = [];
    const quad = (a, b, c, d) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); };
    quad(P[0], P[1], P[2], P[3]); quad(P[4], P[5], P[6], P[7]);
    pos.push(-0.5, 0, 0.5, -0.5, 1, 0, -0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 1, 0, 0.5, 0, 0.5);
    uv.push(0, 0, 0.5, 1, 1, 0, 0, 0, 0.5, 1, 1, 0);
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ map: rep(tex.goat, 2, 1), roughness: 1, side: THREE.DoubleSide });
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
    const levites = { east: "#e9dcc2", west: "#b9a68a", south: "#c9b493", north: "#a8957a" };
    for (const [name, side] of Object.entries(sides)) {
      const half = name === "east" || name === "west" ? 22 : 47;
      const tone = tribeTones.push(levites[name]) - 1;
      for (const row of [16, 27]) for (let v = -half; v <= half + 0.1; v += 10.5) {
        if (name === "east" && Math.abs(v) < 9) continue;
        const [x, z] = at(side, side.near + row, v);
        tents.push([x, z, turnOf(side), tone]);
      }
    }
    // the tribes: Judah, Issachar and Zebulun east; Reuben, Simeon and Gad south; Ephraim, Manasseh
    // and Benjamin west; Dan, Asher and Naphtali north. Each tribe is a block of tents in straight rows,
    // with lanes between the rows, a wider street between tribes and an avenue toward the court.
    const camps = {
      east: ["#7a5a3e", "#6a5440", "#806a50"],
      south: ["#5c4a3a", "#73604c", "#66503c"],
      west: ["#8a7254", "#7c6248", "#6e5a46"],
      north: ["#5a4636", "#6c5642", "#7a6450"]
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
    for (const [id, list] of [["levites", tents.slice(0, leviteCount)], ["camp", tents.slice(leviteCount)]]) {
      const im = new THREE.InstancedMesh(g, mat, list.length);
      list.forEach(([x, z, turn, tone], i) => {
        const h = hash(x * 0.37, z * 0.91);
        q.setFromAxisAngle(V(0, 1, 0), turn);
        s.set(7 + h * 1.5, 2.9 + hash(x, z * 3) * 0.5, 5 + hash(z * 2, x) * 0.8);
        p.set(x, heightAt(x, z) - 0.1, z);
        im.setMatrixAt(i, m4.compose(p, q, s));
        // each tribe's tents share a colour, a little lighter or darker from tent to tent
        im.setColorAt(i, c.set(tribeTones[tone]).multiplyScalar(0.88 + hash(x * 5, z * 7) * 0.24));
      });
      im.castShadow = true; im.receiveShadow = true;
      camp.add(im);
      register(id, im);
    }
    // a standard over each group of three (Judah, Reuben, Ephraim, Dan) at the head of its avenue,
    // and an ensign over each tribe (Numbers 2:2)
    const standards = { east: 0xa3292b, south: 0x27407f, west: 0xd7b25a, north: 0x2f6b4a };
    for (const [name, side] of Object.entries(sides)) {
      const col = standards[name];
      const [x, z] = at(side, 104, 0); // in the avenue, a little way into the arm
      const y = heightAt(x, z);
      register("camp", mesh(new THREE.CylinderGeometry(0.15, 0.2, 20, 8), M.wood, x, y + 10, z, camp));
      const flag = mesh(fabric(6, 3.6, 0.25, 1.4, 20), new THREE.MeshStandardMaterial({ color: col, roughness: 0.9, side: THREE.DoubleSide }), x, y + 17.8, z, camp);
      flag.rotation.y = turnOf(side) + Math.PI / 2; flag.translateX(3); register("camp", flag);
      for (const [v0, v1] of blocks) {
        const [ex, ez] = at(side, 84, (v0 + v1) / 2); // before the tribe's first row
        const ey = heightAt(ex, ez);
        mesh(new THREE.CylinderGeometry(0.1, 0.14, 11, 6), M.wood, ex, ey + 5.5, ez, camp);
        const ens = mesh(fabric(3, 2, 0.15, 1.6, 12), new THREE.MeshStandardMaterial({ color: col, roughness: 0.9, side: THREE.DoubleSide }), ex, ey + 9.8, ez, camp);
        ens.rotation.y = turnOf(side) + Math.PI / 2; ens.translateX(1.5); register("camp", ens);
      }
    }
  }
  {
    // acacia (shittim) trees across the plain
    const n = 320;
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.45, 1, 6), M.wood, n);
    const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ color: 0x6f7b40, roughness: 1, flatShading: true }), n);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    let k = 0;
    while (k < n) {
      const a = R() * Math.PI * 2, r = 70 + Math.pow(R(), 0.7) * 900;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (courtDist(x, z) < 20) continue;
      // none among the tents or between the arms: the camp stands on open ground
      if (Math.abs(x) < 300 && Math.abs(z) < 300) continue;
      const y = heightAt(x, z), h = 5 + R() * 5, w = 4 + R() * 4;
      trunk.setMatrixAt(k, m4.compose(V(x, y + h / 2, z), q.setFromEuler(new THREE.Euler((R() - 0.5) * 0.3, 0, (R() - 0.5) * 0.3)), V(1, h, 1)));
      crown.setMatrixAt(k, m4.compose(V(x, y + h, z), q.identity(), V(w, w * 0.28, w * (0.8 + R() * 0.4))));
      crown.setColorAt(k, c.setHSL(0.18 + R() * 0.04, 0.3, 0.3 + R() * 0.08));
      k++;
    }
    trunk.castShadow = crown.castShadow = true;
    env.add(trunk, crown);
  }

  // ---------- pillar of cloud over the tabernacle (Exodus 40:34-38) ----------
  const cloudSprite = tex.soft("rgba(255,255,255,1)", "rgba(255,255,255,.55)", 90);
  const cloud = [];
  for (let i = 0; i < 110; i++) {
    const y = 24 + Math.pow(R(), 0.75) * 420;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudSprite, color: 0xfffaf2, transparent: true, depthWrite: false, opacity: 0.2 + R() * 0.16 }));
    sp.userData = { y, a: R() * Math.PI * 2, r: R() * (7 + y * 0.05), sp: 0.04 + R() * 0.08, base: sp.material.opacity, size: 34 + y * 0.13 + R() * 20 };
    sp.scale.setScalar(sp.userData.size);
    env.add(sp); cloud.push(sp);
  }

  // ---------- evening and night ----------
  // 0 is day, 0.5 sunset, 1 night. At night the cloud over the tent shines as fire (Numbers 9:15-16).
  const palette = (top, mid, horizon, sunGlow, fog, light) => ({ top, mid, horizon, sunGlow, fog, light });
  const DAY = palette(0x5f8fc9, 0xa9c3df, 0xe6dccb, 0xfff1d6, 0xd9d5ce, 0xffe0b4);
  const DUSK = palette(0x31446b, 0x8c7b8e, 0xf09a5c, 0xffb070, 0xb89a84, 0xff9a5a);
  const NIGHT = palette(0x060a17, 0x111a2e, 0x2a2633, 0x000000, 0x171922, 0x7083b8);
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
    scene.fog.color.copy(mixPalette("fog", n));
    sun.color.copy(mixPalette("light", n));
    sun.intensity = 2.7 * (1 - 0.94 * smooth(0.25, 0.95, n));
    const fire = smooth(0.45, 1, n);
    fireLight.intensity = 34 * fire;
    for (const c of cloud) c.material.color.copy(cloudDay).lerp(cloudFire, fire);
    for (const f of fireCore) f.visible = fire > 0.01;
  }
  // how much daylight is left, for the scene's sky light and reflections
  const daylight = () => 1 - 0.82 * smooth(0.2, 1, nightSky.now);
  function setNight(value, instant = false) {
    nightSky.want = THREE.MathUtils.clamp(value, 0, 1);
    if (instant) { nightSky.now = nightSky.want; applyNight(nightSky.now); }
  }

  // ---------- smoke and fire ----------
  const smokeSprite = tex.puff();
  function emitter(parent, { origin, count, map, color, size, life, rise, spread, opacity, additive = false, grow = 1.8, drift = 0.6, wind = 0, spin = 1, fade = false }) {
    const items = [];
    for (let i = 0; i < count; i++) {
      const m = new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, opacity: 0, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
      const s = new THREE.Sprite(m); s.userData = { age: R() * life, seed: R() }; parent.add(s); items.push(s);
    }
    return (dt, t) => {
      for (const s of items) {
        const u = s.userData; u.age += dt;
        if (u.age > life) { u.age -= life; u.seed = R(); }
        const k = u.age / life;
        // rising smoke slows as it climbs and leans with the wind
        const lift = fade ? 1 - Math.pow(1 - k, 1.6) : k;
        s.position.set(origin.x + (u.seed - 0.5) * spread + Math.sin(t * 0.6 + u.seed * 6) * k * drift * spread + k * k * wind, origin.y + lift * rise, origin.z + (hash(u.seed, 1) - 0.5) * spread + k * drift * 1.5);
        s.scale.setScalar(size * Math.max(0.1, 1 + k * grow));
        s.material.opacity = opacity * (fade ? smooth(0, 0.12, k) * Math.pow(1 - k, 1.4) : Math.sin(Math.PI * k));
        s.material.rotation = u.seed * 6 + k * spin;
      }
    };
  }
  const fx = [
    emitter(altar, { origin: V(0, 3.1, 0), count: 26, map: flameSprite, color: new THREE.Color(5, 2.2, 0.7), size: 1.5, life: 0.9, rise: 2.4, spread: 3.2, opacity: 0.9, additive: true, grow: -0.6, drift: 0.1 }),
    // the altar's smoke: warm where the fire lights it, then a pale plume that leans downwind and thins
    emitter(altar, { origin: V(0, 3.6, 0), count: 16, map: smokeSprite, color: 0xc99467, size: 1.8, life: 2.4, rise: 4, spread: 2.2, opacity: 0.6, grow: 1.4, drift: 0.4, fade: true }),
    emitter(altar, { origin: V(0, 4.4, 0), count: 72, map: smokeSprite, color: 0xb9b2aa, size: 2.2, life: 9, rise: 26, spread: 1.8, opacity: 0.7, grow: 4.5, drift: 0.9, wind: 9, spin: 0.6, fade: true }),
    // incense: a thin, bright thread that opens into a soft cloud
    // motes of light rising slowly from the mercy seat
    emitter(ark, { origin: V(0, 2.3, 0), count: 30, map: glowTex, color: new THREE.Color(1.6, 1.3, 0.8), size: 0.2, life: 5, rise: 3.6, spread: 1.6, opacity: 0.8, additive: true, grow: -0.5, drift: 0.25, fade: true }),
    emitter(incense, { origin: V(0, 2.15, 0), count: 26, map: smokeSprite, color: 0xfbf6ee, size: 0.22, life: 6, rise: 6.5, spread: 0.12, opacity: 0.5, grow: 9, drift: 0.7, spin: 0.4, fade: true })
  ];

  // ---------- the standing priest (Priest layer) ----------
  // created by the scene with the figures module; this marks where he stands
  // beside the laver on the door side, clear of the walk-through's view of the basin and half turned to it
  const priestSpot = { position: V(10.2, 0, 1.9), lookAt: V(13, 0, 1.2) };

  function update(dt, t, camera = null) {
    if (Math.abs(nightSky.want - nightSky.now) > 0.001) {
      nightSky.now += (nightSky.want - nightSky.now) * Math.min(1, dt * 0.9);
      applyNight(nightSky.now);
    }
    for (const f of fx) f(dt, t);
    for (const f of flames) { const k = 1 + Math.sin(t * 13 + f.userData.seed) * 0.08 + Math.sin(t * 7.3 + f.userData.seed * 2) * 0.06; f.scale.set(0.18 * k, 0.34 * k, 1); }
    lampLight.intensity = 16 * (1 + Math.sin(t * 9) * 0.03 + Math.sin(t * 13.7) * 0.02);
    altarLight.intensity = 40 * (1 + Math.sin(t * 11) * 0.08 + Math.sin(t * 5.3) * 0.06);
    const pulse = 1 + Math.sin(t * 0.9) * 0.08;
    glow.scale.set(1.8 * pulse, 1.8 * pulse, 1);
    shekinah.intensity = 9 * pulse;
    for (const [sp, k] of [[gloryCore, pulse], [gloryHalo, 1 + Math.sin(t * 0.6 + 1) * 0.06], [gloryColumn, 1 + Math.sin(t * 0.45 + 2) * 0.1]]) {
      sp.scale.set(sp.userData.sx * k, sp.userData.sy * k, 1);
      sp.material.opacity = sp.userData.opacity * (0.85 + 0.15 * k);
    }
    for (const s of cloud) {
      const u = s.userData; u.a += dt * u.sp; u.y += dt * 1.2; if (u.y > 450) u.y = 22;
      s.position.set(-25 + Math.cos(u.a) * u.r, u.y, Math.sin(u.a) * u.r);
      // thin the cloud where the camera is looking through it
      const near = camera ? smooth(u.size * 0.35, u.size * 1.1, s.position.distanceTo(camera.position)) : 1;
      s.material.opacity = u.base * near * (1 - 0.4 * smooth(0.45, 1, nightSky.now));
    }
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

  function setCutaway(on) {
    for (const m of cutaway) m.visible = !on;
  }

  return { update, setCutaway, setNight, daylight, occluders, curtains: { gate, door, veil }, hemi, sun, priestSpot, updaters };
}
