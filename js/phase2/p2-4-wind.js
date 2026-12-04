const P2_4_BLAST_START = 5.8;
const P2_4_BLAST_END = 6.65;
const P2_4_PETAL_COLORS = ["#ffb7c5", "#ffd1dc", "#ff9eb5", "#ff6b8b"];

export function p2_4_createWind({ uiLayer, treeModule, letterModule, onComplete }) {
  let width = window.innerWidth;
  let height = window.innerHeight;
  let triggerButton = null;
  let fadeTimer = 0;

  let isVortexRunning = false;
  let hasStartedTreePull = false;
  let hasStartedScrollPull = false;
  let hasTriggeredBlast = false;
  let hasCompleted = false;

  let vortexElapsed = 0;
  let vortexX = width * 0.52;
  let vortexY = height * 0.52;

  let funnelRings = [];
  let orbitingPetals = [];
  let blastSparks = [];

  function p2_4_mountTriggerButton() {
    const existing = document.getElementById("p2-4-trigger-btn");
    if (existing) {
      existing.remove();
    }

    const btn = document.createElement("button");
    btn.id = "p2-4-trigger-btn";
    btn.type = "button";

    const accent = document.createElement("span");
    accent.className = "p2-4-breeze";
    accent.setAttribute("aria-hidden", "true");

    const label = document.createElement("span");
    label.textContent = "See what\u2019s beyond the trees.";

    btn.appendChild(accent);
    btn.appendChild(label);
    uiLayer.appendChild(btn);

    triggerButton = btn;
    triggerButton.addEventListener("pointerdown", p2_4_startVortex);
    triggerButton.addEventListener("click", p2_4_startVortex);

    window.requestAnimationFrame(() => {
      if (triggerButton) {
        triggerButton.classList.add("p2-4-visible");
      }
    });
  }

  function p2_4_initVortex() {
    vortexX = width * 0.52;
    vortexY = height * 0.52;

    funnelRings = [];
    const ringCount = 16;
    for (let i = 0; i < ringCount; i += 1) {
      const level = i / (ringCount - 1);
      funnelRings.push({
        level,
        angle: i * 0.75,
        speed: 2.2 + (1 - level) * 2.8,
        tilt: (Math.random() - 0.5) * 0.22,
        isPink: i % 2 === 0
      });
    }

    orbitingPetals = [];
    const petalCount = 72;
    for (let i = 0; i < petalCount; i += 1) {
      orbitingPetals.push({
        angle: Math.random() * Math.PI * 2,
        radiusFactor: 0.15 + Math.random() * 0.85,
        heightFactor: -0.9 + Math.random() * 1.8,
        angularSpeed: 1.8 + Math.random() * 3.2,
        spawnAt: (i / petalCount) * 4.2,
        rx: 2.2 + Math.random() * 2.2,
        ry: 1.2 + Math.random() * 1.2,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 6,
        color: P2_4_PETAL_COLORS[i % P2_4_PETAL_COLORS.length],
        x: vortexX,
        y: vortexY
      });
    }
  }

  function p2_4_triggerBlast() {
    hasTriggeredBlast = true;
    blastSparks = [];

    for (const pt of orbitingPetals) {
      const dx = pt.x - vortexX;
      const dy = pt.y - vortexY;
      const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.35;
      const speed = 150 + Math.random() * 280;
      blastSparks.push({
        x: pt.x,
        y: pt.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 1.45 + Math.random() * 1.2,
        color: pt.color
      });
    }

    const extraCount = 120;
    for (let i = 0; i < extraCount; i += 1) {
      const angle = (i / extraCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const speed = 90 + Math.random() * 340;
      blastSparks.push({
        x: vortexX + (Math.random() - 0.5) * 18,
        y: vortexY + (Math.random() - 0.5) * 18,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 1.25 + Math.random() * 1.15,
        color: i % 3 === 0 ? "#ffd1dc" : "#f8f8ff"
      });
    }
  }

  function p2_4_startVortex(event) {
    if (event) {
      event.preventDefault();
    }
    if (isVortexRunning) {
      return;
    }
    isVortexRunning = true;
    vortexElapsed = 0;

    if (triggerButton) {
      const btnToRemove = triggerButton;
      triggerButton = null;
      btnToRemove.disabled = true;
      btnToRemove.removeEventListener("pointerdown", p2_4_startVortex);
      btnToRemove.removeEventListener("click", p2_4_startVortex);
      btnToRemove.classList.remove("p2-4-visible");
      btnToRemove.classList.add("p2-4-hidden");
      fadeTimer = window.setTimeout(() => {
        if (btnToRemove.parentNode) {
          btnToRemove.parentNode.removeChild(btnToRemove);
        }
      }, 650);
    }

    p2_4_initVortex();
  }

  function p2_4_cleanup() {
    window.clearTimeout(fadeTimer);
    if (triggerButton) {
      triggerButton.removeEventListener("pointerdown", p2_4_startVortex);
      triggerButton.removeEventListener("click", p2_4_startVortex);
      if (triggerButton.parentNode) {
        triggerButton.parentNode.removeChild(triggerButton);
      }
      triggerButton = null;
    }
    funnelRings = [];
    orbitingPetals = [];
    blastSparks = [];
  }

  p2_4_mountTriggerButton();

  return {
    resize(nextWidth, nextHeight) {
      width = Math.max(1, nextWidth);
      height = Math.max(1, nextHeight);
      vortexX = width * 0.52;
      vortexY = height * 0.52;
    },

    update(deltaTime) {
      if (!isVortexRunning || hasCompleted) {
        return;
      }

      vortexElapsed += deltaTime;

      if (treeModule && typeof treeModule.setVortexTarget === "function") {
        treeModule.setVortexTarget(vortexX, vortexY);
      }

      if (!hasStartedTreePull && vortexElapsed >= 0.35) {
        hasStartedTreePull = true;
        if (treeModule && typeof treeModule.triggerWindGust === "function") {
          treeModule.triggerWindGust({ x: vortexX, y: vortexY });
        }
      }

      if (!hasStartedScrollPull && vortexElapsed >= 2.1) {
        hasStartedScrollPull = true;
        if (letterModule && typeof letterModule.sweepAway === "function") {
          letterModule.sweepAway();
        }
      }

      if (!hasTriggeredBlast) {
        const peakRamp = Math.min(1, vortexElapsed / P2_4_BLAST_START);
        const speedBoost = 1 + Math.pow(peakRamp, 1.8) * 3.2;
        const growProgress = Math.min(1, vortexElapsed / 4.8);
        const growEase = growProgress * growProgress * (3 - 2 * growProgress);
        const maxRadius = Math.min(width, height) * 0.42;
        const funnelHeight = height * 0.62 * (0.2 + 0.8 * growEase);

        for (const ring of funnelRings) {
          ring.angle += ring.speed * speedBoost * deltaTime;
        }
        for (const pt of orbitingPetals) {
          if (vortexElapsed < pt.spawnAt) {
            continue;
          }
          pt.angle += pt.angularSpeed * speedBoost * deltaTime;
          pt.rot += pt.vr * deltaTime;
          const orbitRadius = maxRadius * pt.radiusFactor * (0.18 + 0.82 * growEase);
          pt.x = vortexX + Math.cos(pt.angle) * orbitRadius;
          pt.y = vortexY + pt.heightFactor * (funnelHeight * 0.45) + Math.sin(pt.angle) * orbitRadius * 0.28;
        }

        if (vortexElapsed >= P2_4_BLAST_START) {
          p2_4_triggerBlast();
        }
      } else {
        for (const sp of blastSparks) {
          sp.x += sp.vx * deltaTime;
          sp.y += sp.vy * deltaTime;
          sp.vx *= 0.94;
          sp.vy *= 0.94;
        }
      }

      if (vortexElapsed >= P2_4_BLAST_END) {
        hasCompleted = true;
        const blastPoints = blastSparks.map((sp) => ({
          x: sp.x,
          y: sp.y,
          vx: sp.vx,
          vy: sp.vy,
          color: sp.color
        }));
        const blastOrigin = { x: vortexX, y: vortexY };
        p2_4_cleanup();
        if (typeof onComplete === "function") {
          onComplete({ blastOrigin, blastPoints });
        }
      }
    },

    render(ctx) {
      if (!isVortexRunning || hasCompleted) {
        return;
      }

      if (!hasTriggeredBlast) {
        const growProgress = Math.min(1, vortexElapsed / 4.8);
        const growEase = growProgress * growProgress * (3 - 2 * growProgress);
        const maxRadius = Math.min(width, height) * 0.42;
        const funnelHeight = height * 0.62 * (0.2 + 0.8 * growEase);
        const introAlpha = Math.min(1, vortexElapsed / 1.0);

        ctx.save();
        for (const ring of funnelRings) {
          const ringY = vortexY + (0.5 - ring.level) * funnelHeight;
          const coneShape = 0.22 + 0.78 * ring.level;
          const rx = maxRadius * coneShape * (0.12 + 0.88 * growEase);
          const ry = rx * 0.28;
          if (rx < 2) {
            continue;
          }

          ctx.save();
          ctx.translate(vortexX, ringY);
          ctx.rotate(ring.tilt);
          ctx.globalAlpha = (0.14 + 0.26 * growEase) * introAlpha;
          ctx.strokeStyle = ring.isPink ? "rgba(255, 183, 197, 0.72)" : "rgba(255, 255, 255, 0.55)";
          ctx.shadowColor = ring.isPink ? "rgba(255, 183, 197, 0.7)" : "rgba(255, 255, 255, 0.5)";
          ctx.shadowBlur = 10;
          ctx.lineWidth = 1.1 + growEase * 0.9;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, ring.angle, ring.angle + Math.PI * 1.35);
          ctx.stroke();
          ctx.restore();
        }

        for (const pt of orbitingPetals) {
          if (vortexElapsed < pt.spawnAt) {
            continue;
          }
          const age = Math.min(1, (vortexElapsed - pt.spawnAt) / 0.6);
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.rotate(pt.rot);
          ctx.globalAlpha = age * 0.85;
          ctx.fillStyle = pt.color;
          ctx.shadowColor = pt.color;
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.ellipse(0, 0, pt.rx, pt.ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
        return;
      }

      const blastProgress = Math.min(
        1,
        (vortexElapsed - P2_4_BLAST_START) / (P2_4_BLAST_END - P2_4_BLAST_START)
      );

      ctx.save();
      const flashAlpha = Math.max(0, 1 - blastProgress) * 0.62;
      const flashR = 28 + blastProgress * 240;
      const flashGrad = ctx.createRadialGradient(vortexX, vortexY, 2, vortexX, vortexY, flashR);
      flashGrad.addColorStop(0, `rgba(255, 244, 248, ${flashAlpha.toFixed(3)})`);
      flashGrad.addColorStop(0.5, `rgba(255, 195, 215, ${(flashAlpha * 0.45).toFixed(3)})`);
      flashGrad.addColorStop(1, "rgba(255, 183, 197, 0)");
      ctx.fillStyle = flashGrad;
      ctx.beginPath();
      ctx.arc(vortexX, vortexY, flashR, 0, Math.PI * 2);
      ctx.fill();

      for (const sp of blastSparks) {
        ctx.save();
        ctx.globalAlpha = 0.88;
        ctx.fillStyle = sp.color;
        ctx.shadowColor = sp.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    },

    destroy() {
      p2_4_cleanup();
    }
  };
}
