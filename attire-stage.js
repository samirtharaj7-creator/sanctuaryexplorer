// Priestly Attire: a small studio for the priest figures from the 3D sanctuary (sanctuary-figures.js).
// One renderer, three dressed figures, a turntable and a camera that glides to each garment.
// Loaded on demand by app.js, like the 3D scene, so three.js only downloads when it is needed.
import * as THREE from "three";
import { createPerson } from "./sanctuary-figures.js";

// Where each garment sits on the figure (world units; the figure is about 4 units tall).
// `look` is the point the camera aims at, `dist` how close it comes, `yaw` the turn of the figure.
export const ANCHORS = {
  whole: { look: [0, 2.15, 0], dist: 10.5, yaw: 0 },
  "linen-tunic": { look: [0, 2.45, 0.4], dist: 5.2, yaw: -0.25, pin: [0.18, 2.55, 0.44] },
  "linen-breeches": { look: [0, 1.5, 0.4], dist: 4.6, yaw: 0.3, pin: [0.2, 1.35, 0.5] },
  "ordinary-sash": { look: [0, 2.0, 0.4], dist: 3.6, yaw: -0.35, pin: [0.07, 1.75, 0.46] },
  "head-covering": { look: [0, 3.78, 0.2], dist: 2.6, yaw: -0.4, pin: [0.12, 3.95, 0.24] },
  ephod: { look: [0, 2.2, 0.45], dist: 3.8, yaw: -0.3, pin: [-0.32, 2.05, 0.42] },
  "shoulder-stones": { look: [0.15, 3.15, 0.1], dist: 2.4, yaw: -0.6, pin: [0.3, 3.25, 0.06] },
  breastplate: { look: [0, 2.88, 0.5], dist: 2.2, yaw: 0, pin: [0, 2.88, 0.53] },
  "urim-thummim": { look: [0, 2.85, 0.5], dist: 1.6, yaw: 0.15, pin: [0.1, 2.72, 0.53] },
  "blue-robe": { look: [0, 2.1, 0.4], dist: 5.4, yaw: 0.45, pin: [0.5, 2.4, 0.2] },
  "bells-pomegranates": { look: [0, 0.95, 0.5], dist: 2.8, yaw: 0.2, pin: [0.39, 0.88, 0.48] },
  "embroidered-tunic": { look: [0.45, 2.25, 0.1], dist: 2.8, yaw: -0.9, pin: [0.52, 2.0, 0.12] },
  "high-priest-sash": { look: [0, 2.35, 0.4], dist: 2.8, yaw: -0.2, pin: [-0.2, 2.38, 0.44] },
  mitre: { look: [0, 3.8, 0.15], dist: 2.6, yaw: 0.35, pin: [-0.14, 3.98, 0.24] },
  "golden-plate": { look: [0, 3.81, 0.26], dist: 1.5, yaw: 0, pin: [0, 3.81, 0.28] },
  "holy-linen-garments": { look: [0, 2.2, 0.3], dist: 8.5, yaw: 0.2, pin: [0.2, 2.6, 0.44] }
};

const TEMPLE = ["#2c4a96", "#efe8d8", "#5f2a70", "#efe8d8", "#a3292b", "#efe8d8"];

function studioEnvironment(renderer) {
  // a warm room: bright softbox above-front, dark floor, so the gold has something to reflect
  const env = new THREE.Scene();
  const c = document.createElement("canvas");
  c.width = 16; c.height = 256;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "#fff3dc");
  grad.addColorStop(0.45, "#8a6a4a");
  grad.addColorStop(0.55, "#3a2a1d");
  grad.addColorStop(1, "#120d09");
  g.fillStyle = grad; g.fillRect(0, 0, 16, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  env.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide })));
  const box = new THREE.Mesh(new THREE.PlaneGeometry(8, 5), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  box.position.set(-4, 8, 10); box.lookAt(0, 2, 0);
  env.add(box);
  const pmrem = new THREE.PMREMGenerator(renderer);
  return pmrem.fromScene(env, 0.04).texture;
}

function floorShadow() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, "rgba(0,0,0,0.55)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.02;
  return m;
}

// ---------- the glow around the garment being read about ----------
// A small selective glow: the chosen garment is drawn alone as a flat silhouette into a
// half-size buffer, blurred, and laid over the finished frame in warm gold, mostly outside
// the garment's own edge. It works for open cloth surfaces and shows through other layers.
const GLOW_LAYER = 3;
const fullscreenVertex = `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

function createGlow(renderer) {
  const opts = { type: THREE.HalfFloatType };
  const mask = new THREE.WebGLRenderTarget(2, 2, opts);
  const ping = new THREE.WebGLRenderTarget(2, 2, opts);
  const pong = new THREE.WebGLRenderTarget(2, 2, opts);
  const flat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const quadScene = new THREE.Scene();
  const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  quadScene.add(quad);
  const blur = new THREE.ShaderMaterial({
    uniforms: { src: { value: null }, step: { value: new THREE.Vector2() } },
    vertexShader: fullscreenVertex,
    fragmentShader: `
      uniform sampler2D src;
      uniform vec2 step;
      varying vec2 vUv;
      void main() {
        float w[5];
        w[0] = 0.2270270; w[1] = 0.1945946; w[2] = 0.1216216; w[3] = 0.0540540; w[4] = 0.0162162;
        float a = texture2D(src, vUv).a * w[0];
        for (int i = 1; i < 5; i++) {
          a += texture2D(src, vUv + step * float(i)).a * w[i];
          a += texture2D(src, vUv - step * float(i)).a * w[i];
        }
        gl_FragColor = vec4(1.0, 1.0, 1.0, a);
      }`,
    depthTest: false,
    depthWrite: false
  });
  const composite = new THREE.ShaderMaterial({
    uniforms: { glow: { value: null }, mask: { value: null }, color: { value: new THREE.Color(0xffc867) }, strength: { value: 0 } },
    vertexShader: fullscreenVertex,
    fragmentShader: `
      uniform sampler2D glow;
      uniform sampler2D mask;
      uniform vec3 color;
      uniform float strength;
      varying vec2 vUv;
      void main() {
        float g = texture2D(glow, vUv).a;
        float inside = texture2D(mask, vUv).a;
        // a soft halo outside the garment, and only a faint warmth across the cloth itself
        float a = clamp(g * 2.6, 0.0, 1.0) * mix(1.0, 0.18, inside) * strength;
        gl_FragColor = vec4(color * a, a);
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false
  });

  function setSize(width, height) {
    const w = Math.max(2, Math.round(width / 2));
    const h = Math.max(2, Math.round(height / 2));
    for (const t of [mask, ping, pong]) t.setSize(w, h);
  }
  function pass(material, target) {
    quad.material = material;
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(quadScene, quadCamera);
  }

  // called after the main frame has been drawn to the canvas
  function render(scene, camera, strength, spread) {
    if (strength < 0.005) return;
    const clearColor = renderer.getClearColor(new THREE.Color());
    const clearAlpha = renderer.getClearAlpha();
    const layers = camera.layers.mask;
    renderer.setClearColor(0x000000, 0);
    // 1. the garment alone, flat
    camera.layers.set(GLOW_LAYER);
    scene.overrideMaterial = flat;
    renderer.setRenderTarget(mask);
    renderer.clear();
    renderer.render(scene, camera);
    scene.overrideMaterial = null;
    camera.layers.mask = layers;
    // 2. blur it, twice each way, wider when the garment is small on screen
    const px = new THREE.Vector2(spread / mask.width, spread / mask.height);
    blur.uniforms.src.value = mask.texture; blur.uniforms.step.value.set(px.x, 0); pass(blur, ping);
    blur.uniforms.src.value = ping.texture; blur.uniforms.step.value.set(0, px.y); pass(blur, pong);
    blur.uniforms.src.value = pong.texture; blur.uniforms.step.value.set(px.x * 2, 0); pass(blur, ping);
    blur.uniforms.src.value = ping.texture; blur.uniforms.step.value.set(0, px.y * 2); pass(blur, pong);
    // 3. lay it over the canvas
    renderer.setRenderTarget(null);
    renderer.setClearColor(clearColor, clearAlpha);
    const autoClear = renderer.autoClear;
    renderer.autoClear = false;
    composite.uniforms.glow.value = pong.texture;
    composite.uniforms.mask.value = mask.texture;
    composite.uniforms.strength.value = strength;
    quad.material = composite;
    renderer.render(quadScene, quadCamera);
    renderer.autoClear = autoClear;
  }
  return { setSize, render };
}

const hex = m => (m?.color ? m.color.getHex(THREE.SRGBColorSpace) : -1);
function meshesIn(object) {
  const out = [];
  object?.traverse(o => o.isMesh && out.push(o));
  return out;
}

// Which meshes of a dressed figure make up each garment.
function mapGarments(person, kind) {
  const all = meshesIn(person);
  const byColor = color => all.filter(m => hex(m.material) === color);
  const tunic = byColor(0xf6f1e4);
  const under = byColor(0xf2ecdd);
  const belt = all.find(m => m.geometry.type === "TorusGeometry" && Math.abs(m.geometry.parameters.radius - 0.37) < 1e-6);
  const sash = belt ? all.filter(m => m.material === belt.material) : [];
  const turban = all.find(m => m.geometry.type === "LatheGeometry" && hex(m.material) === 0xf7f2e6);
  const headCloth = turban ? meshesIn(turban.parent).filter(m => [0xf7f2e6, 0xefe8d8].includes(hex(m.material))) : [];
  if (kind === "ordinary") {
    return { "linen-tunic": tunic, "linen-breeches": under, "ordinary-sash": sash, "head-covering": headCloth };
  }
  if (kind === "atonement") {
    return { "holy-linen-garments": [...tunic, ...sash, ...headCloth] };
  }
  const glory = findGlory(person);
  const g = glory.children;
  const lower = glory.userData.lower.children;
  return {
    "embroidered-tunic": tunic,
    "high-priest-sash": sash,
    "blue-robe": [g[0], lower[0]],
    "bells-pomegranates": lower.slice(1),
    ephod: [g[1], g[2], g[3]],
    "shoulder-stones": g.slice(4, 10),
    breastplate: [...meshesIn(g[10]), g[11], g[12]],
    "urim-thummim": meshesIn(g[10]),
    mitre: headCloth,
    "golden-plate": findPlate(person)
  };
}

// offsetX / offsetY (numbers or functions) slide the subject off-centre, in fractions of half the
// view, so text can sit beside it (desktop) or below it (phone).
export function createStage(canvas, { drag = true, offsetX = 0, offsetY = 0, isActive = () => true } = {}) {
  const read = v => (typeof v === "function" ? v() : v);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.environment = studioEnvironment(renderer);
  scene.environmentIntensity = 0.7;
  scene.add(new THREE.HemisphereLight(0xfff0d8, 0x2a1d14, 0.8));
  const key = new THREE.DirectionalLight(0xffe2b8, 2.4);
  key.position.set(-4, 7, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xc8d4ff, 1.4);
  rim.position.set(5, 5, -5);
  scene.add(rim);

  const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 100);

  const turntable = new THREE.Group();
  scene.add(turntable);
  turntable.add(floorShadow());

  const figures = {
    ordinary: createPerson({ kind: "priest", head: "bonnet", sash: TEMPLE, skin: 0x99683f }),
    high: createPerson({ kind: "highPriest", head: "mitre", sash: TEMPLE, skin: 0xa3714d }),
    atonement: createPerson({ kind: "highPriest", head: "mitre", sash: ["#efe8d8"], skin: 0xa3714d })
  };
  figures.high.userData.figure.setOutfit("glory");
  figures.atonement.userData.figure.setOutfit("linen");
  // Day of Atonement: plain linen in place of the fine linen and the blue robe, yet the ephod,
  // breastplate and turban stay on, so Israel is still borne before God (Exodus 28:29)
  const atonementGlory = findGlory(figures.atonement);
  if (atonementGlory) {
    atonementGlory.visible = true;
    atonementGlory.children[0].visible = false;
    atonementGlory.userData.lower.visible = false;
  }
  for (const f of Object.values(figures)) { f.visible = false; turntable.add(f); }

  // the glory garments in the order Moses put them on Aaron (Leviticus 8:7-9)
  const glory = figures.high.children.length && findGlory(figures.high);
  const plate = findPlate(figures.high);
  const layerParts = glory && {
    "blue-robe": [glory.children[0], glory.userData.lower],
    ephod: [glory.children[1], glory.children[2], glory.children[3], ...glory.children.slice(4, 10)],
    breastplate: [glory.children[10], glory.children[11], glory.children[12]],
    "golden-plate": plate
  };

  let current = "high";
  figures.high.visible = true;

  const garmentMeshes = {
    ordinary: mapGarments(figures.ordinary, "ordinary"),
    high: mapGarments(figures.high, "high"),
    atonement: mapGarments(figures.atonement, "atonement")
  };
  const glow = createGlow(renderer);
  let lit = [];
  let glowAmount = 0;
  let glowWanted = 0;
  function highlight(id) {
    lit.forEach(mesh => mesh.layers.disable(GLOW_LAYER));
    lit = (garmentMeshes[current]?.[id] || []).filter(Boolean);
    lit.forEach(mesh => mesh.layers.enable(GLOW_LAYER));
    // fade in afresh for each new garment
    glowAmount = 0;
    glowWanted = lit.length ? 1 : 0;
  }

  // camera rig: everything eases toward its target each frame
  const view = { look: new THREE.Vector3(...ANCHORS.whole.look), dist: ANCHORS.whole.dist, yaw: 0, height: 0.6 };
  const want = { look: view.look.clone(), dist: view.dist, yaw: 0 };
  let userYaw = 0, spin = 0, dragging = false, lastX = 0;

  function setFigure(id) {
    current = id;
    for (const [k, f] of Object.entries(figures)) f.visible = k === id;
  }
  function focus(id, { instant = false } = {}) {
    highlight(id);
    const a = ANCHORS[id] || ANCHORS.whole;
    want.look.set(...a.look);
    want.dist = a.dist;
    want.yaw = a.yaw;
    userYaw = 0;
    if (instant) { view.look.copy(want.look); view.dist = want.dist; view.yaw = want.yaw; }
    wake();
  }
  // show the high priest dressed only up to a given garment (for the dressing story)
  function dressUpTo(stepIds) {
    if (!layerParts) return;
    for (const [id, parts] of Object.entries(layerParts)) {
      const on = stepIds.includes(id);
      for (const p of parts) if (p) p.visible = on;
    }
    // the shoulder chains belong with the breastplate; the girdle of the ephod with the ephod
  }
  function dressAll() { dressUpTo(Object.keys(layerParts || {})); }

  const tmp = new THREE.Vector3();
  function project(id) {
    const a = ANCHORS[id];
    if (!a?.pin) return null;
    tmp.set(...a.pin).applyAxisAngle(new THREE.Vector3(0, 1, 0), turntable.rotation.y);
    // hidden when the pin faces away from the camera
    const facing = tmp.clone().setY(0).normalize().dot(camera.position.clone().setY(0).normalize());
    tmp.project(camera);
    const r = canvas.getBoundingClientRect();
    return { x: (tmp.x + 1) / 2 * r.width, y: (1 - tmp.y) / 2 * r.height, visible: facing > -0.15 };
  }

  if (drag) {
    canvas.addEventListener("pointerdown", e => { dragging = true; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = "grabbing"; });
    canvas.addEventListener("pointermove", e => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      spin = dx * 0.012;
      userYaw += spin;
    });
    const end = () => { dragging = false; canvas.style.cursor = "grab"; };
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
    canvas.style.cursor = "grab";
    canvas.style.touchAction = "pan-y";
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    renderer.setSize(r.width, r.height, false);
    const buffer = renderer.getDrawingBufferSize(new THREE.Vector2());
    glow?.setSize(buffer.x, buffer.y);
    camera.aspect = r.width / Math.max(1, r.height);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  const listeners = [];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let last = performance.now();
  // draw only while the figure is on screen in an open, visible room
  let onScreen = true;
  let running = false;
  new IntersectionObserver(entries => {
    onScreen = entries.some(e => e.isIntersecting);
    wake();
  }).observe(canvas);
  document.addEventListener("visibilitychange", () => wake());
  const live = () => onScreen && !document.hidden && isActive();
  function wake() {
    if (running || !live()) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }
  function frame(now) {
    if (!live()) { running = false; return; }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const k = reduce ? 1 : 1 - Math.exp(-dt * 3.2);
    view.look.lerp(want.look, k);
    view.dist += (want.dist - view.dist) * k;
    view.yaw += (want.yaw - view.yaw) * k;
    if (!dragging) { userYaw += spin; spin *= 0.92; }
    turntable.rotation.y = view.yaw + userYaw;
    // a slightly raised camera, with optional sideways offset so text can sit beside the figure
    const half = view.dist * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const side = read(offsetX) * half * camera.aspect;
    const up = read(offsetY) * half;
    camera.position.set(view.look.x - side, view.look.y - up + view.dist * 0.08, view.look.z + view.dist);
    camera.lookAt(view.look.x - side, view.look.y - up, view.look.z);
    for (const f of Object.values(figures)) if (f.visible) f.userData.figure.update(dt);
    // the glow fades in, then breathes slowly
    glowAmount += (glowWanted - glowAmount) * (reduce ? 1 : 1 - Math.exp(-dt * 2.5));
    const breath = reduce ? 1 : 0.8 + 0.2 * Math.sin((now / 1000) * 2.2);
    renderer.render(scene, camera);
    glow.render(scene, camera, glowAmount * breath, 3.2 * (renderer.getPixelRatio() || 1));
    for (const fn of listeners) fn();
    requestAnimationFrame(frame);
  }
  wake();

  return { setFigure, focus, dressUpTo, dressAll, project, wake, resize, onFrame: fn => listeners.push(fn), get figure() { return current; } };
}

function findGlory(person) {
  let found = null;
  person.traverse(o => {
    if (!found && o.isGroup && o.userData.lower) found = o;
  });
  return found;
}
function findPlate(person) {
  const out = [];
  person.traverse(o => {
    if (o.isMesh && o.geometry.type === "BoxGeometry" && Math.abs(o.geometry.parameters.width - 0.2) < 1e-6 && Math.abs(o.geometry.parameters.height - 0.07) < 1e-6) out.push(o);
    if (o.isMesh && o.geometry.type === "TorusGeometry" && Math.abs(o.geometry.parameters.tube - 0.008) < 1e-6) out.push(o);
  });
  return out;
}
