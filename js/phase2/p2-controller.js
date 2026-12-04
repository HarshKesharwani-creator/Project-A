import { p2_1_createTree } from "./p2-1-tree.js";
import { p2_2_createScroll } from "./p2-2-scroll.js";
import { p2_3_createLetter } from "./p2-3-letter.js";
import { p2_4_createWind } from "./p2-4-wind.js";

export function p2CreateController({ uiLayer, onPhaseComplete }) {
  let width = 0;
  let height = 0;
  let currentStep = "P2.1";
  let treeModule = null;
  let letterModule = null;
  let activeModule = null;

  function p2MountStep(step) {
    if (activeModule && typeof activeModule.destroy === "function") {
      activeModule.destroy();
    }
    activeModule = null;
    currentStep = step;

    if (step === "P2.1") {
      if (letterModule && typeof letterModule.destroy === "function") {
        letterModule.destroy();
      }
      letterModule = null;
      if (treeModule && typeof treeModule.destroy === "function") {
        treeModule.destroy();
      }
      treeModule = p2_1_createTree({
        onTreeReady: () => p2TransitionTo("P2.2")
      });
    } else if (step === "P2.2") {
      activeModule = p2_2_createScroll({
        uiLayer,
        onUntie: () => p2TransitionTo("P2.3")
      });
    } else if (step === "P2.3") {
      if (letterModule && typeof letterModule.destroy === "function") {
        letterModule.destroy();
      }
      letterModule = p2_3_createLetter({
        uiLayer,
        onLetterReady: () => p2TransitionTo("P2.4")
      });
    } else if (step === "P2.4") {
      activeModule = p2_4_createWind({
        uiLayer,
        treeModule,
        letterModule,
        onComplete: (handoffData) => {
          if (typeof onPhaseComplete === "function") {
            onPhaseComplete(handoffData);
          }
        }
      });
    }

    if (treeModule && typeof treeModule.resize === "function" && width > 0 && height > 0) {
      treeModule.resize(width, height);
    }
    if (letterModule && typeof letterModule.resize === "function" && width > 0 && height > 0) {
      letterModule.resize(width, height);
    }
    if (activeModule && typeof activeModule.resize === "function" && width > 0 && height > 0) {
      activeModule.resize(width, height);
    }
  }

  function p2TransitionTo(nextStep) {
    p2MountStep(nextStep);
  }

  p2MountStep("P2.1");

  return {
    getStep() {
      return currentStep;
    },

    transitionTo: p2TransitionTo,

    resize(nextWidth, nextHeight) {
      width = nextWidth;
      height = nextHeight;
      if (treeModule && typeof treeModule.resize === "function") {
        treeModule.resize(width, height);
      }
      if (letterModule && typeof letterModule.resize === "function") {
        letterModule.resize(width, height);
      }
      if (activeModule && typeof activeModule.resize === "function") {
        activeModule.resize(width, height);
      }
    },

    update(deltaTime, elapsed) {
      if (treeModule && typeof treeModule.update === "function") {
        treeModule.update(deltaTime, elapsed);
      }
      if (letterModule && typeof letterModule.update === "function") {
        letterModule.update(deltaTime, elapsed);
      }
      if (activeModule && typeof activeModule.update === "function") {
        activeModule.update(deltaTime, elapsed);
      }
    },

    render(ctx, elapsed) {
      if (treeModule && typeof treeModule.render === "function") {
        treeModule.render(ctx, elapsed);
      }
      if (letterModule && typeof letterModule.render === "function") {
        letterModule.render(ctx, elapsed);
      }
      if (activeModule && typeof activeModule.render === "function") {
        activeModule.render(ctx, elapsed);
      }
    },

    destroy() {
      if (activeModule && typeof activeModule.destroy === "function") {
        activeModule.destroy();
      }
      activeModule = null;
      if (letterModule && typeof letterModule.destroy === "function") {
        letterModule.destroy();
      }
      letterModule = null;
      if (treeModule && typeof treeModule.destroy === "function") {
        treeModule.destroy();
      }
      treeModule = null;
    }
  };
}
