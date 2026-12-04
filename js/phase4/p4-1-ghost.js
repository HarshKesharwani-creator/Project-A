import { p3_3_createPhoto, p3_3_preload } from "../phase3/p3-3-photo.js";

function p4_1_clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

function p4_1_easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function p4_1_createGhost({ existingOverlay = null }) {
  let width = Math.max(1, Math.round(window.innerWidth || 1024));
  let height = Math.max(1, Math.round(window.innerHeight || 768));
  let dpr = Math.min(window.devicePixelRatio || 1, 3);
  let isDestroyed = false;

  const targetGhostAlpha = 0.21;
  const startGhostAlpha = existingOverlay ? 1.0 : 0.0;
  let ghostAlpha = startGhostAlpha;
  let transitionElapsed = 0;
  const transitionDuration = 1.8;
  let targetScrollY = 0;
  let scrollY = 0;

  let activeOverlay = existingOverlay || null;
  let directPhotoCtrl = null;
  let preloadHandle = null;

  const initialShift = activeOverlay && typeof activeOverlay.getLayoutShift === "function"
    ? activeOverlay.getLayoutShift()
    : { shiftXRatio: 0, shiftYRatio: 0, shiftScale: 1 };
  let hasCapturedShift = Boolean(activeOverlay);

  const ghostBufferCanvas = document.createElement("canvas");
  const ghostCtx = ghostBufferCanvas.getContext("2d");

  const petals = [];

  function p4_1_spawnPetal(randomY) {
    const colHalf = Math.min(width * 0.86, 580) * 0.5;
    const leftLimit = Math.max(24, width * 0.5 - colHalf + 10);
    const rightStart = Math.min(width - 24, width * 0.5 + colHalf - 10);
    const onLeft = Math.random() < 0.5;
    const x = onLeft
      ? Math.random() * leftLimit
      : rightStart + Math.random() * Math.max(18, width - rightStart);

    return {
      x,
      y: randomY ? Math.random() * height : -14 - Math.random() * 40,
      onLeft,
      size: 2.4 + Math.random() * 2.8,
      vx: (Math.random() - 0.5) * 4.5,
      vy: 9 + Math.random() * 11,
      swayAmp: 6 + Math.random() * 10,
      swaySpeed: 0.55 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.9,
      alpha: 0.14 + Math.random() * 0.16,
      isGold: Math.random() < 0.28
    };
  }

  function p4_1_syncBuffer() {
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    ghostBufferCanvas.width = Math.max(1, Math.round(width * dpr));
    ghostBufferCanvas.height = Math.max(1, Math.round(height * dpr));
    ghostCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function p4_1_syncPetals() {
    const targetCount = width < 640 ? 10 : 16;
    while (petals.length < targetCount) {
      petals.push(p4_1_spawnPetal(true));
    }
    if (petals.length > targetCount) {
      petals.length = targetCount;
    }
  }

  function p4_1_initDirectPortrait() {
    preloadHandle = p3_3_preload(width, height);
    preloadHandle.getPromise().then((entry) => {
      if (isDestroyed || !entry || entry.disposed) return;
      directPhotoCtrl = p3_3_createPhoto({
        droneSwarm: { drones: [] },
        onComplete: (overlay) => {
          if (isDestroyed) {
            if (overlay && typeof overlay.destroy === "function") overlay.destroy();
            return;
          }
          activeOverlay = overlay;
          if (activeOverlay && typeof activeOverlay.resizeDetails === "function") {
            activeOverlay.resizeDetails(width, height);
          }
        }
      });
      for (let i = 0; i < 125 && !activeOverlay && !isDestroyed; i += 1) {
        directPhotoCtrl.update(0.05);
      }
    });
  }

  p4_1_syncBuffer();
  p4_1_syncPetals();
  if (!activeOverlay) {
    p4_1_initDirectPortrait();
  }

  return {
    setScrollOffset(nextScrollY) {
      targetScrollY = Math.max(0, nextScrollY);
    },

    resize(nextWidth, nextHeight) {
      width = Math.max(1, Math.round(nextWidth));
      height = Math.max(1, Math.round(nextHeight));
      p4_1_syncBuffer();
      p4_1_syncPetals();
      if (activeOverlay && typeof activeOverlay.resizeDetails === "function") {
        activeOverlay.resizeDetails(width, height);
      } else if (directPhotoCtrl && typeof directPhotoCtrl.resize === "function") {
        directPhotoCtrl.resize(width, height);
      }
    },

    update(deltaTime) {
      const dt = Math.min(0.05, Math.max(0, deltaTime));
      transitionElapsed = Math.min(transitionDuration, transitionElapsed + dt);
      const t = p4_1_clamp(transitionElapsed / transitionDuration, 0, 1);
      const easedT = p4_1_easeInOutCubic(t);

      ghostAlpha = startGhostAlpha + (targetGhostAlpha - startGhostAlpha) * easedT;

      if (hasCapturedShift && activeOverlay && typeof activeOverlay.setLayoutShift === "function") {
        const curX = initialShift.shiftXRatio * (1 - easedT);
        const curY = initialShift.shiftYRatio * (1 - easedT);
        const curScale = initialShift.shiftScale + (1 - initialShift.shiftScale) * easedT;
        activeOverlay.setLayoutShift(curX, curY, curScale, true);
      }

      const scrollEase = 1 - Math.pow(1 - 0.14, dt * 60);
      scrollY += (targetScrollY - scrollY) * scrollEase;

      if (activeOverlay && typeof activeOverlay.updateDetails === "function") {
        activeOverlay.updateDetails(dt);
      }

      for (let i = 0; i < petals.length; i += 1) {
        const p = petals[i];
        p.phase += p.swaySpeed * dt;
        p.angle += p.spin * dt;
        p.x += (p.vx + Math.sin(p.phase) * p.swayAmp * 0.35) * dt;
        p.y += p.vy * dt;

        if (p.y > height + 18) {
          petals[i] = p4_1_spawnPetal(false);
        }
      }
    },

    render(ctx, elapsed) {
      ctx.save();
      ctx.globalCompositeOperation = "source-over";

      if (activeOverlay && typeof activeOverlay.renderFull === "function" && ghostAlpha > 0.005) {
        ghostCtx.clearRect(0, 0, width, height);
        activeOverlay.renderFull(ghostCtx, elapsed);

        const breatheScale = 1 + Math.sin(elapsed * 0.72) * 0.008;
        const breatheY = Math.sin(elapsed * 0.58) * 2.4;
        const breatheAlpha = p4_1_clamp(ghostAlpha * (0.94 + 0.06 * Math.sin(elapsed * 0.85)), 0, 1);
        const parallaxY = Math.max(-Math.max(54, height * 0.14), -scrollY * 0.14);

        ctx.save();
        ctx.globalAlpha = breatheAlpha;
        ctx.translate(width * 0.5, height * 0.45 + breatheY + parallaxY);
        ctx.scale(breatheScale, breatheScale);
        ctx.drawImage(ghostBufferCanvas, -width * 0.5, -height * 0.45, width, height);
        ctx.restore();
      }

      for (let i = 0; i < petals.length; i += 1) {
        const p = petals[i];
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.isGold ? "#f6d399" : "#ff9eb5";
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
    },

    destroy() {
      isDestroyed = true;
      if (preloadHandle && typeof preloadHandle.dispose === "function") {
        preloadHandle.dispose();
      }
      preloadHandle = null;
      if (activeOverlay && typeof activeOverlay.destroy === "function") {
        activeOverlay.destroy();
      }
      activeOverlay = null;
      if (directPhotoCtrl && typeof directPhotoCtrl.destroy === "function") {
        directPhotoCtrl.destroy();
      }
      directPhotoCtrl = null;
      petals.length = 0;
    }
  };
}
