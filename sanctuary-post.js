// The finishing pass: the scene is drawn into an off-screen image, then one full-screen pass adds what a
// camera and a film grade give a real photograph and a plain render lacks.
//   - ambient occlusion: creases, corners and the foot of every object where it meets the ground darken,
//     because less of the sky reaches them (estimated from the depth of nearby pixels)
//   - a grade: light a little warm, shade a little cool, as in desert sun
//   - bloom: the brightest light (fire, sun glints, white linen in full sun) spills a soft glow around
//     itself, as it does through a real lens
//   - a gentle film curve: deeper shadows and richer midtones than plain tone mapping gives
//   - a soft vignette
// Tone mapping and the sRGB output still come from the renderer, so exposure works as before.
import * as THREE from "three";

const VERT = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform sampler2D tBloomA, tBloomB;
uniform sampler2D tStill;
uniform float bloom, curve, still;
uniform vec2 resolution;
uniform float near, far, focal, aoStrength, aoRadius, warmth;
varying vec2 vUv;

float viewZ(vec2 uv) {
  float d = texture2D(tDepth, uv).x;
  return near * far / (far - d * (far - near));
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  vec3 col = texture2D(tColor, vUv).rgb;
  float d0 = texture2D(tDepth, vUv).x;
  float ao = 1.0;
  if (aoStrength > 0.0 && d0 < 0.99999) {
    float z = viewZ(vUv);
    // the sample circle covers about aoRadius world units at this depth
    float rPix = clamp(aoRadius * focal / z, 2.0, 60.0);
    float spin = hash(gl_FragCoord.xy) * 6.2832;
    float occ = 0.0;
    const int N = 12;
    for (int i = 0; i < N; i++) {
      float t = (float(i) + 0.5) / float(N);
      float a = spin + float(i) * 2.39996;
      vec2 off = vec2(cos(a), sin(a)) * rPix * sqrt(t) / resolution;
      float zs = viewZ(vUv + off);
      float dz = z - zs; // positive: the neighbour is in front of us
      // only near neighbours that stand in front count, and the effect fades for big depth jumps
      float range = aoRadius * 2.5;
      occ += step(0.02 * z / 50.0 + 0.03, dz) * (1.0 - smoothstep(range * 0.5, range, dz));
    }
    occ /= float(N);
    // fade out with distance: far away the shadows already say all this
    float fade = 1.0 - smoothstep(120.0, 420.0, z);
    ao = 1.0 - aoStrength * occ * fade;
  }
  col *= ao;
  col += bloom * (texture2D(tBloomA, vUv).rgb * 0.6 + texture2D(tBloomB, vUv).rgb * 0.8);

  // grade: warm light, cooler shade, a touch more colour
  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
  vec3 shade = vec3(0.985, 0.995, 1.02), light = vec3(1.045, 1.0, 0.94);
  col *= mix(vec3(1.0), mix(shade, light, smoothstep(0.04, 0.7, lum)), warmth);
  col = mix(vec3(lum), col, 1.06);

  // vignette
  vec2 q = vUv - 0.5;
  col *= 1.0 - 0.32 * smoothstep(0.25, 0.85, length(q * vec2(1.0, 0.8)));

  gl_FragColor = vec4(max(col, 0.0), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // film curve on the display image: a soft S that deepens shade and keeps highlights
  vec3 c = clamp(gl_FragColor.rgb, 0.0, 1.0);
  gl_FragColor.rgb = mix(c, c * c * (3.0 - 2.0 * c), curve);
  // one scene dissolving into the next: the last picture of the old one lies over the new and clears away
  if (still > 0.0) gl_FragColor.rgb = mix(gl_FragColor.rgb, texture2D(tStill, vUv).rgb, still);
}`;

// bright pass: keep only light above a soft threshold, at a quarter of the screen
const BRIGHT = `
precision highp float;
uniform sampler2D tColor; uniform vec2 texel; varying vec2 vUv;
void main() {
  vec3 c = vec3(0.0);
  c += texture2D(tColor, vUv + texel * vec2(-1.0, -1.0)).rgb;
  c += texture2D(tColor, vUv + texel * vec2( 1.0, -1.0)).rgb;
  c += texture2D(tColor, vUv + texel * vec2(-1.0,  1.0)).rgb;
  c += texture2D(tColor, vUv + texel * vec2( 1.0,  1.0)).rgb;
  c *= 0.25;
  float l = max(c.r, max(c.g, c.b));
  float k = smoothstep(0.9, 2.2, l);
  gl_FragColor = vec4(min(c * k, vec3(3.5)), 1.0);
}`;
// one direction of a 9-tap gaussian blur
const BLUR = `
precision highp float;
uniform sampler2D tColor; uniform vec2 dir; varying vec2 vUv;
void main() {
  vec3 c = texture2D(tColor, vUv).rgb * 0.2270;
  c += (texture2D(tColor, vUv + dir * 1.3846).rgb + texture2D(tColor, vUv - dir * 1.3846).rgb) * 0.3162;
  c += (texture2D(tColor, vUv + dir * 3.2308).rgb + texture2D(tColor, vUv - dir * 3.2308).rgb) * 0.0703;
  gl_FragColor = vec4(c, 1.0);
}`;

export class FinishPass {
  constructor(renderer) {
    this.renderer = renderer;
    const depth = new THREE.DepthTexture(1, 1);
    depth.type = THREE.FloatType;
    this.target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4, depthTexture: depth });
    this.material = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: {
        tColor: { value: this.target.texture },
        tDepth: { value: depth },
        resolution: { value: new THREE.Vector2(1, 1) },
        near: { value: 0.1 }, far: { value: 1000 }, focal: { value: 1 },
        aoStrength: { value: 0.55 }, aoRadius: { value: 1.6 }, warmth: { value: 1 },
        tBloomA: { value: null }, tBloomB: { value: null }, bloom: { value: 0.75 }, curve: { value: 0.22 }, tStill: { value: null }, still: { value: 0 }
      },
      depthTest: false, depthWrite: false
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    this.quad.frustumCulled = false;
    this.quadScene = new THREE.Scene();
    this.quadScene.add(this.quad);
    this.quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.enabled = true;

    // bloom: a quarter-size bright pass, blurred, then blurred again at an eighth for the wide glow
    const rt = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
    this.q4 = [rt(), rt()]; this.q8 = [rt(), rt()];
    const pass = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });
    this.brightMat = pass(BRIGHT, { tColor: { value: this.target.texture }, texel: { value: new THREE.Vector2() } });
    this.blurMat = pass(BLUR, { tColor: { value: null }, dir: { value: new THREE.Vector2() } });
    this.material.uniforms.tBloomA.value = this.q4[0].texture;
    this.material.uniforms.tBloomB.value = this.q8[0].texture;
  }

  // keep the picture now on the screen, to dissolve from it
  hold() {
    const r = this.renderer, size = r.getDrawingBufferSize(new THREE.Vector2()), u = this.material.uniforms;
    if (!this.drawn || this.target.width !== size.x || this.target.height !== size.y) return;
    if (!this.still || this.still.image.width !== size.x || this.still.image.height !== size.y) {
      this.still?.dispose();
      this.still = new THREE.FramebufferTexture(size.x, size.y);
      this.still.minFilter = this.still.magFilter = THREE.LinearFilter;
    }
    // the canvas may be empty by now; its picture is still in the target, so lay it down again
    this.quad.material = this.material;
    r.setRenderTarget(null);
    r.render(this.quadScene, this.quadCamera);
    u.tStill.value = null; u.still.value = 0;
    r.copyFramebufferToTexture(new THREE.Vector2(0, 0), this.still);
    u.tStill.value = this.still;
    u.still.value = 1;
    this.clearing = 0;
  }
  // `seconds`: how long the old picture takes to clear
  dissolve(dt, seconds = 0.9) {
    const u = this.material.uniforms;
    if (u.still.value <= 0) return;
    this.clearing = Math.min(1, this.clearing + Math.min(dt, 0.034) / seconds);
    const k = this.clearing;
    u.still.value = 1 - k * k * (3 - 2 * k);
  }

  pass(material, target) {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.quadScene, this.quadCamera);
  }

  blur(pair, w, h) {
    const b = this.blurMat.uniforms;
    b.tColor.value = pair[0].texture; b.dir.value.set(1 / w, 0); this.pass(this.blurMat, pair[1]);
    b.tColor.value = pair[1].texture; b.dir.value.set(0, 1 / h); this.pass(this.blurMat, pair[0]);
  }

  renderBloom(size) {
    const w4 = Math.max(1, size.x >> 2), h4 = Math.max(1, size.y >> 2), w8 = Math.max(1, w4 >> 1), h8 = Math.max(1, h4 >> 1);
    for (const t of this.q4) if (t.width !== w4 || t.height !== h4) t.setSize(w4, h4);
    for (const t of this.q8) if (t.width !== w8 || t.height !== h8) t.setSize(w8, h8);
    this.brightMat.uniforms.texel.value.set(1 / size.x, 1 / size.y);
    this.pass(this.brightMat, this.q4[0]);
    this.blur(this.q4, w4, h4);
    // the eighth-size level starts from the blurred quarter
    this.blurMat.uniforms.tColor.value = this.q4[0].texture;
    this.blurMat.uniforms.dir.value.set(0.5 / w8, 0.5 / h8);
    this.pass(this.blurMat, this.q8[0]);
    this.blur(this.q8, w8, h8);
    this.blur(this.q8, w8, h8);
  }

  setSize() {
    this.drawn = false;
    this.material.uniforms.still.value = 0; // a picture of the old size would be stretched
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    // on a sharp phone screen the pixels are already fine enough that two samples smooth the edges as well as four
    const samples = this.light || this.renderer.getPixelRatio() >= 1.7 ? 2 : 4;
    if (this.target.samples !== samples) { this.target.samples = samples; this.target.dispose(); }
    this.target.setSize(size.x, size.y);
    this.material.uniforms.resolution.value.copy(size);
  }

  // quality 0 (best) .. 3. The grade, curve and glow stay on at every level: they are the look of the picture,
  // and cost little. Only the last step gives up the soft contact shading.
  setQuality(level) {
    this.material.uniforms.aoStrength.value = this.light || (level >= 3 && !this.keepShading) ? 0 : 0.55;
  }

  render(scene, camera) {
    if (this.waiting) return; // nothing to show yet
    const r = this.renderer;
    if (!this.enabled) { r.setRenderTarget(null); r.render(scene, camera); return; }
    const u = this.material.uniforms;
    const size = r.getDrawingBufferSize(this.size || (this.size = new THREE.Vector2()));
    if (this.target.width !== size.x || this.target.height !== size.y) this.setSize();
    u.near.value = camera.near;
    u.far.value = camera.far;
    u.focal.value = 0.5 * size.y / Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    r.setRenderTarget(this.target);
    r.render(scene, camera);
    if (u.bloom.value > 0) this.renderBloom(size);
    this.drawn = true;
    this.quad.material = this.material;
    r.setRenderTarget(null);
    r.render(this.quadScene, this.quadCamera);
  }
}
