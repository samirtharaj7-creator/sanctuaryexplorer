// Priestly Attire: the app's priest (attire/stage.js), dressed as the reader scrolls. Loaded on demand by app.js, like the
// 3D scene, so three.js and his model only download when they are needed.
import { createStage as createPriest } from "./attire/stage.js?v=linen-1";

// `strip` gives the part of the canvas he should stand in, as fractions of its height.
export function createStage(canvas, { strip }) {
  const priest = createPriest(canvas, { backdrop: false });
  priest.setGraphics("auto");
  canvas.style.cursor = "grab";
  canvas.addEventListener("pointerdown", () => { canvas.style.cursor = "grabbing"; });
  for (const type of ["pointerup", "pointercancel"]) canvas.addEventListener(type, () => { canvas.style.cursor = "grab"; });
  // he is drawn only while he is on screen
  new IntersectionObserver(entries => priest.active(entries.at(-1).isIntersecting)).observe(canvas);
  return {
    loaded: priest.loaded,
    show: (figure, garment, layers, instant = false) => priest.show({ figure, garment, layers, instant, strip: strip() })
  };
}
