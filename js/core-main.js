import { Starfield } from "./core-starfield.js";
import { P0_CONTENT } from "./phase0/p0-content.js";
import { p0CreateController } from "./phase0/p0-controller.js";
import { p1CreateController } from "./phase1/p1-controller.js";
import { p2CreateController } from "./phase2/p2-controller.js";
import { p3CreateController } from "./phase3/p3-controller.js";
import { p4CreateController } from "./phase4/p4-controller.js";

const coreCanvas = document.getElementById("core-canvas");
const coreCtx = coreCanvas.getContext("2d");
const coreUiLayer = document.getElementById("core-ui-layer");
const coreNav = document.getElementById("core-nav");

const coreStarfield = new Starfield();
let coreWidth = 0;
let coreHeight = 0;
let coreActivePhase = 1;
let coreMaxUnlockedPhase = 1;
let corePhaseController = null;
let coreLastTime = 0;
let coreStartTime = 0;
let coreRafId = 0;
let coreStarfieldAlpha = 1;
let coreTargetStarfieldAlpha = 1;

function coreUpdateNav(activePhase, maxUnlocked) {
  if (!coreNav) {
    return;
  }
  coreNav.classList.toggle("p0-nav-hidden", activePhase === 0);
  const dots = coreNav.querySelectorAll(".core-dot");
  for (const dot of dots) {
    const dotPhase = Number(dot.dataset.phase);
    const isActive = dotPhase === activePhase;
    const isUnlocked = dotPhase <= maxUnlocked;
    dot.classList.toggle("core-dot-active", isActive);
    dot.classList.toggle("core-dot-unlocked", isUnlocked);
    dot.disabled = !isUnlocked;
  }
}

export function coreUnlockPhase(phaseNumber) {
  if (phaseNumber > coreMaxUnlockedPhase) {
    coreMaxUnlockedPhase = phaseNumber;
  }
  coreUpdateNav(coreActivePhase, coreMaxUnlockedPhase);
}

export function coreSetPhase(phaseNumber, handoffData = null) {
  let resolvedHandoff = handoffData;
  if (
    phaseNumber === 4 &&
    !resolvedHandoff &&
    coreActivePhase === 3 &&
    corePhaseController &&
    typeof corePhaseController.detachPhotoOverlay === "function"
  ) {
    const overlay = corePhaseController.detachPhotoOverlay();
    if (overlay) {
      resolvedHandoff = { photoOverlay: overlay };
    }
  }

  if (phaseNumber > coreMaxUnlockedPhase) {
    coreMaxUnlockedPhase = phaseNumber;
  }
  coreActivePhase = phaseNumber;
  coreUpdateNav(coreActivePhase, coreMaxUnlockedPhase);

  if (corePhaseController && typeof corePhaseController.destroy === "function") {
    corePhaseController.destroy();
  }
  corePhaseController = null;
  coreCanvas.style.cursor = "default";

  if (phaseNumber === 0) {
    coreStarfieldAlpha = 0;
    coreTargetStarfieldAlpha = 0;
    corePhaseController = p0CreateController({
      uiLayer: coreUiLayer,
      onRevealSky: () => {
        coreTargetStarfieldAlpha = 1;
      },
      onComplete: () => {
        coreSetPhase(1);
      }
    });
  } else if (phaseNumber === 1) {
    document.title = P0_CONTENT.giftTitle;
    coreTargetStarfieldAlpha = 1;
    if (coreStarfieldAlpha <= 0) coreStarfieldAlpha = 1;
    corePhaseController = p1CreateController({
      canvas: coreCanvas,
      uiLayer: coreUiLayer,
      onPhaseComplete: () => {
        coreUnlockPhase(2);
        coreSetPhase(2);
      }
    });
  } else if (phaseNumber === 2) {
    corePhaseController = p2CreateController({
      canvas: coreCanvas,
      uiLayer: coreUiLayer,
      onPhaseComplete: (phase2Data) => {
        coreUnlockPhase(3);
        coreSetPhase(3, phase2Data || null);
      }
    });
  } else if (phaseNumber === 3) {
    corePhaseController = p3CreateController({
      canvas: coreCanvas,
      uiLayer: coreUiLayer,
      blastData: resolvedHandoff || null,
      initialStep: resolvedHandoff && resolvedHandoff.initialStep ? resolvedHandoff.initialStep : "P3.2",
      onPhaseComplete: () => {
        coreUnlockPhase(4);
      },
      onEnterPhase4: () => {
        coreSetPhase(4);
      }
    });
  } else if (phaseNumber === 4) {
    corePhaseController = p4CreateController({
      canvas: coreCanvas,
      uiLayer: coreUiLayer,
      handoffData: resolvedHandoff || null
    });
  }

  if (corePhaseController && typeof corePhaseController.resize === "function" && coreWidth > 0 && coreHeight > 0) {
    corePhaseController.resize(coreWidth, coreHeight);
  }
}

function coreBindNavEvents() {
  if (!coreNav) {
    return;
  }
  coreNav.addEventListener("click", (event) => {
    if (coreActivePhase === 0 || event.target.closest("#p0-decoy-layer, #p0-3-reveal-layer")) {
      return;
    }
    const target = event.target.closest(".core-dot");
    if (!target || target.disabled) {
      return;
    }
    const requestedPhase = Number(target.dataset.phase);
    if (!Number.isFinite(requestedPhase) || requestedPhase > coreMaxUnlockedPhase) {
      return;
    }
    if (requestedPhase === coreActivePhase && requestedPhase !== 3 && requestedPhase !== 4) {
      return;
    }
    coreSetPhase(requestedPhase);
  });
}

function coreResizeCanvas() {
  const viewportWidth = window.visualViewport ? window.visualViewport.width : window.innerWidth;
  const viewportHeight = window.visualViewport ? window.visualViewport.height : window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);

  coreWidth = Math.max(1, Math.floor(viewportWidth));
  coreHeight = Math.max(1, Math.floor(viewportHeight));

  coreCanvas.width = Math.floor(coreWidth * dpr);
  coreCanvas.height = Math.floor(coreHeight * dpr);
  coreCanvas.style.width = `${coreWidth}px`;
  coreCanvas.style.height = `${coreHeight}px`;

  coreCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  coreStarfield.resize(coreWidth, coreHeight);
  if (corePhaseController && typeof corePhaseController.resize === "function") {
    corePhaseController.resize(coreWidth, coreHeight);
  }
}

function coreLoop(timestamp) {
  if (!coreStartTime) {
    coreStartTime = timestamp;
    coreLastTime = timestamp;
  }

  const deltaTime = Math.min(0.05, Math.max(0, (timestamp - coreLastTime) / 1000));
  const elapsed = (timestamp - coreStartTime) / 1000;
  coreLastTime = timestamp;

  coreCtx.globalAlpha = 1;
  coreCtx.clearRect(0, 0, coreWidth, coreHeight);

  if (coreStarfieldAlpha !== coreTargetStarfieldAlpha) {
    const fadeStep = deltaTime * 0.72;
    if (coreStarfieldAlpha < coreTargetStarfieldAlpha) {
      coreStarfieldAlpha = Math.min(coreTargetStarfieldAlpha, coreStarfieldAlpha + fadeStep);
    } else {
      coreStarfieldAlpha = Math.max(coreTargetStarfieldAlpha, coreStarfieldAlpha - fadeStep);
    }
  }

  coreStarfield.update(deltaTime, elapsed);
  if (coreStarfieldAlpha > 0.005) {
    coreCtx.save();
    coreCtx.globalAlpha = coreStarfieldAlpha;
    coreStarfield.render(coreCtx);
    coreCtx.restore();
  }

  if (corePhaseController) {
    corePhaseController.update(deltaTime, elapsed);
    corePhaseController.render(coreCtx, elapsed);
  }

  coreRafId = window.requestAnimationFrame(coreLoop);
}

function coreBoot() {
  coreBindNavEvents();
  const params = new URLSearchParams(window.location.search);
  const requestedPhase = Number(params.get("phase"));
  const requestedStep = params.get("step");

  if (requestedPhase === 4) {
    document.title = P0_CONTENT.giftTitle;
    coreSetPhase(4);
  } else if (requestedPhase === 3) {
    document.title = P0_CONTENT.giftTitle;
    coreSetPhase(3, { initialStep: requestedStep === "photo" || requestedStep === "P3.3" ? "P3.3" : "P3.2" });
  } else if (requestedPhase === 2) {
    document.title = P0_CONTENT.giftTitle;
    coreSetPhase(2);
  } else if (requestedPhase === 1) {
    document.title = P0_CONTENT.giftTitle;
    coreSetPhase(1);
  } else {
    coreSetPhase(0);
  }
  coreResizeCanvas();

  window.addEventListener("resize", coreResizeCanvas);
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", coreResizeCanvas);
  }

  coreRafId = window.requestAnimationFrame(coreLoop);
}

coreBoot();
