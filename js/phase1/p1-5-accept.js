const P1_5_PROMPT_TEXT = "I wish I could hand you these flowers in person, but until I can, my bear brought them here for you.";
const P1_5_CHAR_INTERVAL = 0.036;
const P1_5_COMMA_PAUSE = 0.22;
const P1_5_PETAL_COLORS = ["#ff2e55", "#ff6b8b", "#ffb7c5"];
const P1_5_TRANSITION_DURATION = 3.85;

export function p1_5_createAccept({ uiLayer, morphModule, onComplete }) {
  let width = window.innerWidth;
  let height = window.innerHeight;
  let typingElapsed = 0;
  let nextCharDelay = P1_5_CHAR_INTERVAL;
  let typedCount = 0;
  let lastPromptHeight = 0;
  let typingDone = false;
  let isAccepted = false;
  let isDone = false;
  let acceptElapsed = 0;

  let petals = [];
  let seedPetals = [];

  let promptElement = null;
  let textSpan = null;
  let acceptButton = null;
  let btnCleanupTimer = 0;

  function p1_5_createUI() {
    const existingPrompt = document.getElementById("p1-5-prompt");
    if (existingPrompt) {
      existingPrompt.remove();
    }
    const existingBtn = document.getElementById("p1-5-accept-btn");
    if (existingBtn) {
      existingBtn.remove();
    }

    const p = document.createElement("p");
    p.id = "p1-5-prompt";

    const text = document.createElement("span");
    text.className = "p1-5-text";

    const cursor = document.createElement("span");
    cursor.className = "p1-5-cursor";
    cursor.setAttribute("aria-hidden", "true");

    p.appendChild(text);
    p.appendChild(cursor);
    uiLayer.appendChild(p);

    const btn = document.createElement("button");
    btn.id = "p1-5-accept-btn";
    btn.type = "button";

    const petalIcon = document.createElement("span");
    petalIcon.className = "p1-5-btn-petal";
    petalIcon.setAttribute("aria-hidden", "true");

    const btnLabel = document.createElement("span");
    btnLabel.textContent = "Accept from cute bear";

    btn.appendChild(petalIcon);
    btn.appendChild(btnLabel);
    uiLayer.appendChild(btn);

    promptElement = p;
    textSpan = text;
    acceptButton = btn;

    acceptButton.addEventListener("pointerdown", p1_5_triggerAccept);
    acceptButton.addEventListener("click", p1_5_triggerAccept);

    p1_5_updatePositions();
  }

  function p1_5_updatePositions() {
    const bearBounds = morphModule && typeof morphModule.getBearBounds === "function"
      ? morphModule.getBearBounds()
      : { bottomY: height * 0.66 };
    const measuredPromptHeight = promptElement && promptElement.offsetHeight > 0
      ? promptElement.offsetHeight
      : (width < 520 ? 64 : 44);
    const btnHeight = acceptButton && acceptButton.offsetHeight > 0
      ? acceptButton.offsetHeight
      : 38;
    const btnGap = height < 680 ? 10 : 14;
    const navTopLimit = height - 66;
    const desiredTop = Math.round(bearBounds.bottomY + (height < 680 ? 12 : 18));
    const maxPromptTop = Math.max(
      Math.round(bearBounds.bottomY + 6),
      navTopLimit - btnHeight - btnGap - measuredPromptHeight
    );
    const promptTop = Math.min(desiredTop, maxPromptTop);
    const btnTop = Math.round(promptTop + measuredPromptHeight + btnGap);

    lastPromptHeight = measuredPromptHeight;

    if (promptElement) {
      promptElement.style.setProperty("--p1-5-prompt-top", `${promptTop}px`);
    }
    if (acceptButton) {
      acceptButton.style.setProperty("--p1-5-btn-top", `${btnTop}px`);
    }
  }

  function p1_5_fadeOutUI() {
    if (promptElement) {
      const targetPrompt = promptElement;
      promptElement = null;
      textSpan = null;
      targetPrompt.classList.add("p1-5-prompt-hidden");
      window.setTimeout(() => {
        if (targetPrompt.parentNode) {
          targetPrompt.parentNode.removeChild(targetPrompt);
        }
      }, 600);
    }

    if (acceptButton) {
      const targetBtn = acceptButton;
      acceptButton = null;
      targetBtn.disabled = true;
      targetBtn.removeEventListener("pointerdown", p1_5_triggerAccept);
      targetBtn.removeEventListener("click", p1_5_triggerAccept);
      targetBtn.classList.remove("p1-5-btn-visible");
      targetBtn.classList.add("p1-5-btn-hidden");
      btnCleanupTimer = window.setTimeout(() => {
        if (targetBtn.parentNode) {
          targetBtn.parentNode.removeChild(targetBtn);
        }
      }, 600);
    }
  }

  function p1_5_getRoseCenter() {
    return morphModule && typeof morphModule.getRoseBounds === "function"
      ? morphModule.getRoseBounds()
      : { x: width * 0.6, y: height * 0.42, radius: 40 };
  }

  function p1_5_spawnPetals(originX, originY) {
    const burstCount = 32;
    petals = [];
    for (let i = 0; i < burstCount; i += 1) {
      const angle = (i / burstCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.55;
      const speed = 22 + Math.random() * 54;
      petals.push({
        x: originX + (Math.random() - 0.5) * 20,
        y: originY + (Math.random() - 0.5) * 20,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 18,
        wanderFreq: 1.8 + Math.random() * 2.2,
        wanderAmp: 18 + Math.random() * 26,
        wanderPhase: Math.random() * Math.PI * 2,
        rx: 2.2 + Math.random() * 2.2,
        ry: 1.3 + Math.random() * 1.3,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 3.8,
        life: 0,
        maxLife: 1.7 + Math.random() * 0.85,
        color: P1_5_PETAL_COLORS[i % P1_5_PETAL_COLORS.length]
      });
    }

    const rootX = width * 0.945;
    const rootY = height - 8;
    const seedCount = 7;
    seedPetals = [];

    for (let i = 0; i < seedCount; i += 1) {
      seedPetals.push({
        x: originX + (Math.random() - 0.5) * 24,
        y: originY + (Math.random() - 0.5) * 18,
        vx: 14 + Math.random() * 26,
        vy: -(12 + Math.random() * 18),
        targetX: rootX + (Math.random() - 0.5) * 24,
        targetY: rootY - Math.random() * 6,
        delay: 0.35 + i * 0.11,
        swayFreq: 2.1 + Math.random() * 1.4,
        swayAmp: 18 + Math.random() * 16,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 3.2,
        rx: 2.8 + (i % 2) * 0.8,
        ry: 1.6 + (i % 2) * 0.5,
        color: i % 3 === 0 ? "#ff2e55" : i % 3 === 1 ? "#ff6b8b" : "#ffb7c5",
        landed: false,
        alpha: 0
      });
    }
  }

  function p1_5_triggerAccept(event) {
    if (event) {
      event.preventDefault();
    }
    if (isAccepted || isDone) {
      return;
    }
    isAccepted = true;
    acceptElapsed = 0;
    p1_5_fadeOutUI();

    const rose = p1_5_getRoseCenter();
    p1_5_spawnPetals(rose.x, rose.y);

    if (morphModule && typeof morphModule.fadeOut === "function") {
      morphModule.fadeOut(1.4);
    }
  }

  p1_5_createUI();

  return {
    resize(nextWidth, nextHeight) {
      width = nextWidth;
      height = nextHeight;
      p1_5_updatePositions();
      const rootX = width * 0.945;
      const rootY = height - 8;
      for (const sp of seedPetals) {
        sp.targetX = rootX;
        sp.targetY = rootY;
      }
    },

    update(deltaTime) {
      if (!isAccepted && textSpan && typedCount < P1_5_PROMPT_TEXT.length) {
        typingElapsed += deltaTime;
        while (typingElapsed >= nextCharDelay && typedCount < P1_5_PROMPT_TEXT.length) {
          typingElapsed -= nextCharDelay;
          typedCount += 1;
          textSpan.textContent = P1_5_PROMPT_TEXT.slice(0, typedCount);
          const ch = P1_5_PROMPT_TEXT.charAt(typedCount - 1);
          nextCharDelay = ch === "," ? P1_5_COMMA_PAUSE : P1_5_CHAR_INTERVAL;
        }
        if (promptElement && promptElement.offsetHeight !== lastPromptHeight) {
          p1_5_updatePositions();
        }
        if (!typingDone && typedCount >= P1_5_PROMPT_TEXT.length) {
          typingDone = true;
          p1_5_updatePositions();
          if (acceptButton) {
            acceptButton.classList.add("p1-5-btn-visible");
          }
        }
      }

      if (!isAccepted) {
        return;
      }

      acceptElapsed += deltaTime;

      for (let i = petals.length - 1; i >= 0; i -= 1) {
        const pt = petals[i];
        pt.life += deltaTime;
        if (pt.life >= pt.maxLife) {
          petals.splice(i, 1);
          continue;
        }
        pt.wanderPhase += pt.wanderFreq * deltaTime;
        pt.x += (pt.vx + Math.sin(pt.wanderPhase) * pt.wanderAmp) * deltaTime;
        pt.y += (pt.vy + Math.cos(pt.wanderPhase * 0.7) * (pt.wanderAmp * 0.45)) * deltaTime;
        pt.vx *= 0.975;
        pt.vy = pt.vy * 0.98 + 10 * deltaTime;
        pt.rot += pt.vr * deltaTime;
      }

      for (const sp of seedPetals) {
        if (acceptElapsed < sp.delay) {
          continue;
        }
        sp.alpha = Math.min(1, (acceptElapsed - sp.delay) / 0.25);
        if (sp.landed) {
          continue;
        }
        sp.phase += sp.swayFreq * deltaTime;
        const dx = sp.targetX - sp.x;
        const dy = sp.targetY - sp.y;
        const distY = Math.max(1, dy);

        sp.vx += dx * 1.45 * deltaTime;
        sp.vx *= 0.94;
        sp.vy = Math.min(125, sp.vy + 78 * deltaTime);

        const sway = Math.sin(sp.phase) * sp.swayAmp * Math.min(1, distY / 110);
        sp.x += (sp.vx + sway) * deltaTime;
        sp.y += sp.vy * deltaTime;
        sp.rot += sp.vr * deltaTime;

        if (sp.y >= sp.targetY) {
          sp.y = sp.targetY;
          sp.x = sp.x * 0.35 + sp.targetX * 0.65;
          sp.landed = true;
        }
      }

      if (!isDone && acceptElapsed >= P1_5_TRANSITION_DURATION) {
        isDone = true;
        if (typeof onComplete === "function") {
          onComplete();
        }
      }
    },

    render(ctx, elapsed) {
      if (!isAccepted && !isDone) {
        const target = p1_5_getRoseCenter();
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 2.4);

        ctx.save();
        const glow = ctx.createRadialGradient(
          target.x,
          target.y,
          2,
          target.x,
          target.y,
          target.radius * (1.05 + 0.14 * pulse)
        );
        glow.addColorStop(0, `rgba(255, 75, 115, ${(0.16 + 0.1 * pulse).toFixed(3)})`);
        glow.addColorStop(1, "rgba(255, 46, 85, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(target.x, target.y, target.radius * 1.25, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `rgba(255, 120, 150, ${(0.28 + 0.2 * pulse).toFixed(3)})`;
        ctx.shadowColor = "rgba(255, 65, 110, 0.65)";
        ctx.shadowBlur = 10;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(target.x, target.y, target.radius * (0.9 + 0.08 * pulse), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (const pt of petals) {
        const t = pt.life / pt.maxLife;
        const alpha = Math.pow(Math.max(0, 1 - t), 1.4);
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.shadowColor = pt.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.rx, pt.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (seedPetals.length > 0) {
        let landedCount = 0;
        for (const sp of seedPetals) {
          if (sp.alpha <= 0.01) {
            continue;
          }
          if (sp.landed) {
            landedCount += 1;
          }
          ctx.save();
          ctx.translate(sp.x, sp.y);
          ctx.rotate(sp.rot);
          ctx.globalAlpha = sp.landed ? 0.88 : sp.alpha * 0.96;
          ctx.fillStyle = sp.color;
          ctx.shadowColor = "#ff6b8b";
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.ellipse(0, 0, sp.rx, sp.ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        if (landedCount > 0) {
          const rootX = width * 0.945;
          const rootY = height - 6;
          const seedRatio = landedCount / seedPetals.length;
          const auraRadius = 20 + 22 * seedRatio;
          ctx.save();
          const aura = ctx.createRadialGradient(rootX, rootY, 2, rootX, rootY, auraRadius);
          aura.addColorStop(0, `rgba(255, 165, 195, ${(0.58 * seedRatio).toFixed(3)})`);
          aura.addColorStop(1, "rgba(255, 110, 150, 0)");
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(rootX, rootY, auraRadius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    },

    destroy() {
      isDone = true;
      window.clearTimeout(btnCleanupTimer);
      if (acceptButton) {
        acceptButton.removeEventListener("pointerdown", p1_5_triggerAccept);
        acceptButton.removeEventListener("click", p1_5_triggerAccept);
        if (acceptButton.parentNode) {
          acceptButton.parentNode.removeChild(acceptButton);
        }
      }
      if (promptElement && promptElement.parentNode) {
        promptElement.parentNode.removeChild(promptElement);
      }
      promptElement = null;
      textSpan = null;
      acceptButton = null;
      petals = [];
      seedPetals = [];
    }
  };
}
