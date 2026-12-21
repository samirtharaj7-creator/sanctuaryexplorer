// Copied from the app (web3d/attire). Edit it there, then copy it here again.
// A soft golden light around the garment being read about. Its outline is drawn small, blurred, and laid over the
// picture outside the outline only, so the garment itself keeps its own colours.
import * as THREE from "three";

export function createGlow(renderer, scene, camera) {
  const target = samples => new THREE.WebGLRenderTarget(4, 4, { samples, depthBuffer: samples > 0 });
  const outline = target(4), near = target(0), wide = target(0), spare = target(0), size = new THREE.Vector2(), black = new THREE.Color(0);
  const flat = new THREE.Scene(), lens = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; flat.add(quad);
  const vertexShader = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
  const blur = new THREE.ShaderMaterial({ vertexShader, depthTest: false, depthWrite: false, uniforms: { tMap: { value: null }, uStep: { value: new THREE.Vector2() } },
    fragmentShader: `varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uStep;
      void main() { float s = 0.0, w = 0.0; for (int i = -7; i <= 7; i++) { float k = exp(-float(i * i) / 18.0); s += texture2D(tMap, vUv + uStep * float(i)).r * k; w += k; } gl_FragColor = vec4(vec3(s / w), 1.0); }` });
  const lay = new THREE.ShaderMaterial({ vertexShader, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    uniforms: { tOutline: { value: outline.texture }, tNear: { value: near.texture }, tWide: { value: wide.texture }, uPower: { value: 0 } },
    fragmentShader: `varying vec2 vUv; uniform sampler2D tOutline, tNear, tWide; uniform float uPower;
      void main() { float g = (texture2D(tNear, vUv).r * 0.95 + texture2D(tWide, vUv).r * 0.75) * (1.0 - smoothstep(0.45, 1.0, texture2D(tOutline, vUv).r)) * (1.0 - texture2D(tOutline, vUv).g) * uPower;
        vec3 c = vec3(1.0, 0.71, 0.30) * g + vec3(0.5, 0.4, 0.25) * g * g; c = min(c, vec3(1.0)); gl_FragColor = vec4(c, max(c.r, max(c.g, c.b))); }` });
  const pass = (material, to) => { quad.material = material; renderer.setRenderTarget(to); renderer.render(flat, lens); };
  const smear = (from, to, reach) => { // `reach` in parts of the picture's height
    const w = to.width, h = to.height, step = reach / 7;
    blur.uniforms.tMap.value = from.texture; blur.uniforms.uStep.value.set(step * h / w, 0); pass(blur, spare);
    blur.uniforms.tMap.value = spare.texture; blur.uniforms.uStep.value.set(0, step); pass(blur, to);
  };
  return function draw(meshes, hide, power) {
    if (power < 0.004) return;
    renderer.getDrawingBufferSize(size); const w = Math.round(size.x / 2), h = Math.round(size.y / 2);
    if (outline.width !== w || outline.height !== h) { outline.setSize(w, h); for (const t of [near, wide, spare]) t.setSize(w >> 1, h >> 1); }
    const own = meshes.map(m => m.material), seen = hide.map(o => o.visible), auto = renderer.shadowMap.autoUpdate, alpha = renderer.getClearAlpha();
    meshes.forEach(m => { m.material = m.userData.outline; }); hide.forEach(o => { o.visible = false; });
    renderer.shadowMap.autoUpdate = false; renderer.setClearColor(black, 1);
    renderer.setRenderTarget(outline); renderer.render(scene, camera);
    meshes.forEach((m, i) => { m.material = own[i]; }); hide.forEach((o, i) => { o.visible = seen[i]; });
    smear(outline, near, 0.011); smear(near, wide, 0.034);
    renderer.setClearColor(black, alpha); lay.uniforms.uPower.value = power;
    const clears = renderer.autoClear; renderer.autoClear = false; pass(lay, null); renderer.autoClear = clears; renderer.shadowMap.autoUpdate = auto;
  };
}
