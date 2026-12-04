function p1_3_buildFlowerPoints() {
  const pts = [];
  const petalCount = 5;
  const sectorAngle = (Math.PI * 2) / petalCount;
  const baseAngle = -Math.PI * 0.5 - sectorAngle * 0.5;
  const valleyRadius = 0.4;
  const outerRadius = 0.9;

  for (let i = 0; i < petalCount; i += 1) {
    const start = baseAngle + i * sectorAngle;
    const anglesAndRadii = [
      [start, valleyRadius],
      [start + sectorAngle * 0.306, outerRadius],
      [start + sectorAngle * 0.694, outerRadius]
    ];
    for (const [angle, radius] of anglesAndRadii) {
      pts.push({
        nx: Math.cos(angle) * radius,
        ny: Math.sin(angle) * radius
      });
    }
  }
  return pts;
}

const P1_3_OUTLINE_POINTS = p1_3_buildFlowerPoints();

const P1_3_FLASH_DURATION = 0.65;

export function p1_3_createTrace({ canvas, promptElement, onComplete }) {
  let width = 0;
  let height = 0;
  let centerX = 0;
  let centerY = 0;
  let scale = 140;
  let hitRadius = 32;
  let points = [];

  let litOrder = [];
  let direction = 0;
  let isDragging = false;
  let activePointerId = null;
  let prevPointer = null;
  let currPointer = null;
  let sparks = [];

  let isCompletedFlash = false;
  let flashElapsed = 0;
  let hasNotified = false;
  const prevTouchAction = canvas.style.touchAction;

  function p1_3_updateGeometry() {
    if (width <= 0 || height <= 0) {
      return;
    }
    centerX = width * 0.5;
    centerY = height * 0.54;
    scale = Math.min(width * 0.36, height * 0.28, 175);
    hitRadius = Math.max(24, Math.min(34, scale * 0.2));

    points = P1_3_OUTLINE_POINTS.map((pt) => ({
      nx: pt.nx,
      ny: pt.ny,
      x: centerX + pt.nx * scale,
      y: centerY + pt.ny * scale
    }));
  }

  function p1_3_getPointerCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    };
  }

  function p1_3_distSq(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return dx * dx + dy * dy;
  }

  function p1_3_segmentDistSq(p1, p2, target) {
    const vx = p2.x - p1.x;
    const vy = p2.y - p1.y;
    const lenSq = vx * vx + vy * vy;
    if (lenSq === 0) {
      return p1_3_distSq(p1, target);
    }
    let t = ((target.x - p1.x) * vx + (target.y - p1.y) * vy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    const proj = { x: p1.x + t * vx, y: p1.y + t * vy };
    return p1_3_distSq(proj, target);
  }

  function p1_3_emitSparks(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 14 + Math.random() * 34;
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.28 + Math.random() * 0.22,
        radius: 0.9 + Math.random() * 1.2
      });
    }
  }

  function p1_3_fadeOutPrompt() {
    const target = promptElement || document.getElementById("p1-2-prompt");
    if (!target) {
      return;
    }
    target.classList.add("p1-2-prompt-hidden");
    window.setTimeout(() => {
      if (target.parentNode) {
        target.parentNode.removeChild(target);
      }
    }, 600);
  }

  function p1_3_triggerCompletion() {
    isCompletedFlash = true;
    isDragging = false;
    activePointerId = null;
    flashElapsed = 0;
    p1_3_emitSparks(points[0].x, points[0].y, 10);
    p1_3_fadeOutPrompt();
  }

  function p1_3_advanceAlongSegment(fromPos, toPos) {
    const total = points.length;
    const rSq = hitRadius * hitRadius;

    let steps = 0;
    while (litOrder.length < total && steps < 3) {
      steps += 1;
      if (litOrder.length === 1 && direction === 0) {
        const cwIdx = 1;
        const ccwIdx = total - 1;
        const cwHit = p1_3_segmentDistSq(fromPos, toPos, points[cwIdx]) <= rSq;
        const ccwHit = p1_3_segmentDistSq(fromPos, toPos, points[ccwIdx]) <= rSq;

        if (cwHit) {
          direction = 1;
          litOrder.push(cwIdx);
          p1_3_emitSparks(points[cwIdx].x, points[cwIdx].y, 5);
          continue;
        }
        if (ccwHit) {
          direction = -1;
          litOrder.push(ccwIdx);
          p1_3_emitSparks(points[ccwIdx].x, points[ccwIdx].y, 5);
          continue;
        }
        break;
      }

      const lastIdx = litOrder[litOrder.length - 1];
      const nextIdx = (lastIdx + direction + total) % total;
      if (p1_3_segmentDistSq(fromPos, toPos, points[nextIdx]) <= rSq) {
        litOrder.push(nextIdx);
        p1_3_emitSparks(points[nextIdx].x, points[nextIdx].y, 5);
        if (litOrder.length === total) {
          p1_3_triggerCompletion();
          break;
        }
      } else {
        break;
      }
    }
  }

  function p1_3_onPointerDown(event) {
    if (isCompletedFlash || hasNotified || points.length === 0) {
      return;
    }

    const pos = p1_3_getPointerCoords(event);
    const startRadiusSq = Math.pow(hitRadius * 1.2, 2);

    if (litOrder.length === 0) {
      if (p1_3_distSq(pos, points[0]) <= startRadiusSq) {
        litOrder.push(0);
        isDragging = true;
        activePointerId = event.pointerId;
        prevPointer = pos;
        currPointer = pos;
        p1_3_emitSparks(points[0].x, points[0].y, 6);
        try {
          canvas.setPointerCapture(event.pointerId);
        } catch {}
      }
      return;
    }

    const lastIdx = litOrder[litOrder.length - 1];
    const nearLast = p1_3_distSq(pos, points[lastIdx]) <= startRadiusSq;
    let nearNext = false;
    let onNextSegment = false;

    if (litOrder.length === 1 && direction === 0) {
      nearNext =
        p1_3_distSq(pos, points[1]) <= startRadiusSq ||
        p1_3_distSq(pos, points[points.length - 1]) <= startRadiusSq;
      onNextSegment =
        p1_3_segmentDistSq(points[0], points[1], pos) <= startRadiusSq ||
        p1_3_segmentDistSq(points[0], points[points.length - 1], pos) <= startRadiusSq;
    } else if (direction !== 0) {
      const nextIdx = (lastIdx + direction + points.length) % points.length;
      nearNext = p1_3_distSq(pos, points[nextIdx]) <= startRadiusSq;
      onNextSegment = p1_3_segmentDistSq(points[lastIdx], points[nextIdx], pos) <= startRadiusSq;
    }

    if (nearLast || nearNext || onNextSegment) {
      isDragging = true;
      activePointerId = event.pointerId;
      prevPointer = pos;
      currPointer = pos;
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {}
      p1_3_advanceAlongSegment(pos, pos);
    }
  }

  function p1_3_onPointerMove(event) {
    if (!isDragging || event.pointerId !== activePointerId || isCompletedFlash) {
      return;
    }

    const pos = p1_3_getPointerCoords(event);
    const moveDistSq = prevPointer ? p1_3_distSq(prevPointer, pos) : 0;

    if (moveDistSq > 9) {
      p1_3_emitSparks(pos.x, pos.y, 1);
    }

    p1_3_advanceAlongSegment(prevPointer || pos, pos);
    prevPointer = pos;
    currPointer = pos;
  }

  function p1_3_onPointerUp(event) {
    if (event.pointerId !== activePointerId) {
      return;
    }
    isDragging = false;
    activePointerId = null;
    prevPointer = null;
    currPointer = null;
    try {
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
    } catch {}
  }

  function p1_3_drawSmoothClosedPath(ctx, pts) {
    const n = pts.length;
    if (n < 3) {
      return;
    }
    const firstMidX = (pts[n - 1].x + pts[0].x) * 0.5;
    const firstMidY = (pts[n - 1].y + pts[0].y) * 0.5;
    ctx.beginPath();
    ctx.moveTo(firstMidX, firstMidY);
    for (let i = 0; i < n; i += 1) {
      const next = pts[(i + 1) % n];
      const midX = (pts[i].x + next.x) * 0.5;
      const midY = (pts[i].y + next.y) * 0.5;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
    }
    ctx.closePath();
  }

  function p1_3_drawCompletedChain(ctx, chainPts) {
    if (chainPts.length < 2) {
      return;
    }
    ctx.beginPath();
    ctx.moveTo(chainPts[0].x, chainPts[0].y);
    for (let i = 1; i < chainPts.length - 1; i += 1) {
      const midX = (chainPts[i].x + chainPts[i + 1].x) * 0.5;
      const midY = (chainPts[i].y + chainPts[i + 1].y) * 0.5;
      ctx.quadraticCurveTo(chainPts[i].x, chainPts[i].y, midX, midY);
    }
    const last = chainPts[chainPts.length - 1];
    ctx.lineTo(last.x, last.y);
  }

  function p1_3_bindEvents() {
    canvas.style.touchAction = "none";
    canvas.addEventListener("pointerdown", p1_3_onPointerDown);
    canvas.addEventListener("pointermove", p1_3_onPointerMove);
    canvas.addEventListener("pointerup", p1_3_onPointerUp);
    canvas.addEventListener("pointercancel", p1_3_onPointerUp);
  }

  function p1_3_unbindEvents() {
    canvas.style.touchAction = prevTouchAction;
    canvas.removeEventListener("pointerdown", p1_3_onPointerDown);
    canvas.removeEventListener("pointermove", p1_3_onPointerMove);
    canvas.removeEventListener("pointerup", p1_3_onPointerUp);
    canvas.removeEventListener("pointercancel", p1_3_onPointerUp);
  }

  p1_3_bindEvents();

  return {
    resize(nextWidth, nextHeight) {
      width = nextWidth;
      height = nextHeight;
      p1_3_updateGeometry();
    },

    update(deltaTime) {
      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const s = sparks[i];
        s.life += deltaTime;
        if (s.life >= s.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        s.x += s.vx * deltaTime;
        s.y += s.vy * deltaTime;
        s.vx *= 0.94;
        s.vy *= 0.94;
      }

      if (isCompletedFlash && !hasNotified) {
        flashElapsed += deltaTime;
        if (flashElapsed >= P1_3_FLASH_DURATION) {
          hasNotified = true;
          p1_3_unbindEvents();
          if (typeof onComplete === "function") {
            onComplete({
              center: { x: centerX, y: centerY },
              scale,
              points: points.map((pt) => ({ ...pt })),
              litOrder: [...litOrder]
            });
          }
        }
      }
    },

    render(ctx, elapsed) {
      if (points.length === 0) {
        return;
      }

      ctx.save();

      ctx.save();
      p1_3_drawSmoothClosedPath(ctx, points);
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = isCompletedFlash ? "rgba(255, 225, 232, 0.2)" : "rgba(240, 240, 240, 0.24)";
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.restore();

      const litSet = new Set(litOrder);
      for (let i = 0; i < points.length; i += 1) {
        const pt = points[i];
        const isLit = litSet.has(i);
        ctx.save();
        if (isLit) {
          ctx.shadowColor = isCompletedFlash
            ? "rgba(255, 212, 224, 0.9)"
            : "rgba(240, 240, 240, 0.85)";
          ctx.shadowBlur = isCompletedFlash ? 16 : 10;
          ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.shadowColor = "rgba(240, 240, 240, 0.35)";
          ctx.shadowBlur = 6;
          ctx.fillStyle = "rgba(240, 240, 240, 0.32)";
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (!isCompletedFlash && !isDragging) {
        const guideIdx = litOrder.length === 0 ? 0 : litOrder[litOrder.length - 1];
        const guidePt = points[guideIdx];
        const cycle = (elapsed * 0.9) % 1;
        const ringRadius = 5 + cycle * 17;
        const ringAlpha = (1 - cycle) * 0.58;
        ctx.save();
        ctx.strokeStyle = `rgba(245, 245, 245, ${ringAlpha.toFixed(3)})`;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(guidePt.x, guidePt.y, ringRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (litOrder.length >= 2) {
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        if (isCompletedFlash) {
          const t = Math.min(1, flashElapsed / P1_3_FLASH_DURATION);
          const surge = Math.sin(t * Math.PI);
          p1_3_drawSmoothClosedPath(ctx, points);
          ctx.shadowColor = `rgba(255, 205, 220, ${(0.85 * (0.6 + 0.4 * surge)).toFixed(3)})`;
          ctx.shadowBlur = 14 + 18 * surge;
          ctx.strokeStyle = `rgba(255, 244, 246, ${(0.9 + 0.1 * surge).toFixed(3)})`;
          ctx.lineWidth = 2.4 + 1.4 * surge;
          ctx.stroke();
        } else {
          const chainPts = litOrder.map((idx) => points[idx]);
          p1_3_drawCompletedChain(ctx, chainPts);
          ctx.shadowColor = "rgba(240, 240, 240, 0.78)";
          ctx.shadowBlur = 10;
          ctx.strokeStyle = "rgba(245, 245, 245, 0.92)";
          ctx.lineWidth = 2.2;
          ctx.stroke();
        }
        ctx.restore();
      }

      if (isDragging && currPointer && litOrder.length > 0 && !isCompletedFlash) {
        const lastPt = points[litOrder[litOrder.length - 1]];
        ctx.save();
        ctx.lineCap = "round";
        ctx.strokeStyle = "rgba(240, 240, 240, 0.55)";
        ctx.shadowColor = "rgba(240, 240, 240, 0.5)";
        ctx.shadowBlur = 8;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(lastPt.x, lastPt.y);
        ctx.lineTo(currPointer.x, currPointer.y);
        ctx.stroke();
        ctx.restore();
      }

      for (const s of sparks) {
        const alpha = 1 - s.life / s.maxLife;
        ctx.fillStyle = `rgba(255, 240, 244, ${(alpha * 0.9).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    },

    destroy() {
      p1_3_unbindEvents();
      const target = promptElement || document.getElementById("p1-2-prompt");
      if (target && target.parentNode) {
        target.parentNode.removeChild(target);
      }
    }
  };
}
