const P3_2_STEPS = [
  { message: "Want to see what it is ??", buttonLabel: "Yes" },
  { message: "Promise you won\u2019t smile too much", buttonLabel: "I promise" },
  { message: "Ok, one more step", buttonLabel: null, autoHoldDuration: 4.2 },
  { message: "Close your eyes and wish something", buttonLabel: "Done wishing" }
];

const P3_2_FONT_STACK = '"Inter", "Segoe UI", system-ui, -apple-system, sans-serif';

function p3_2_clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

function p3_2_createLedSprite(coreRgb, haloRgb) {
  const size = 24;
  const half = size * 0.5;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const gCtx = c.getContext("2d");
  const grad = gCtx.createRadialGradient(half, half, 0.4, half, half, half);
  grad.addColorStop(0, `rgba(255,255,255,1)`);
  grad.addColorStop(0.18, `rgba(${coreRgb},0.96)`);
  grad.addColorStop(0.42, `rgba(${haloRgb},0.46)`);
  grad.addColorStop(0.75, `rgba(${haloRgb},0.10)`);
  grad.addColorStop(1, `rgba(${haloRgb},0)`);
  gCtx.fillStyle = grad;
  gCtx.fillRect(0, 0, size, size);
  return c;
}

export function p3_2_createDroneSwarm({ count, originX, originY, initialRadius, blastPoints = null, width = window.innerWidth, height = window.innerHeight }) {
  const drones = [];
  const initR = Math.max(12, initialRadius || 28);
  const hasBlast = Array.isArray(blastPoints) && blastPoints.length > 0;

  const sprites = {
    pureWhite: p3_2_createLedSprite("255,255,255", "244,246,255"),
    textWhite: p3_2_createLedSprite("248,248,255", "228,236,255"),
    rosePink: p3_2_createLedSprite("255,182,202", "255,140,174"),
    softPink: p3_2_createLedSprite("255,214,226", "255,175,198")
  };

  for (let i = 0; i < count; i += 1) {
    let x = originX;
    let y = originY;
    let vx = 0;
    let vy = 0;

    if (hasBlast) {
      const bp = blastPoints[i % blastPoints.length];
      x = Math.max(12, Math.min(width - 12, bp.x + (Math.random() - 0.5) * 28));
      y = Math.max(12, Math.min(height - 12, bp.y + (Math.random() - 0.5) * 28));
      vx = (bp.vx || 0) * 0.45;
      vy = (bp.vy || 0) * 0.45;
    } else {
      const angle = (i * 2.39996) % (Math.PI * 2);
      const r = Math.sqrt((i + 0.5) / count) * initR;
      x = originX + Math.cos(angle) * r;
      y = originY + Math.sin(angle) * r;
      vx = Math.cos(angle) * 24;
      vy = Math.sin(angle) * 24;
    }

    drones.push({
      x,
      y,
      vx,
      vy,
      targetX: x,
      targetY: y,
      role: "ambient",
      color: "#f8f8ff",
      glow: "rgba(248, 248, 255, 0.72)",
      spriteKey: "textWhite",
      radius: 1.35,
      alpha: 0.94,
      delay: 0,
      maxSpeed: 160,
      slowRadius: 68,
      arcSign: i % 2 === 0 ? 1 : -1,
      hoverPhaseX: Math.random() * Math.PI * 2,
      hoverPhaseY: Math.random() * Math.PI * 2,
      hoverSpeed: 1.15 + Math.random() * 0.95,
      hoverAmp: 0.65 + (i % 31) * 0.01,
      twinkleSpeed: 1.8 + (i % 23) * 0.09,
      settled: false
    });
  }

  function p3_2_assignFormation(targets, options = {}) {
    const staggerMax = options.staggerMax ?? 0.55;
    const minSpeed = options.minSpeed ?? 130;
    const maxSpeed = options.maxSpeed ?? 185;
    const slowRadius = options.slowRadius ?? 68;
    const w = options.width || window.innerWidth;
    const h = options.height || window.innerHeight;
    const safeBox = options.safeBox || null;

    const total = drones.length;
    const targetLen = targets.length;

    for (let i = 0; i < total; i += 1) {
      const d = drones[i];
      d.settled = false;
      if (i < targetLen) {
        const t = targets[i];
        d.role = t.role || "text";
        d.targetX = t.x;
        d.targetY = t.y;
        d.color = t.color || (d.role === "button-border" ? "#ff9eb5" : "#ffffff");
        d.glow = t.glow || (d.role === "button-border" ? "rgba(255, 158, 181, 0.78)" : "rgba(248, 248, 255, 0.72)");
        d.spriteKey = t.spriteKey || (d.role === "button-border" ? "rosePink" : d.role === "button-label" ? "pureWhite" : "textWhite");
        d.radius = t.radius ?? 1.35;
        d.alpha = t.alpha ?? 0.96;
        d.delay = t.delay !== undefined ? t.delay : (i / Math.max(1, targetLen)) * staggerMax * 0.65 + Math.random() * staggerMax * 0.35;
        d.maxSpeed = minSpeed + Math.random() * (maxSpeed - minSpeed);
        d.slowRadius = slowRadius;
      } else {
        const ambIdx = i - targetLen;
        const ambTotal = Math.max(1, total - targetLen);
        const angle = (ambIdx / ambTotal) * Math.PI * 2 + (ambIdx % 5) * 0.04;
        const ringBand = (ambIdx * 0.6180339) % 1;
        let px = w * 0.5 + Math.cos(angle) * w * (0.43 + ringBand * 0.05);
        let py = h * 0.48 + Math.sin(angle) * h * (0.39 + ringBand * 0.06);

        if (safeBox && px > safeBox.left && px < safeBox.right && py > safeBox.top && py < safeBox.bottom) {
          if (Math.cos(angle) >= 0) {
            px = Math.min(w - 14, safeBox.right + 20 + ringBand * 24);
          } else {
            px = Math.max(14, safeBox.left - 20 - ringBand * 24);
          }
        }

        d.role = "ambient";
        d.targetX = Math.max(12, Math.min(w - 12, px));
        d.targetY = Math.max(12, Math.min(h - 18, py));
        d.color = ambIdx % 3 === 0 ? "#ffb7c5" : "#f8f8ff";
        d.glow = ambIdx % 3 === 0 ? "rgba(255, 183, 197, 0.35)" : "rgba(248, 248, 255, 0.35)";
        d.spriteKey = ambIdx % 3 === 0 ? "softPink" : "textWhite";
        d.radius = 1.05;
        d.alpha = 0.12 + (ambIdx % 4) * 0.02;
        d.delay = Math.random() * staggerMax;
        d.maxSpeed = 90 + Math.random() * 50;
        d.slowRadius = 80;
        d.vx += Math.cos(angle) * 14;
        d.vy += Math.sin(angle) * 14;
      }
    }
  }

  function p3_2_scatter(w, h) {
    for (let i = 0; i < drones.length; i += 1) {
      const d = drones[i];
      d.settled = false;
      d.role = "ambient";
      d.delay = Math.random() * 0.35;
      d.targetX = w * (0.08 + Math.random() * 0.84);
      d.targetY = h * (0.08 + Math.random() * 0.74);
      d.maxSpeed = 115 + Math.random() * 75;
      d.slowRadius = 70;
      d.color = i % 3 === 0 ? "#ffd1dc" : "#f8f8ff";
      d.glow = i % 3 === 0 ? "rgba(255, 183, 197, 0.7)" : "rgba(248, 248, 255, 0.65)";
      d.spriteKey = i % 3 === 0 ? "softPink" : "textWhite";
      d.alpha = 0.78;
      d.radius = 1.35;
    }
  }

  function p3_2_update(deltaTime) {
    let settledCount = 0;
    let activeCount = 0;

    for (const d of drones) {
      if (d.role !== "ambient") {
        activeCount += 1;
      }

      if (d.delay > 0) {
        d.delay -= deltaTime;
        d.vx *= 0.96;
        d.vy *= 0.96;
        d.x += d.vx * deltaTime;
        d.y += d.vy * deltaTime;
        continue;
      }

      const dx = d.targetX - d.x;
      const dy = d.targetY - d.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 4.5 && Math.hypot(d.vx, d.vy) < 18) {
        d.settled = true;
        if (d.role !== "ambient") {
          settledCount += 1;
        }
        d.x += (d.targetX - d.x) * Math.min(1, deltaTime * 4.5);
        d.y += (d.targetY - d.y) * Math.min(1, deltaTime * 4.5);
        d.vx *= 0.82;
        d.vy *= 0.82;
        continue;
      }

      const nx = dist > 0.01 ? dx / dist : 0;
      const ny = dist > 0.01 ? dy / dist : 0;
      const arcWeight = 0.26 * Math.min(1, dist / 90) * d.arcSign;
      const dirX = nx - ny * arcWeight;
      const dirY = ny + nx * arcWeight;
      const dirLen = Math.max(0.01, Math.hypot(dirX, dirY));

      const speedScale = dist < d.slowRadius ? Math.max(0.08, dist / d.slowRadius) : 1;
      const desiredVx = (dirX / dirLen) * d.maxSpeed * speedScale;
      const desiredVy = (dirY / dirLen) * d.maxSpeed * speedScale;

      const steerRate = Math.min(1, deltaTime * 4.4);
      d.vx += (desiredVx - d.vx) * steerRate;
      d.vy += (desiredVy - d.vy) * steerRate;

      d.x += d.vx * deltaTime;
      d.y += d.vy * deltaTime;

      if (dist < 12 && d.role !== "ambient") {
        settledCount += 1;
      }
    }

    return activeCount > 0 ? settledCount / activeCount : 1;
  }

  let lastElapsed = 0;

  function p3_2_evalRenderState(d, elapsed, buttonPulse, isButtonHovered) {
    const isAmbient = d.role === "ambient";
    const isBorder = d.role === "button-border";
    const isBtnLabel = d.role === "button-label";
    const hoverScale = d.settled ? 1 : 0.35;
    const amp = isAmbient ? 1.15 : d.hoverAmp;
    const hx = Math.sin(elapsed * d.hoverSpeed + d.hoverPhaseX) * amp * hoverScale;
    const hy = Math.cos(elapsed * d.hoverSpeed * 0.78 + d.hoverPhaseY + Math.sin(elapsed * 0.42 + d.hoverPhaseX) * 0.38) * amp * hoverScale;
    const drawX = d.x + hx;
    const drawY = d.y + hy;

    const twinkle = isAmbient
      ? 1
      : 0.90 + 0.10 * Math.sin(elapsed * d.twinkleSpeed + d.hoverPhaseX * 2.1);

    let alpha = d.alpha * twinkle;
    let spriteScale = d.radius / 1.35;

    if (isBorder) {
      const hoverBoost = isButtonHovered ? 0.14 : 0;
      alpha = Math.min(1, (d.alpha * (0.88 + 0.12 * buttonPulse) + hoverBoost) * twinkle);
      spriteScale *= isButtonHovered ? 1.12 : 0.96 + 0.08 * buttonPulse;
    } else if (isBtnLabel) {
      alpha = Math.min(1, d.alpha * (isButtonHovered ? 1.0 : 0.96 + 0.04 * buttonPulse) * twinkle);
      spriteScale *= isButtonHovered ? 1.08 : 1;
    }

    return { drawX, drawY, alpha, spriteScale };
  }

  function p3_2_render(ctx, elapsed, isButtonHovered = false) {
    lastElapsed = elapsed;
    const buttonPulse = 0.5 + 0.5 * Math.sin(elapsed * 2.8);

    ctx.save();
    for (const d of drones) {
      const state = p3_2_evalRenderState(d, elapsed, buttonPulse, isButtonHovered);
      const sprite = sprites[d.spriteKey] || sprites.textWhite;
      const drawSize = 11.5 * state.spriteScale;
      ctx.globalAlpha = state.alpha;
      ctx.drawImage(sprite, state.drawX - drawSize * 0.5, state.drawY - drawSize * 0.5, drawSize, drawSize);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function p3_2_getSnapshot() {
    const buttonPulse = 0.5 + 0.5 * Math.sin(lastElapsed * 2.8);
    return {
      drones: drones.map((d) => {
        const state = p3_2_evalRenderState(d, lastElapsed, buttonPulse, false);
        return {
          x: state.drawX,
          y: state.drawY,
          vx: d.vx,
          vy: d.vy,
          z: 0,
          alpha: state.alpha,
          radius: d.radius,
          color: d.color,
          spriteKey: d.spriteKey,
          phase: d.hoverPhaseX,
          hoverAmp: d.role === "ambient" ? 1.15 : d.hoverAmp,
          hoverSpeed: d.hoverSpeed,
          role: d.role
        };
      })
    };
  }

  return {
    drones,
    assignFormation: p3_2_assignFormation,
    scatter: p3_2_scatter,
    update: p3_2_update,
    render: p3_2_render,
    getSnapshot: p3_2_getSnapshot
  };
}

export function p3_2_createDrones({ canvas, gatherPoint, orbRadius, blastPoints, isPreloadReady, onComplete }) {
  let width = window.innerWidth;
  let height = window.innerHeight;
  let stepIndex = 0;
  let stepElapsed = 0;
  let settledRatio = 0;
  let autoHoldElapsed = 0;
  let isFinishing = false;
  let hasCompleted = false;
  let buttonBounds = null;
  let isButtonHovered = false;

  const totalDrones = Math.min(1080, Math.max(820, Math.floor((width * height) / 860)));
  const swarm = p3_2_createDroneSwarm({
    count: totalDrones,
    originX: gatherPoint ? gatherPoint.x : width * 0.52,
    originY: gatherPoint ? gatherPoint.y : height * 0.52,
    initialRadius: orbRadius || Math.min(width, height) * 0.32,
    blastPoints,
    width,
    height
  });

  const offscreen = document.createElement("canvas");
  const offCtx = offscreen.getContext("2d", { willReadFrequently: true });

  function p3_2_measureTrackedText(ctx, text, tracking) {
    const chars = Array.from(text);
    if (chars.length === 0) return 0;
    let totalW = 0;
    for (let i = 0; i < chars.length; i += 1) {
      totalW += ctx.measureText(chars[i]).width;
      if (i < chars.length - 1) totalW += tracking;
    }
    return totalW;
  }

  function p3_2_drawTrackedText(ctx, text, centerX, centerY, tracking) {
    const chars = Array.from(text);
    if (chars.length === 0) return;
    const totalW = p3_2_measureTrackedText(ctx, text, tracking);
    let cursorX = centerX - totalW * 0.5;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    for (let i = 0; i < chars.length; i += 1) {
      const ch = chars[i];
      ctx.fillText(ch, cursorX, centerY);
      cursorX += ctx.measureText(ch).width + tracking;
    }
  }

  function p3_2_wrapLines(ctx, text, maxWidth, tracking) {
    const words = text.split(" ");
    const lines = [];
    let current = "";
    for (const w of words) {
      const candidate = current ? `${current} ${w}` : w;
      if (p3_2_measureTrackedText(ctx, candidate, tracking) <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = w;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function p3_2_sampleOffscreenRegion(drawFn, budget, role, color, glow, spriteKey, radius, steps) {
    offscreen.width = Math.max(1, Math.floor(width));
    offscreen.height = Math.max(1, Math.floor(height));
    offCtx.clearRect(0, 0, offscreen.width, offscreen.height);

    const bounds = drawFn(offCtx);
    const minX = Math.max(0, Math.floor(bounds.x));
    const minY = Math.max(0, Math.floor(bounds.y));
    const scanW = Math.max(1, Math.min(offscreen.width - minX, Math.ceil(bounds.w)));
    const scanH = Math.max(1, Math.min(offscreen.height - minY, Math.ceil(bounds.h)));
    const imgData = offCtx.getImageData(minX, minY, scanW, scanH).data;

    let chosen = [];
    for (const gridStep of steps) {
      const pts = [];
      for (let py = 0; py < scanH; py += gridStep) {
        const iy = Math.floor(py);
        if (iy >= scanH) continue;
        for (let px = 0; px < scanW; px += gridStep) {
          const ix = Math.floor(px);
          if (ix >= scanW) continue;
          const alpha = imgData[(iy * scanW + ix) * 4 + 3];
          if (alpha > 110) {
            pts.push({
              x: minX + px,
              y: minY + py,
              role,
              color,
              glow,
              spriteKey,
              radius
            });
          }
        }
      }
      chosen = pts;
      if (pts.length <= budget) {
        break;
      }
    }

    if (chosen.length > budget) {
      const downsampled = [];
      for (let i = 0; i < budget; i += 1) {
        const idx = Math.floor((i * chosen.length) / budget);
        downsampled.push(chosen[idx]);
      }
      chosen = downsampled;
    }
    return chosen;
  }

  function p3_2_samplePillPerimeter(cx, cy, pillW, pillH, count) {
    const r = pillH * 0.5;
    const straight = Math.max(0, pillW - pillH);
    const totalPerim = 2 * straight + 2 * Math.PI * r;
    const pts = [];

    for (let i = 0; i < count; i += 1) {
      const d = (i / count) * totalPerim;
      let px = cx;
      let py = cy;

      if (d < straight) {
        px = cx - straight * 0.5 + d;
        py = cy - r;
      } else if (d < straight + Math.PI * r) {
        const a = -Math.PI * 0.5 + (d - straight) / r;
        px = cx + straight * 0.5 + Math.cos(a) * r;
        py = cy + Math.sin(a) * r;
      } else if (d < 2 * straight + Math.PI * r) {
        const offset = d - (straight + Math.PI * r);
        px = cx + straight * 0.5 - offset;
        py = cy + r;
      } else {
        const a = Math.PI * 0.5 + (d - (2 * straight + Math.PI * r)) / r;
        px = cx - straight * 0.5 + Math.cos(a) * r;
        py = cy + Math.sin(a) * r;
      }

      pts.push({
        x: px,
        y: py,
        role: "button-border",
        color: "#ff9eb5",
        glow: "rgba(255, 158, 181, 0.85)",
        spriteKey: "rosePink",
        radius: 1.35,
        alpha: 0.84
      });
    }
    return pts;
  }

  function p3_2_buildStepTargets(step) {
    const isMobile = width < 640;
    const fontSize = isMobile
      ? Math.max(30, Math.min(36, Math.round(width * 0.086)))
      : Math.max(44, Math.min(56, Math.round(width * 0.040)));
    const tracking = isMobile ? 4.5 : 5.5;
    const lineHeight = Math.round(fontSize * 1.55);
    const maxTextWidth = Math.min(width * 0.84, 780);
    const textFont = `700 ${fontSize}px ${P3_2_FONT_STACK}`;

    offCtx.save();
    offCtx.font = textFont;
    const lines = p3_2_wrapLines(offCtx, step.message, maxTextWidth, tracking);
    offCtx.restore();

    const textBlockH = lines.length * lineHeight;
    const textCenterY = step.buttonLabel ? height * 0.33 : height * 0.43;
    const textTopY = Math.max(40, textCenterY - textBlockH * 0.5);

    const totalPool = swarm.drones.length;
    const reserveBudget = Math.min(105, Math.floor(totalPool * 0.11));

    let btnLabelPoints = [];
    let perimPoints = [];
    let buttonLayoutBottom = textTopY + textBlockH;

    if (step.buttonLabel) {
      const btnFontSize = isMobile
        ? Math.max(18, Math.min(20, Math.round(width * 0.048)))
        : Math.max(20, Math.min(22, Math.round(width * 0.016)));
      const btnTracking = 3.0;
      const btnFont = `700 ${btnFontSize}px ${P3_2_FONT_STACK}`;

      offCtx.save();
      offCtx.font = btnFont;
      const labelW = p3_2_measureTrackedText(offCtx, step.buttonLabel, btnTracking);
      offCtx.restore();

      const padX = isMobile ? 42 : 46;
      const padY = isMobile ? 16 : 18;
      const pillW = Math.min(width * 0.82, Math.max(132, Math.round(labelW + padX * 2)));
      const pillH = Math.round(btnFontSize + padY * 2);
      const btnX = width * 0.5;
      const minBtnY = textTopY + textBlockH + 48 + pillH * 0.5;
      const btnY = Math.min(height - 102, minBtnY);
      buttonLayoutBottom = btnY + pillH * 0.5;

      const touchPad = isMobile ? 10 : 6;
      buttonBounds = {
        left: btnX - pillW * 0.5 - touchPad,
        right: btnX + pillW * 0.5 + touchPad,
        top: btnY - pillH * 0.5 - touchPad,
        bottom: btnY + pillH * 0.5 + touchPad
      };

      const btnStep = isMobile ? 3.8 : 4.2;
      const btnLabelBudget = Math.min(220, Math.floor(totalPool * 0.24));
      btnLabelPoints = p3_2_sampleOffscreenRegion(
        (ctx) => {
          ctx.save();
          ctx.fillStyle = "#ffffff";
          ctx.font = btnFont;
          p3_2_drawTrackedText(ctx, step.buttonLabel, btnX, btnY, btnTracking);
          ctx.restore();
          return {
            x: btnX - pillW * 0.5,
            y: btnY - pillH * 0.5,
            w: pillW,
            h: pillH
          };
        },
        btnLabelBudget,
        "button-label",
        "#ffffff",
        "rgba(255, 255, 255, 0.85)",
        "pureWhite",
        1.32,
        [btnStep, btnStep + 0.5, btnStep + 1.1, btnStep + 1.7]
      );

      const totalPerim = 2 * Math.max(0, pillW - pillH) + Math.PI * pillH;
      const perimSpacing = isMobile ? 8.5 : 9.2;
      const perimCount = Math.max(24, Math.min(64, Math.round(totalPerim / perimSpacing)));
      perimPoints = p3_2_samplePillPerimeter(btnX, btnY, pillW, pillH, perimCount);
    } else {
      buttonBounds = null;
    }

    const baseTextStep = isMobile
      ? p3_2_clamp(fontSize * 0.145, 4.5, 5.2)
      : p3_2_clamp(fontSize * 0.112, 5.2, 6.2);
    const textBudget = Math.max(260, totalPool - btnLabelPoints.length - perimPoints.length - reserveBudget);
    const textPoints = p3_2_sampleOffscreenRegion(
      (ctx) => {
        ctx.save();
        ctx.fillStyle = "#ffffff";
        ctx.font = textFont;
        for (let i = 0; i < lines.length; i += 1) {
          p3_2_drawTrackedText(ctx, lines[i], width * 0.5, textTopY + (i + 0.5) * lineHeight, tracking);
        }
        ctx.restore();
        return {
          x: (width - maxTextWidth) * 0.5 - 16,
          y: textTopY - 12,
          w: maxTextWidth + 32,
          h: textBlockH + 24
        };
      },
      textBudget,
      "text",
      "#f8f8ff",
      "rgba(248, 248, 255, 0.78)",
      "textWhite",
      1.36,
      [baseTextStep, baseTextStep + 0.6, baseTextStep + 1.2, baseTextStep + 1.8]
    );

    const safeBox = {
      left: (width - maxTextWidth) * 0.5 - 24,
      right: (width + maxTextWidth) * 0.5 + 24,
      top: textTopY - 24,
      bottom: buttonLayoutBottom + 24
    };

    return {
      targets: [...btnLabelPoints, ...textPoints, ...perimPoints],
      safeBox
    };
  }

  function p3_2_applyStep(index) {
    isButtonHovered = false;
    stepIndex = index;
    stepElapsed = 0;
    autoHoldElapsed = 0;
    settledRatio = 0;
    canvas.style.cursor = "default";

    const step = P3_2_STEPS[stepIndex];
    const { targets, safeBox } = p3_2_buildStepTargets(step);
    swarm.assignFormation(targets, {
      width,
      height,
      safeBox,
      staggerMax: 0.55,
      minSpeed: 128,
      maxSpeed: 185,
      slowRadius: 68
    });
  }

  function p3_2_isInsideButton(clientX, clientY) {
    if (!buttonBounds || isFinishing || hasCompleted) {
      return false;
    }
    if (stepElapsed < 1.3 && settledRatio < 0.72) {
      return false;
    }
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    return (
      x >= buttonBounds.left &&
      x <= buttonBounds.right &&
      y >= buttonBounds.top &&
      y <= buttonBounds.bottom
    );
  }

  function p3_2_advanceStep() {
    if (stepIndex < P3_2_STEPS.length - 1) {
      p3_2_applyStep(stepIndex + 1);
      return;
    }
    isButtonHovered = false;
    isFinishing = true;
    buttonBounds = null;
    p3_2_unbindEvents();
  }

  function p3_2_onPointerDown(event) {
    if (!p3_2_isInsideButton(event.clientX, event.clientY)) {
      return;
    }
    p3_2_advanceStep();
  }

  function p3_2_onPointerMove(event) {
    isButtonHovered = p3_2_isInsideButton(event.clientX, event.clientY);
    canvas.style.cursor = isButtonHovered ? "pointer" : "default";
  }

  function p3_2_onPointerLeave() {
    isButtonHovered = false;
  }

  function p3_2_bindEvents() {
    canvas.addEventListener("pointerdown", p3_2_onPointerDown);
    canvas.addEventListener("click", p3_2_onPointerDown);
    canvas.addEventListener("pointermove", p3_2_onPointerMove);
    canvas.addEventListener("pointerleave", p3_2_onPointerLeave);
  }

  function p3_2_unbindEvents() {
    canvas.removeEventListener("pointerdown", p3_2_onPointerDown);
    canvas.removeEventListener("click", p3_2_onPointerDown);
    canvas.removeEventListener("pointermove", p3_2_onPointerMove);
    canvas.removeEventListener("pointerleave", p3_2_onPointerLeave);
    canvas.style.cursor = "default";
  }

  p3_2_applyStep(0);
  p3_2_bindEvents();

  return {
    getSwarm() {
      return swarm;
    },

    resize(nextWidth, nextHeight) {
      width = Math.max(1, nextWidth);
      height = Math.max(1, nextHeight);
      if (!isFinishing && !hasCompleted) {
        const { targets, safeBox } = p3_2_buildStepTargets(P3_2_STEPS[stepIndex]);
        swarm.assignFormation(targets, {
          width,
          height,
          safeBox,
          staggerMax: 0.2,
          minSpeed: 145,
          maxSpeed: 195,
          slowRadius: 68
        });
      }
    },

    update(deltaTime) {
      if (hasCompleted) {
        return;
      }

      const dt = Math.min(0.05, Math.max(0, deltaTime));
      stepElapsed += dt;
      settledRatio = swarm.update(dt);

      if (isFinishing) {
        if (!isPreloadReady || isPreloadReady()) {
          hasCompleted = true;
          p3_2_unbindEvents();
          if (typeof onComplete === "function") {
            onComplete(swarm.getSnapshot());
          }
        }
        return;
      }

      const step = P3_2_STEPS[stepIndex];
      if (!step.buttonLabel && step.autoHoldDuration) {
        if (settledRatio >= 0.8 || stepElapsed >= 2.3) {
          autoHoldElapsed += dt;
          if (autoHoldElapsed >= step.autoHoldDuration) {
            p3_2_applyStep(stepIndex + 1);
          }
        }
      }
    },

    render(ctx, elapsed) {
      if (hasCompleted) {
        return;
      }
      swarm.render(ctx, elapsed, isButtonHovered);
    },

    destroy() {
      hasCompleted = true;
      p3_2_unbindEvents();
    }
  };
}
