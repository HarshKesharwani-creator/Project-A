import { p3_2_createDrones, p3_2_createDroneSwarm } from "./p3-2-drones.js";
import { p3_3_createPhoto, p3_3_preload } from "./p3-3-photo.js";
import { p3_4_createUnlock } from "./p3-4-unlock.js";

export function p3CreateController({ canvas, uiLayer, blastData, initialStep = "P3.2", onPhaseComplete, onEnterPhase4 }) {
  let width = 0;
  let height = 0;
  let currentStep = initialStep;
  let activeModule = null;
  let droneSwarm = null;
  let photoOverlay = null;
  let preloadHandle = null;

  function p3MountStep(step) {
    if (activeModule && typeof activeModule.destroy === "function") {
      activeModule.destroy();
    }
    activeModule = null;
    currentStep = step;

    if (step === "P3.2") {
      if (photoOverlay && typeof photoOverlay.destroy === "function") {
        photoOverlay.destroy();
      }
      droneSwarm = null;
      photoOverlay = null;
      preloadHandle = p3_3_preload(width || window.innerWidth, height || window.innerHeight);
      activeModule = p3_2_createDrones({
        canvas,
        gatherPoint: blastData ? blastData.blastOrigin : null,
        blastPoints: blastData ? blastData.blastPoints : null,
        isPreloadReady: () => !preloadHandle || preloadHandle.isReady(),
        onComplete: (swarm) => {
          droneSwarm = swarm;
          p3TransitionTo("P3.3");
        }
      });
      if (activeModule && typeof activeModule.getSwarm === "function") {
        droneSwarm = activeModule.getSwarm();
      }
    } else if (step === "P3.3") {
      if (!droneSwarm) {
        const w = width || window.innerWidth;
        const h = height || window.innerHeight;
        const count = Math.min(680, Math.max(540, Math.floor((w * h) / 900)));
        droneSwarm = p3_2_createDroneSwarm({
          count,
          originX: w * 0.5,
          originY: h * 0.45,
          initialRadius: Math.min(w, h) * 0.34,
          width: w,
          height: h
        });
      }
      activeModule = p3_3_createPhoto({
        droneSwarm,
        onComplete: (overlay) => {
          photoOverlay = overlay || null;
          p3TransitionTo("P3.4");
        }
      });
    } else if (step === "P3.4") {
      activeModule = p3_4_createUnlock({
        uiLayer,
        droneSwarm,
        photoOverlay,
        onPhaseComplete: () => {
          if (typeof onPhaseComplete === "function") {
            onPhaseComplete();
          }
        },
        onEnterPhase4: () => {
          if (typeof onEnterPhase4 === "function") {
            onEnterPhase4();
          }
        }
      });
    }

    if (activeModule && typeof activeModule.resize === "function" && width > 0 && height > 0) {
      activeModule.resize(width, height);
    }
  }

  function p3TransitionTo(nextStep) {
    p3MountStep(nextStep);
  }

  p3MountStep(initialStep === "P3.3" ? "P3.3" : "P3.2");

  return {
    getStep() {
      return currentStep;
    },

    transitionTo: p3TransitionTo,

    detachPhotoOverlay() {
      const overlay = photoOverlay;
      if (overlay) {
        photoOverlay = null;
        if (currentStep === "P3.4" && activeModule && typeof activeModule.detachOverlay === "function") {
          activeModule.detachOverlay();
        }
      }
      return overlay;
    },

    resize(nextWidth, nextHeight) {
      width = nextWidth;
      height = nextHeight;
      if (currentStep === "P3.2" && width > 0 && height > 0) {
        preloadHandle = p3_3_preload(width, height);
      }
      if (activeModule && typeof activeModule.resize === "function") {
        activeModule.resize(width, height);
      }
    },

    update(deltaTime, elapsed) {
      if (activeModule && typeof activeModule.update === "function") {
        activeModule.update(deltaTime, elapsed);
      }
    },

    render(ctx, elapsed) {
      if (activeModule && typeof activeModule.render === "function") {
        activeModule.render(ctx, elapsed);
      }
    },

    destroy() {
      if (preloadHandle && typeof preloadHandle.dispose === "function") {
        preloadHandle.dispose();
      }
      preloadHandle = null;
      if (activeModule && typeof activeModule.destroy === "function") {
        activeModule.destroy();
      }
      if (photoOverlay && typeof photoOverlay.destroy === "function") {
        photoOverlay.destroy();
      }
      activeModule = null;
      droneSwarm = null;
      photoOverlay = null;
    }
  };
}
