const P1_4_STAND_TEMPLATE = [
  { art: "       .--.      .--.       _.._   _.._   ", mask: "       HHHH      HHHH       RRRR   RRRR   " },
  { art: "      ( () )____( () )    .'@@@@'.'@@@@'. ", mask: "      HHHHHHHHHHHHHHHH    RRRRRRRRRRRRRRR " },
  { art: "      /              \\   /@@(%)@@@@@(%)@@\\", mask: "      HHHHHHHHHHHHHHHH   RRRPPPRRRRRPPPRRR" },
  { art: "     |    o      o    |  \\@@\\@/@@_.._@/@@/", mask: "     HHHHHHHHHHHHHHHHHH  RRRPGPRRRRRRPGPRR" },
  { art: "     |      (__)      |   '.\\V/.'@@@@'.\\' ", mask: "     HHHHHHHHHHHHHHHHHH   RRRGGRRRRRRRRGR " },
  { art: "     |     \\____/     |    \\|//@@(%)@@@\\  ", mask: "     HHHHHHHHHHHHHHHHHH    GGGRRRPPPRRRR  " },
  { art: "      \\              /  ,-.\\ \\@@\\@/@@@/,-.", mask: "      HHHHHHHHHHHHHHHH  GGGG GRRRPGPRRRGGG" },
  { art: "       '--.------.--'   \\_ '\\\\'.\\V/.'//_/", mask: "       HHHHHHHHHHHHHH   GG GGGGRRRGGRRGGGG" },
  { art: "     .---/   __   \\--.    '-\\  \\\\|// /-'  ", mask: "     BBBBBBBBBBBBBBBBB    GGG  GGGGG GGG  " },
  { art: "    /   /   /  \\   \\  \\_________(_)       ", mask: "    BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB       " },
  { art: "   |   |   | () |   |  \\-------' |        ", mask: "   BBBBBBBBBBBBBBBBBBBBBBBBBBBBB G        " },
  { art: "   |   |   |    |   |            /        ", mask: "   BBBBBBBBBBBBBBBBBB            G        " },
  { art: "    \\__|    \\__/    |                     ", mask: "    BBBBBBBBBBBBBBBBB                     " },
  { art: "       \\            /                     ", mask: "       BBBBBBBBBBBBBB                     " },
  { art: "        '.________.'                      ", mask: "        BBBBBBBBBBBB                      " },
  { art: "        /   .----.   \\                    ", mask: "        LLLLLLLLLLLLLL                    " },
  { art: "       /   /      \\   \\                   ", mask: "       LLLLLLLLLLLLLLLL                   " },
  { art: "      |   |        |   |                  ", mask: "      LLLLLLLLLLLLLLLLLL                  " },
  { art: "      |   |        |   |                  ", mask: "      LLLLLLLLLLLLLLLLLL                  " },
  { art: "      |   |        |   |                  ", mask: "      LLLLLLLLLLLLLLLLLL                  " },
  { art: "     (_____)      (_____)                 ", mask: "     LLLLLLLLLLLLLLLLLLLL                 " },
  { art: "      '---'        '---'                  ", mask: "      LLLLLLLLLLLLLLLLLL                  " }
];

const P1_4_KNEEL_TEMPLATE = [
  { art: "                                          ", mask: "                                          " },
  { art: "                                          ", mask: "                                          " },
  { art: "                            _.._   _.._   ", mask: "                            RRRR   RRRR   " },
  { art: "                          .'@@@@'.'@@@@'. ", mask: "                          RRRRRRRRRRRRRRR " },
  { art: "          .--.      .--. /@@(%)@@@@@(%)@@\\", mask: "          HHHH      HHHH RRRPPPRRRRRPPPRRR" },
  { art: "         ( () )____( () )\\@@\\@/@@_.._@/@@/", mask: "         HHHHHHHHHHHHHHHHRRRPGPRRRRRRPGPRR" },
  { art: "         /              \\ '.\\V/.'@@@@'.\\' ", mask: "         HHHHHHHHHHHHHHHH RRRGGRRRRRRRRGR " },
  { art: "        |    ^      ^    | \\|//@@(%)@@@\\  ", mask: "        HHHHHHHHHHHHHHHHHH GGGRRRPPPRRRR  " },
  { art: "        |      (__)      |,-.\\@@\\@/@@@/,-.", mask: "        HHHHHHHHHHHHHHHHHHGGGRRRPGPRRRRGGG" },
  { art: "        |     \\____/     |\\_'\\\\'.\\V/.'//_/", mask: "        HHHHHHHHHHHHHHHHHHGGGGGGRRRGGRGGGG" },
  { art: "         \\              /   '-\\  \\\\|// /-' ", mask: "         HHHHHHHHHHHHHHHH   GGG  GGGGG GGG " },
  { art: "          '--.------.--'________(_)       ", mask: "          HHHHHHHHHHHHHHBBBBBBBBBBB       " },
  { art: "        .---/   __   \\---------' |        ", mask: "        BBBBBBBBBBBBBBBBBBBBBBBB G        " },
  { art: "       /   /   /  \\   |          /        ", mask: "       BBBBBBBBBBBBBBBB          G        " },
  { art: "      |   (____) ()   |                   ", mask: "      BBBBBBBBBBBBBBBBB                   " },
  { art: "       \\_______/\\____/                    ", mask: "       BBBBBBBBBBBBBBB                    " },
  { art: "      .---/    .-----.                    ", mask: "      LLLLLLLLLLLLLLLL                    " },
  { art: "     /   '----/   _   \\                   ", mask: "     LLLLLLLLLLLLLLLLLL                   " },
  { art: "    |   .____/   / \\   |                  ", mask: "    LLLLLLLLLLLLLLLLLLLL                  " },
  { art: "   (___/        /  |   |                  ", mask: "   LLLLL        LLLLLLLL                  " },
  { art: "    '---'         (_____)                 ", mask: "    LLLLL         LLLLLLL                 " },
  { art: "                   '---'                  ", mask: "                   LLLLL                  " }
];

const P1_4_COLOR_MAP = {
  H: "#7ec8ff",
  B: "#7ec8ff",
  L: "#7ec8ff",
  R: "#ff2e55",
  P: "#ff6b8b",
  G: "#39d98a"
};

const P1_4_GLOW_MAP = {
  H: "rgba(110, 195, 255, 0.58)",
  B: "rgba(110, 195, 255, 0.58)",
  L: "rgba(110, 195, 255, 0.58)",
  R: "rgba(255, 46, 85, 0.84)",
  P: "rgba(255, 107, 139, 0.94)",
  G: "rgba(57, 217, 138, 0.72)"
};

const P1_4_MAX_DELAY = 0.25;
const P1_4_MOVE_DURATION = 1.1;
const P1_4_SETTLE_TIME = P1_4_MAX_DELAY + P1_4_MOVE_DURATION;
const P1_4_KNEEL_START = 2.0;
const P1_4_KNEEL_DURATION = 1.65;
const P1_4_KNEEL_END = P1_4_KNEEL_START + P1_4_KNEEL_DURATION;

export function p1_4_createMorph({ canvas, traceData, onComplete }) {
  let width = window.innerWidth;
  let height = window.innerHeight;
  let fontSize = 12;
  let lineHeight = 16;
  let charWidth = 7.2;
  let centerX = width * 0.5;
  let centerY = height * 0.48;

  let particles = [];
  let morphElapsed = 0;
  let hasCompleted = false;
  let isFadingOut = false;
  let fadeElapsed = 0;
  let fadeDuration = 0.9;
  let fadeFactor = 1;
  let fadeCallback = null;
  let fadeDriftY = 0;

  function p1_4_computeLayout(nextWidth, nextHeight) {
    width = Math.max(1, nextWidth || window.innerWidth);
    height = Math.max(1, nextHeight || window.innerHeight);

    centerX = width * 0.5;
    centerY = height * 0.48;

    fontSize = Math.max(8.2, Math.min(width / 44, height / 29, 14.5));
    lineHeight = Math.round(fontSize * 1.28);

    const ctx = canvas ? canvas.getContext("2d") : null;
    if (ctx) {
      ctx.save();
      ctx.font = `${fontSize}px "Courier New", Courier, monospace`;
      charWidth = ctx.measureText("M").width;
      ctx.restore();
    } else {
      charWidth = fontSize * 0.6;
    }
  }

  function p1_4_extractCells(template) {
    const rowCount = template.length;
    const colCount = template[0].art.length;
    const startY = centerY - ((rowCount - 1) * lineHeight) * 0.5;
    const startX = centerX - ((colCount - 1) * charWidth) * 0.5;
    const cells = [];

    for (let row = 0; row < rowCount; row += 1) {
      const { art, mask } = template[row];
      for (let col = 0; col < art.length; col += 1) {
        const ch = art[col];
        if (ch === " ") {
          continue;
        }
        const rawMask = mask[col];
        const colorKey = rawMask && rawMask !== " " ? rawMask : "B";
        const groupKey = colorKey === "P" ? "R" : colorKey;
        const isRoseOffer = colorKey === "R" || colorKey === "P" || colorKey === "G" || (row >= 11 && row <= 12 && col >= 28);
        cells.push({
          row,
          col,
          ch,
          colorKey,
          groupKey,
          isRoseOffer,
          x: startX + col * charWidth,
          y: startY + row * lineHeight
        });
      }
    }
    return cells;
  }

  function p1_4_buildParticles() {
    const sourcePoints = traceData && Array.isArray(traceData.points) && traceData.points.length > 0
      ? traceData.points
      : null;

    const standCells = p1_4_extractCells(P1_4_STAND_TEMPLATE);
    const kneelCells = p1_4_extractCells(P1_4_KNEEL_TEMPLATE);

    const groups = ["H", "B", "L", "R", "G"];
    const standByGroup = { H: [], B: [], L: [], R: [], G: [] };
    const kneelByGroup = { H: [], B: [], L: [], R: [], G: [] };

    for (const c of standCells) {
      standByGroup[c.groupKey].push(c);
    }
    for (const c of kneelCells) {
      kneelByGroup[c.groupKey].push(c);
    }

    const nextParticles = [];
    let cellIndex = 0;

    for (const groupKey of groups) {
      const sList = standByGroup[groupKey];
      const kList = kneelByGroup[groupKey];
      const maxLen = Math.max(sList.length, kList.length);

      for (let i = 0; i < maxLen; i += 1) {
        const sCell = sList[i] || sList[sList.length - 1];
        const kCell = kList[i] || kList[kList.length - 1];
        const hasStand = i < sList.length;
        const hasKneel = i < kList.length;

        let originX = centerX;
        let originY = centerY;

        if (sourcePoints) {
          const pt = sourcePoints[cellIndex % sourcePoints.length];
          const jitterAngle = (cellIndex * 2.39996) % (Math.PI * 2);
          const jitterRadius = 4 + (cellIndex % 7) * 2.5;
          originX = pt.x + Math.cos(jitterAngle) * jitterRadius;
          originY = pt.y + Math.sin(jitterAngle) * jitterRadius;
        } else {
          const angle = (cellIndex * 2.39996) % (Math.PI * 2);
          const radius = Math.min(width, height) * 0.24;
          originX = centerX + Math.cos(angle) * radius;
          originY = centerY + Math.sin(angle) * radius;
        }

        const rowRatio = sCell.row / Math.max(1, P1_4_STAND_TEMPLATE.length - 1);
        const delay = (rowRatio * 0.65 + Math.random() * 0.35) * P1_4_MAX_DELAY;

        nextParticles.push({
          standRow: sCell.row,
          standCol: sCell.col,
          kneelRow: kCell.row,
          kneelCol: kCell.col,
          standCh: sCell.ch,
          kneelCh: kCell.ch,
          standColorKey: sCell.colorKey,
          kneelColorKey: kCell.colorKey,
          hasStand,
          hasKneel,
          isRoseOffer: kCell.isRoseOffer,
          originX,
          originY,
          standX: sCell.x,
          standY: sCell.y,
          kneelX: kCell.x,
          kneelY: kCell.y,
          x: originX,
          y: originY,
          ch: hasStand ? sCell.ch : kCell.ch,
          colorKey: hasStand ? sCell.colorKey : kCell.colorKey,
          alpha: hasStand ? 0.25 : 0,
          delay
        });

        cellIndex += 1;
      }
    }

    particles = nextParticles;
  }

  function p1_4_retargetParticles() {
    const rowCount = P1_4_STAND_TEMPLATE.length;
    const colCount = P1_4_STAND_TEMPLATE[0].art.length;
    const startY = centerY - ((rowCount - 1) * lineHeight) * 0.5;
    const startX = centerX - ((colCount - 1) * charWidth) * 0.5;

    for (const p of particles) {
      p.standX = startX + p.standCol * charWidth;
      p.standY = startY + p.standRow * lineHeight;
      p.kneelX = startX + p.kneelCol * charWidth;
      p.kneelY = startY + p.kneelRow * lineHeight;
    }
  }

  p1_4_computeLayout(width, height);
  p1_4_buildParticles();

  function p1_4_update(dt) {
    morphElapsed += dt;

    if (morphElapsed < P1_4_KNEEL_START) {
      for (const p of particles) {
        if (!p.hasStand) {
          p.alpha = 0;
          continue;
        }
        const localElapsed = morphElapsed - p.delay;
        if (localElapsed <= 0) {
          p.x = p.originX;
          p.y = p.originY;
          p.alpha = 0.25;
          continue;
        }
        const rawT = Math.min(1, localElapsed / P1_4_MOVE_DURATION);
        if (rawT >= 1) {
          p.x = p.standX;
          p.y = p.standY;
          p.alpha = 1;
        } else {
          const eased = 1 - Math.pow(1 - rawT, 3);
          p.x = p.originX + (p.standX - p.originX) * eased;
          p.y = p.originY + (p.standY - p.originY) * eased;
          p.alpha = 0.25 + 0.75 * rawT;
        }
        p.ch = p.standCh;
        p.colorKey = p.standColorKey;
      }
    } else if (morphElapsed < P1_4_KNEEL_END) {
      const kRaw = (morphElapsed - P1_4_KNEEL_START) / P1_4_KNEEL_DURATION;
      const kEased = kRaw < 0.5
        ? 4 * kRaw * kRaw * kRaw
        : 1 - Math.pow(-2 * kRaw + 2, 3) / 2;

      for (const p of particles) {
        p.x = p.standX + (p.kneelX - p.standX) * kEased;
        p.y = p.standY + (p.kneelY - p.standY) * kEased;

        if (!p.hasStand && p.hasKneel) {
          p.alpha = kEased;
          p.ch = p.kneelCh;
          p.colorKey = p.kneelColorKey;
        } else if (p.hasStand && !p.hasKneel) {
          p.alpha = 1 - kEased;
          p.ch = p.standCh;
          p.colorKey = p.standColorKey;
        } else {
          p.alpha = 1;
          p.ch = kRaw >= 0.5 ? p.kneelCh : p.standCh;
          p.colorKey = kRaw >= 0.5 ? p.kneelColorKey : p.standColorKey;
        }
      }
    } else {
      for (const p of particles) {
        if (!p.hasKneel) {
          p.alpha = 0;
          continue;
        }
        p.x = p.kneelX;
        p.y = p.kneelY;
        p.alpha = 1;
        p.ch = p.kneelCh;
        p.colorKey = p.kneelColorKey;
      }
    }

    if (!hasCompleted && morphElapsed >= P1_4_KNEEL_END + 0.15) {
      hasCompleted = true;
      if (typeof onComplete === "function") {
        onComplete();
      }
    }

    if (isFadingOut) {
      fadeElapsed += dt;
      const t = Math.min(1, fadeElapsed / fadeDuration);
      fadeFactor = 1 - t * t * (3 - 2 * t);
      fadeDriftY -= 16 * dt;
      if (t >= 1 && fadeCallback) {
        const cb = fadeCallback;
        fadeCallback = null;
        cb();
      }
    }
  }

  function p1_4_getOfferBobY() {
    return morphElapsed >= P1_4_KNEEL_END
      ? Math.sin((morphElapsed - P1_4_KNEEL_END) * 2.2) * 1.6
      : 0;
  }

  function p1_4_getRoseBounds() {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    const offerBobY = p1_4_getOfferBobY();

    for (const p of particles) {
      if (!p.hasKneel || (p.kneelColorKey !== "R" && p.kneelColorKey !== "P")) {
        continue;
      }
      const py = p.y + (p.isRoseOffer ? offerBobY : 0) + fadeDriftY;
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }

    if (!Number.isFinite(minX)) {
      return { x: centerX + charWidth * 11, y: centerY - lineHeight * 3, radius: 40 };
    }

    const rx = (minX + maxX) * 0.5;
    const ry = (minY + maxY) * 0.5;
    const span = Math.max(maxX - minX, maxY - minY);
    return {
      x: rx,
      y: ry,
      radius: Math.max(34, span * 0.58)
    };
  }

  function p1_4_getBearBounds() {
    const rowCount = P1_4_KNEEL_TEMPLATE.length;
    const startY = centerY - ((rowCount - 1) * lineHeight) * 0.5;
    const bottomY = startY + (rowCount - 1) * lineHeight + lineHeight * 0.6;
    return {
      centerX,
      centerY,
      bottomY
    };
  }

  function p1_4_draw(ctx, elapsed = 0) {
    if (fadeFactor <= 0.005) {
      return;
    }

    ctx.save();
    ctx.globalAlpha = 1;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `${fontSize}px "Courier New", Courier, monospace`;

    const settledPulse = morphElapsed >= P1_4_SETTLE_TIME
      ? 0.5 + 0.5 * Math.sin(elapsed * 1.9)
      : 0;
    const offerBobY = p1_4_getOfferBobY();

    for (const p of particles) {
      if (p.alpha <= 0.01) {
        continue;
      }
      const drawY = p.y + (p.isRoseOffer ? offerBobY : 0) + fadeDriftY;
      ctx.globalAlpha = p.alpha * fadeFactor;
      ctx.fillStyle = P1_4_COLOR_MAP[p.colorKey] || P1_4_COLOR_MAP.B;
      ctx.shadowColor = P1_4_GLOW_MAP[p.colorKey] || P1_4_GLOW_MAP.B;
      ctx.shadowBlur = (p.colorKey === "R" || p.colorKey === "P")
        ? 11 + 6 * settledPulse
        : p.colorKey === "G"
          ? 7 + 3 * settledPulse
          : 6 + 3 * settledPulse;
      ctx.fillText(p.ch, p.x, drawY);
    }

    ctx.restore();
  }

  return {
    resize(nextWidth, nextHeight) {
      p1_4_computeLayout(nextWidth, nextHeight);
      if (particles.length === 0) {
        p1_4_buildParticles();
      } else {
        p1_4_retargetParticles();
      }
    },

    getRoseBounds: p1_4_getRoseBounds,
    getBearBounds: p1_4_getBearBounds,

    fadeOut(duration = 0.9, onDone = null) {
      if (isFadingOut) {
        return;
      }
      isFadingOut = true;
      fadeElapsed = 0;
      fadeDuration = Math.max(0.1, duration);
      fadeCallback = typeof onDone === "function" ? onDone : null;
    },

    update: p1_4_update,
    draw: p1_4_draw,
    render: p1_4_draw,

    destroy() {
      particles = [];
      fadeCallback = null;
    }
  };
}
