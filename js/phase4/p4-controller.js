import { p4_1_createGhost } from "./p4-1-ghost.js";
import { p4_2_createEpilogue } from "./p4-2-epilogue.js";

export function p4CreateController({ canvas, uiLayer, handoffData = null }) {
  const ghost = p4_1_createGhost({
    canvas,
    existingOverlay: handoffData && handoffData.photoOverlay ? handoffData.photoOverlay : null
  });

  const epilogue = p4_2_createEpilogue({
    uiLayer,
    onScroll: (scrollY) => {
      ghost.setScrollOffset(scrollY);
    }
  });

  return {
    resize(nextWidth, nextHeight) {
      ghost.resize(nextWidth, nextHeight);
      epilogue.resize();
    },

    update(deltaTime) {
      ghost.update(deltaTime);
    },

    render(ctx, elapsed) {
      ghost.render(ctx, elapsed);
    },

    destroy() {
      epilogue.destroy();
      ghost.destroy();
    }
  };
}
