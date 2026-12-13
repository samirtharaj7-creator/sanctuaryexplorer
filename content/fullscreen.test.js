import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const indexHtml = await readFile(new URL("../index.html", import.meta.url), "utf8");
const sceneJavaScript = await readFile(new URL("../sanctuary-scene.js", import.meta.url), "utf8");
const styles = await readFile(new URL("../styles.css", import.meta.url), "utf8");

test("the 3D canvas fills the fullscreen scene frame", () => {
  assert.match(styles, /\.scene-frame:fullscreen[\s\S]*height: 100vh/);
  assert.match(styles, /\.scene-frame:fullscreen #sanctuary-canvas[\s\S]*height: 100% !important/);
  assert.match(styles, /\.scene-frame:-webkit-full-screen #sanctuary-canvas/);
});

test("the renderer responds to frame and fullscreen size changes", () => {
  assert.match(sceneJavaScript, /new ResizeObserver\(\(\) => this\.resize\(\)\)/);
  assert.match(sceneJavaScript, /document\.addEventListener\("fullscreenchange"/);
  assert.match(sceneJavaScript, /requestAnimationFrame\(\(\) => this\.resize\(\)\)/);
});

test("the fullscreen control toggles entry, exit, and accessible state", () => {
  assert.match(indexHtml, /id="fullscreen-scene"[^>]+aria-pressed="false"/);
  assert.match(sceneJavaScript, /document\.fullscreenElement === this\.frame/);
  assert.match(sceneJavaScript, /document\.exitFullscreen/);
  assert.match(sceneJavaScript, /fullscreenButton\.setAttribute\("aria-pressed"/);
});

test("the Most Holy preset reveals the Ark through the veil", () => {
  assert.match(sceneJavaScript, /setVeilFocusMode\(viewId === "mostHoly" \? "ark" : null\)/);
});

test("the tabernacle walls remain independent of the Court layer", async () => {
  const world = await readFile(new URL("../sanctuary-world.js", import.meta.url), "utf8");
  assert.match(world, /const structure = new THREE\.Group\(\)/);
  assert.match(world, /const north = mesh\([^;]*structure, "coverings"\)/);
  assert.match(world, /const west = mesh\([^;]*structure, "coverings"\)/);
  assert.doesNotMatch(world, /mesh\([^;]*court(?:, "coverings")?\);[^\n]*(?:north|west)/);
});
