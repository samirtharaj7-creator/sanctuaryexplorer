import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { CINEMATIC_PATHS, STUDY_PATHS } from "./content/scene-paths.js";
import { CHRONICLE_PATHS } from "./content/chronicle-tours.js";
import { mapPoint, INTERIOR_VIEWS, ARTICLE_VIEWS, STEP_EXTRAS, STATIONS, TOUR_STOPS } from "./content/scene-staging.js";
import { buildWorld, ARTICLE_POINTS, heightAt, assetsSettled } from "./sanctuary-world.js";
import { createPerson, createAnimal, preloadFigures, sparingFigures } from "./sanctuary-figures.js";
import { FinishPass } from "./sanctuary-post.js";

// figures stand on the court floor, and on the rolling ground of the camp outside it
const groundAt = (x, z) => heightAt(x, z) + 0.03;

const ASSET_VERSION = "tour-1";
const LAYERS = ["court", "furniture", "priest", "veils", "coverings", "camp"];
const INTERIOR_ARTICLE_IDS = new Set(["lampstand", "shewbread", "incense", "ark"]);
const VEIL_ARTICLE_IDS = new Set(["entranceVeil", "innerVeil"]);

// free-look views; the cutaway hides the south wall, its covering and the roof
const VIEW_PRESETS = {
  side: { label: "Side Cutaway", camera: [26, 24, 48], target: [-11, 3, 0], cutaway: true },
  top: { label: "Top View", camera: [0, 128, 0.01], target: [0, 0, 0], cutaway: false },
  walk: { label: "Walkthrough", camera: [64, 5.2, 9], target: [25, 3, 0], cutaway: false },
  holy: { label: "Holy Place", camera: [-4, 10, 17], target: [-11, 2.4, 0], cutaway: true },
  mostHoly: { label: "Most Holy", camera: [-19, 9, 13.5], target: [-25, 2.2, 0], cutaway: true }
};

const STUDY_PATH_SETTINGS = {
  default: { transition: 2.4, hold: 7200 },
  sinner: { transition: 3.25, hold: 10800 }
};

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// smootherstep; clamped because floating point can land a hair past 1 near the end,
// and a curve sampled past 1 has no point there (getPointAt throws)
const ease = t => Math.min(1, Math.max(0, t * t * t * (t * (t * 6 - 15) + 10)));
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const pad = n => String(n).padStart(2, "0");
const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// which room a point is in: out, holy, most
const zoneOf = p => (p.x < 0.3 && p.x > -30 && Math.abs(p.z) < 5.2 && p.y < 10 ? (p.x < -19.8 ? "most" : "holy") : "out");
const DOOR_OUT = V(9, 4.2, 0);
const DOOR_IN = V(-2.5, 4.1, 0);
const VEIL_OUT = V(-15.5, 3.95, 0.9);
const VEIL_IN = V(-19.9, 3.75, 1.6);
const HIGH = V(44, 16, 8);

// does the straight line from a to b pass through the tent (x -31 to 1, z -6.5 to 6.5, up to the roof)?
function crossesTent(a, b) {
  for (let i = 1; i < 16; i++) {
    const t = i / 16, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t;
    if (x > -31.5 && x < 1.5 && Math.abs(z) < 7 && y < 11.5) return true;
  }
  return false;
}
// a mid point for a flight from a to b: a gentle rise, and over the roof if the line would cut through the tent
function arcMid(a, b, rise, cap) {
  const mid = a.clone().lerp(b, 0.5);
  mid.y += Math.min(a.distanceTo(b) * rise, cap);
  if (crossesTent(a, b)) mid.y = Math.max(mid.y, 15 + Math.min(a.distanceTo(b) * 0.05, 8));
  return mid;
}

// where people and animals may not stand: [minX, maxX, minZ, maxZ]
const OBSTACLES = [
  [21.6, 28.4, -3.4, 3.4], // altar
  [21.0, 24.2, 3.4, 11.8], // the altar's ramp
  [9.9, 14.1, -2.1, 2.1], // laver
  [-19.2, -17.8, -0.7, 0.7], // altar of incense
  [-26.4, -23.6, -3.0, 2.6], // ark and its staves, set across the room (north to south)
  [-12.2, -9.8, 2.5, 3.9], // lampstand
  [-12.2, -9.8, -3.9, -2.5], // table
  ...STATIONS.x.map(x => [x - 1.6, x + 1.6, STATIONS.z - 0.78, STATIONS.z + 0.78]) // the tables of slaying
];
// boards and hangings a walker cannot pass: the tent's three board walls, the inner veil and the door
// pillars (each open in the middle, where the curtain is drawn aside), and the court hangings with the gate open
const WALLS = [
  [-30.6, 0.6, 4.75, 5.7], [-30.6, 0.6, -5.7, -4.75],
  [-31, -29.6, -5.7, 5.7],
  [-20.2, -19.4, 1.7, 5.7], [-20.2, -19.4, -5.7, -1.7],
  [-0.3, 0.9, 2.8, 5.7], [-0.3, 0.9, -5.7, -2.8],
  [-50.6, 50.6, 24.6, 25.6], [-50.6, 50.6, -25.6, -24.6], [-50.6, -49.6, -25.6, 25.6],
  [49.6, 50.6, 10.2, 25.6], [49.6, 50.6, -25.6, -10.2]
];
const SOLIDS = [...OBSTACLES, ...WALLS];
// what stands between the camera and a person, with its height, for choosing a guided view: the fire counts as
// part of the altar; the court's hangings are five cubits high and the gate stands open
const SCREENS = [
  [21.6, 28.4, -3.4, 3.4, 3.1], [22.6, 27.4, -2.4, 2.4, 7], [21.0, 24.2, 3.4, 11.8, 1.6], [10.1, 13.9, -1.9, 1.9, 3.1],
  [-19.2, -17.8, -0.7, 0.7, 2.2], [-26.4, -23.6, -1.4, 1.4, 3.4], [-12, -10, 2.5, 3.9, 4], [-12.2, -9.8, -3.9, -2.5, 2], ...STATIONS.x.map(x => [x - 1.5, x + 1.5, STATIONS.z - 0.7, STATIONS.z + 0.7, 1.1]),
  [-31, 0.8, 4.8, 5.8, 10.5], [-31, 0.8, -5.8, -4.8, 10.5], [-31, -29.8, -5.8, 5.8, 10.5],
  [-20.2, -19.4, 1.7, 5.7, 10], [-20.2, -19.4, -5.7, -1.7, 10], [-0.4, 0.6, 2.6, 5.7, 10], [-0.4, 0.6, -5.7, -2.6, 10],
  [-50.5, 50.5, 24.6, 25.4, 5.3], [-50.5, 50.5, -25.4, -24.6, 5.3], [-50.4, -49.6, -25, 25, 5.3], [49.6, 50.6, 8.6, 25, 5.3], [49.6, 50.6, -25, -8.6, 5.3],
  [49.8, 50.5, -3.7, -3, 5.2], [49.8, 50.5, 3, 3.7, 5.2]
];
// The lead rope: twisted cord of one length, so it hangs slack between the hand and the collar and lies on the
// ground when they stand close.
function leadRope(length = 3.5, turns = 34, round = 7, thick = 0.026) {
  const n = (turns + 1) * round, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), index = [];
  for (let i = 0; i < turns; i++) for (let j = 0; j < round; j++) { const a = i * round + j, b = i * round + (j + 1) % round; index.push(a, b, a + round, b, b + round, a + round); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage));
  for (let i = 0; i <= turns; i++) for (let j = 0; j < round; j++) { uv[(i * round + j) * 2] = j / round; uv[(i * round + j) * 2 + 1] = i / turns; }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(index);
  const m = new THREE.MeshStandardMaterial({ color: 0x9a7b52, roughness: 0.95 });
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vLay;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLay = uv;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vLay;").replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= 0.62 + 0.5 * abs(sin(3.14159 * (vLay.x * 3.0 + vLay.y * 95.0)));");
  };
  const rope = new THREE.Mesh(g, m), P = Array.from({ length: turns + 1 }, () => V()), t = V(), side = V(), up = V();
  rope.castShadow = true; rope.receiveShadow = true;
  rope.userData.run = (from, to) => {
    const span = from.distanceTo(to), slack = Math.max(0, length - span), sag = Math.sqrt(slack * Math.max(span, 0.6) * 0.375) + 0.04;
    P.forEach((p, i) => { const k = i / turns; p.lerpVectors(from, to, k); p.y = Math.max(p.y - 4 * sag * k * (1 - k), groundAt(p.x, p.z) + thick); });
    P.forEach((p, i) => {
      t.subVectors(P[Math.min(turns, i + 1)], P[Math.max(0, i - 1)]).normalize();
      side.set(-t.z, 0, t.x).normalize(); up.crossVectors(side, t);
      for (let j = 0; j < round; j++) {
        const w = j / round * Math.PI * 2, c = Math.cos(w), s = Math.sin(w), k = (i * round + j) * 3;
        for (const [q, a] of [[0, "x"], [1, "y"], [2, "z"]]) { nor[k + q] = side[a] * c + up[a] * s; pos[k + q] = p[a] + nor[k + q] * thick; }
      }
    });
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  };
  return rope;
}
const LEADING = new Set(["walk", "stand", "lead"]); // the poses in which a man still has the rope in his hand
const TALL = { lamb: 1.7, goatA: 1.9, liveGoat: 1.9, ram: 2.1, bull: 3.2, familyB: 3.1 };
const MERCY_SEAT = 1.88; // the height of its top, where sprinkled blood comes to rest
const BODY = 0.38; // half a walker's width
const solidAt = (x, z, r = BODY) => SOLIDS.some(([x0, x1, z0, z1]) => x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r);
const clearLine = (a, b) => {
  const n = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.15));
  for (let i = 1; i < n; i++) if (solidAt(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return false;
  return true;
};

function vector(values) {
  return new THREE.Vector3(values[0], values[1], values[2]);
}

function labelFor(id) {
  const labels = {
    altar: "Altar of Burnt Offering",
    laver: "The Laver",
    lampstand: "Golden Lampstand",
    shewbread: "Table of Shewbread",
    incense: "Altar of Incense",
    ark: "Ark of the Covenant",
    gate: "The Courtyard Gate",
    posts: "Courtyard Posts and Linen Fence",
    priest: "The Priest in the Sanctuary",
    entranceVeil: "The Entrance Veil",
    innerVeil: "The Inner Veil",
    coverings: "Tabernacle Coverings",
    camp: "The Camp of Israel",
    levites: "The Levites Around the Court",
    "person-offerer": "Hanan, Bringing His Lamb",
    "person-elder": "Nahshon, Captain of Judah",
    "person-craftsman": "Aholiab of Dan",
    "person-mother": "Ednah, a Mother",
    "person-mirror": "Zillah, Who Gave Her Mirror",
    "person-spinner": "Atarah, a Spinner",
    "person-aaron": "Aaron, the High Priest",
    "person-eleazar": "Eleazar, Son of Aaron",
    "person-ithamar": "Ithamar, Son of Aaron",
    "person-shepherd": "Jether, a Shepherd of Judah"
  };
  return labels[id] || id;
}

function escapeHtml(text = "") {
  return String(text).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
}

function ensureStylesheet() {
  if (document.querySelector("link[data-sanctuary-scene-css]")) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `./sanctuary-scene.css?v=${ASSET_VERSION}`;
  link.dataset.sanctuarySceneCss = "";
  document.head.appendChild(link);
}

const SPARE = 4; // how much sooner a weaker phone takes the lighter shapes of people and beasts
// The edge of a shadow softened from four points of its picture instead of sixteen: on a weaker phone that is
// asked for at every point of the screen.
const FEWER_POINTS = `
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			vec2 f = fract( shadowCoord.xy * shadowMapSize - 0.5 ), uv = shadowCoord.xy - f * texelSize;
			shadow = mix(
				mix( texture2DCompare( shadowMap, uv, shadowCoord.z ), texture2DCompare( shadowMap, uv + vec2( texelSize.x, 0.0 ), shadowCoord.z ), f.x ),
				mix( texture2DCompare( shadowMap, uv + vec2( 0.0, texelSize.y ), shadowCoord.z ), texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ), f.x ), f.y );
`;
function fewerShadowPoints() {
  const chunk = THREE.ShaderChunk, from = "#elif defined( SHADOWMAP_TYPE_PCF_SOFT )", to = "#elif defined( SHADOWMAP_TYPE_VSM )";
  const a = chunk.shadowmap_pars_fragment.indexOf(from), b = chunk.shadowmap_pars_fragment.indexOf(to, a);
  if (a > 0 && b > a) chunk.shadowmap_pars_fragment = chunk.shadowmap_pars_fragment.slice(0, a + from.length) + FEWER_POINTS + chunk.shadowmap_pars_fragment.slice(b);
}
const OUTDOOR_FILL = 4.2; // the light the sunlit ground throws back up
export class SanctuaryThreeScene {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.openArticle = options.openArticle || (() => {});
    this.openFlag = options.openFlag || null; // without it a flag opens the study of the camp
    this.canTalk = options.talk !== false; // the website has no conversations, so nobody there is marked as ready for one
    this.isActive = options.isActive || (() => true);
    // sharpness (pixels drawn per point of screen) from best to lightest; the app asks for more than the website
    this.sharpness = options.sharpness || [1.5, 1.25, 1, 0.8];
    // sparing: opened for a phone with little memory or power. It draws lightly from its very first picture and never goes back.
    this.sparing = Boolean(options.sparing);
    this.graphics = this.sparing ? "low" : "auto"; this.thrift = 1; this.light = this.sparing;
    this.frame = canvas.closest(".scene-frame");
    this.caption = document.querySelector("#scene-path-caption");
    this.tooltip = document.querySelector("#scene-tooltip");
    this.viewButtons = [...document.querySelectorAll("[data-scene-view]")];
    this.layerButtons = [...document.querySelectorAll("[data-scene-layer]")];
    this.pathButtons = [...document.querySelectorAll("[data-scene-path]")];
    this.sceneControlButtons = [...document.querySelectorAll("[data-scene-control]")];
    this.clock = new THREE.Clock();
    this.selectables = [];
    this.selectableObjects = new Map();
    this.layers = new Map();
    this.activeLayers = new Set(LAYERS);
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.actors = new Map();
    this.pointerStart = null;
    this.dragExceeded = false;

    // guided camera
    this.mode = "tour"; // tour | path | free
    this.tourStop = 0;
    this.camPos = vector(TOUR_STOPS[0].pos);
    this.camLook = vector(TOUR_STOPS[0].look);
    this.flight = null;
    this.freeTween = null;
    this.orbitAngle = 0;
    this.yaw = 0;
    this.pitch = 0;
    this.yawTarget = 0;
    this.pitchTarget = 0;
    this.interior = 0;
    this.offset = { x: 0, y: 0, tx: 0, ty: 0 };

    // guided scenes
    this.pathTimer = null;
    this.pathId = null;
    this.pathSteps = null;
    this.pathSettings = null;
    this.pathIsCinematic = false;
    this.pathStep = -1;
    this.paused = false;

    this.tmpA = V();
    this.tmpB = V();
    ensureStylesheet();
    this.buildOverlay();
    this.init();
    this.bind();
    this.resize();
    this.startTour(0, true);
    this.animate();
    this.watchFrameLoop();
  }

  // ---------- setup ----------
  init() {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, powerPreference: "high-performance" }); // the edges are smoothed in the finish pass's own target
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.sharpness[0]));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false; // redrawn every second frame (see renderFrame)
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.95;
    this.finish = new FinishPass(this.renderer);
    if (this.sparing) {
      this.finish.light = this.finish.waiting = true;
      fewerShadowPoints();
      sparingFigures();
      this.renderer.debug.checkShaderErrors = false; // asking after each program makes the page stand still until it is built
    }

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(48, 1, 0.1, 14000);

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enabled = false;
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.screenSpacePanning = false;
    this.controls.minDistance = 3;
    this.controls.maxDistance = 420;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.03;
    this.controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
    this.controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
    this.controls.addEventListener("start", () => this.handleManualNavigation());

    LAYERS.forEach(id => {
      const group = new THREE.Group();
      group.name = `layer-${id}`;
      this.layers.set(id, group);
      this.scene.add(group);
    });

    this.world = buildWorld({
      renderer: this.renderer,
      scene: this.scene,
      layers: this.layers,
      sparing: this.sparing,
      register: (id, object) => this.registerSelectable(id, object)
    });
    this.occluders = this.world.occluders;
    // resolves once every baked model and texture has arrived (or after 20 s, so a slow piece never blocks the page)
    this.ready = Promise.race([
      Promise.all([assetsSettled(), preloadFigures().catch(() => {})]),
      new Promise(resolve => setTimeout(resolve, this.sparing ? 40000 : 20000))
    ]).then(() => this.sparing && this.readyAtOnce()).then(() => {
      try { this.world.openEyes(); } catch (err) { console.warn("reflections not made", err); }
      this.renderer.shadowMap.needsUpdate = true;
      // loading is slow on any device and says nothing about its speed, so the timing starts after it
      setTimeout(() => {
        Promise.race([this.sparing ? this.readyTheRest().then(() => this.warmActors()) : this.warmActors(), new Promise(resolve => setTimeout(resolve, this.sparing ? 25000 : 12000))])
          .catch(() => {}).then(() => { this.settled = true; });
      }, 2000);
      return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });

    this.addPriest();
    this.addCinematicActors();
    this.addCampLife();
    if (this.sparing) {
      this.world.setLight(true); this.thrift = SPARE;
      // Where the chip can work on its own while the models are still arriving, it is given what is there from time to time.
      this.alone = this.renderer.extensions.has("KHR_parallel_shader_compile");
      if (this.alone) this.asking = setInterval(() => {
        if (this.scene.userData.envGain) this.askForPrograms(this.inView()); // the light of the sky is part of every program
      }, 700);
    }
  }

  // On a weaker phone nothing is drawn while the models arrive: each new thing drawn would stop the page until the
  // graphics chip had made ready for it. When all is there, only what the first view shows is made ready, and the
  // scene appears; the rest follows a little at a time (readyTheRest), before the viewer gets to it.
  async readyAtOnce() {
    clearInterval(this.asking);
    try {
      // the coverings lie four deep, and only the topmost is seen whole
      // (not the veils: there the cherubim would be bent out of shape)
      this.layers.get("coverings").traverse(o => {
        if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry.index?.count > 4500) o.geometry = this.world.thinned(o.geometry, 0.4);
      });
      this.plainer();
      if (this.alone) await Promise.race([this.askForPrograms(this.inView(), true), new Promise(resolve => setTimeout(resolve, 20000))]);
    } catch (error) {
      console.warn("could not ready the scene beforehand", error);
    }
    // whatever happened, the scene is shown
    this.finish.waiting = false;
    this.resize();
  }
  plainer() {
    this.scene.traverse(o => { for (const m of [].concat(o.material || [])) if (m.isMeshPhysicalMaterial && m.defines.PHYSICAL !== undefined) {
      m.sheen = m.clearcoat = 0;
      delete m.defines.PHYSICAL; // without its sheen it is a plain material, and can share a plain one's program
      m.needsUpdate = true;
    } });
  }
  inView() {
    const list = [], ball = new THREE.Sphere(), view = new THREE.Frustum();
    if (this.mode !== "free") { this.camera.position.copy(this.camPos); this.camera.lookAt(this.camLook); }
    this.scene.updateMatrixWorld(true); this.camera.updateMatrixWorld();
    view.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse));
    this.scene.traverseVisible(o => {
      if (!o.material || !o.geometry) return;
      if (o.frustumCulled && !o.isInstancedMesh) {
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        if (!view.intersectsSphere(ball.copy(o.boundingSphere || o.geometry.boundingSphere).applyMatrix4(o.matrixWorld))) return;
      }
      list.push(o);
    });
    return list;
  }
  // ask the graphics chip to make ready for these; with `wait`, resolves when it has
  askForPrograms(list, wait = false) {
    const r = this.renderer, before = r.getRenderTarget();
    this.plainer();
    const these = { traverse: f => list.forEach(f), traverseVisible() {} };
    try {
      r.setRenderTarget(this.finish.target); // as in warmActors
      return wait ? r.compileAsync(these, this.camera, this.scene) : r.compile(these, this.camera, this.scene);
    } finally { r.setRenderTarget(before); }
  }
  // one kind of material at a time, with a rest between, so that the picture keeps moving
  async readyTheRest() {
    const known = new Set(), rest = [], had = this.renderer.properties;
    this.scene.traverse(o => {
      if (!o.material || !o.geometry || Array.isArray(o.material) || known.has(o.material) || had.get(o.material).currentProgram) return;
      known.add(o.material); rest.push(o);
    });
    for (const o of rest) {
      if (!had.get(o.material).currentProgram) try { this.askForPrograms([o]); } catch { /* it is made ready when it is first seen */ }
      await new Promise(resolve => setTimeout(resolve, this.alone ? 30 : 180));
    }
    this.world.openPool();
  }

  // The people of the guided scenes are hidden until a scene calls them. Ready their materials and pictures
  // beforehand, a little in each frame, so that no scene pauses at the moment they first appear.
  async warmActors() {
    const r = this.renderer, before = r.getRenderTarget();
    let job;
    try {
      // the same target the scene is drawn into, or the programs made here would not be the ones used
      r.setRenderTarget(this.finish.target);
      job = r.compileAsync(this.actorsGroup, this.camera, this.scene);
    } catch (error) {
      console.warn("could not ready the figures beforehand", error);
    } finally {
      r.setRenderTarget(before);
    }
    await job;
    const textures = new Set();
    this.actorsGroup.traverse(object => {
      [].concat(object.material || []).forEach(m => Object.values(m).forEach(v => { if (v && v.isTexture && v.image) textures.add(v); }));
    });
    for (const texture of textures) {
      await new Promise(resolve => setTimeout(resolve, 40));
      r.initTexture(texture);
    }
    this.warmed = true;
  }

  addPriest() {
    const priest = createPerson({ kind: "priest", head: "bonnet", sash: ["#2c4a96", "#efe8d8", "#5f2a70", "#efe8d8", "#a3292b", "#efe8d8"] });
    const spot = this.world.priestSpot;
    priest.position.copy(spot.position);
    priest.rotation.y = Math.atan2(spot.lookAt.x - spot.position.x, spot.lookAt.z - spot.position.z);
    priest.userData.figure.setPose("attend");
    // Aaron, Eleazar and Ithamar now stand in the court and talk (addCampLife), so this unnamed priest by the
    // laver is kept out of sight; he stays in the scene only because the frame loop still poses him
    priest.visible = false;
    this.layers.get("priest").add(priest);
    this.standingPriest = priest;
  }

  // Life on the broad way before the gate (Numbers 3:38): a worshipper bringing a lamb, men talking,
  // a family at a tent's mouth, a shepherd with his flock. Part of the camp layer, so it comes and goes with it.
  addCampLife() {
    const camp = this.layers.get("camp");
    if (!camp) return;
    this.campLife = [];
    const put = (figure, x, z, lookX, lookZ, pose = "stand") => {
      figure.position.set(x, groundAt(x, z), z);
      figure.rotation.y = Math.atan2(lookX - x, lookZ - z);
      figure.userData.figure.setPose(pose);
      camp.add(figure);
      this.campLife.push(figure);
      return figure;
    };
    const man = o => createPerson({ kind: "man", ...o });
    // A few of these people can be spoken with: a tap opens what each has to say of the sanctuary, and a soft
    // ring of light at their feet shows which. The rest of the camp is the crowd that lives round them.
    const talk = (figure, id) => {
      if (!this.canTalk) return figure;
      figure.traverse(object => { if (object.isMesh) this.registerSelectable(id, object); });
      const ring = new THREE.Mesh(this.talkRing || (this.talkRing = new THREE.RingGeometry(0.95, 1.25, 40).rotateX(-Math.PI / 2)),
        new THREE.MeshBasicMaterial({ color: 0xf0c45a, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
      ring.position.set(figure.position.x, figure.position.y + 0.06, figure.position.z);
      ring.renderOrder = 2;
      const home = figure.parent || camp;
      home.add(ring);
      // from far off the ring is a sliver on the ground: a small gold light above the head marks them too
      if (!this.talkGlow) {
        const c = document.createElement("canvas"); c.width = c.height = 64;
        const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        r.addColorStop(0, "rgba(255,236,170,1)"); r.addColorStop(0.28, "rgba(246,200,96,0.95)"); r.addColorStop(0.6, "rgba(240,180,70,0.3)"); r.addColorStop(1, "rgba(240,180,70,0)");
        g.fillStyle = r; g.fillRect(0, 0, 64, 64);
        this.talkGlow = new THREE.CanvasTexture(c); this.talkGlow.colorSpace = THREE.SRGBColorSpace;
      }
      const beacon = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.talkGlow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      beacon.position.set(figure.position.x, figure.position.y + 4.6, figure.position.z);
      beacon.renderOrder = 3;
      home.add(beacon);
      this.talkers.push({ id, figure, ring, beacon, yaw: figure.rotation.y, home: figure.rotation.y, phase: this.talkers.length * 1.3 });
      return figure;
    };
    this.talkers = [];
    // bringing an offering to the door of the court (Leviticus 1:3)
    talk(put(man({ tunic: 0xa98260, mantle: 0x5e4634, sash: ["#7a3a26"], headColor: 0xe3d6bd, skin: 0x93633f }), 61, 3.2, 50, 1.5, "lead"), "person-offerer");
    put(createAnimal("lamb"), 59.9, 4.3, 50, 2);
    // an elder of Judah, whose camp lies toward the sunrise (Numbers 2:3), and one of the craftsmen who made the tent
    talk(put(man({ tunic: 0x8c7a62, mantle: 0x3e342c, sash: ["#4f3a28"], headColor: 0xd9ccb1, skin: 0x8a5a38 }), 55.5, -8.2, 57, -6.6, "stand"), "person-elder");
    talk(put(man({ tunic: 0xd2c2a4, sash: ["#2f3e5e"], headColor: 0xefe5d0, skin: 0x9c6b45 }), 57, -6.6, 55.5, -8.2, "receive"), "person-craftsman");
    // a mother come with her son, her days of purifying ended (Leviticus 12:6)
    const mother = talk(put(createPerson({ kind: "woman", tunic: 0xb9a486, mantle: 0x8a6a5c, sash: ["#8a3b2a"], headColor: 0xd8c8ab, skin: 0xa77551 }), 63.6, -17.4, 58, -10, "stand"), "person-mother");
    const son = put(createPerson({ kind: "youth", tunic: 0xbf966a, sash: ["#6e4c2e"], headColor: 0xe6d8bf, scale: 0.78 }), 64.9, -16.5, 58, -10, "stand");
    son.traverse(object => { if (object.isMesh) this.registerSelectable("person-mother", object); });
    void mother;
    // a woman who gave her bronze mirror for the laver (Exodus 38:8), and one who spun the goats' hair (Exodus 35:26)
    talk(put(createPerson({ kind: "woman", tunic: 0xc9b493, mantle: 0x6a5a7a, sash: ["#5f2a70"], headColor: 0xe0d2b8, skin: 0x9c6b45 }), 54.5, 7.5, 50, 4, "stand"), "person-mirror");
    talk(put(createPerson({ kind: "woman", tunic: 0xbfa07a, mantle: 0x7a5a40, sash: ["#4f3a28"], headColor: 0xd3c2a2, skin: 0x8f603d }), 68.5, -12.5, 62, -6, "spin"), "person-spinner");
    // In the court: Aaron in the garments of glory and beauty (Exodus 28:2), and his sons Eleazar and Ithamar at
    // their service (Numbers 3:2-4). They stand in the court's own layer, and step aside like the rest for a story.
    const court = this.layers.get("priest") || camp;
    const inCourt = (figure, x, z, lookX, lookZ, pose = "attend") => { put(figure, x, z, lookX, lookZ, pose); court.add(figure); return figure; };
    const linen = ["#2c4a96", "#efe8d8", "#5f2a70", "#efe8d8", "#a3292b", "#efe8d8"];
    const aaron = inCourt(createPerson({ kind: "highPriest", head: "mitre", sash: ["#efe8d8"], skin: 0xa3714d }), 17.5, -4.2, 32, -2);
    aaron.userData.figure.setOutfit("glory");
    talk(aaron, "person-aaron");
    talk(inCourt(createPerson({ kind: "priest", head: "bonnet", sash: linen, skin: 0x9a6a44 }), 25.6, -5.6, 25, 0), "person-eleazar"); // on the north side, clear of the ramp
    talk(inCourt(createPerson({ kind: "priest", head: "bonnet", sash: linen, skin: 0x8d5f3c }), 35, -5.5, 44, -3), "person-ithamar");
    // a shepherd driving his flock across the way
    talk(put(man({ tunic: 0x7d6a52, mantle: 0x4a3a2e, sash: ["#3d2f22"], headColor: 0xcbbd9f, skin: 0x8f603d }), 79, 4.5, 70, 11, "lead"), "person-shepherd");
    let seed = 3;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 11; i++) {
      const x = 70 + rnd() * 7.5, z = 6 + rnd() * 6.5;
      const sheep = createAnimal(i % 5 === 0 ? "ram" : "lamb");
      if (i % 5) sheep.scale.setScalar(1.12 + rnd() * 0.2);
      put(sheep, x, z, x - 6 + rnd() * 2, z + 4 - rnd() * 3, rnd() < 0.3 ? "bow" : "stand"); // some grazing
    }
  }

  addCinematicActors() {
    this.actorsGroup = new THREE.Group();
    this.actorsGroup.name = "cinematic-actors";
    this.actorsGroup.visible = false;
    this.scene.add(this.actorsGroup);
    const temple = ["#2c4a96", "#efe8d8", "#5f2a70", "#efe8d8", "#a3292b", "#efe8d8"];
    const make = {
      sinner: () => createPerson({ kind: "man", tunic: 0xb98a5e, mantle: 0x6f4a32, sash: ["#8a3b2a"], headColor: 0xe7dcc4, skin: 0x9c6b45 }),
      priestActor: () => createPerson({ kind: "priest", head: "bonnet", sash: temple }),
      highPriest: () => createPerson({ kind: "highPriest", head: "mitre", sash: ["#efe8d8"], skin: 0xa3714d }),
      fitMan: () => createPerson({ kind: "man", tunic: 0x9c7b5a, sash: ["#4f3a28"], headColor: 0xd8c8a8, skin: 0x8f603d }),
      familyA: () => createPerson({ kind: "woman", tunic: 0xc2ab8a, mantle: 0x3f4d63, sash: ["#8a3b2a"], headColor: 0xcdb79a, skin: 0xa77551 }),
      familyB: () => createPerson({ kind: "youth", tunic: 0xc49a6c, sash: ["#6e4c2e"], headColor: 0xe6d8bf, scale: 0.78 }),
      lamb: () => createAnimal("lamb"),
      goatA: () => createAnimal("goat"),
      ram: () => createAnimal("ram"),
      liveGoat: () => createAnimal("scapegoat"),
      bull: () => createAnimal("bull")
    };
    Object.entries(make).forEach(([id, build]) => {
      const actor = build();
      actor.visible = false;
      actor.userData.yaw = 0;
      actor.userData.yawTarget = 0;
      actor.userData.move = null;
      if (id === "priestActor" || id === "highPriest") actor.traverse(object => { if (object.isMesh) this.registerSelectable("priest", object); });
      this.actors.set(id, actor);
      this.actorsGroup.add(actor);
    });
    this.servantLight = new THREE.PointLight(0xffdcb0, 0, 8, 1.4);
    this.scene.add(this.servantLight);
    // who leads which animals, each pair with its own cord
    this.ropes = [["fitMan", ["liveGoat"]], ["sinner", ["lamb", "ram", "goatA"]]].map(([man, beasts]) => {
      const rope = leadRope();
      rope.visible = false; rope.frustumCulled = false;
      this.actorsGroup.add(rope);
      return { man, beasts, rope };
    });
  }

  buildOverlay() {
    const overlay = document.createElement("div");
    overlay.className = "sx-overlay";
    overlay.innerHTML = `
      <div class="sx-pins"></div>
      <div class="sx-chip"><i aria-hidden="true"></i><span></span></div>
      <p class="sx-title" aria-hidden="true"></p>
      <aside class="sx-card" aria-label="Guided tour">
        <div class="sx-card-top">
          <span class="sx-label">Stop</span>
          <span class="sx-of"><span class="sx-count"></span><button class="sx-mini" type="button" aria-expanded="true" aria-label="Shrink the card">–</button></span>
        </div>
        <div class="sx-num" aria-hidden="true"></div>
        <h2 class="sx-name"></h2>
        <p class="sx-ref"></p>
        <p class="sx-body"></p>
        <dl class="sx-stats"></dl>
        <div class="sx-nav">
          <button class="sx-btn sx-ghost sx-prev" type="button" aria-label="Previous">←</button>
          <button class="sx-btn sx-ghost sx-pause" type="button" aria-pressed="false" hidden>Pause</button>
          <button class="sx-btn sx-next" type="button">Next stop <span aria-hidden="true">→</span></button>
        </div>
      </aside>
      <nav class="sx-progress" aria-label="Steps">
        <div class="sx-track"><div class="sx-fill"></div></div>
        <div class="sx-dots"></div>
      </nav>`;
    this.frame.appendChild(overlay);
    const $ = selector => overlay.querySelector(selector);
    this.ui = {
      overlay,
      pins: $(".sx-pins"),
      chip: $(".sx-chip span"),
      title: $(".sx-title"),
      card: $(".sx-card"),
      label: $(".sx-label"),
      count: $(".sx-count"),
      mini: $(".sx-mini"),
      num: $(".sx-num"),
      name: $(".sx-name"),
      ref: $(".sx-ref"),
      body: $(".sx-body"),
      stats: $(".sx-stats"),
      prev: $(".sx-prev"),
      pause: $(".sx-pause"),
      next: $(".sx-next"),
      fill: $(".sx-fill"),
      dots: $(".sx-dots")
    };

    // the guided tour / free look switch sits with Reset and Fullscreen
    const toolbar = this.frame.querySelector(".scene-toolbar");
    this.modeButton = document.createElement("button");
    this.modeButton.type = "button";
    this.modeButton.className = "tool-button sx-mode";
    toolbar?.prepend(this.modeButton);

    this.caption?.classList.add("sx-caption");

    // numbered pins for the tour stops
    this.pins = TOUR_STOPS.map((stop, index) => {
      if (!stop.pin) return null;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "sx-pin";
      button.innerHTML = `${index}<span class="sx-lbl">${escapeHtml(stop.short)}</span>`;
      button.setAttribute("aria-label", `Go to stop ${index}: ${stop.name}`);
      button.addEventListener("click", () => this.goTourStop(index));
      this.ui.pins.appendChild(button);
      return { button, point: vector(stop.pin), index };
    });
  }

  bind() {
    window.addEventListener("resize", () => this.resize());
    if ("ResizeObserver" in window) {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.frame);
      this.cardObserver = new ResizeObserver(() => this.measureOffset());
      this.cardObserver.observe(this.ui.card);
    }
    if ("IntersectionObserver" in window) {
      this.onScreen = true;
      new IntersectionObserver(entries => {
        this.onScreen = entries[0].isIntersecting;
      }).observe(this.frame);
    } else {
      this.onScreen = true;
    }
    window.addEventListener("keydown", event => this.key(event));
    this.canvas.addEventListener("pointerdown", event => this.pointerDown(event));
    this.canvas.addEventListener("pointermove", event => this.pointerMove(event));
    window.addEventListener("pointerup", () => this.pointerUp());
    this.canvas.addEventListener("pointerleave", () => {
      if (this.tooltip) this.tooltip.hidden = true;
    });
    this.canvas.addEventListener("wheel", () => {
      if (this.mode === "free") this.handleManualNavigation();
    }, { passive: true });
    this.canvas.addEventListener("click", event => this.click(event));
    this.canvas.addEventListener("contextmenu", event => event.preventDefault());

    this.ui.prev.addEventListener("click", () => this.step(-1));
    this.ui.next.addEventListener("click", () => this.step(1));
    this.ui.pause.addEventListener("click", () => this.setPaused(!this.paused));
    this.ui.mini.addEventListener("click", () => {
      const min = this.ui.card.classList.toggle("sx-min");
      this.ui.mini.textContent = min ? "+" : "–";
      this.ui.mini.setAttribute("aria-expanded", String(!min));
      this.ui.mini.setAttribute("aria-label", min ? "Show the full card" : "Shrink the card");
      this.measureOffset();
    });
    this.modeButton.addEventListener("click", () => {
      if (this.mode === "free") this.startTour(this.tourStop);
      else this.setFree();
    });

    document.querySelector("#reset-scene")?.addEventListener("click", () => {
      if (this.mode === "free") this.applyView("side");
      else {
        this.yawTarget = 0;
        this.pitchTarget = 0;
      }
    });
    const fullscreenButton = document.querySelector("#fullscreen-scene");
    fullscreenButton?.addEventListener("click", async () => {
      try {
        if (document.fullscreenElement === this.frame) {
          await document.exitFullscreen?.();
        } else {
          await this.frame?.requestFullscreen?.();
        }
      } catch (error) {
        console.error("Unable to change fullscreen mode", error);
      }
    });
    document.addEventListener("fullscreenchange", () => {
      const fullscreenActive = document.fullscreenElement === this.frame;
      if (fullscreenButton) {
        fullscreenButton.textContent = fullscreenActive ? "Exit Fullscreen" : "Fullscreen";
        fullscreenButton.title = fullscreenActive ? "Exit fullscreen" : "Fullscreen";
        fullscreenButton.setAttribute("aria-pressed", fullscreenActive ? "true" : "false");
      }
      requestAnimationFrame(() => this.resize());
    });

    this.viewButtons.forEach(button => {
      button.addEventListener("click", () => this.applyView(button.dataset.sceneView));
    });

    this.layerButtons.forEach(button => {
      button.addEventListener("click", () => this.toggleLayer(button.dataset.sceneLayer, button));
    });

    this.pathButtons.forEach(button => {
      button.addEventListener("click", () => {
        const pathId = button.dataset.scenePath;
        if (pathId === "stop") this.stopPath();
        else this.runPath(pathId);
      });
    });

    this.sceneControlButtons.forEach(button => {
      button.addEventListener("pointerdown", event => event.preventDefault());
      button.addEventListener("click", () => {
        this.handleSceneControl(button.dataset.sceneControl);
      });
    });
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const width = Math.max(1, rect.width);
    const height = Math.max(1, rect.height);
    this.width = width;
    this.height = height;
    this.camera.aspect = width / height;
    // keep about the same width of view on tall, narrow screens
    const wideFov = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(24)) * 1.6);
    const fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(wideFov / 2) / this.camera.aspect));
    this.lens = THREE.MathUtils.clamp(fov, 48, 70);
    this.camera.fov = Math.max(this.lens, this.wide || 0);
    this.renderer.setSize(width, height, false);
    this.frame.classList.toggle("sx-narrow", width < 760);
    this.measureOffset();
    this.applyOffset();
  }

  // a view that must hold a whole room on a narrow screen may ask for a wider lens (degrees, up and down)
  setLens(wide = 0) {
    this.wide = this.width < this.height ? wide || 0 : 0;
  }
  updateLens(dt) {
    const want = Math.max(this.lens, this.wide || 0);
    if (Math.abs(want - this.camera.fov) < 0.02) return;
    this.camera.fov += (want - this.camera.fov) * Math.min(1, dt * 2.2);
    this.camera.updateProjectionMatrix();
  }

  // keep the subject in the open part of the frame, beside or above the card
  measureOffset() {
    if (!this.ui || !this.width) return;
    if (this.mode === "free") {
      this.offset.tx = 0;
      this.offset.ty = 0;
      return;
    }
    const frameRect = this.frame.getBoundingClientRect();
    const card = this.ui.card.getBoundingClientRect();
    if (this.width < 760) {
      this.offset.tx = 0;
      this.offset.ty = Math.max(0, Math.min(this.height * 0.3, (frameRect.bottom - card.top) * 0.5));
    } else {
      this.offset.tx = Math.max(0, (frameRect.right - card.left) * 0.5);
      this.offset.ty = 0;
    }
  }

  applyOffset() {
    const { x, y } = this.offset;
    if (Math.abs(x) < 0.5 && Math.abs(y) < 0.5) this.camera.clearViewOffset();
    else this.camera.setViewOffset(this.width, this.height, x, y, this.width, this.height);
    this.camera.updateProjectionMatrix();
  }

  registerSelectable(articleId, object) {
    object.userData.articleId = articleId;
    object.userData.articleLabel = labelFor(articleId);
    this.selectables.push(object);
    if (!this.selectableObjects.has(articleId)) this.selectableObjects.set(articleId, []);
    this.selectableObjects.get(articleId).push(object);
  }

  // ---------- modes ----------
  setGuidedClasses() {
    const guided = this.mode !== "free";
    this.frame.classList.toggle("sx-guided", guided);
    this.frame.classList.toggle("sx-tour", this.mode === "tour");
    this.frame?.classList.toggle("scene-frame--guided", guided);
    this.controls.enabled = !guided;
    this.modeButton.textContent = guided ? "Free look" : "Guided tour";
    this.modeButton.title = guided ? "Explore freely: drag to rotate, scroll to zoom" : "Return to the guided walk-through";
    this.measureOffset();
  }

  startTour(index = 0, instant = false) {
    this.clearPath();
    this.leaveFree();
    this.mode = "tour";
    this.world.setCutaway(false);
    this.setGuidedClasses();
    this.ui.card.setAttribute("aria-label", "Guided tour");
    this.ui.pause.hidden = true;
    this.buildDots(TOUR_STOPS.map(stop => stop.short));
    this.tourStop = -1;
    this.goTourStop(index, instant);
  }

  goTourStop(index, instant = false) {
    if (this.mode !== "tour") {
      this.startTour(index);
      return;
    }
    index = Math.max(0, Math.min(TOUR_STOPS.length - 1, index));
    if (index === this.tourStop && !this.flight) return;
    const stop = TOUR_STOPS[index];
    const previous = this.tourStop;
    this.tourStop = index;
    this.flyTo(vector(stop.pos), vector(stop.look), { instant, speed: 24 });
    this.world.curtains.gate.want = index >= 2 || previous >= 2 ? 1 : 0;
    this.showCard({
      label: "Stop",
      count: `of ${pad(TOUR_STOPS.length - 1)}`,
      num: pad(index),
      name: stop.name,
      ref: stop.ref,
      body: stop.body,
      stats: stop.stats,
      chip: index === 0 ? "Walk-through · Exodus 25–27" : `Stop ${index} · ${stop.short}`,
      title: stop.short,
      index,
      total: TOUR_STOPS.length,
      nextLabel: "Next stop"
    });
    this.pins.forEach(pin => pin?.button.classList.toggle("sx-active", pin.index === index));
    this.highlight(stop.article || null);
  }

  setFree() {
    if (this.mode === "free") return;
    this.clearPath();
    this.mode = "free";
    this.flight = this.drift = null;
    this.camera.position.copy(this.camPos);
    this.controls.target.copy(this.camLook);
    this.yaw = this.pitch = this.yawTarget = this.pitchTarget = 0;
    this.setGuidedClasses();
    this.setChip("Free look · drag to rotate, scroll to zoom, click any article");
    this.setCaption("Free look", "Drag to rotate, right-drag to pan, scroll to zoom. Click any article to read about it.");
    this.controls.update();
  }

  leaveFree() {
    this.viewButtons.forEach(button => {
      button.classList.remove("active");
      button.setAttribute("aria-pressed", "false");
    });
    if (this.mode !== "free") return;
    this.freeTween = null;
    this.camPos.copy(this.camera.position);
    this.camLook.copy(this.controls.target);
  }

  handleManualNavigation() {
    if (this.freeTween) this.freeTween = null;
  }

  // ---------- views, layers, free controls ----------
  applyView(viewId, animate = true) {
    const preset = VIEW_PRESETS[viewId] || VIEW_PRESETS.side;
    this.setFree();
    this.setVeilFocusMode(viewId === "mostHoly" ? "ark" : null);
    this.world.setCutaway(Boolean(preset.cutaway));
    this.viewButtons.forEach(button => {
      const active = button.dataset.sceneView === viewId;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
    });
    this.setChip(`${preset.label} · drag to rotate, scroll to zoom`);
    this.moveFreeCamera(vector(preset.camera), vector(preset.target), animate ? 1.1 : 0);
  }

  // Peel the sanctuary away layer by layer (0 = all of it standing). The standing priest goes with the
  // altar and laver, his place of service.
  setPeel(count) {
    this.world.setPeel(count);
    const off = count > this.world.peelOrder.indexOf("courtFurniture");
    this.layers.get("priest")?.traverse(o => (off ? o.layers.disable(0) : o.layers.enable(0)));
  }

  toggleLayer(layer, button) {
    const group = this.layers.get(layer);
    if (!group) return;
    group.visible = !group.visible;
    if (group.visible) this.activeLayers.add(layer);
    else this.activeLayers.delete(layer);
    button?.classList.toggle("active", group.visible);
    button?.setAttribute("aria-pressed", group.visible ? "true" : "false");
    if (layer === "priest") this.setCinematicActorMode(this.mode === "path" && this.pathIsCinematic);
  }

  setVeilFocusMode(activeId) {
    const curtains = this.world.curtains;
    if (activeId === "ark" || activeId === "innerVeil") {
      curtains.veil.want = 1;
      curtains.door.want = 1;
    } else if (activeId === "entranceVeil" || INTERIOR_ARTICLE_IDS.has(activeId)) {
      curtains.door.want = 1;
      curtains.veil.want = 0;
    } else if (this.mode === "free") {
      curtains.veil.want = 0;
      curtains.door.want = 0;
    }
    if (this.mode === "free") curtains.gate.want = 1;
  }

  moveFreeCamera(position, target, duration = 0.9) {
    position = position.clone();
    position.y = Math.max(position.y, heightAt(position.x, position.z) + 1.6);
    if (!duration || reducedMotion()) {
      this.camera.position.copy(position);
      this.controls.target.copy(target);
      this.controls.update();
      this.freeTween = null;
      return;
    }
    const from = this.camera.position.clone();
    const mid = arcMid(from, position, 0.1, 12);
    this.freeTween = {
      t: 0,
      duration,
      curve: new THREE.CatmullRomCurve3([from, mid, position.clone()], false, "centripetal"),
      fromTarget: this.controls.target.clone(),
      toTarget: target.clone()
    };
  }

  key(event) {
    if (!this.isActive()) return;
    const keys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
    if (!keys.includes(event.key)) return;
    const target = event.target;
    if (target && ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(target.tagName)) return;
    if (!this.onScreen) return;
    event.preventDefault();
    if (this.mode !== "free") {
      if (event.key === "ArrowLeft") this.step(-1);
      if (event.key === "ArrowRight") this.step(1);
      return;
    }
    this.handleManualNavigation();
    const angle = event.shiftKey ? 0.035 : 0.075;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      this.orbitCameraHorizontal(event.key === "ArrowRight" ? angle : -angle);
      return;
    }
    this.orbitCameraVertical(event.key === "ArrowUp" ? -angle : angle);
  }

  orbitCameraHorizontal(angle) {
    const offset = this.camera.position.clone().sub(this.controls.target);
    if (offset.lengthSq() < 0.001) return;
    offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
    this.camera.position.copy(this.controls.target.clone().add(offset));
    this.controls.update();
  }

  orbitCameraVertical(angle) {
    const offset = this.camera.position.clone().sub(this.controls.target);
    if (offset.lengthSq() < 0.001) return;
    const spherical = new THREE.Spherical().setFromVector3(offset);
    spherical.phi = THREE.MathUtils.clamp(spherical.phi + angle, 0.18, Math.PI / 2 - 0.035);
    offset.setFromSpherical(spherical);
    this.camera.position.copy(this.controls.target.clone().add(offset));
    this.controls.update();
  }

  handleSceneControl(command) {
    if (!this.isActive()) return;
    if (this.mode !== "free") this.setFree();
    this.handleManualNavigation();
    const angle = 0.075;
    if (command === "orbitLeft") this.orbitCameraHorizontal(-angle);
    if (command === "orbitRight") this.orbitCameraHorizontal(angle);
    if (command === "orbitUp") this.orbitCameraVertical(-angle);
    if (command === "orbitDown") this.orbitCameraVertical(angle);
    if (command === "zoomIn") this.zoomCamera(0.84);
    if (command === "zoomOut") this.zoomCamera(1.19);
  }

  zoomCamera(factor) {
    const offset = this.camera.position.clone().sub(this.controls.target);
    const currentDistance = offset.length();
    if (currentDistance < 0.01) return;
    const nextDistance = THREE.MathUtils.clamp(currentDistance * factor, this.controls.minDistance, this.controls.maxDistance);
    offset.normalize().multiplyScalar(nextDistance);
    this.camera.position.copy(this.controls.target.clone().add(offset));
    this.controls.update();
  }

  // ---------- pointer ----------
  pointerDown(event) {
    if (event.button !== 0) return;
    this.pointerStart = { x: event.clientX, y: event.clientY, yaw: this.yawTarget, pitch: this.pitchTarget };
    this.dragExceeded = false;
    if (this.mode === "free") this.handleManualNavigation();
  }

  pointerMove(event) {
    if (this.pointerStart) {
      const dx = event.clientX - this.pointerStart.x;
      const dy = event.clientY - this.pointerStart.y;
      if (Math.hypot(dx, dy) > 8) this.dragExceeded = true;
      if (this.mode !== "free" && this.dragExceeded) {
        // drag to look around from where the tour stands
        this.canvas.classList.add("sx-dragging");
        this.yawTarget = THREE.MathUtils.clamp(this.pointerStart.yaw + dx * 0.004, -0.9, 0.9);
        this.pitchTarget = THREE.MathUtils.clamp(this.pointerStart.pitch + dy * 0.003, -0.4, 0.4);
      }
    }
    if (event.pointerType === "touch") return;
    const hit = this.pick(event);
    this.canvas.style.cursor = hit ? "pointer" : "";
    if (this.tooltip) {
      if (hit && !this.dragExceeded) {
        const rect = this.frame.getBoundingClientRect();
        this.tooltip.textContent = hit.object.userData.articleLabel;
        this.tooltip.style.left = `${event.clientX - rect.left}px`;
        this.tooltip.style.top = `${event.clientY - rect.top}px`;
        this.tooltip.hidden = false;
      } else {
        this.tooltip.hidden = true;
      }
    }
  }

  pointerUp() {
    this.canvas.classList.remove("sx-dragging");
    if (!this.dragExceeded) this.pointerStart = null;
  }

  click(event) {
    if (this.dragExceeded) {
      this.pointerStart = null;
      this.dragExceeded = false;
      return;
    }
    this.pointerStart = null;
    const hit = this.pick(event);
    const flag = this.openFlag && this.mode !== "path" && this.pickFlag(event, hit);
    if (flag) { this.showFlag(flag); return; }
    if (this.openFlag && this.mode === "free" && this.pickPillar(event, hit)) { this.showPillar(); return; }
    if (!hit) return;
    const id = hit.object.userData.articleId;
    if (!id) return;
    this.pulse(hit.point);
    if (id.startsWith("person-")) {
      const who = this.talkers?.find(t => t.id === id);
      if (who) {
        const f = who.figure.position;
        who.yaw = this.clearSide(who.figure, Math.atan2(this.camera.position.x - f.x, this.camera.position.z - f.z));
        // come up close, face to face: the camera settles a few steps in front of them at about eye height, so
        // they fill the open part of the screen above the conversation
        if (this.mode === "free") {
          const box = new THREE.Box3().setFromObject(who.figure), tall = Math.max(1.2, box.max.y - box.min.y);
          const dir = new THREE.Vector3(Math.sin(who.yaw), 0, Math.cos(who.yaw));
          const at = new THREE.Vector3(f.x, box.min.y + tall * 0.72, f.z);
          this.moveFreeCamera(at.clone().addScaledVector(dir, tall * 1.25).setY(box.min.y + tall * 0.82), at, 1.1);
        }
      }
      this.openArticle(id);
      return;
    }
    if (this.mode !== "free") {
      this.openArticle(id);
      return;
    }
    if (id === "posts") {
      this.focusPoint(id, hit.point, true);
      return;
    }
    if (id === "camp" || id === "levites") {
      this.openArticle(id);
      return;
    }
    this.focusObject(id, true);
  }

  // The side to come up to someone from: the one the eye is already on, or the nearest to it where neither another
  // person nor a tent stands between.
  clearSide(figure, yaw) {
    const f = figure.position, tall = 4.2, reach = tall * 1.25 + 0.6, from = new THREE.Vector3(f.x, f.y + 3, f.z), way = new THREE.Vector3();
    const others = (this.campLife || []).filter(o => o !== figure && this.isVisibleDeep(o) && o.position.distanceTo(f) < reach + 2);
    const walls = this.selectables.filter(o => ["camp", "levites", "hangings", "gate"].includes(o.userData.articleId) && this.isVisibleDeep(o));
    for (let k = 0; k < 24; k++) {
      const a = yaw + Math.ceil(k / 2) * (k % 2 ? 1 : -1) * Math.PI / 12;
      way.set(Math.sin(a), 0, Math.cos(a));
      const met = others.some(o => {
        const x = o.position.x - f.x, z = o.position.z - f.z, along = x * way.x + z * way.z;
        return along > 0 && along < reach + 0.8 && Math.abs(x * way.z - z * way.x) < 1.25;
      });
      if (met) continue;
      this.raycaster.set(from, way);
      const hit = this.raycaster.intersectObjects(walls, false)[0];
      if (!hit || hit.distance > reach + 1) return a;
    }
    return yaw;
  }

  pick(event) {
    const rect = this.canvas.getBoundingClientRect();
    const person = this.pickPerson(event, rect);
    if (person) return person;
    const visible = this.selectables.filter(object => this.isVisibleDeep(object));
    const cast = (dx, dy) => {
      this.pointer.x = ((event.clientX + dx - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((event.clientY + dy - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);
      return this.raycaster.intersectObjects(visible, false);
    };
    let hits = cast(0, 0);
    // a finger is wide and a pillar far off is a few pixels thin: if the tap itself finds nothing,
    // look a little around it before deciding it fell on open ground
    for (const r of [10, 22]) {
      if (hits.length) break;
      for (let k = 0; k < 8 && !hits.length; k++) hits = cast(Math.cos(k * Math.PI / 4) * r, Math.sin(k * Math.PI / 4) * r);
    }
    const visibleInteriorHit = hits.find(hit => INTERIOR_ARTICLE_IDS.has(hit.object.userData.articleId));
    const frontHitId = hits[0]?.object.userData.articleId;
    if (visibleInteriorHit && VEIL_ARTICLE_IDS.has(frontHitId)) return visibleInteriorHit;
    return hits[0] || null;
  }

  // The people one can speak with stand small on a phone screen, and a finger a little off them lands on the
  // tents or the ground behind. So a tap anywhere near one, on the screen, is taken as meant for them.
  pickPerson(event, rect) {
    if (!this.talkers?.length) return null;
    const x = event.clientX - rect.left, y = event.clientY - rect.top, v = this.pickVec || (this.pickVec = new THREE.Vector3());
    const toScreen = (px, py, pz) => { v.set(px, py, pz).project(this.camera); return v.z < 1 ? [(v.x + 1) / 2 * rect.width, (1 - v.y) / 2 * rect.height] : null; };
    let best = null, bestD = Infinity;
    for (const w of this.talkers) {
      if (!this.isVisibleDeep(w.figure)) continue;
      const p = w.figure.position, feet = toScreen(p.x, p.y, p.z), head = toScreen(p.x, p.y + 3.9, p.z);
      if (!feet || !head) continue;
      const tall = Math.hypot(head[0] - feet[0], head[1] - feet[1]);
      // the nearest point on the line from feet to head
      const dx = head[0] - feet[0], dy = head[1] - feet[1], k = Math.max(0, Math.min(1, ((x - feet[0]) * dx + (y - feet[1]) * dy) / (tall * tall || 1)));
      const d = Math.hypot(x - (feet[0] + dx * k), y - (feet[1] + dy * k)), reach = Math.max(30, tall * 0.4);
      if (d < reach && d < bestD) { bestD = d; best = w; }
    }
    if (!best) return null;
    let mesh = null;
    best.figure.traverse(o => { if (!mesh && o.isMesh && o.userData.articleId) mesh = o; });
    return mesh ? { object: mesh, point: best.figure.position.clone().setY(best.figure.position.y + 2) } : null;
  }

  // A flag is thin and far off, so a tap close to its cloth or its pole, on the screen, is meant for it, unless
  // someone or something nearer was tapped.
  pickFlag(event, hit) {
    if (hit?.object.userData.articleId?.startsWith("person-")) return null;
    const rect = this.canvas.getBoundingClientRect(), x = event.clientX - rect.left, y = event.clientY - rect.top;
    const v = this.pickVec || (this.pickVec = new THREE.Vector3()), cam = this.camera.position;
    const toScreen = (px, py, pz) => { v.set(px, py, pz).project(this.camera); return v.z < 1 ? [(v.x + 1) / 2 * rect.width, (1 - v.y) / 2 * rect.height] : null; };
    let best = null, bestD = Infinity;
    for (const f of this.world.flags) {
      if (!this.isVisibleDeep(f.mesh)) continue;
      const away = Math.hypot(f.x - cam.x, f.y + f.tall - cam.y, f.z - cam.z);
      if (hit && hit.object !== f.mesh && hit.distance < away - 6) continue;
      const c = f.mesh.position, cloth = toScreen(c.x, c.y, c.z), foot = toScreen(f.x, f.y, f.z), top = toScreen(f.x, f.y + f.tall, f.z);
      if (!cloth || !foot || !top) continue;
      const tall = Math.hypot(top[0] - foot[0], top[1] - foot[1]);
      if (tall < 14) continue; // too far off to have been meant
      const dx = top[0] - foot[0], dy = top[1] - foot[1], k = Math.max(0, Math.min(1, ((x - foot[0]) * dx + (y - foot[1]) * dy) / (tall * tall)));
      const pole = Math.hypot(x - (foot[0] + dx * k), y - (foot[1] + dy * k)) / 14;
      const d = Math.min(pole, Math.hypot(x - cloth[0], y - cloth[1]) / Math.max(22, tall * f.wide / f.tall * 0.65));
      if (d < 1 && d < bestD) { bestD = d; best = f; }
    }
    return best;
  }

  // come up to the flag, its cloth in the middle of the open part of the screen, and tell the app which it is
  showFlag(flag) {
    const at = flag.mesh.position.clone(), from = this.camera.position.clone().sub(at).setY(0);
    this.pulse(at);
    if (from.lengthSq() < 1) from.set(1, 0, 0);
    // seen from the side the eye is already on, but never edge on, where the cloth would be a line
    const face = new THREE.Vector3(0, 0, 1).applyQuaternion(flag.mesh.quaternion), along = new THREE.Vector3(-face.z, 0, face.x);
    from.normalize();
    const side = from.dot(face) < 0 ? -1 : 1, lean = THREE.MathUtils.clamp(from.dot(along), -0.6, 0.6);
    const dir = face.multiplyScalar(side).addScaledVector(along, lean).normalize();
    const eye = at.clone().addScaledVector(dir, flag.wide * 3.4);
    eye.y = Math.max(at.y - flag.drop * 0.3, heightAt(eye.x, eye.z) + 3);
    this.moveFreeCamera(eye, at, 1.1);
    this.openFlag(flag.id);
  }

  // The pillar of cloud is vapour, drawn in billows: a tap is meant for it where billows thick enough to see lie under
  // the finger, unless it fell on something this side of them or on the tent they rest upon.
  pickPillar(event, hit) {
    const { at, geometry, fire } = this.world.pillar, place = geometry.attributes.place.array, look = geometry.attributes.look.array;
    const rect = this.canvas.getBoundingClientRect(), cam = this.camera.position;
    if (hit && (hit.object.userData.articleId?.startsWith("person-") || hit.distance < Math.hypot(at.x - cam.x, at.z - cam.z) + 25 || Math.hypot(hit.point.x - at.x, hit.point.z - at.z) < 30)) return false;
    this.pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    if (this.raycaster.ray.direction.y < -0.8) return false; // from above, the tent and the court are what is meant
    const ray = this.raycaster.ray, p = this.pickVec || (this.pickVec = new THREE.Vector3());
    let thick = 0;
    for (let i = 0; i < geometry.instanceCount; i++) {
      const size = place[i * 4 + 3], along = p.fromArray(place, i * 4).sub(ray.origin).dot(ray.direction);
      if (along < size * 0.4) continue; // behind the eye, or the eye is within it
      const off = Math.sqrt(Math.max(0, p.lengthSq() - along * along)) / (size * 0.42);
      if (off < 1) thick += look[i * 4] * (1 - off);
    }
    // close by at night the vapour thins away and the fire within it is what is seen
    for (const f of fire) {
      if (!f.visible) continue;
      const along = p.copy(f.position).sub(ray.origin).dot(ray.direction);
      if (along < f.scale.y * 0.4) continue;
      const off = Math.sqrt(Math.max(0, p.lengthSq() - along * along)) / (f.scale.x * 0.5);
      if (off < 1) thick += f.material.opacity * (1 - off) * 2;
    }
    return thick > 0.2;
  }

  // stand back, on the side the eye is already on, until the tent and the pillar rising from it are both in view
  showPillar() {
    const at = this.world.pillar.at, dir = this.camera.position.clone().sub(at).setY(0);
    if (dir.lengthSq() < 1) dir.set(1, 0, 0);
    const eye = at.clone().addScaledVector(dir.normalize(), 190);
    eye.y = Math.max(34, heightAt(eye.x, eye.z) + 12);
    this.moveFreeCamera(eye, at.clone().setY(46), 1.6);
    this.openFlag("pillar");
  }

  isVisibleDeep(object) {
    let current = object;
    while (current) {
      if (!current.visible) return false;
      current = current.parent;
    }
    return true;
  }

  // free look: bring an article into view, with the walls cut away for the rooms inside
  focusObject(id, openAfter = false, duration = 1.1) {
    const point = ARTICLE_POINTS[id];
    if (!point) return;
    this.setVeilFocusMode(id);
    this.highlight(id);
    let position;
    let target;
    if (INTERIOR_ARTICLE_IDS.has(id) || id === "innerVeil") {
      this.world.setCutaway(true);
      target = point.clone().setY(Math.min(point.y, 2.6));
      position = target.clone().add(V(3.5, 6.5, 11.5));
    } else {
      const view = ARTICLE_VIEWS[id];
      position = vector(view.camera);
      target = vector(view.target);
    }
    this.moveFreeCamera(position, target, duration);
    if (openAfter) window.setTimeout(() => this.openArticle(id), Math.min(850, duration * 1000));
  }

  focusPoint(id, point, openAfter = false, duration = 0.8) {
    if (!point) return;
    this.highlight(id);
    const target = point.clone();
    // the ground among the tents rolls a few cubits up and down, so heights are measured from it
    target.y = Math.max(heightAt(point.x, point.z) + 2.6, point.y + 1.25);
    const direction = this.camera.position.clone().sub(this.controls.target);
    if (direction.lengthSq() < 0.001) direction.set(1.6, 0.8, 1.2);
    // look down on what was tapped from a little above, never level with it from inside a dune
    direction.normalize();
    direction.y = Math.max(direction.y, 0.42);
    direction.normalize();
    const position = target.clone().add(direction.multiplyScalar(14));
    position.y = Math.max(position.y, heightAt(position.x, position.z) + 3.8);
    this.moveFreeCamera(position, target, duration);
    if (openAfter) window.setTimeout(() => this.openArticle(id), Math.min(700, duration * 1000 + 80));
  }

  highlight(id) {
    this.highlightId = id;
  }

  // a small soft glow that swells and fades under the fingertip, so it is clear the tap was taken
  pulse(point) {
    if (!this.pulseSprite) {
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const g = c.getContext("2d");
      const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grd.addColorStop(0, "rgba(255,236,190,1)"); grd.addColorStop(0.35, "rgba(255,214,140,.5)"); grd.addColorStop(1, "rgba(255,214,140,0)");
      g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
      const map = new THREE.CanvasTexture(c);
      map.colorSpace = THREE.SRGBColorSpace;
      this.pulseSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: new THREE.Color(0.9, 0.75, 0.5), blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, opacity: 0 }));
      this.pulseSprite.renderOrder = 10;
      this.scene.add(this.pulseSprite);
    }
    const sprite = this.pulseSprite;
    sprite.position.copy(point);
    sprite.userData = { t: 0 };
  }

  // the rings breathe slowly; one spoken to turns toward you, and some while later back to what they were doing
  updateTalkers(dt) {
    if (!this.talkers) return;
    const t = performance.now() / 1000;
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2);
    for (const w of this.talkers) {
      // no ring or light while a story plays, or where its person has stepped aside
      const here = this.mode !== "path" && this.isVisibleDeep(w.figure);
      w.ring.visible = here;
      const breathe = Math.sin(t * 1.6 + w.phase), far = this.camera.position.distanceTo(w.figure.position);
      // the ring widens and brightens with distance, so it keeps a readable size on screen
      const grow = THREE.MathUtils.clamp(far / 26, 1, 2.2);
      w.ring.scale.setScalar(grow);
      w.ring.material.opacity = Math.min(0.95, (0.36 + 0.2 * breathe) * (0.8 + grow * 0.25));
      // the light over the head: hidden close by, where the ring and the person are plain to see;
      // further off it holds a steady small size on screen and bobs gently
      const show = THREE.MathUtils.smoothstep(far, 14, 26);
      w.beacon.visible = here && show > 0.01;
      if (w.beacon.visible) {
        w.beacon.material.opacity = show * (0.75 + 0.25 * breathe);
        // small, and just over the head, so it reads as theirs rather than as a lamp hanging in the air
        w.beacon.scale.setScalar(Math.min(1.6, far * tanHalf * 0.05));
        w.beacon.position.y = w.figure.position.y + 4.3 + 0.1 * Math.sin(t * 2 + w.phase);
      }
      if (w.yaw !== w.home && !w.turnedAt) w.turnedAt = t;
      if (w.turnedAt && t - w.turnedAt > 25) { w.yaw = w.home; w.turnedAt = 0; }
      let d = w.yaw - w.figure.rotation.y;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      if (Math.abs(d) > 1e-3) w.figure.rotation.y += d * Math.min(1, dt * 4);
    }
  }

  updatePulse(dt) {
    const sprite = this.pulseSprite;
    if (!sprite || sprite.userData.t >= 1) return;
    const d = sprite.userData;
    d.t = Math.min(1, d.t + dt / 0.6);
    const swell = Math.sin(Math.PI * d.t);
    sprite.material.opacity = swell * 0.55;
    // the same small size on screen wherever the camera stands, even as it flies in: a glow sized to
    // the piece (the veil, say) washed out the whole view from close up
    const k = this.camera.position.distanceTo(sprite.position) * Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2) * (0.13 + 0.06 * d.t);
    sprite.scale.set(k, k, 1);
  }

  clearHighlight() {
    this.highlightId = null;
  }

  // ---------- guided camera flight ----------
  flyTo(to, look, { instant = false, speed = 24, minDuration = 2.4, duration = null } = {}) {
    // Already standing there: a zero-length flight path makes the curve return no point.
    if (instant || reducedMotion() || this.camPos.distanceToSquared(to) < 1e-4) {
      this.camPos.copy(to);
      this.camLook.copy(look);
      this.flight = null;
      this.arrivedAt = performance.now();
      this.updateCurtainsForFlight(zoneOf(to), zoneOf(to));
      return;
    }
    const from = this.camPos.clone();
    const fz = zoneOf(from);
    const tz = zoneOf(to);
    const points = [from];
    if (fz === "out" && tz !== "out") {
      if (from.y > 25) points.push(HIGH);
      points.push(DOOR_OUT, DOOR_IN);
      if (tz === "most") points.push(VEIL_OUT, VEIL_IN);
    } else if (fz === "holy") {
      if (tz === "out") {
        points.push(DOOR_IN, DOOR_OUT);
        if (to.y > 25) points.push(HIGH);
      } else if (tz === "most") points.push(VEIL_OUT, VEIL_IN);
    } else if (fz === "most" && tz !== "most") {
      points.push(VEIL_IN, VEIL_OUT);
      if (tz === "out") {
        points.push(DOOR_IN, DOOR_OUT);
        if (to.y > 25) points.push(HIGH);
      }
    } else if (fz === "out") {
      points.push(arcMid(from, to, 0.12, 14));
    }
    // moving within the Most Holy Place: straight, under the roof
    points.push(to);
    const clean = points.filter((p, k) => k === 0 || k === points.length - 1 || p.distanceTo(points[k - 1]) > 1.5);
    const curve = new THREE.CatmullRomCurve3(clean, false, "centripetal");
    const length = curve.getLength();
    const viaDoor = (fz === "out") !== (tz === "out");
    const viaVeil = (fz === "most") !== (tz === "most");
    const least = Math.max(minDuration, viaDoor ? 3.2 : viaVeil ? 3.6 : 0);
    const curtains = this.world.curtains;
    this.flight = {
      curve,
      t: 0,
      duration: duration ? Math.max(duration, least) : Math.min(7, Math.max(least, length / (viaDoor || viaVeil ? 9 : speed))),
      lookFrom: this.camLook.clone(),
      lookTo: look.clone(),
      through: viaDoor,
      toZone: tz,
      delay: viaVeil && curtains.veil.open < 0.3 ? 0.55 : viaDoor && curtains.door.open < 0.3 ? 0.35 : 0
    };
    this.updateCurtainsForFlight(fz, tz);
    this.yawTarget = 0;
    this.pitchTarget = 0;
  }

  updateCurtainsForFlight(fz, tz) {
    const curtains = this.world.curtains;
    if (fz !== "out" || tz !== "out") curtains.door.want = 1;
    if (fz === "most" || tz === "most") curtains.veil.want = 1;
  }

  // after the camera lands, close what is no longer needed
  settleCurtains() {
    const curtains = this.world.curtains;
    const zone = zoneOf(this.camPos);
    const actorZones = [...this.actors.values()].filter(a => a.visible).map(a => zoneOf(V(a.position.x, 1, a.position.z)));
    const holdDoor = this.doorHeld || zone !== "out" || actorZones.some(z => z !== "out");
    const holdVeil = this.veilHeld || zone === "most" || actorZones.includes("most");
    if (!holdDoor) curtains.door.want = 0;
    if (!holdVeil) curtains.veil.want = 0;
  }

  updateCamera(dt, time) {
    this.updateLens(dt);
    const flight = this.flight;
    if (flight) {
      if (flight.delay > 0) flight.delay -= dt;
      else flight.t = Math.min(1, flight.t + dt / flight.duration);
      const e = ease(flight.t);
      flight.curve.getPointAt(e, this.camPos);
      const base = this.tmpA.copy(flight.lookFrom).lerp(flight.lookTo, smooth(0.15, 1, e));
      flight.curve.getPointAt(Math.min(1, e + 0.05), this.tmpB);
      const forward = this.tmpB.sub(this.camPos);
      forward.y *= 0.25;
      if (forward.lengthSq() > 1e-4) {
        forward.normalize().multiplyScalar(12).add(this.camPos);
        const weight = Math.pow(Math.sin(Math.PI * e), 1.5) * (flight.through ? 0.7 : 0.12);
        base.lerp(forward, weight);
      }
      this.camLook.copy(base);
      if (flight.t >= 1) {
        this.arrivedAt = performance.now();
        this.flight = null;
        this.orbitAngle = 0;
        this.settleCurtains();
      }
    } else if (this.mode === "tour" && TOUR_STOPS[this.tourStop]?.orbit && !reducedMotion()) {
      this.orbitAngle += dt * 0.018;
      const stop = TOUR_STOPS[this.tourStop];
      const look = vector(stop.look);
      const offset = vector(stop.pos).sub(look).applyAxisAngle(V(0, 1, 0), Math.sin(this.orbitAngle) * 0.6);
      this.camPos.copy(look).add(offset);
    }
    if (this.drift && !flight && this.mode === "path") {
      const d = this.drift; // eased in, never quite still
      d.t = Math.min(1, d.t + dt / 11);
      this.camPos.lerpVectors(d.from, d.to, 1 - (1 - d.t) * (1 - d.t));
    }
    const k = Math.min(1, dt * 6);
    this.yaw += (this.yawTarget - this.yaw) * k;
    this.pitch += (this.pitchTarget - this.pitch) * k;
    this.camera.position.copy(this.camPos);
    const dir = this.tmpA.subVectors(this.camLook, this.camPos);
    const dist = dir.length();
    dir.normalize();
    const sway = reducedMotion() ? 0 : Math.sin(time * 0.25) * 0.012;
    dir.applyAxisAngle(V(0, 1, 0), this.yaw + sway);
    const right = V(0, 1, 0).cross(dir).normalize();
    dir.applyAxisAngle(right, -this.pitch);
    this.camera.lookAt(dir.multiplyScalar(dist).add(this.camPos));
  }

  updateFreeCamera(dt) {
    this.wide = 0;
    this.updateLens(dt);
    const tween = this.freeTween;
    if (tween) {
      tween.t = Math.min(1, tween.t + dt / tween.duration);
      const e = ease(tween.t);
      tween.curve.getPointAt(e, this.camera.position);
      this.controls.target.lerpVectors(tween.fromTarget, tween.toTarget, e);
      if (tween.t >= 1) this.freeTween = null;
    }
    this.controls.update();
  }

  // ---------- card, chip, progress ----------
  setChip(text) {
    this.ui.chip.textContent = text;
  }

  showCard(card) {
    const ui = this.ui;
    ui.card.classList.add("sx-swap");
    ui.title.classList.add("sx-swap");
    clearTimeout(this.cardTimer);
    this.cardTimer = window.setTimeout(() => {
      ui.label.textContent = card.label;
      ui.count.textContent = card.count;
      ui.num.textContent = card.num;
      ui.name.textContent = card.name;
      ui.ref.textContent = card.ref || "";
      ui.body.textContent = card.body || "";
      ui.stats.innerHTML = (card.stats || []).map(([k, v]) => `<div><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`).join("");
      ui.title.textContent = card.title;
      ui.card.classList.remove("sx-swap");
      ui.title.classList.remove("sx-swap");
      ui.card.scrollTop = 0;
      this.measureOffset();
    }, card.instant ? 0 : 260);
    this.setChip(card.chip);
    ui.prev.disabled = card.index <= 0;
    ui.next.disabled = card.index >= card.total - 1;
    ui.prev.setAttribute("aria-label", card.nextLabel === "Next stop" ? "Previous stop" : "Previous scene");
    ui.next.innerHTML = `${card.nextLabel} <span aria-hidden="true">→</span>`;
    ui.fill.style.width = `${(card.index / Math.max(1, card.total - 1)) * 100}%`;
    [...ui.dots.children].forEach((dot, i) => {
      dot.classList.toggle("sx-on", i === card.index);
      dot.classList.toggle("sx-done", i < card.index);
      if (i === card.index) dot.setAttribute("aria-current", "step");
      else dot.removeAttribute("aria-current");
    });
    this.setCaption(card.name, card.body, card.ref, card.index, card.total);
  }

  buildDots(labels) {
    const dots = this.ui.dots;
    dots.innerHTML = "";
    labels.forEach((label, i) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "sx-dot";
      dot.style.left = `${(i / Math.max(1, labels.length - 1)) * 100}%`;
      dot.setAttribute("aria-label", label);
      dot.innerHTML = `<span>${escapeHtml(label)}</span>`;
      dot.addEventListener("click", () => {
        if (this.mode === "tour") this.goTourStop(i);
        else this.goPathStep(i);
      });
      dots.appendChild(dot);
    });
  }

  // the caption below the frame stays as a live region for screen readers
  setCaption(title, text = "", scripture = "", index = null, total = null) {
    if (!this.caption) return;
    const progress = Number.isInteger(index) && total ? `${index + 1} of ${total}. ` : "";
    this.caption.hidden = false;
    this.caption.textContent = `${progress}${title}. ${text}${scripture ? ` ${scripture}` : ""}`;
  }

  step(direction) {
    if (this.mode === "tour") this.goTourStop(this.tourStop + direction);
    else if (this.mode === "path") this.goPathStep(this.pathStep + direction);
  }

  setPaused(paused, schedule = true) {
    this.paused = paused;
    this.ui.pause.textContent = paused ? "Play" : "Pause";
    this.ui.pause.setAttribute("aria-pressed", paused ? "true" : "false");
    if (this.pathTimer) window.clearTimeout(this.pathTimer);
    this.pathTimer = null;
    if (!paused && schedule) this.scheduleNext();
  }

  // ---------- guided scenes ----------
  // pathId is a guided scene or a Chronicles story; start opens it at that step
  runPath(pathId, start = 0) {
    const cinematic = CINEMATIC_PATHS[pathId] || CHRONICLE_PATHS[pathId];
    const study = STUDY_PATHS[pathId];
    if (!cinematic && !study) return;
    this.clearPath();
    this.leaveFree();
    this.mode = "path";
    this.pathId = pathId;
    this.pathIsCinematic = Boolean(cinematic);
    this.pathSteps = cinematic ? cinematic.steps : study;
    this.pathSettings = cinematic || STUDY_PATH_SETTINGS[pathId] || STUDY_PATH_SETTINGS.default;
    this.pathLabel = cinematic?.label || this.pathButtons.find(b => b.dataset.scenePath === pathId)?.textContent.trim() || "Guided scene";
    this.pathButtons.forEach(button => {
      const active = button.dataset.scenePath === pathId;
      button.classList.toggle("active", active);
      if (button.hasAttribute("aria-pressed")) button.setAttribute("aria-pressed", active ? "true" : "false");
    });
    this.world.setCutaway(false);
    this.world.curtains.gate.want = 1;
    this.setGuidedClasses();
    this.setCinematicActorMode(this.pathIsCinematic || Boolean(STEP_EXTRAS[pathId]));
    this.ui.card.setAttribute("aria-label", this.pathLabel);
    this.ui.pause.hidden = false;
    this.setPaused(false, false);
    this.buildDots(this.pathSteps.map(step => step.title || labelFor(step.id)));
    this.pathStep = -1;
    // opening a story partway through (Watch in 3D) lands in that scene rather than flying there
    this.landing = Number(start) > 0;
    this.goPathStep(Number(start) || 0);
  }

  goPathStep(index) {
    if (this.mode !== "path" || !this.pathSteps) return;
    index = Math.max(0, Math.min(this.pathSteps.length - 1, index));
    if (index === this.pathStep) return;
    if (this.pathTimer) window.clearTimeout(this.pathTimer);
    this.pathTimer = null;
    this.pathStep = index;
    const step = this.pathSteps[index];
    const settings = this.pathSettings;
    const transition = step.transition ?? settings.transition ?? STUDY_PATH_SETTINGS.default.transition;
    const total = this.pathSteps.length;

    const composed = STEP_EXTRAS[this.pathId]?.[index];
    if (this.pathIsCinematic) this.stageCinematicStep(step, index, transition);
    else if (composed) this.stageCinematicStep({ ...step, focusId: step.id, camera: composed.camera, target: composed.target }, index, transition);
    else this.stageStudyStep(step, transition);

    this.showCard({
      label: this.pathLabel,
      count: `${index + 1} of ${total}`,
      num: pad(index + 1),
      name: step.title || labelFor(step.id),
      ref: step.scripture || "",
      time: step.time || "",
      hour: step.hour,
      body: step.text,
      stats: [],
      chip: `${this.pathLabel} · ${index + 1} of ${total}`,
      title: this.pathLabel,
      index,
      total,
      nextLabel: "Next scene"
    });
    this.scheduleNext();
  }

  scheduleNext() {
    if (this.mode !== "path" || this.paused || !this.pathSteps) return;
    if (this.pathStep < 0 || this.pathStep >= this.pathSteps.length - 1) return;
    const step = this.pathSteps[this.pathStep];
    const hold = step.hold ?? this.pathSettings?.hold ?? STUDY_PATH_SETTINGS.default.hold;
    const from = this.pathStep;
    // The camera moves frame by frame, so on a slow device it can still be flying when the
    // hold runs out. Wait for it to arrive, then give the reader a moment there before moving on.
    const settle = Math.min(4000, hold * 0.4);
    const advance = () => {
      this.pathTimer = null;
      if (this.mode !== "path" || this.paused || this.pathStep !== from) return;
      if (this.flight) {
        this.pathTimer = window.setTimeout(advance, 300);
        return;
      }
      const waited = performance.now() - (this.arrivedAt || 0);
      if (waited < settle) {
        this.pathTimer = window.setTimeout(advance, settle - waited);
        return;
      }
      this.goPathStep(this.pathStep + 1);
    };
    this.pathTimer = window.setTimeout(advance, hold);
  }

  stageStudyStep(step, transition) {
    this.setLens(0);
    if (STEP_EXTRAS[this.pathId]) this.showActors([]);
    const id = step.id;
    const view = ARTICLE_VIEWS[id];
    if (!view) return;
    this.highlight(id);
    this.doorHeld = INTERIOR_ARTICLE_IDS.has(id) || VEIL_ARTICLE_IDS.has(id);
    this.veilHeld = id === "ark";
    if (this.doorHeld) this.world.curtains.door.want = 1;
    if (this.veilHeld) this.world.curtains.veil.want = 1;
    if (!this.veilHeld && zoneOf(vector(view.camera)) !== "most") this.world.curtains.veil.want = 0;
    this.finish.hold();
    this.cutTo({ camera: vector(view.camera), target: vector(view.target) });
  }

  stageCinematicStep(step, index, transition) {
    // Scene follows scene as in a film: the old picture dissolves into the new, where everyone already stands in
    // place and in pose. (Flying between them swept the camera through hangings, fire and people, all of which flashed.)
    this.landing = false;
    this.finish.hold();
    this.actors.forEach(actor => { actor.visible = false; });
    transition = 0;
    const extras = STEP_EXTRAS[this.pathId]?.[index] || step.extras || {};
    let camera = mapPoint(step.camera);
    let target = mapPoint(step.target);
    // inside the tent the walls are solid now, so use a view from within the room
    if (target && target[0] < -0.5 && Math.abs(target[2]) < 5) {
      const key = step.focusId === "ark" ? "arkScene" : step.focusId;
      const inside = INTERIOR_VIEWS[key] || INTERIOR_VIEWS.incense;
      camera = inside.camera;
      target = inside.target;
    }
    if (extras.camera) camera = extras.camera;
    if (extras.target) target = extras.target;
    const gone = extras.without || []; // actors the words have left behind
    const ids = [...(step.actors || []), ...(extras.actors || [])].filter(id => !gone.includes(id));
    const marks = [];
    this.showActors(ids);
    const states = { ...(step.actorStates || {}), ...(extras.actorStates || {}) };
    for (const id of gone) delete states[id];
    this.setLens(extras.lens);
    let insideActor = false;
    let mostHolyActor = false;
    Object.entries(states).forEach(([actorId, state]) => {
      const mapped = {
        ...state,
        position: state.position ? (extras.actorStates?.[actorId] ? state.position : mapPoint(state.position)) : null,
        lookAt: state.lookAt ? (extras.actorStates?.[actorId] ? state.lookAt : mapPoint(state.lookAt)) : null,
        pose: extras.poses?.[actorId] || state.pose
      };
      if (mapped.position) {
        const zone = zoneOf(vector(mapped.position).setY(1));
        if (zone !== "out") insideActor = true;
        if (zone === "most") mostHolyActor = true;
      }
      if (mapped.position) {
        const p = mapped.on ? vector(mapped.position) : this.keepClear(vector(mapped.position)), yaw = this.rotationToward(p, mapped.lookAt);
        marks.push({ p, tall: TALL[actorId] || 3.95, yaw: Number.isFinite(yaw) ? yaw : null });
      }
      this.applyActorState(actorId, mapped, transition);
    });
    // the high priest keeps his four outer garments on the Day of Atonement too; only the linen
    // beneath them is plain (Exodus 28:29-38; Davidson, A Song for the Sanctuary, 255-256; Ellen White, Early Writings 36, 55, 251)
    this.actors.get("highPriest").userData.figure.setOutfit(extras.outfit?.highPriest || "glory");
    if (step.hour !== undefined) this.world.setHour(step.hour, transition === 0);
    else this.world.setNight(extras.night ?? step.night ?? 0, transition === 0);
    this.world.serve(insideActor, extras.glory);
    this.highlight(step.focusId || null);
    this.doorHeld = insideActor || step.focusId === "entranceVeil";
    this.veilHeld = mostHolyActor;
    const curtains = this.world.curtains;
    if (this.doorHeld) curtains.door.want = 1;
    if (this.veilHeld) curtains.veil.want = 1;
    // what the step is about, besides the people, must be in the picture too
    for (const [x, z, tall] of extras.show || []) marks.push({ p: V(x, 0, z), tall, yaw: null, thing: true });
    if (camera && target) {
      this.staged = { exact: !!extras.exact, camera: vector(camera), target: vector(target), marks, transition, at: performance.now() };
      const view = this.framePeople(this.staged);
      this.cutTo(view);
    }
  }

  // Stand at the view at once, with the curtains, the light, the lens and the poses already as they will be,
  // and then draw in very slowly while the words are read.
  cutTo(view) {
    const near = zoneOf(view.camera) === "out" ? 1.045 : 1.025;
    const from = reducedMotion() ? view.camera.clone() : view.camera.clone().sub(view.target).multiplyScalar(near).add(view.target);
    this.flyTo(from, view.target, { instant: true });
    this.drift = reducedMotion() ? null : { from, to: view.camera.clone(), t: 0 };
    this.settleCurtains();
    for (const c of Object.values(this.world.curtains)) c.open = c.want;
    this.interior = zoneOf(view.camera) === "out" ? 0 : 1;
    this.yaw = this.pitch = this.yawTarget = this.pitchTarget = 0;
    this.camera.fov = Math.max(this.lens, this.wide || 0);
    this.camera.updateProjectionMatrix();
    this.actors.forEach(actor => {
      if (!actor.visible) return;
      const walking = !!actor.userData.move;
      for (let i = 0; i < 24; i++) actor.userData.figure.update(0.07, walking);
    });
    this.offset.x = this.offset.tx; this.offset.y = this.offset.ty;
    this.applyOffset();
    this.frameCount = -1; // the shadows are drawn anew with the very next picture
  }

  // On a tall, narrow screen with a card over its lower part, the view written for a wide screen can cut off a
  // head or hide the priest. Try the written view turned and drawn back by degrees, and keep the first choice
  // that shows everyone from head to foot in the open part, with nothing in the way and faces toward us.
  // `this.open` = { top, bottom }: how many points of the screen are covered above and below.
  framePeople({ camera, target, marks, exact }) {
    if (exact) {
      // composed for a tall phone with the card over its lower part; where less is open, the same view from a little further back
      const o = this.open;
      if (!o) return { camera, target };
      const k = Math.min(zoneOf(camera) === "out" ? 1.4 : 1.12, Math.max(1, 0.43 / ((this.height - o.top - o.bottom) / this.height), 0.44 / (this.width / this.height)));
      return { camera: camera.clone().sub(target).multiplyScalar(k).add(target), target };
    }
    // the people the step is about stand near the point it was written to look at; onlookers further off may
    // fall outside, or everyone would be small
    const off = marks.map(({ p }) => Math.hypot(p.x - target.x, p.z - target.z)), folk = off.filter((_, i) => marks[i].tall > 3), near = Math.min(...(folk.length ? folk : off));
    marks = marks.filter((m, i) => m.thing || off[i] <= Math.max(5.5, near + 2.5));
    const open = this.open;
    if (!open || !marks.length) return { camera, target };
    const H = this.height, W = this.width, tan = Math.tan(THREE.MathUtils.degToRad(this.lens) / 2), focal = H / 2 / tan;
    const halfH = (H - open.top - open.bottom) / 2 * 0.9, halfW = W / 2 * 0.86;
    const points = [], heart = V();
    for (const { p, tall } of marks) {
      const y = groundAt(p.x, p.z), side = tall > 3 ? 0.6 : 0.9;
      for (const [dx, dz] of [[side, 0], [-side, 0], [0, side], [0, -side]]) points.push(V(p.x + dx, y, p.z + dz), V(p.x + dx, y + tall, p.z + dz));
      heart.add(V(p.x, y + tall * 0.5, p.z));
    }
    heart.multiplyScalar(1 / marks.length);
    const room = zoneOf(camera), arm = camera.clone().sub(target), probe = new THREE.PerspectiveCamera(), q = V();
    const hidden = (from, to) => {
      for (let i = 1; i < 40; i++) {
        q.lerpVectors(from, to, i / 40);
        if (SCREENS.some(([x0, x1, z0, z1, h]) => q.x > x0 && q.x < x1 && q.z > z0 && q.z < z1 && q.y < h)) return true;
      }
      return false;
    };
    let best = null;
    for (const turn of [0, 15, -15, 30, -30, 45, -45, 65, -65, 90, -90, 120, -120, 150, -150]) for (const k of [0.6, 0.75, 0.9, 1, 1.15, 1.35, 1.6, 1.9, 2.3, 2.8]) for (const lift of [0, 1.5, 3.5]) {
      const from = arm.clone().applyAxisAngle(V(0, 1, 0), THREE.MathUtils.degToRad(turn)).multiplyScalar(k).add(heart);
      from.y = Math.max(groundAt(from.x, from.z) + 3, Math.min(from.y, heart.y + 9)) + lift;
      if (room === "holy" && !(from.x > -18.6 && from.x < -1.2 && Math.abs(from.z) < 4.1 && from.y < 8)) continue;
      if (room === "most" && !(from.x > -29 && from.x < -20.6 && Math.abs(from.z) < 4.1 && from.y < 8)) continue;
      if (room === "out" && (from.x > -33 && from.x < 2.5 && Math.abs(from.z) < 8 || SCREENS.some(([x0, x1, z0, z1, h]) => from.x > x0 - 1 && from.x < x1 + 1 && from.z > z0 - 1 && from.z < z1 + 1 && from.y < h + 1))) continue;
      // look at the middle of the group as it appears from here
      const look = heart.clone();
      let w = 0, h = 0, depth = 0, behind = false;
      for (let pass = 0; pass < 2; pass++) {
        probe.position.copy(from); probe.lookAt(look); probe.updateMatrixWorld();
        let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
        depth = from.distanceTo(look);
        for (const p of points) {
          q.copy(p).applyMatrix4(probe.matrixWorldInverse.copy(probe.matrixWorld).invert());
          if (q.z > -0.8) { behind = true; break; }
          const x = q.x / -q.z * focal, y = q.y / -q.z * focal;
          x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        }
        if (behind) break;
        w = (x1 - x0) / 2; h = (y1 - y0) / 2;
        look.add(V((x0 + x1) / 2 / focal * depth, (y0 + y1) / 2 / focal * depth, 0).applyQuaternion(probe.quaternion));
      }
      if (behind) continue;
      const over = Math.max(0, h / halfH - 1) + Math.max(0, w / halfW - 1), small = Math.max(0, 0.62 - Math.max(h / halfH, w / halfW));
      let cost = Math.abs(turn) / 70 + lift * 0.12 + over * 9 + small * 2.5;
      for (const { p, tall, yaw } of marks) {
        const y = groundAt(p.x, p.z);
        if (hidden(from, V(p.x, y + tall * 0.9, p.z))) cost += 4;
        if (hidden(from, V(p.x, y + tall * 0.45, p.z))) cost += 2;
        // a face turned away tells nothing
        if (yaw !== null && tall > 3) cost += 0.9 * (1 - (Math.sin(yaw) * (from.x - p.x) + Math.cos(yaw) * (from.z - p.z)) / Math.hypot(from.x - p.x, from.z - p.z)) / 2 * 1.6;
      }
      if (!best || cost < best.cost) best = { cost, camera: from, target: look, turn, k, over };
    }
    return best || { camera, target };
  }
  // the card's size changed (each step has its own text): frame the same step again for the new opening
  setOpen(top, bottom) {
    const was = this.open;
    if (was && Math.abs(was.top - top) < 6 && Math.abs(was.bottom - bottom) < 6) return;
    this.open = { top, bottom };
    this.measureOffset();
    if (this.mode !== "path" || !this.pathIsCinematic || !this.staged) return;
    const view = this.framePeople(this.staged), early = performance.now() - this.staged.at < 900;
    if (early) this.cutTo(view); else { this.drift = null; this.flyTo(view.camera, view.target, { duration: 1.2 }); }
  }

  // day or night outside guided scenes, as the viewer chose (0 day, 1 night)
  setUserNight(value) {
    this.userNight = value;
    if (!this.pathId) this.world.setNight(value);
  }

  clearPath() {
    this.world.setNight(this.userNight || 0);
    if (this.pathTimer) window.clearTimeout(this.pathTimer);
    this.pathTimer = null;
    this.pathId = null;
    this.pathSteps = null;
    this.pathSettings = null;
    this.pathStep = -1;
    this.doorHeld = false;
    this.veilHeld = false;
    this.resetCinematicState();
    this.clearHighlight();
    this.pathButtons.forEach(button => {
      button.classList.remove("active");
      if (button.hasAttribute("aria-pressed")) button.setAttribute("aria-pressed", "false");
    });
  }

  stopPath() {
    const wasPath = this.mode === "path";
    this.clearPath();
    if (wasPath) this.setFree();
    if (this.caption && this.mode === "free") {
      this.caption.hidden = true;
      this.caption.textContent = "";
    }
  }

  // ---------- actors ----------
  showActors(ids = []) {
    const visible = new Set(ids);
    let anyVisible = false;
    this.actors.forEach((actor, id) => {
      const shouldShow = visible.has(id);
      actor.userData.wasVisible = actor.visible && shouldShow;
      actor.visible = shouldShow;
      if (!shouldShow) actor.userData.move = null;
      if (actor.visible) anyVisible = true;
    });
    if (this.actorsGroup) this.actorsGroup.visible = anyVisible;
  }

  // move a mark that falls on the altar, its ramp, the laver or other furniture out to where a body
  // fits beside it, on the nearest side that is not itself blocked
  keepClear(position, r = BODY - 0.02) {
    for (let pass = 0; pass < 4; pass++) {
      const box = OBSTACLES.find(([x0, x1, z0, z1]) => position.x > x0 - r && position.x < x1 + r && position.z > z0 - r && position.z < z1 + r);
      if (!box) break;
      const [x0, x1, z0, z1] = box;
      const e = r + 0.02;
      const best = [[x0 - e, position.z], [x1 + e, position.z], [position.x, z0 - e], [position.x, z1 + e]]
        .map(([x, z]) => ({ x, z, d: Math.hypot(x - position.x, z - position.z), blocked: solidAt(x, z, r) ? 1 : 0 }))
        .sort((a, b) => a.blocked - b.blocked || a.d - b.d)[0];
      position.x = best.x;
      position.z = best.z;
    }
    return position;
  }

  // A walking route that never passes through the altar, its ramp, the laver, the tent's boards or the
  // court hangings: a grid search over the ground between the two marks, then pulled straight wherever
  // the way is clear. A mark set right against something solid is left by the nearest open step.
  route(from, to) {
    const a = from.clone(), b = to.clone();
    if (clearLine(a, b)) return [a, b];
    const cell = 0.4, pad = 14;
    const x0 = Math.min(a.x, b.x) - pad, z0 = Math.min(a.z, b.z) - pad;
    const w = Math.ceil((Math.max(a.x, b.x) + pad - x0) / cell) + 1;
    const h = Math.ceil((Math.max(a.z, b.z) + pad - z0) / cell) + 1;
    const cx = i => x0 + (i % w) * cell, cz = i => z0 + Math.floor(i / w) * cell;
    const open = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) open[i] = solidAt(cx(i), cz(i)) ? 0 : 1;
    const nearestOpen = p => {
      const ix = Math.round((p.x - x0) / cell), iz = Math.round((p.z - z0) / cell);
      for (let r = 0; r < 12; r++) {
        let best = -1, bestD = Infinity;
        for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const x = ix + dx, z = iz + dz;
          if (x < 0 || z < 0 || x >= w || z >= h || !open[z * w + x]) continue;
          const d = Math.hypot(cx(z * w + x) - p.x, cz(z * w + x) - p.z);
          if (d < bestD) { bestD = d; best = z * w + x; }
        }
        if (best >= 0) return best;
      }
      return -1;
    };
    const start = nearestOpen(a), goal = nearestOpen(b);
    if (start < 0 || goal < 0) return [a, b];
    // A* on eight neighbours
    const g = new Float64Array(w * h).fill(Infinity), came = new Int32Array(w * h).fill(-1), done = new Uint8Array(w * h);
    const heap = [];
    const push = (i, f) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top[1]; };
    const hx = i => Math.hypot(cx(i) - cx(goal), cz(i) - cz(goal));
    g[start] = 0; push(start, hx(start));
    const steps = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
    let found = false;
    while (heap.length) {
      const i = pop();
      if (done[i]) continue;
      done[i] = 1;
      if (i === goal) { found = true; break; }
      const ix = i % w, iz = Math.floor(i / w);
      for (const [dx, dz, c] of steps) {
        const x = ix + dx, z = iz + dz;
        if (x < 0 || z < 0 || x >= w || z >= h) continue;
        const n = z * w + x;
        if (!open[n] || (dx && dz && (!open[iz * w + x] || !open[z * w + ix]))) continue;
        const cost = g[i] + c * cell;
        if (cost < g[n]) { g[n] = cost; came[n] = i; push(n, cost + hx(n)); }
      }
    }
    if (!found) return [a, b];
    const cells = [];
    for (let i = goal; i >= 0; i = came[i]) cells.push(new THREE.Vector3(cx(i), 0, cz(i)));
    cells.reverse();
    const raw = [a, ...cells, b];
    // pull the path straight: from each kept point, jump to the farthest point still in clear sight
    const result = [raw[0]];
    let k = 0;
    while (k < raw.length - 1) {
      let next = k + 1;
      for (let m = raw.length - 1; m > k + 1; m--) if (clearLine(raw[k], raw[m])) { next = m; break; }
      result.push(raw[next]);
      k = next;
    }
    return result;
  }

  applyActorState(actorId, state = {}, duration = 0) {
    const actor = this.actors.get(actorId);
    if (!actor) return;
    actor.visible = true;
    if (this.actorsGroup) this.actorsGroup.visible = true;
    const figure = actor.userData.figure;
    // `on`: laid on something that stands this high
    const end = state.position ? (state.on ? vector(state.position) : this.keepClear(vector(state.position))) : actor.position.clone();
    end.y = groundAt(end.x, end.z) + (state.on || 0);
    const endYaw = this.rotationToward(end, state.lookAt);
    const pose = state.pose || "stand";
    const travel = actor.position.distanceTo(end);

    // blood sprinkled toward the ark lands on the mercy seat where it meets it
    if (figure.setLanding) figure.setLanding(p => (Math.abs(p.x + 25) < 0.75 && Math.abs(p.z) < 1.2 && p.y > 1 ? MERCY_SEAT : groundAt(p.x, p.z)));
    // an offered animal is shown already lying there; nobody sees it fall
    const still = pose === "offered" || actor.userData.lying;
    actor.userData.lying = pose === "offered";
    actor.userData.staged = pose;
    if (still) actor.userData.wasVisible = false;

    if (!actor.userData.wasVisible || duration <= 0.05 || travel < 0.15) {
      if (!actor.userData.wasVisible || travel >= 0.15) actor.position.copy(end);
      actor.userData.move = null;
      if (Number.isFinite(endYaw)) {
        actor.userData.yawTarget = endYaw;
        if (!actor.userData.wasVisible) actor.userData.yaw = endYaw;
      }
      if (pose === "walk" && state.lookAt) this.walkOn(actor, state.lookAt);
      else figure.setPose(pose);
      return;
    }

    let points = this.route(actor.position, end);
    // a walker carries straight on past its mark instead of stopping there
    const beyond = pose === "walk" && state.lookAt ? this.walkOnPoint(end, state.lookAt) : null;
    if (beyond) points = [...points, ...this.route(end, beyond).slice(1)];
    let lengths = [0];
    for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + points[i].distanceTo(points[i - 1]));
    let total = lengths[lengths.length - 1];
    // a long walk would outlast the scene, so start it nearer the end
    const longest = 16;
    if (total > longest) {
      const start = this.pointAlong(points, lengths, total - longest);
      const keep = lengths.findIndex(l => l > total - longest);
      points = [start, ...points.slice(keep)];
      lengths = [0];
      for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + points[i].distanceTo(points[i - 1]));
      total = lengths[lengths.length - 1];
      actor.position.copy(start);
    }
    const speed = actor.userData.figure.kind === "animal" ? 3.6 : 3.2;
    actor.userData.move = {
      points,
      lengths,
      total,
      t: 0,
      duration: Math.max(duration, total / speed),
      endYaw: Number.isFinite(endYaw) ? endYaw : actor.userData.yaw,
      pose: beyond ? "stand" : pose
    };
    figure.setPose(pose === "walk" ? "walk" : "stand");
  }

  // A figure staged as walking keeps going the way it faces for a few steps, then stops,
  // rather than treading in place.
  walkOnPoint(from, lookAt) {
    const aim = vector(lookAt);
    const dx = aim.x - from.x;
    const dz = aim.z - from.z;
    const full = Math.hypot(dx, dz);
    if (full < 0.3) return null;
    // the same distance for every walker, so a man and the animal he leads stay apart
    const scale = 5 / full;
    const to = this.keepClear(new THREE.Vector3(from.x + dx * scale, 0, from.z + dz * scale));
    to.y = groundAt(to.x, to.z);
    return to;
  }

  walkOn(actor, lookAt) {
    const from = actor.position.clone();
    const to = this.walkOnPoint(from, lookAt);
    if (!to) {
      actor.userData.figure.setPose("stand");
      return;
    }
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    const points = this.route(from, to);
    const lengths = [0];
    for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + points[i].distanceTo(points[i - 1]));
    actor.userData.move = {
      points,
      lengths,
      total: lengths[lengths.length - 1],
      t: 0,
      duration: 7,
      endYaw: Math.atan2(dx, dz),
      pose: "stand"
    };
    actor.userData.figure.setPose("walk");
  }

  pointAlong(points, lengths, distance) {
    for (let i = 1; i < points.length; i++) {
      if (distance <= lengths[i]) {
        const segment = lengths[i] - lengths[i - 1] || 1;
        return points[i - 1].clone().lerp(points[i], (distance - lengths[i - 1]) / segment);
      }
    }
    return points[points.length - 1].clone();
  }

  rotationToward(position, lookAt) {
    if (!lookAt) return undefined;
    const target = vector(lookAt);
    const dx = target.x - position.x;
    const dz = target.z - position.z;
    if (Math.hypot(dx, dz) < 0.001) return undefined;
    return Math.atan2(dx, dz);
  }

  updateActors(dt) {
    if (!this.actorsGroup.visible) return;
    this.actors.forEach(actor => {
      if (!actor.visible) return;
      const data = actor.userData;
      const move = data.move;
      let moving = false;
      if (move) {
        move.t = Math.min(1, move.t + dt / move.duration);
        const e = move.t < 0.5 ? 2 * move.t * move.t : 1 - Math.pow(-2 * move.t + 2, 2) / 2;
        const distance = e * move.total;
        const point = this.pointAlong(move.points, move.lengths, distance);
        const ahead = this.pointAlong(move.points, move.lengths, Math.min(move.total, distance + 0.6));
        const dx = ahead.x - point.x;
        const dz = ahead.z - point.z;
        actor.position.set(point.x, groundAt(point.x, point.z), point.z);
        data.yawTarget = Math.hypot(dx, dz) > 0.05 && move.t < 0.92 ? Math.atan2(dx, dz) : move.endYaw;
        moving = move.t < 0.97;
        if (move.t >= 1) {
          data.move = null;
          data.yawTarget = move.endYaw;
          data.figure.setPose(move.pose);
        }
      }
      let diff = data.yawTarget - data.yaw;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      data.yaw += diff * Math.min(1, dt * (moving ? 8 : 4));
      actor.rotation.y = data.yaw;
      data.figure.update(dt, moving);
    });

    // the lead ropes: on while the man leads, off once his hands are on the animal's head or it is laid on the table
    for (const { man, beasts, rope } of this.ropes) {
      const leader = this.actors.get(man), beast = beasts.map(b => this.actors.get(b)).find(b => b.visible);
      const led = Boolean(leader.visible && beast && leader.position.distanceTo(beast.position) < 14 && (man === "fitMan" || LEADING.has(leader.userData.staged)) && beast.userData.staged !== "offered");
      rope.visible = led;
      if (beast) beast.userData.figure.setCollar(led || beast === this.actors.get("liveGoat"));
      if (led) rope.userData.run(leader.userData.figure.handWorld(1), beast.userData.figure.collarWorld());
    }
  }

  resetCinematicState() {
    this.actors.forEach(actor => {
      actor.visible = false;
      actor.userData.wasVisible = false;
      actor.userData.move = null;
      actor.userData.figure.setPose("stand");
    });
    if (this.actorsGroup) this.actorsGroup.visible = false;
    for (const { rope } of this.ropes || []) rope.visible = false;
    this.setCinematicActorMode(false);
  }

  setCinematicActorMode(enabled) {
    const priestLayer = this.layers.get("priest");
    if (!priestLayer) return;
    priestLayer.visible = enabled ? false : this.activeLayers.has("priest");
  }

  // ---------- pins ----------
  updatePins() {
    if (this.mode !== "tour") return;
    const rect = { w: this.width, h: this.height };
    const camPos = this.camera.position;
    // the wall test is costly (the hangings are dense), so each pin repeats it only every fourth frame, in turn
    const tick = (this.pinTick = (this.pinTick || 0) + 1);
    this.pins.forEach((pin, index) => {
      if (!pin) return;
      const p = this.tmpA.copy(pin.point).project(this.camera);
      let hidden = p.z > 1 || Math.abs(p.x) > 1.05 || Math.abs(p.y) > 1.05;
      const distance = camPos.distanceTo(pin.point);
      if (!hidden && distance > 260) hidden = true;
      if (!hidden) {
        // hide pins that sit behind walls and hangings
        if (pin.blocked === undefined || (tick + index) % 4 === 0) {
          this.raycaster.set(camPos, this.tmpB.copy(pin.point).sub(camPos).normalize());
          this.raycaster.far = distance - 0.8;
          pin.blocked = !!this.raycaster.intersectObjects(this.occluders, false)[0];
          this.raycaster.far = Infinity;
        }
        if (pin.blocked) hidden = true;
      }
      pin.button.classList.toggle("sx-hide", hidden);
      pin.button.tabIndex = hidden ? -1 : 0;
      if (!hidden) {
        const x = (p.x * 0.5 + 0.5) * rect.w;
        const y = (-p.y * 0.5 + 0.5) * rect.h;
        pin.button.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      }
    });
  }

  // ---------- loop ----------
  animate() {
    this.frameRequest = requestAnimationFrame(() => this.animate());
    // a phone that cannot draw every time its screen changes is held to a steady pace, which looks smoother than an uneven one
    if (this.pace && performance.now() - this.lastFrameAt < this.pace - 5) return;
    this.lastFrameAt = performance.now();
    const delta = Math.min(this.clock.getDelta(), 0.05);
    const visible = this.onScreen && this.isActive() && !document.hidden;
    if (!visible || this.finish.waiting) return;
    try {
      this.renderFrame(delta);
    } catch (error) {
      if (!this.frameErrorLogged) console.error("3D sanctuary frame failed", error);
      this.frameErrorLogged = true;
    }
  }

  // if the browser drops the frame loop while the page is hidden, start it again
  watchFrameLoop() {
    const restart = () => {
      if (document.hidden) return;
      if (performance.now() - (this.lastFrameAt || 0) > 1000) {
        cancelAnimationFrame(this.frameRequest);
        this.clock.getDelta();
        this.animate();
      }
    };
    document.addEventListener("visibilitychange", restart);
    window.addEventListener("focus", restart);
    window.setInterval(restart, 2000);
  }

  renderFrame(delta) {
    const time = this.clock.elapsedTime;
    if (this.mode === "free") this.updateFreeCamera(delta);
    else this.updateCamera(delta, time);

    // out of doors nothing comes closer than a hand's breadth; a further near limit keeps depth exact far off
    const near = zoneOf(this.mode === "free" ? this.camera.position : this.camPos) === "out" ? 0.3 : 0.1;
    this.world.clearRail(this.camera.position);
    if (this.camera.near !== near) { this.camera.near = near; this.camera.updateProjectionMatrix(); }

    // inside the tent only the lamps and the glory give light
    const view = this.mode === "free" ? this.camera.position : this.camPos;
    const inside = zoneOf(view) === "out" ? 0 : 1;
    this.interior += (inside - this.interior) * Math.min(1, delta * 2.5);
    const day = this.world.daylight();
    this.world.hemi.intensity = (0.8 - 0.72 * this.interior) * (this.interior > 0.5 ? 1 : day);
    this.scene.environmentIntensity = (0.55 - 0.4 * this.interior) * (0.35 + 0.65 * day) * (this.scene.userData.envGain ?? 1);
    this.renderer.toneMappingExposure = 0.95 + 0.35 * this.interior;

    this.lightServant();

    this.world.update(delta, time, this.camera);
    this.standingPriest.userData.figure.update(delta, false);
    if (this.campLife) {
      // the guided stories bring their own people along this way, so the bystanders step aside while one plays
      const show = !this.actorsGroup?.visible;
      const awake = show && this.layers.get("camp")?.visible;
      this.beat = (this.beat || 0) + 1;
      this.campLife.forEach((f, i) => {
        f.visible = show;
        if (!awake) return;
        // the far ones breathe and stir at a third of the pace of the picture; nobody can tell
        const d = f.position.distanceTo(this.camera.position);
        f.userData.figure.detail(d * this.thrift);
        if (d < 45) f.userData.figure.update(delta, false);
        else if ((this.beat + i) % 3 === 0) f.userData.figure.update(delta * 3, false);
      });
    }
    this.updateActors(delta);
    this.standingPriest.userData.figure.detail(this.standingPriest.position.distanceTo(this.camera.position) * this.thrift);
    this.actors.forEach(actor => { if (actor.visible) actor.userData.figure.detail(actor.position.distanceTo(this.camera.position) * this.thrift); });

    const o = this.offset;
    if (Math.abs(o.tx - o.x) > 0.3 || Math.abs(o.ty - o.y) > 0.3) {
      const k = Math.min(1, delta * 5);
      o.x += (o.tx - o.x) * k;
      o.y += (o.ty - o.y) * k;
      this.applyOffset();
    }
    this.updatePins();
    this.updatePulse(delta);
    this.updateTalkers(delta);
    this.followShadow();
    if (!this.renderer.shadowMap.autoUpdate) this.renderer.shadowMap.needsUpdate = (this.frameCount = (this.frameCount || 0) + 1) % (this.light ? 6 : (this.quality?.level || 0) < 1 ? 3 : 4) === 0; // the sun stands still: only the people and beasts move their shadows
    this.finish.dissolve(delta);
    this.finish.render(this.scene, this.camera);
    this.tuneQuality();
  }

  // Within the tent a soft warm light, as of the lamps, falls from the viewer's side on the one who serves there,
  // so his face and hands are never lost in the dark. Out in the court a weaker one does what the bright sand does
  // for a face turned from the sun.
  lightServant() {
    const light = this.servantLight;
    let who = null, best = 7;
    if (this.mode === "path") this.actors.forEach(a => {
      if (!a.visible || a.userData.figure.kind !== "person" || (this.interior > 0.02 && a.position.x > 2.5)) return;
      const d = Math.hypot(a.position.x - this.camLook.x, a.position.z - this.camLook.z);
      if (d < best) { best = d; who = a; }
    });
    light.intensity = who ? (who.position.x < -19.8 ? 5 : 9) * this.interior + OUTDOOR_FILL * (1 - this.interior) : 0;
    if (!who) return;
    const dx = this.camPos.x - who.position.x, dz = this.camPos.z - who.position.z, d = Math.hypot(dx, dz) || 1;
    light.position.set(who.position.x + dx / d * 2.8, who.position.y + 4.6, who.position.z + dz / d * 2.8);
  }

  // The sun's shadow map covers the ground round what the camera looks at, smaller (so sharper) when the
  // camera is close, larger when it pulls back. The centre moves in whole shadow texels so edges don't crawl.
  followShadow() {
    const sun = this.world.sun, cam = sun.shadow.camera;
    const focus = this.mode === "free" ? this.camera.position : this.mode === "path" ? this.camLook : (this.controls ? this.controls.target : null);
    if (!focus) return;
    const dist = this.camera.position.distanceTo(focus);
    const half = THREE.MathUtils.clamp(dist * 0.85 + 8, 22, 80);
    const step = (2 * half) / sun.shadow.mapSize.x;
    const fx = Math.round(focus.x / step) * step, fz = Math.round(focus.z / step) * step;
    if (Math.abs(cam.right - half) > half * 0.08) {
      Object.assign(cam, { left: -half, right: half, top: half, bottom: -half });
      cam.updateProjectionMatrix();
    }
    sun.target.position.set(fx, 0, fz);
    const way = this.world.sunDir;
    sun.position.set(fx + way.x * 300, way.y * 300, fz + way.z * 300);
    sun.target.updateMatrixWorld();
  }

  // What the viewer asked of the picture: "high" keeps the best at all times, "low" spares a weaker phone,
  // and "auto" begins with the best and steps down by itself, as far as low, where the phone cannot keep up.
  setGraphics(mode) {
    if (mode === this.graphics) return;
    this.graphics = mode;
    this.quality = null;
    this.setLight(mode === "low");
  }
  setLight(on) {
    this.light = on;
    this.thrift = this.sparing ? SPARE : on ? 1.9 : 1;
    this.world.setLight(on);
    this.finish.light = on;
    this.applyLevel(0);
  }
  levels() { return this.light ? [1.25, 1.1, 1, 0.85] : this.sharpness; }
  applyLevel(level) {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.levels()[level]));
    this.finish.setQuality(level);
    this.resize();
    // resizing clears the canvas: draw again now, or the screen shows that blank frame (a flash)
    this.finish.render(this.scene, this.camera);
  }

  // Keep the frame rate steady: if frames run slow for a few seconds, draw fewer pixels and update the
  // shadows less often; if there is plenty of room again for a while, step back up.
  tuneQuality() {
    if (!this.settled || this.graphics === "high") return;
    const now = performance.now();
    const gap = now - (this.tunedAt || now);
    this.tunedAt = now;
    // one long pause is something loading, not a slow device: begin the count again rather than blur the picture
    if (gap > 180 && this.quality) { this.quality.since = now; this.quality.frames = 0; return; }
    const q = this.quality || (this.quality = { level: 0, since: now, frames: 0, good: 0, changes: 0, before: 0 });
    // each change resizes the canvas, so it must not see-saw: after a few it settles where it is
    if (q.changes >= 5) return;
    q.frames++;
    const span = now - q.since;
    if (span < 2500) return;
    const ms = span / q.frames;
    q.since = now;
    q.frames = 0;
    if (document.hidden || ms > 250) return; // a paused or hidden page says nothing about speed
    const levels = this.levels();
    if (this.sparing) { // first the steady pace, then fewer pixels if even that is too much
      if (!this.pace) { if (ms > 19.5) this.pace = 1000 / 30; }
      else if (ms > 38 && q.level < levels.length - 1) { q.level++; this.applyLevel(q.level); }
      return;
    }
    // far too slow (under about 25 frames a second): going down one step at a time would leave the viewer waiting
    if (this.graphics === "auto" && !this.light && ms > 40) { this.quality = null; this.setLight(true); return; }
    // still slow at the last step: spare the phone in every other way too
    if (this.graphics === "auto" && !this.light && q.level === levels.length - 1 && ms > 24) { this.quality = null; this.setLight(true); return; }
    let level = q.level;
    if (q.before && ms > q.before * 0.93 && level > 0) {
      // fewer pixels did not make it faster (a phone saving battery holds every page to 30 frames a second),
      // so the blur bought nothing: give the sharpness back and leave it
      // ... unless it runs slower than that, when it is the drawing itself that is too much: spare the phone that instead
      if (this.graphics === "auto" && !this.light && ms > 38) { this.quality = null; this.setLight(true); return; }
      level--; q.changes = 5;
    } else if (ms > 19 && level < levels.length - 1) { level++; q.good = 0; } // under about 52 frames a second it shows as judder
    else if (ms < 15.5) { if (++q.good >= 6 && level > 0) { level--; q.good = 0; } }
    else q.good = 0;
    q.before = level > q.level ? ms : 0;
    if (level === q.level) return;
    q.level = level;
    q.changes++;
    this.applyLevel(level);
  }
}
