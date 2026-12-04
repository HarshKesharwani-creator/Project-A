const P2_1_GROW_DURATION = 2.4;
const P2_1_READY_TIME = 2.55;
const P2_1_BLOSSOM_COLORS = ["#ffb7c5", "#ffd1dc", "#ff9eb5"];

const P2_1_BRANCH_SPECS = [
  { p0: [0.96, 1.03], p1: [0.91, 0.72], p2: [0.93, 0.42], p3: [0.88, 0.14], w0: 11.5, w1: 3.4, t0: 0.0, t1: 0.56 },
  { p0: [0.89, 0.19], p1: [0.72, 0.08], p2: [0.46, 0.09], p3: [0.15, 0.07], w0: 4.4, w1: 1.4, t0: 0.36, t1: 0.86 },
  { p0: [0.89, 0.15], p1: [0.77, 0.06], p2: [0.60, 0.05], p3: [0.40, 0.04], w0: 3.5, w1: 1.2, t0: 0.42, t1: 0.84 },
  { p0: [0.90, 0.25], p1: [0.76, 0.14], p2: [0.54, 0.15], p3: [0.29, 0.12], w0: 3.4, w1: 1.1, t0: 0.46, t1: 0.90 },
  { p0: [0.27, 0.08], p1: [0.19, 0.06], p2: [0.11, 0.09], p3: [0.03, 0.12], w0: 1.8, w1: 0.8, t0: 0.72, t1: 0.96 },
  { p0: [0.90, 0.22], p1: [0.94, 0.13], p2: [0.96, 0.07], p3: [0.99, 0.04], w0: 2.8, w1: 1.0, t0: 0.44, t1: 0.82 },
  { p0: [0.74, 0.10], p1: [0.69, 0.05], p2: [0.64, 0.03], p3: [0.58, 0.03], w0: 1.8, w1: 0.8, t0: 0.56, t1: 0.88 },
  { p0: [0.58, 0.09], p1: [0.53, 0.04], p2: [0.47, 0.03], p3: [0.42, 0.05], w0: 1.7, w1: 0.8, t0: 0.62, t1: 0.92 },
  { p0: [0.44, 0.09], p1: [0.39, 0.04], p2: [0.33, 0.03], p3: [0.27, 0.05], w0: 1.6, w1: 0.8, t0: 0.66, t1: 0.95 },
  { p0: [0.66, 0.14], p1: [0.61, 0.15], p2: [0.56, 0.17], p3: [0.49, 0.16], w0: 1.6, w1: 0.8, t0: 0.64, t1: 0.94 },
  { p0: [0.80, 0.13], p1: [0.75, 0.16], p2: [0.70, 0.17], p3: [0.64, 0.18], w0: 1.7, w1: 0.8, t0: 0.58, t1: 0.90 },
  { p0: [0.93, 0.44], p1: [0.96, 0.36], p2: [0.98, 0.29], p3: [0.99, 0.23], w0: 2.2, w1: 0.9, t0: 0.35, t1: 0.72 }
];

const P2_1_ROSE_BED_SPECS = [
  { nx: 0.91, dy: 48, size: 12.5, tilt: -0.22, start: 0.22 },
  { nx: 0.85, dy: 34, size: 11.0, tilt: -0.30, start: 0.30 },
  { nx: 0.96, dy: 28, size: 10.5, tilt: 0.16, start: 0.26 },
  { nx: 0.79, dy: 26, size: 10.0, tilt: -0.26, start: 0.36 },
  { nx: 0.88, dy: 18, size: 9.2, tilt: 0.12, start: 0.40 },
  { nx: 0.72, dy: 20, size: 9.0, tilt: -0.20, start: 0.44 },
  { nx: 0.65, dy: 15, size: 8.2, tilt: -0.15, start: 0.48 },
  { nx: 0.95, dy: 14, size: 8.4, tilt: 0.22, start: 0.34 },
  { nx: 0.33, dy: 14, size: 7.8, tilt: 0.18, start: 0.54 },
  { nx: 0.24, dy: 20, size: 8.8, tilt: 0.24, start: 0.50 },
  { nx: 0.15, dy: 26, size: 9.6, tilt: 0.28, start: 0.46 },
  { nx: 0.08, dy: 18, size: 8.4, tilt: 0.20, start: 0.52 }
];

export function p2_1_createTree({ onTreeReady }) {
  let width = window.innerWidth;
  let height = window.innerHeight;
  let treeElapsed = 0;
  let readyFired = false;
  let isVortexActive = false;
  let vortexElapsed = 0;
  let treeAlpha = 1;
  let vortexCenter = { x: width * 0.52, y: height * 0.54 };
  let vortexSpawned = false;

  let branches = [];
  let blossoms = [];
  let roseBed = [];
  let fallingPetals = [];
  let vortexFragments = [];

  function p2_1_seeded(seed) {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  function p2_1_cubicPoint(p0, p1, p2, p3, t) {
    const u = 1 - t;
    const uu = u * u;
    const tt = t * t;
    const uuu = uu * u;
    const ttt = tt * t;
    return {
      x: uuu * p0[0] + 3 * uu * t * p1[0] + 3 * u * tt * p2[0] + ttt * p3[0],
      y: uuu * p0[1] + 3 * uu * t * p1[1] + 3 * u * tt * p2[1] + ttt * p3[1]
    };
  }

  function p2_1_buildGeometry() {
    const scaleFactor = Math.max(0.76, Math.min(1.15, width / 540));
    const segments = 20;

    branches = P2_1_BRANCH_SPECS.map((spec) => {
      const pts = [];
      for (let i = 0; i <= segments; i += 1) {
        const u = i / segments;
        const norm = p2_1_cubicPoint(spec.p0, spec.p1, spec.p2, spec.p3, u);
        pts.push({
          x: norm.x * width,
          y: norm.y * height,
          w: (spec.w0 + (spec.w1 - spec.w0) * u) * scaleFactor
        });
      }
      return {
        pts,
        t0: spec.t0,
        t1: spec.t1
      };
    });

    blossoms = [];
    let seed = 1;
    for (let bIdx = 1; bIdx < branches.length; bIdx += 1) {
      const br = branches[bIdx];
      const clusterCount = bIdx <= 3 ? 28 : 14;
      for (let i = 0; i < clusterCount; i += 1) {
        const idx = Math.min(
          br.pts.length - 1,
          Math.max(1, Math.floor(((i + 0.5) / clusterCount) * (br.pts.length - 1)))
        );
        const anchor = br.pts[idx];
        const r1 = p2_1_seeded(seed++);
        const r2 = p2_1_seeded(seed++);
        const r3 = p2_1_seeded(seed++);
        const r4 = p2_1_seeded(seed++);

        const spread = (bIdx <= 3 ? 26 : 18) * scaleFactor;
        const angle = r1 * Math.PI * 2;
        const dist = (0.2 + r2 * 0.8) * spread;
        const uBranch = idx / (br.pts.length - 1);
        const bloomAt = br.t0 + (br.t1 - br.t0) * Math.min(1, uBranch + 0.12);

        blossoms.push({
          x: anchor.x + Math.cos(angle) * dist,
          y: Math.max(6, anchor.y + Math.sin(angle) * dist * 0.65),
          radius: (3.2 + r3 * 4.4) * scaleFactor,
          color: P2_1_BLOSSOM_COLORS[Math.floor(r4 * P2_1_BLOSSOM_COLORS.length)],
          bloomStart: Math.min(0.95, bloomAt),
          phase: r1 * Math.PI * 2,
          hasCenter: r2 > 0.55
        });
      }
    }

    roseBed = P2_1_ROSE_BED_SPECS.map((spec, idx) => {
      const r1 = p2_1_seeded(400 + idx * 3);
      const baseX = spec.nx * width;
      const baseY = height + 4;
      const headY = height - spec.dy * scaleFactor;
      const headX = baseX + spec.tilt * 16 * scaleFactor;
      return {
        baseX,
        baseY,
        headX,
        headY,
        ctrlX: (baseX + headX) * 0.5 + (r1 - 0.5) * 10,
        ctrlY: (baseY + headY) * 0.5,
        size: spec.size * scaleFactor,
        start: spec.start,
        phase: idx * 0.75
      };
    });
  }

  function p2_1_spawnPetal(initial = false) {
    if (blossoms.length === 0) {
      return null;
    }
    const source = blossoms[Math.floor(Math.random() * blossoms.length)];
    return {
      x: source.x + (Math.random() - 0.5) * 14,
      y: initial ? Math.random() * height * 0.85 : source.y + Math.random() * 8,
      vx: -(4 + Math.random() * 14),
      vy: 22 + Math.random() * 24,
      swayFreq: 1.2 + Math.random() * 1.4,
      swayAmp: 10 + Math.random() * 16,
      phase: Math.random() * Math.PI * 2,
      rx: 2.3 + Math.random() * 1.9,
      ry: 1.2 + Math.random() * 1.1,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 2.4,
      alpha: 0.55 + Math.random() * 0.35,
      color: P2_1_BLOSSOM_COLORS[Math.floor(Math.random() * P2_1_BLOSSOM_COLORS.length)]
    };
  }

  function p2_1_buildVortexFragments() {
    if (vortexSpawned) {
      return;
    }
    vortexSpawned = true;
    vortexFragments = [];

    for (let i = 0; i < blossoms.length; i += 2) {
      const bl = blossoms[i];
      vortexFragments.push({
        x: bl.x,
        y: bl.y,
        color: bl.color,
        radius: Math.max(2, bl.radius * 0.68),
        releaseAt: 1.8 + Math.random() * 2.4,
        spinSpeed: 2.4 + Math.random() * 2.6,
        pullStrength: 0.55 + Math.random() * 0.5,
        alpha: 0.88
      });
    }

    for (const rb of roseBed) {
      for (let k = 0; k < 4; k += 1) {
        vortexFragments.push({
          x: rb.headX + (Math.random() - 0.5) * 10,
          y: rb.headY + (Math.random() - 0.5) * 8,
          color: k === 0 ? "#ff6b8b" : k === 3 ? "#39d98a" : "#ff2e55",
          radius: 2.4 + Math.random() * 1.8,
          releaseAt: 2.4 + Math.random() * 2.2,
          spinSpeed: 2.6 + Math.random() * 2.5,
          pullStrength: 0.6 + Math.random() * 0.45,
          alpha: 0.92
        });
      }
    }

    for (const br of branches) {
      for (let i = 0; i < br.pts.length; i += 3) {
        const pt = br.pts[i];
        vortexFragments.push({
          x: pt.x,
          y: pt.y,
          color: "#c98b9b",
          radius: 1.6 + Math.random() * 1.4,
          releaseAt: 2.8 + Math.random() * 2.0,
          spinSpeed: 2.5 + Math.random() * 2.2,
          pullStrength: 0.65 + Math.random() * 0.45,
          alpha: 0.72
        });
      }
    }
  }

  function p2_1_drawRoseBloom(ctx, x, y, radius, bloomT, swayX, alpha) {
    if (bloomT <= 0.02 || alpha <= 0.01) {
      return;
    }
    const r = radius * bloomT;
    ctx.save();
    ctx.translate(x + swayX, y);
    ctx.globalAlpha = alpha;
    ctx.shadowColor = "rgba(255, 46, 85, 0.55)";
    ctx.shadowBlur = 10;

    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      ctx.fillStyle = "#c8163b";
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.3, r * 0.56, r * 0.42, a, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + 0.85;
      ctx.fillStyle = "#ff2e55";
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * r * 0.22, Math.sin(a) * r * 0.18, r * 0.42, r * 0.32, a, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "#ff6b8b";
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.arc(0, -r * 0.04, r * 0.28, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffd1dc";
    ctx.beginPath();
    ctx.arc(-r * 0.06, -r * 0.08, r * 0.11, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  p2_1_buildGeometry();

  return {
    resize(nextWidth, nextHeight) {
      width = Math.max(1, nextWidth);
      height = Math.max(1, nextHeight);
      p2_1_buildGeometry();
    },

    setVortexTarget(x, y) {
      vortexCenter.x = x;
      vortexCenter.y = y;
    },

    triggerWindGust(target) {
      if (target) {
        vortexCenter.x = target.x;
        vortexCenter.y = target.y;
      }
      if (isVortexActive) {
        return;
      }
      isVortexActive = true;
      vortexElapsed = 0;
      p2_1_buildVortexFragments();
    },

    update(deltaTime) {
      treeElapsed += deltaTime;
      const growProgress = Math.min(1, treeElapsed / P2_1_GROW_DURATION);

      if (!readyFired && treeElapsed >= P2_1_READY_TIME) {
        readyFired = true;
        if (typeof onTreeReady === "function") {
          onTreeReady();
        }
      }

      if (growProgress >= 0.85 && !isVortexActive) {
        const targetPetals = Math.min(62, Math.max(40, Math.floor(width / 10)));
        while (fallingPetals.length < targetPetals) {
          const p = p2_1_spawnPetal(false);
          if (!p) break;
          fallingPetals.push(p);
        }
      }

      if (isVortexActive) {
        vortexElapsed += deltaTime;
        const dissolveT = Math.max(0, Math.min(1, (vortexElapsed - 2.2) / 3.4));
        treeAlpha = Math.max(0, 1 - dissolveT * dissolveT * (3 - 2 * dissolveT));

        const pullStrength = Math.min(1, vortexElapsed / 5.5);
        for (let i = fallingPetals.length - 1; i >= 0; i -= 1) {
          const pt = fallingPetals[i];
          const dx = vortexCenter.x - pt.x;
          const dy = vortexCenter.y - pt.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 6 && vortexElapsed > 6.5) {
            fallingPetals.splice(i, 1);
            continue;
          }
          const nx = dist > 0.1 ? dx / dist : 0;
          const ny = dist > 0.1 ? dy / dist : 0;
          const swirlSpeed = (70 + 380 * pullStrength) * deltaTime;
          const inwardSpeed = (30 + 240 * pullStrength) * deltaTime;
          pt.x += (nx * inwardSpeed - ny * swirlSpeed);
          pt.y += (ny * inwardSpeed + nx * swirlSpeed * 0.48);
          pt.rot += 5 * deltaTime;
        }

        const collapseBoost = vortexElapsed > 6.0 ? 1 + (vortexElapsed - 6.0) * 1.4 : 1;
        for (let i = vortexFragments.length - 1; i >= 0; i -= 1) {
          const fg = vortexFragments[i];
          if (vortexElapsed < fg.releaseAt) {
            continue;
          }
          const dx = vortexCenter.x - fg.x;
          const dy = vortexCenter.y - fg.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 5) {
            vortexFragments.splice(i, 1);
            continue;
          }
          const nx = dx / dist;
          const ny = dy / dist;
          const age = vortexElapsed - fg.releaseAt;
          const speedRamp = Math.min(1, age / 2.2);
          const swirl = (90 + 340 * speedRamp) * fg.spinSpeed * 0.35 * collapseBoost * deltaTime;
          const inward = (45 + 240 * speedRamp) * fg.pullStrength * collapseBoost * deltaTime;

          fg.x += nx * inward - ny * swirl;
          fg.y += ny * inward + nx * swirl * 0.52;
        }
        return;
      }

      for (let i = fallingPetals.length - 1; i >= 0; i -= 1) {
        const pt = fallingPetals[i];
        pt.phase += pt.swayFreq * deltaTime;
        pt.x += (pt.vx + Math.sin(pt.phase) * pt.swayAmp) * deltaTime;
        pt.y += pt.vy * deltaTime;
        pt.rot += pt.vr * deltaTime;

        if (pt.y > height + 18 || pt.x < -24) {
          const respawned = p2_1_spawnPetal(false);
          if (respawned) {
            fallingPetals[i] = respawned;
          }
        }
      }
    },

    render(ctx, elapsed) {
      if (treeAlpha <= 0.005 && fallingPetals.length === 0 && vortexFragments.length === 0) {
        return;
      }

      const growProgress = Math.min(1, treeElapsed / P2_1_GROW_DURATION);

      ctx.save();
      if (treeElapsed < 1.25 && !isVortexActive) {
        const rootX = width * 0.945;
        const rootY = height - 6;
        const seedFade = Math.max(0, 1 - treeElapsed / 1.25);
        const seedRadius = 24 + 14 * (1 - seedFade);
        ctx.save();
        const seedAura = ctx.createRadialGradient(rootX, rootY, 2, rootX, rootY, seedRadius);
        seedAura.addColorStop(0, `rgba(255, 175, 200, ${(0.62 * seedFade).toFixed(3)})`);
        seedAura.addColorStop(1, "rgba(255, 110, 150, 0)");
        ctx.fillStyle = seedAura;
        ctx.beginPath();
        ctx.arc(rootX, rootY, seedRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (treeAlpha > 0.005) {
        const pullScale = isVortexActive ? 0.85 + 0.15 * treeAlpha : 1;
        const pullShiftX = isVortexActive ? (vortexCenter.x - width * 0.72) * (1 - treeAlpha) * 0.25 : 0;

        ctx.save();
        ctx.translate(pullShiftX, 0);
        ctx.globalAlpha = treeAlpha;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.shadowColor = "rgba(218, 138, 158, 0.34)";
        ctx.shadowBlur = 10;
        ctx.strokeStyle = "rgba(112, 76, 86, 0.92)";

        for (const br of branches) {
          if (growProgress <= br.t0) {
            continue;
          }
          const localT = Math.min(1, (growProgress - br.t0) / Math.max(0.01, br.t1 - br.t0));
          const easedT = 1 - Math.pow(1 - localT, 2);
          const exactEnd = easedT * (br.pts.length - 1);
          const wholeIdx = Math.floor(exactEnd);

          for (let i = 0; i < wholeIdx; i += 1) {
            const a = br.pts[i];
            const b = br.pts[i + 1];
            ctx.lineWidth = (a.w + b.w) * 0.5 * pullScale;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }

          if (wholeIdx < br.pts.length - 1) {
            const frac = exactEnd - wholeIdx;
            const a = br.pts[wholeIdx];
            const b = br.pts[wholeIdx + 1];
            ctx.lineWidth = (a.w + (b.w - a.w) * frac * 0.5) * pullScale;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(a.x + (b.x - a.x) * frac, a.y + (b.y - a.y) * frac);
            ctx.stroke();
          }
        }

        for (const bl of blossoms) {
          if (growProgress <= bl.bloomStart) {
            continue;
          }
          const bloomT = Math.min(1, (growProgress - bl.bloomStart) / 0.24);
          const scale = 1 - Math.pow(1 - bloomT, 3);
          const twinkle = 0.85 + 0.15 * Math.sin(elapsed * 1.4 + bl.phase);
          const r = bl.radius * scale;

          ctx.save();
          ctx.globalAlpha = 0.82 * scale * twinkle * treeAlpha;
          ctx.fillStyle = bl.color;
          ctx.shadowColor = bl.color;
          ctx.shadowBlur = 11;
          ctx.beginPath();
          ctx.arc(bl.x, bl.y, r, 0, Math.PI * 2);
          ctx.fill();

          if (bl.hasCenter && scale > 0.6) {
            ctx.globalAlpha = 0.65 * scale * treeAlpha;
            ctx.fillStyle = "#fff1f5";
            ctx.shadowBlur = 4;
            ctx.beginPath();
            ctx.arc(bl.x, bl.y, r * 0.34, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
        ctx.restore();

        for (const rb of roseBed) {
          if (growProgress <= rb.start) {
            continue;
          }
          const stemT = Math.min(1, (growProgress - rb.start) / 0.28);
          const stemEase = 1 - Math.pow(1 - stemT, 2);
          const bloomT = Math.max(0, Math.min(1, (growProgress - (rb.start + 0.16)) / 0.32));
          const bloomEase = 1 - Math.pow(1 - bloomT, 3);
          const swayX = Math.sin(elapsed * 1.5 + rb.phase) * 1.5;

          const curX = (1 - stemEase) * (1 - stemEase) * rb.baseX
            + 2 * (1 - stemEase) * stemEase * rb.ctrlX
            + stemEase * stemEase * (rb.headX + swayX);
          const curY = (1 - stemEase) * (1 - stemEase) * rb.baseY
            + 2 * (1 - stemEase) * stemEase * rb.ctrlY
            + stemEase * stemEase * rb.headY;

          ctx.save();
          ctx.globalAlpha = treeAlpha * 0.92;
          ctx.strokeStyle = "#2b9e66";
          ctx.shadowColor = "rgba(57, 217, 138, 0.45)";
          ctx.shadowBlur = 6;
          ctx.lineWidth = Math.max(1.4, rb.size * 0.16);
          ctx.beginPath();
          ctx.moveTo(rb.baseX, rb.baseY);
          ctx.quadraticCurveTo(rb.ctrlX + swayX * 0.5, rb.ctrlY, curX, curY);
          ctx.stroke();

          if (stemEase > 0.45) {
            const leafScale = Math.min(1, (stemEase - 0.45) / 0.45);
            const lx = (rb.baseX + curX) * 0.5;
            const ly = (rb.baseY + curY) * 0.5 + 2;
            ctx.fillStyle = "#39d98a";
            ctx.beginPath();
            ctx.ellipse(lx - 4 * leafScale, ly, 5.5 * leafScale, 2.3 * leafScale, -0.55, 0, Math.PI * 2);
            ctx.ellipse(lx + 4 * leafScale, ly - 2, 5.2 * leafScale, 2.1 * leafScale, 0.55, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          p2_1_drawRoseBloom(ctx, rb.headX, rb.headY, rb.size, bloomEase, swayX, treeAlpha * 0.95);
        }
      }

      for (const fg of vortexFragments) {
        if (vortexElapsed < fg.releaseAt) {
          continue;
        }
        ctx.save();
        ctx.globalAlpha = fg.alpha;
        ctx.fillStyle = fg.color;
        ctx.shadowColor = fg.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(fg.x, fg.y, fg.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (const pt of fallingPetals) {
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.globalAlpha = pt.alpha;
        ctx.fillStyle = pt.color;
        ctx.shadowColor = pt.color;
        ctx.shadowBlur = 7;
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.rx, pt.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    },

    destroy() {
      branches = [];
      blossoms = [];
      roseBed = [];
      fallingPetals = [];
      vortexFragments = [];
    }
  };
}
