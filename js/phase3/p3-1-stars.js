const P3_1_DEFAULT_SLOTS = [
  { nx: 0.16, ny: 0.34 },
  { nx: 0.28, ny: 0.24 },
  { nx: 0.45, ny: 0.29 },
  { nx: 0.66, ny: 0.22 },
  { nx: 0.83, ny: 0.33 },
  { nx: 0.72, ny: 0.52 },
  { nx: 0.52, ny: 0.63 },
  { nx: 0.31, ny: 0.58 },
  { nx: 0.18, ny: 0.71 }
];

export function p3_1_createStars({ canvas, uiLayer, scatteredStars, onComplete }) {
  let width = window.innerWidth;
  let height = window.innerHeight;
  let gatherX = width * 0.5;
  let gatherY = height * 0.44;
  let hitRadius = 40;

  let stars = [];
  let sparks = [];
  let arrivedCount = 0;
  let orbRadius = 0;
  let targetOrbRadius = 0;
  let isCompleting = false;
  let completeTimer = 0;
  let hasCompleted = false;
  let promptElement = null;

  function p3_1_initStars() {
    const source = Array.isArray(scatteredStars) && scatteredStars.length >= 8
      ? scatteredStars
      : P3_1_DEFAULT_SLOTS.map((slot, idx) => ({
          nx: slot.nx,
          ny: slot.ny,
          x: slot.nx * width,
          y: slot.ny * height,
          radius: 9.5 + (idx % 3) * 1.5,
          phase: idx * 0.7,
          twinkleSpeed: 2.0 + (idx % 3) * 0.35
        }));

    stars = source.map((st, idx) => {
      const nx = Number.isFinite(st.nx) ? st.nx : st.x / Math.max(1, width);
      const ny = Number.isFinite(st.ny) ? st.ny : st.y / Math.max(1, height);
      return {
        nx,
        ny,
        x: nx * width,
        y: ny * height,
        baseX: nx * width,
        baseY: ny * height,
        radius: st.radius || 10,
        phase: st.phase ?? idx * 0.7,
        twinkleSpeed: st.twinkleSpeed || 2.2,
        driftPhase: idx * 1.15,
        state: "idle",
        flyElapsed: 0,
        flyDuration: 0.72,
        startX: 0,
        startY: 0,
        ctrlX: 0,
        ctrlY: 0,
        arcSign: idx % 2 === 0 ? 1 : -1
      };
    });
  }

  function p3_1_createPrompt() {
    const existing = document.getElementById("p3-1-prompt");
    if (existing) {
      existing.remove();
    }
    const p = document.createElement("p");
    p.id = "p3-1-prompt";
    p.textContent = "Collect the stars.";
    uiLayer.appendChild(p);
    promptElement = p;

    window.requestAnimationFrame(() => {
      if (promptElement) {
        promptElement.classList.add("p3-1-prompt-visible");
      }
    });
  }

  function p3_1_fadeOutPrompt() {
    if (!promptElement) {
      return;
    }
    const target = promptElement;
    promptElement = null;
    target.classList.remove("p3-1-prompt-visible");
    target.classList.add("p3-1-prompt-hidden");
    window.setTimeout(() => {
      if (target.parentNode) {
        target.parentNode.removeChild(target);
      }
    }, 700);
  }

  function p3_1_updateLayout() {
    gatherX = width * 0.5;
    gatherY = height * 0.44;
    hitRadius = Math.max(38, Math.min(width, height) * 0.085);
    for (const st of stars) {
      st.baseX = st.nx * width;
      st.baseY = st.ny * height;
      if (st.state === "idle") {
        st.x = st.baseX;
        st.y = st.baseY;
      }
    }
  }

  function p3_1_emitSparks(x, y) {
    for (let i = 0; i < 14; i += 1) {
      const a = (i / 14) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      const spd = 24 + Math.random() * 52;
      sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0,
        maxLife: 0.36 + Math.random() * 0.22,
        radius: 1.0 + Math.random() * 1.3
      });
    }
  }

  function p3_1_findHitStar(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const rSq = hitRadius * hitRadius;
    let bestStar = null;
    let bestDistSq = rSq;

    for (const st of stars) {
      if (st.state !== "idle") {
        continue;
      }
      const dx = px - st.x;
      const dy = py - st.y;
      const dSq = dx * dx + dy * dy;
      if (dSq <= bestDistSq) {
        bestDistSq = dSq;
        bestStar = st;
      }
    }
    return bestStar;
  }

  function p3_1_collectStar(st) {
    st.state = "flying";
    st.flyElapsed = 0;
    st.startX = st.x;
    st.startY = st.y;
    const midX = (st.startX + gatherX) * 0.5;
    const midY = (st.startY + gatherY) * 0.5;
    const dx = gatherX - st.startX;
    const dy = gatherY - st.startY;
    const len = Math.max(1, Math.hypot(dx, dy));
    const offset = Math.min(72, len * 0.28) * st.arcSign;
    st.ctrlX = midX - (dy / len) * offset;
    st.ctrlY = midY + (dx / len) * offset;

    p3_1_emitSparks(st.x, st.y);
  }

  function p3_1_onPointerDown(event) {
    if (isCompleting || hasCompleted) {
      return;
    }
    const hit = p3_1_findHitStar(event.clientX, event.clientY);
    if (hit) {
      p3_1_collectStar(hit);
      canvas.style.cursor = "default";
    }
  }

  function p3_1_onPointerMove(event) {
    if (isCompleting || hasCompleted) {
      canvas.style.cursor = "default";
      return;
    }
    canvas.style.cursor = p3_1_findHitStar(event.clientX, event.clientY) ? "pointer" : "default";
  }

  function p3_1_bindEvents() {
    canvas.addEventListener("pointerdown", p3_1_onPointerDown);
    canvas.addEventListener("click", p3_1_onPointerDown);
    canvas.addEventListener("pointermove", p3_1_onPointerMove);
  }

  function p3_1_unbindEvents() {
    canvas.removeEventListener("pointerdown", p3_1_onPointerDown);
    canvas.removeEventListener("click", p3_1_onPointerDown);
    canvas.removeEventListener("pointermove", p3_1_onPointerMove);
    canvas.style.cursor = "default";
  }

  p3_1_initStars();
  p3_1_createPrompt();
  p3_1_bindEvents();

  return {
    resize(nextWidth, nextHeight) {
      width = Math.max(1, nextWidth);
      height = Math.max(1, nextHeight);
      p3_1_updateLayout();
    },

    update(deltaTime, elapsed) {
      if (hasCompleted) {
        return;
      }

      for (const st of stars) {
        if (st.state === "idle") {
          st.x = st.baseX + Math.sin(elapsed * 0.9 + st.driftPhase) * 3.5;
          st.y = st.baseY + Math.cos(elapsed * 0.8 + st.driftPhase) * 3.2;
        } else if (st.state === "flying") {
          st.flyElapsed += deltaTime;
          const rawT = Math.min(1, st.flyElapsed / st.flyDuration);
          const eased = rawT < 0.5
            ? 2 * rawT * rawT
            : 1 - Math.pow(-2 * rawT + 2, 2) / 2;
          const u = 1 - eased;
          st.x = u * u * st.startX + 2 * u * eased * st.ctrlX + eased * eased * gatherX;
          st.y = u * u * st.startY + 2 * u * eased * st.ctrlY + eased * eased * gatherY;

          if (rawT >= 1) {
            st.state = "arrived";
            arrivedCount += 1;
            targetOrbRadius = 12 + (arrivedCount / stars.length) * 26;
            p3_1_emitSparks(gatherX, gatherY);

            if (arrivedCount >= stars.length && !isCompleting) {
              isCompleting = true;
              completeTimer = 0;
              p3_1_unbindEvents();
              p3_1_fadeOutPrompt();
            }
          }
        }
      }

      orbRadius += (targetOrbRadius - orbRadius) * Math.min(1, deltaTime * 7);

      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const sp = sparks[i];
        sp.life += deltaTime;
        if (sp.life >= sp.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        sp.x += sp.vx * deltaTime;
        sp.y += sp.vy * deltaTime;
        sp.vx *= 0.94;
        sp.vy *= 0.94;
      }

      if (isCompleting) {
        completeTimer += deltaTime;
        if (completeTimer >= 0.42) {
          hasCompleted = true;
          if (typeof onComplete === "function") {
            onComplete({
              gatherPoint: { x: gatherX, y: gatherY },
              orbRadius: Math.max(32, orbRadius)
            });
          }
        }
      }
    },

    render(ctx, elapsed) {
      if (hasCompleted) {
        return;
      }

      ctx.save();

      if (orbRadius > 0.5) {
        const orbPulse = 0.5 + 0.5 * Math.sin(elapsed * 3.2);
        const swell = isCompleting ? 1 + (completeTimer / 0.42) * 0.25 : 1;
        const r = orbRadius * (1 + 0.08 * orbPulse) * swell;

        const orbGrad = ctx.createRadialGradient(gatherX, gatherY, 1, gatherX, gatherY, r * 2.2);
        orbGrad.addColorStop(0, "rgba(255, 250, 252, 0.98)");
        orbGrad.addColorStop(0.35, "rgba(255, 209, 220, 0.72)");
        orbGrad.addColorStop(0.7, "rgba(255, 183, 197, 0.22)");
        orbGrad.addColorStop(1, "rgba(255, 183, 197, 0)");
        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(gatherX, gatherY, r * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const st of stars) {
        if (st.state === "arrived") {
          continue;
        }
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * st.twinkleSpeed + st.phase);
        const shrink = st.state === "flying" ? Math.max(0.45, 1 - (st.flyElapsed / st.flyDuration) * 0.5) : 1;
        const armLen = st.radius * (0.9 + 0.18 * pulse) * shrink;
        const armWidth = armLen * 0.23;

        ctx.save();
        ctx.translate(st.x, st.y);

        const halo = ctx.createRadialGradient(0, 0, 1, 0, 0, armLen * 2.3);
        halo.addColorStop(0, "rgba(255, 245, 248, 0.85)");
        halo.addColorStop(0.42, "rgba(255, 195, 215, 0.36)");
        halo.addColorStop(1, "rgba(255, 183, 197, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, armLen * 2.3, 0, Math.PI * 2);
        ctx.fill();

        if (st.state === "idle") {
          const ringCycle = ((elapsed * 0.55) + st.phase * 0.15) % 1;
          const ringR = armLen * (0.9 + ringCycle * 1.4);
          ctx.strokeStyle = `rgba(255, 209, 220, ${((1 - ringCycle) * 0.32).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(0, 0, ringR, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = "#fff8fa";
        ctx.shadowColor = "#ffd1dc";
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(0, -armLen);
        ctx.quadraticCurveTo(armWidth * 0.4, -armWidth * 0.4, armLen, 0);
        ctx.quadraticCurveTo(armWidth * 0.4, armWidth * 0.4, 0, armLen);
        ctx.quadraticCurveTo(-armWidth * 0.4, armWidth * 0.4, -armLen, 0);
        ctx.quadraticCurveTo(-armWidth * 0.4, -armWidth * 0.4, 0, -armLen);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
      }

      for (const sp of sparks) {
        const alpha = Math.max(0, 1 - sp.life / sp.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = "#ffe6ee";
        ctx.shadowColor = "#ffd1dc";
        ctx.shadowBlur = 7;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    },

    destroy() {
      hasCompleted = true;
      p3_1_unbindEvents();
      if (promptElement && promptElement.parentNode) {
        promptElement.parentNode.removeChild(promptElement);
      }
      promptElement = null;
      stars = [];
      sparks = [];
    }
  };
}
