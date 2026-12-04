const P3_3_CONFIG = {
  ROTATE_90_CW: false,
  ROTATE_90_CCW: true,
  UNDERLAY_REALISM: 0.34,
  ASCII_COLOR_MODE: "tinted",
  EYE_CONFIG: {
    leftEye: { x: 0.602, y: 0.342, rx: 0.042, ry: 0.025, angle: -0.06 },
    rightEye: { x: 0.772, y: 0.330, rx: 0.042, ry: 0.025, angle: -0.06 },
    maxShiftX: 0.20,
    maxShiftY: 0.14,
    eyeClarityBoost: 0.18
  }
};

const P3_3_IMAGE_SOURCES = [
  "assets/images/photo2.png",
  "assets/images/photo2.jpg",
  "assets/images/photo2.webp",
  "assets/photo2.png",
  "assets/photo2.jpg",
  "assets/photo2.webp",
  "assets/images/photo1.jpg"
];

const P3_3_ASCII_RAMP = " .,:;i1tfLCG08@#";
const P3_3_COMPLETE_TIME = 5.8;
const P3_3_SNAP_PX = 14;
const P3_3_MORPH_DURATION = 0.42;
const P3_3_INACTIVITY_DELAY = 3.5;

let p3_3_preloadCache = null;

function p3_3_clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

function p3_3_smoothstep(edge0, edge1, x) {
  const t = p3_3_clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function p3_3_isEyeDebugEnabled() {
  try {
    if (typeof window !== "undefined" && window.location && window.location.search) {
      return new URLSearchParams(window.location.search).get("debug") === "eyes";
    }
  } catch {
    return false;
  }
  return false;
}

function p3_3_scheduleIdle(fn) {
  if (typeof window !== "undefined" && typeof window.requestIdleCallback === "function") {
    return { type: "ric", id: window.requestIdleCallback(() => fn(), { timeout: 90 }) };
  }
  return { type: "timeout", id: setTimeout(fn, 0) };
}

function p3_3_cancelIdle(handle) {
  if (!handle) return;
  if (handle.type === "ric" && typeof window !== "undefined" && typeof window.cancelIdleCallback === "function") {
    window.cancelIdleCallback(handle.id);
  } else {
    clearTimeout(handle.id);
  }
}

function p3_3_createLedSprite(coreRgb, haloRgb) {
  const size = 20;
  const half = size * 0.5;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const gCtx = c.getContext("2d");
  const grad = gCtx.createRadialGradient(half, half, 0.35, half, half, half);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.20, `rgba(${coreRgb},0.94)`);
  grad.addColorStop(0.46, `rgba(${haloRgb},0.42)`);
  grad.addColorStop(0.78, `rgba(${haloRgb},0.08)`);
  grad.addColorStop(1, `rgba(${haloRgb},0)`);
  gCtx.fillStyle = grad;
  gCtx.fillRect(0, 0, size, size);
  return c;
}

function p3_3_pickSpriteKey(r, g, b, lum) {
  if (P3_3_CONFIG.ASCII_COLOR_MODE === "mono") {
    return lum > 0.72 ? "rosePink" : "pureWhite";
  }
  if (r > b + 36 && g > b + 20 && r > 155) return "warmGold";
  if (r > g + 26 && b > g + 8) return "rosePink";
  if (r > b + 22 && r > 125) return "peachSkin";
  return lum > 0.65 ? "pureWhite" : "silverMist";
}

function p3_3_formatGlyphStyle(r, g, b, lum0, finalLum) {
  if (P3_3_CONFIG.ASCII_COLOR_MODE === "mono") {
    const v = Math.round(p3_3_clamp(finalLum, 36, 255));
    const pinkMix = p3_3_smoothstep(205, 255, v) * 0.25;
    const cr = Math.round(v + (255 - v) * pinkMix);
    const cg = Math.round(v + (216 - v) * pinkMix);
    const cb = Math.round(Math.min(255, v + 8) + (226 - Math.min(255, v + 8)) * pinkMix);
    return `rgb(${cr},${cg},${cb})`;
  }

  const gain = p3_3_clamp(finalLum / Math.max(12, lum0), 0.35, 2.25);
  const cr = Math.round(p3_3_clamp(r * gain, 0, 255));
  const cg = Math.round(p3_3_clamp(g * gain, 0, 255));
  const cb = Math.round(p3_3_clamp(b * gain, 0, 255));
  return `rgb(${cr},${cg},${cb})`;
}

function p3_3_evalEyeAperture(bu, bv, eye) {
  const angle = eye.angle || 0;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const dx = bu - eye.x;
  const dy = bv - eye.y;
  const u = (dx * cosA + dy * sinA) / eye.rx;
  const v = (-dx * sinA + dy * cosA) / eye.ry;
  const taper = Math.max(0.14, 1 - u * u * 0.55);
  const r = Math.hypot(u, v / taper);
  return { u, v, taper, r };
}

function p3_3_classifyEyeCell(bu, bv) {
  const { leftEye, rightEye } = P3_3_CONFIG.EYE_CONFIG;
  const items = [
    { side: "left", eye: leftEye },
    { side: "right", eye: rightEye }
  ];
  for (const item of items) {
    const m = p3_3_evalEyeAperture(bu, bv, item.eye);
    if (m.r <= 1.0) {
      const feather = 1 - p3_3_smoothstep(0.74, 1.0, m.r);
      if (feather > 0.10) {
        return { side: item.side, eye: item.eye, feather };
      }
    }
  }
  return null;
}

function p3_3_drawFallbackPortrait(ctx, w, h) {
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = "#2b1d26";
  ctx.beginPath();
  ctx.ellipse(w * 0.66, h * 0.44, w * 0.25, h * 0.36, 0.08, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#c91e6b";
  ctx.beginPath();
  ctx.moveTo(w * 0.26, h * 0.98);
  ctx.quadraticCurveTo(w * 0.34, h * 0.54, w * 0.64, h * 0.54);
  ctx.quadraticCurveTo(w * 0.88, h * 0.56, w * 0.94, h * 0.98);
  ctx.closePath();
  ctx.fill();

  const faceGrad = ctx.createRadialGradient(w * 0.67, h * 0.37, w * 0.03, w * 0.67, h * 0.38, w * 0.19);
  faceGrad.addColorStop(0, "#f2d8ce");
  faceGrad.addColorStop(0.75, "#c99f90");
  faceGrad.addColorStop(1, "#6b4d44");
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.ellipse(w * 0.67, h * 0.38, w * 0.14, h * 0.20, 0, 0, Math.PI * 2);
  ctx.fill();

  const { leftEye, rightEye } = P3_3_CONFIG.EYE_CONFIG;
  for (const eye of [leftEye, rightEye]) {
    const ecx = eye.x * w;
    const ecy = eye.y * h;
    const erx = eye.rx * w;
    const ery = eye.ry * h;
    ctx.fillStyle = "#e4dad6";
    ctx.beginPath();
    ctx.ellipse(ecx, ecy, erx, ery, eye.angle || 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3b2722";
    ctx.beginPath();
    ctx.arc(ecx, ecy, Math.max(1.5, ery * 0.82), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#c97482";
  ctx.beginPath();
  ctx.ellipse(w * 0.67, h * 0.48, w * 0.045, h * 0.015, 0, 0, Math.PI * 2);
  ctx.fill();
}

function p3_3_computeSubjectMask(rgba, w, h) {
  const total = w * h;
  const mask = new Float32Array(total);

  let borderSamples = 0;
  let transparentBorder = 0;
  for (let c = 0; c < w; c += 1) {
    for (const r of [0, 1, h - 1]) {
      borderSamples += 1;
      if (rgba[(r * w + c) * 4 + 3] < 240) transparentBorder += 1;
    }
  }
  for (let r = 0; r < h; r += 1) {
    for (const c of [0, 1, w - 2, w - 1]) {
      borderSamples += 1;
      if (rgba[(r * w + c) * 4 + 3] < 240) transparentBorder += 1;
    }
  }

  if (transparentBorder > borderSamples * 0.12) {
    const rawAlpha = new Float32Array(total);
    for (let i = 0; i < total; i += 1) {
      rawAlpha[i] = rgba[i * 4 + 3] / 255;
    }
    for (let r = 0; r < h; r += 1) {
      const bv = (r + 0.5) / h;
      const bottomFade = bv > 0.94 ? p3_3_clamp((1 - bv) / 0.06, 0, 1) : 1;
      for (let c = 0; c < w; c += 1) {
        let sum = 0;
        let cnt = 0;
        for (let dr = -1; dr <= 1; dr += 1) {
          const rr = r + dr;
          if (rr < 0 || rr >= h) continue;
          for (let dc = -1; dc <= 1; dc += 1) {
            const cc = c + dc;
            if (cc < 0 || cc >= w) continue;
            const weight = dr === 0 && dc === 0 ? 4 : dr === 0 || dc === 0 ? 2 : 1;
            sum += rawAlpha[rr * w + cc] * weight;
            cnt += weight;
          }
        }
        const idx = r * w + c;
        mask[idx] = Math.min(rawAlpha[idx], sum / Math.max(1, cnt)) * bottomFade;
      }
    }
    return mask;
  }

  const rArr = new Float32Array(total);
  const gArr = new Float32Array(total);
  const bArr = new Float32Array(total);
  const lArr = new Float32Array(total);
  for (let i = 0; i < total; i += 1) {
    const idx = i * 4;
    rArr[i] = rgba[idx];
    gArr[i] = rgba[idx + 1];
    bArr[i] = rgba[idx + 2];
    lArr[i] = 0.299 * rArr[i] + 0.587 * gArr[i] + 0.114 * bArr[i];
  }

  const smR = new Float32Array(total);
  const smG = new Float32Array(total);
  const smB = new Float32Array(total);
  const smL = new Float32Array(total);
  for (let r = 0; r < h; r += 1) {
    for (let c = 0; c < w; c += 1) {
      let sr = 0;
      let sg = 0;
      let sb = 0;
      let sl = 0;
      let cnt = 0;
      for (let dr = -1; dr <= 1; dr += 1) {
        const rr = r + dr;
        if (rr < 0 || rr >= h) continue;
        for (let dc = -1; dc <= 1; dc += 1) {
          const cc = c + dc;
          if (cc < 0 || cc >= w) continue;
          const k = rr * w + cc;
          sr += rArr[k];
          sg += gArr[k];
          sb += bArr[k];
          sl += lArr[k];
          cnt += 1;
        }
      }
      const i = r * w + c;
      smR[i] = sr / cnt;
      smG[i] = sg / cnt;
      smB[i] = sb / cnt;
      smL[i] = sl / cnt;
    }
  }

  const edge = new Float32Array(total);
  for (let r = 1; r < h - 1; r += 1) {
    for (let c = 1; c < w - 1; c += 1) {
      const gx = -smL[(r - 1) * w + (c - 1)] - 2 * smL[r * w + (c - 1)] - smL[(r + 1) * w + (c - 1)]
        + smL[(r - 1) * w + (c + 1)] + 2 * smL[r * w + (c + 1)] + smL[(r + 1) * w + (c + 1)];
      const gy = -smL[(r - 1) * w + (c - 1)] - 2 * smL[(r - 1) * w + c] - smL[(r - 1) * w + (c + 1)]
        + smL[(r + 1) * w + (c - 1)] + 2 * smL[(r + 1) * w + c] + smL[(r + 1) * w + (c + 1)];
      edge[r * w + c] = Math.hypot(gx, gy) / 4;
    }
  }

  const bg = new Uint8Array(total);
  const queue = [];
  let qHead = 0;

  function pushBorderSeed(c, r) {
    const i = r * w + c;
    if (bg[i]) return;
    bg[i] = 1;
    queue.push({ i, sr: smR[i], sg: smG[i], sb: smB[i] });
  }

  for (let c = 0; c < w; c += 1) {
    pushBorderSeed(c, 0);
  }
  const sideLimit = Math.floor(h * 0.78);
  for (let r = 0; r < sideLimit; r += 1) {
    pushBorderSeed(0, r);
    pushBorderSeed(w - 1, r);
  }

  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (qHead < queue.length) {
    const cur = queue[qHead++];
    const i = cur.i;
    const c = i % w;
    const r = (i / w) | 0;
    for (let d = 0; d < 4; d += 1) {
      const nc = c + dirs[d][0];
      const nr = r + dirs[d][1];
      if (nc < 0 || nc >= w || nr < 0 || nr >= h) continue;
      const ni = nr * w + nc;
      if (bg[ni]) continue;
      const isWarmTone = smR[ni] > smB[ni] + 18 && smL[ni] > 62;
      if (edge[ni] > 28 || isWarmTone) continue;
      const distSeed = Math.hypot(smR[ni] - cur.sr, smG[ni] - cur.sg, smB[ni] - cur.sb);
      const distStep = Math.hypot(smR[ni] - smR[i], smG[ni] - smG[i], smB[ni] - smB[i]);
      if (distSeed < 54 && distStep < 22) {
        bg[ni] = 1;
        queue.push({
          i: ni,
          sr: cur.sr * 0.9 + smR[ni] * 0.1,
          sg: cur.sg * 0.9 + smG[ni] * 0.1,
          sb: cur.sb * 0.9 + smB[ni] * 0.1
        });
      }
    }
  }

  const comp = new Int32Array(total);
  const compSizes = [0];
  let compId = 0;
  let totalFg = 0;
  for (let i = 0; i < total; i += 1) {
    if (bg[i] || comp[i]) continue;
    compId += 1;
    const cq = [i];
    comp[i] = compId;
    let sz = 0;
    for (let k = 0; k < cq.length; k += 1) {
      const curIdx = cq[k];
      sz += 1;
      const cc = curIdx % w;
      const rr = (curIdx / w) | 0;
      for (let d = 0; d < 4; d += 1) {
        const nc = cc + dirs[d][0];
        const nr = rr + dirs[d][1];
        if (nc >= 0 && nc < w && nr >= 0 && nr < h) {
          const ni = nr * w + nc;
          if (!bg[ni] && !comp[ni]) {
            comp[ni] = compId;
            cq.push(ni);
          }
        }
      }
    }
    compSizes[compId] = sz;
    totalFg += sz;
  }

  let mainComp = 1;
  for (let id = 2; id <= compId; id += 1) {
    if (compSizes[id] > compSizes[mainComp]) mainComp = id;
  }

  const binaryFg = new Float32Array(total);
  for (let i = 0; i < total; i += 1) {
    const id = comp[i];
    if (id === mainComp || (id > 0 && compSizes[id] >= totalFg * 0.12)) {
      binaryFg[i] = 1;
    }
  }

  for (let r = 0; r < h; r += 1) {
    const bv = (r + 0.5) / h;
    const bottomFade = bv > 0.94 ? p3_3_clamp((1 - bv) / 0.06, 0, 1) : 1;
    for (let c = 0; c < w; c += 1) {
      let sum = 0;
      let weightSum = 0;
      for (let dr = -1; dr <= 1; dr += 1) {
        const rr = r + dr;
        if (rr < 0 || rr >= h) continue;
        for (let dc = -1; dc <= 1; dc += 1) {
          const cc = c + dc;
          if (cc < 0 || cc >= w) continue;
          const wt = dr === 0 && dc === 0 ? 4 : dr === 0 || dc === 0 ? 2 : 1;
          sum += binaryFg[rr * w + cc] * wt;
          weightSum += wt;
        }
      }
      const i = r * w + c;
      mask[i] = (sum / Math.max(1, weightSum)) * bottomFade;
    }
  }

  return mask;
}

function p3_3_createStore() {
  const orientCanvas = document.createElement("canvas");
  const sampleCanvas = document.createElement("canvas");
  const maskGridCanvas = document.createElement("canvas");
  const subjectMaskCanvas = document.createElement("canvas");
  const gradedSubjectCanvas = document.createElement("canvas");
  const realismUnderlayCanvas = document.createElement("canvas");
  const asciiBaseCanvas = document.createElement("canvas");
  const hybridPortraitCanvas = document.createElement("canvas");

  return {
    width: 0,
    height: 0,
    dpr: 1,
    patchScale: 2,
    loadedImage: null,
    loadedSource: "",
    boxX: 0,
    boxY: 0,
    boxW: 360,
    boxH: 360,
    cols: 136,
    rows: 92,
    cellW: 2.8,
    cellH: 4.1,
    fontSize: 4.6,
    lumP4: 0,
    lumSpan: 200,
    cells: [],
    eyeCells: [],
    peakHighlights: [],
    precomputedTargets: null,
    eyePatches: { left: null, right: null },
    orientCanvas,
    orientCtx: orientCanvas.getContext("2d"),
    sampleCanvas,
    sampleCtx: sampleCanvas.getContext("2d", { willReadFrequently: true }),
    maskGridCanvas,
    maskGridCtx: maskGridCanvas.getContext("2d"),
    subjectMaskCanvas,
    subjectMaskCtx: subjectMaskCanvas.getContext("2d"),
    gradedSubjectCanvas,
    gradedSubjectCtx: gradedSubjectCanvas.getContext("2d", { willReadFrequently: true }),
    realismUnderlayCanvas,
    realismUnderlayCtx: realismUnderlayCanvas.getContext("2d"),
    asciiBaseCanvas,
    asciiBaseCtx: asciiBaseCanvas.getContext("2d"),
    hybridPortraitCanvas,
    hybridPortraitCtx: hybridPortraitCanvas.getContext("2d")
  };
}

function p3_3_prepareOrientedSource(store, img) {
  if (!img || !img.naturalWidth || !img.naturalHeight) {
    return null;
  }

  const rawW = img.naturalWidth;
  const rawH = img.naturalHeight;
  const isPhoto2 = store.loadedSource.includes("photo2");
  const rotateCW = P3_3_CONFIG.ROTATE_90_CW;
  const rotateCCW = !rotateCW && P3_3_CONFIG.ROTATE_90_CCW && isPhoto2;

  const rotW = rotateCW || rotateCCW ? rawH : rawW;
  const rotH = rotateCW || rotateCCW ? rawW : rawH;

  store.orientCanvas.width = rotW;
  store.orientCanvas.height = rotH;
  store.orientCtx.save();
  store.orientCtx.clearRect(0, 0, rotW, rotH);
  if (rotateCW) {
    store.orientCtx.translate(rotW, 0);
    store.orientCtx.rotate(Math.PI * 0.5);
  } else if (rotateCCW) {
    store.orientCtx.translate(0, rotH);
    store.orientCtx.rotate(-Math.PI * 0.5);
  }
  store.orientCtx.drawImage(img, 0, 0, rawW, rawH);
  store.orientCtx.restore();

  return { canvas: store.orientCanvas, width: rotW, height: rotH, aspect: rotW / rotH };
}

function p3_3_computeLayoutForStore(store, width, height, aspect) {
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const patchScale = Math.min(dpr, 2);
  store.width = width;
  store.height = height;
  store.dpr = dpr;
  store.patchScale = patchScale;

  const availW = width * 0.94;
  const availH = Math.max(220, height - 84) * 0.92;
  let drawW = availW;
  let drawH = drawW / aspect;
  if (drawH > availH) {
    drawH = availH;
    drawW = drawH * aspect;
  }

  store.boxW = Math.max(220, Math.round(drawW));
  store.boxH = Math.max(220, Math.round(drawH));
  store.boxX = Math.round((width - store.boxW) * 0.5);
  store.boxY = Math.max(12, Math.round((height - 52 - store.boxH) * 0.5));

  store.cols = width < 640
    ? p3_3_clamp(Math.round(store.boxW / 2.85), 120, 155)
    : p3_3_clamp(Math.round(store.boxW / 3.95), 180, 240);

  store.fontSize = p3_3_clamp((store.boxW / store.cols) / 0.62, 4.5, 6.2);
  store.cellW = store.boxW / store.cols;
  store.cellH = store.fontSize * 0.92;
  store.rows = Math.max(52, Math.round(store.boxH / store.cellH));
  store.cellH = store.boxH / store.rows;

  const pxW = Math.max(1, Math.round(store.boxW * dpr));
  const pxH = Math.max(1, Math.round(store.boxH * dpr));
  const gpW = Math.max(1, Math.round(store.boxW * patchScale));
  const gpH = Math.max(1, Math.round(store.boxH * patchScale));

  store.gradedSubjectCanvas.width = gpW;
  store.gradedSubjectCanvas.height = gpH;
  store.gradedSubjectCtx.setTransform(patchScale, 0, 0, patchScale, 0, 0);

  for (const c of [
    store.subjectMaskCanvas,
    store.realismUnderlayCanvas,
    store.asciiBaseCanvas,
    store.hybridPortraitCanvas
  ]) {
    c.width = pxW;
    c.height = pxH;
  }

  store.subjectMaskCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  store.realismUnderlayCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  store.asciiBaseCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  store.hybridPortraitCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function p3_3_createEyePatchForStore(store, side, eye) {
  const { boxW, boxH, patchScale, gradedSubjectCanvas, gradedSubjectCtx } = store;
  const cxLog = eye.x * boxW;
  const cyLog = eye.y * boxH;
  const rxLog = eye.rx * boxW;
  const ryLog = eye.ry * boxH;

  const padX = Math.max(8, Math.ceil(rxLog * 1.45));
  const padTop = Math.max(10, Math.ceil(ryLog * 2.35));
  const padBot = Math.max(8, Math.ceil(ryLog * 1.45));

  const logX = Math.max(0, Math.floor(cxLog - padX));
  const logY = Math.max(0, Math.floor(cyLog - padTop));
  const logRight = Math.min(boxW, Math.ceil(cxLog + padX));
  const logBot = Math.min(boxH, Math.ceil(cyLog + padBot));
  const logW = Math.max(2, logRight - logX);
  const logH = Math.max(2, logBot - logY);

  const sx = Math.max(0, Math.round(logX * patchScale));
  const sy = Math.max(0, Math.round(logY * patchScale));
  const sw = Math.max(2, Math.min(gradedSubjectCanvas.width - sx, Math.round(logW * patchScale)));
  const sh = Math.max(2, Math.min(gradedSubjectCanvas.height - sy, Math.round(logH * patchScale)));

  const srcData = gradedSubjectCtx.getImageData(sx, sy, sw, sh).data;
  const outCanvas = document.createElement("canvas");
  outCanvas.width = sw;
  outCanvas.height = sh;
  const outCtx = outCanvas.getContext("2d");
  const outImageData = outCtx.createImageData(sw, sh);

  return {
    side,
    eye,
    logX,
    logY,
    logW,
    logH,
    pw: sw,
    ph: sh,
    cxP: (cxLog - logX) * patchScale,
    cyP: (cyLog - logY) * patchScale,
    rxP: rxLog * patchScale,
    ryP: ryLog * patchScale,
    angle: eye.angle || 0,
    cosA: Math.cos(eye.angle || 0),
    sinA: Math.sin(eye.angle || 0),
    src: new Uint8ClampedArray(srcData),
    warpedRgb: new Float32Array(sw * sh * 3),
    outCanvas,
    outCtx,
    outImageData
  };
}

function p3_3_extractEyePatchesForStore(store) {
  const { leftEye, rightEye } = P3_3_CONFIG.EYE_CONFIG;
  store.eyePatches.left = p3_3_createEyePatchForStore(store, "left", leftEye);
  store.eyePatches.right = p3_3_createEyePatchForStore(store, "right", rightEye);
}

function p3_3_renderStaticAsciiForStore(store) {
  const { boxW, boxH, fontSize, cells, asciiBaseCtx, hybridPortraitCtx, realismUnderlayCanvas, asciiBaseCanvas } = store;
  asciiBaseCtx.clearRect(0, 0, boxW, boxH);
  asciiBaseCtx.shadowBlur = 0;
  asciiBaseCtx.font = `600 ${fontSize.toFixed(2)}px "Courier New", Courier, monospace`;
  asciiBaseCtx.textAlign = "center";
  asciiBaseCtx.textBaseline = "middle";

  store.eyeCells = [];
  for (let i = 0; i < cells.length; i += 1) {
    const cell = cells[i];
    cell.eyeInfo = p3_3_classifyEyeCell(cell.bu, cell.bv);
    if (cell.eyeInfo) {
      store.eyeCells.push(cell);
    } else if (cell.isVisible && cell.charIndex > 0) {
      asciiBaseCtx.globalAlpha = cell.maskVal;
      asciiBaseCtx.fillStyle = cell.style;
      asciiBaseCtx.fillText(cell.ch, cell.localX, cell.localY);
    }
  }
  asciiBaseCtx.globalAlpha = 1;

  hybridPortraitCtx.clearRect(0, 0, boxW, boxH);
  hybridPortraitCtx.globalCompositeOperation = "source-over";
  if (P3_3_CONFIG.UNDERLAY_REALISM > 0) {
    hybridPortraitCtx.globalAlpha = p3_3_clamp(P3_3_CONFIG.UNDERLAY_REALISM, 0, 1);
    hybridPortraitCtx.drawImage(realismUnderlayCanvas, 0, 0, boxW, boxH);
  }
  hybridPortraitCtx.globalAlpha = 1;
  hybridPortraitCtx.drawImage(asciiBaseCanvas, 0, 0, boxW, boxH);
}

function p3_3_bakeUnderlayPhase(store, width, height, img, sourceName) {
  store.loadedImage = img;
  store.loadedSource = sourceName;

  const prepared = p3_3_prepareOrientedSource(store, img);
  const aspect = prepared ? prepared.aspect : 0.78;
  p3_3_computeLayoutForStore(store, width, height, aspect);

  const { cols, rows, boxW, boxH, sampleCanvas, sampleCtx, maskGridCanvas, maskGridCtx, subjectMaskCtx, gradedSubjectCtx, realismUnderlayCtx } = store;

  sampleCanvas.width = cols;
  sampleCanvas.height = rows;
  sampleCtx.clearRect(0, 0, cols, rows);
  if (prepared) {
    sampleCtx.drawImage(prepared.canvas, 0, 0, prepared.width, prepared.height, 0, 0, cols, rows);
  } else {
    p3_3_drawFallbackPortrait(sampleCtx, cols, rows);
  }

  const rgba = sampleCtx.getImageData(0, 0, cols, rows).data;
  const subjectMask = p3_3_computeSubjectMask(rgba, cols, rows);

  maskGridCanvas.width = cols;
  maskGridCanvas.height = rows;
  const maskImg = maskGridCtx.createImageData(cols, rows);
  const data = maskImg.data;
  for (let i = 0; i < cols * rows; i += 1) {
    const idx = i * 4;
    data[idx] = 255;
    data[idx + 1] = 255;
    data[idx + 2] = 255;
    data[idx + 3] = Math.round(p3_3_clamp(subjectMask[i], 0, 1) * 255);
  }
  maskGridCtx.putImageData(maskImg, 0, 0);

  subjectMaskCtx.save();
  subjectMaskCtx.clearRect(0, 0, boxW, boxH);
  subjectMaskCtx.imageSmoothingEnabled = true;
  subjectMaskCtx.drawImage(maskGridCanvas, 0, 0, boxW, boxH);
  subjectMaskCtx.restore();

  gradedSubjectCtx.save();
  gradedSubjectCtx.clearRect(0, 0, boxW, boxH);
  if (prepared) {
    gradedSubjectCtx.drawImage(prepared.canvas, 0, 0, prepared.width, prepared.height, 0, 0, boxW, boxH);
  } else {
    p3_3_drawFallbackPortrait(gradedSubjectCtx, boxW, boxH);
  }
  gradedSubjectCtx.globalCompositeOperation = "soft-light";
  gradedSubjectCtx.fillStyle = "rgba(255, 224, 236, 0.14)";
  gradedSubjectCtx.fillRect(0, 0, boxW, boxH);
  gradedSubjectCtx.globalCompositeOperation = "destination-in";
  gradedSubjectCtx.drawImage(store.subjectMaskCanvas, 0, 0, boxW, boxH);
  gradedSubjectCtx.restore();

  realismUnderlayCtx.save();
  realismUnderlayCtx.clearRect(0, 0, boxW, boxH);
  realismUnderlayCtx.drawImage(store.gradedSubjectCanvas, 0, 0, boxW, boxH);
  realismUnderlayCtx.restore();

  p3_3_extractEyePatchesForStore(store);

  return { rgba, subjectMask };
}

function p3_3_bakeAsciiPhase(store, rgba, subjectMask, preserveRevealed) {
  const { cols, rows, cellW, cellH } = store;
  const total = cols * rows;
  const rawLum = new Float32Array(total);
  const hist = new Uint32Array(256);
  let histTotal = 0;

  for (let i = 0; i < total; i += 1) {
    const idx = i * 4;
    const l = 0.299 * rgba[idx] + 0.587 * rgba[idx + 1] + 0.114 * rgba[idx + 2];
    rawLum[i] = l;
    if (subjectMask[i] > 0.2) {
      hist[Math.min(255, Math.max(0, Math.round(l)))] += 1;
      histTotal += 1;
    }
  }

  let lumP4 = 0;
  let p98 = 255;
  if (histTotal > 0) {
    let acc = 0;
    let foundLow = false;
    for (let b = 0; b < 256; b += 1) {
      acc += hist[b];
      if (!foundLow && acc >= histTotal * 0.04) {
        lumP4 = b;
        foundLow = true;
      }
      if (acc >= histTotal * 0.98) {
        p98 = b;
        break;
      }
    }
  }
  const lumSpan = Math.max(24, p98 - lumP4);
  store.lumP4 = lumP4;
  store.lumSpan = lumSpan;

  const stretched = new Float32Array(total);
  for (let i = 0; i < total; i += 1) {
    const norm = p3_3_clamp((rawLum[i] - lumP4) / lumSpan, 0, 1);
    const gamma = Math.pow(norm, 0.92);
    stretched[i] = (gamma * 0.75 + (gamma * gamma * (3 - 2 * gamma)) * 0.25) * 255;
  }

  const { leftEye, rightEye } = P3_3_CONFIG.EYE_CONFIG;
  const faceCenterX = (leftEye.x + rightEye.x) * 0.5;
  const faceCenterY = (leftEye.y + rightEye.y) * 0.5 + 0.05;

  const cells = new Array(total);
  const highlightPool = [];
  const rampLen = P3_3_ASCII_RAMP.length;

  for (let r = 0; r < rows; r += 1) {
    const bv = (r + 0.5) / rows;
    const localY = Math.round((r + 0.5) * cellH);

    for (let c = 0; c < cols; c += 1) {
      const i = r * cols + c;
      const bu = (c + 0.5) / cols;
      const localX = Math.round((c + 0.5) * cellW);
      const idx = i * 4;
      const maskVal = subjectMask[i];

      let nbSum = 0;
      let nbCount = 0;
      for (let dr = -1; dr <= 1; dr += 1) {
        const rr = r + dr;
        if (rr < 0 || rr >= rows) continue;
        for (let dc = -1; dc <= 1; dc += 1) {
          const cc = c + dc;
          if (cc < 0 || cc >= cols) continue;
          nbSum += stretched[rr * cols + cc];
          nbCount += 1;
        }
      }
      const sharp = p3_3_clamp(
        stretched[i] + 0.58 * (stretched[i] - nbSum / Math.max(1, nbCount)),
        0,
        255
      );

      const finalLum = sharp * maskVal;
      const eyeInfo = p3_3_classifyEyeCell(bu, bv);
      const faceDist = Math.hypot((bu - faceCenterX) / 0.28, (bv - faceCenterY) / 0.28);
      const wave = eyeInfo || faceDist < 0.72 ? 0 : bv < 0.58 ? 1 : 2;

      const isVisible = maskVal > 0.15 && finalLum >= 12;
      const normLum = isVisible ? (finalLum - 12) / 243 : 0;
      const charIndex = isVisible
        ? Math.min(rampLen - 1, Math.max(1, Math.floor(normLum * rampLen)))
        : 0;
      const ch = P3_3_ASCII_RAMP[charIndex];
      const style = isVisible
        ? p3_3_formatGlyphStyle(rgba[idx], rgba[idx + 1], rgba[idx + 2], rawLum[i], finalLum)
        : "#050505";

      const cell = {
        index: i,
        col: c,
        row: r,
        bu,
        bv,
        localX,
        localY,
        lum: finalLum / 255,
        maskVal,
        isVisible,
        charIndex,
        ch,
        style,
        spriteKey: isVisible ? p3_3_pickSpriteKey(rgba[idx], rgba[idx + 1], rgba[idx + 2], finalLum / 255) : "pureWhite",
        wave,
        eyeInfo,
        phase: ((c * 17 + r * 31) % 97) * 0.065,
        unlockTime: preserveRevealed ? 0 : eyeInfo ? 2.0 : 2.4
      };
      cells[i] = cell;

      if (!eyeInfo && isVisible && charIndex > 0 && finalLum > 160) {
        highlightPool.push(cell);
      }
    }
  }

  store.cells = cells;
  p3_3_renderStaticAsciiForStore(store);

  highlightPool.sort((a, b) => b.lum - a.lum);
  const peakHighlights = [];
  const stride = Math.max(1, Math.floor(highlightPool.length / 90));
  for (let i = 0; i < highlightPool.length && peakHighlights.length < 90; i += stride) {
    peakHighlights.push(highlightPool[i]);
  }
  store.peakHighlights = peakHighlights;
}

function p3_3_pickAnchorCellsFromStore(store, droneCount) {
  const cells = store.cells;
  const waveLists = [[], [], []];
  for (const cell of cells) {
    if (cell.eyeInfo || (cell.maskVal > 0.25 && cell.charIndex >= 2)) {
      waveLists[cell.wave].push(cell);
    }
  }

  for (const list of waveLists) {
    list.sort((a, b) => {
      const sA = a.lum + (a.eyeInfo ? 0.65 : 0);
      const sB = b.lum + (b.eyeInfo ? 0.65 : 0);
      return sB - sA;
    });
  }

  const quotas = [
    Math.round(droneCount * 0.34),
    Math.round(droneCount * 0.34),
    droneCount
  ];
  const selected = [];
  const used = new Set();

  for (let w = 0; w < 3; w += 1) {
    const list = waveLists[w];
    const limit = w === 2 ? droneCount - selected.length : Math.min(quotas[w], list.length);
    if (limit <= 0 || list.length === 0) continue;

    const stride = Math.max(1, Math.floor(list.length / Math.max(1, limit * 1.45)));
    let picked = 0;
    for (let i = 0; i < list.length && picked < limit; i += stride) {
      const cell = list[i];
      if (!used.has(cell.index)) {
        used.add(cell.index);
        selected.push(cell);
        picked += 1;
      }
    }
    for (let i = 0; i < list.length && picked < limit; i += 1) {
      const cell = list[i];
      if (!used.has(cell.index)) {
        used.add(cell.index);
        selected.push(cell);
        picked += 1;
      }
    }
  }

  while (selected.length < droneCount) {
    const fb = waveLists[0][selected.length % Math.max(1, waveLists[0].length)]
      || waveLists[1][selected.length % Math.max(1, waveLists[1].length)]
      || waveLists[2][selected.length % Math.max(1, waveLists[2].length)]
      || cells[Math.floor(cells.length * 0.5)];
    if (!fb) break;
    selected.push(fb);
  }

  return selected;
}

function p3_3_getDesiredDroneCount(width, height) {
  return width < 640
    ? 2450
    : Math.min(3600, Math.max(2600, Math.round((width * height) / 360)));
}

export function p3_3_preload(targetWidth, targetHeight) {
  const w = Math.max(1, Math.round(targetWidth || (typeof window !== "undefined" ? window.innerWidth : 1024) || 1024));
  const h = Math.max(1, Math.round(targetHeight || (typeof window !== "undefined" ? window.innerHeight : 768) || 768));
  const dpr = Math.min((typeof window !== "undefined" ? window.devicePixelRatio : 1) || 1, 3);

  if (
    p3_3_preloadCache &&
    !p3_3_preloadCache.disposed &&
    p3_3_preloadCache.w === w &&
    p3_3_preloadCache.h === h &&
    p3_3_preloadCache.dpr === dpr
  ) {
    return p3_3_preloadCache.handle;
  }

  if (p3_3_preloadCache && p3_3_preloadCache.handle) {
    p3_3_preloadCache.handle.dispose();
  }

  let idleHandle = null;
  let resolvePromise = null;
  const promise = new Promise((res) => {
    resolvePromise = res;
  });

  const entry = {
    w,
    h,
    dpr,
    ready: false,
    disposed: false,
    store: null,
    promise,
    handle: null
  };

  function finishStore(store) {
    if (entry.disposed) return;
    entry.store = store;
    entry.ready = true;
    resolvePromise(entry);
  }

  function processLoadedSource(img, sourceName) {
    if (entry.disposed) return;
    const store = p3_3_createStore();
    const { rgba, subjectMask } = p3_3_bakeUnderlayPhase(store, w, h, img, sourceName);

    idleHandle = p3_3_scheduleIdle(() => {
      if (entry.disposed) return;
      p3_3_bakeAsciiPhase(store, rgba, subjectMask, false);

      idleHandle = p3_3_scheduleIdle(() => {
        if (entry.disposed) return;
        const desiredCount = p3_3_getDesiredDroneCount(w, h);
        store.precomputedTargets = p3_3_pickAnchorCellsFromStore(store, desiredCount);
        finishStore(store);
      });
    });
  }

  function probeSource(index) {
    if (entry.disposed) return;
    if (index >= P3_3_IMAGE_SOURCES.length) {
      processLoadedSource(null, "procedural");
      return;
    }
    const img = new Image();
    const candidate = P3_3_IMAGE_SOURCES[index];
    img.onload = () => {
      if (entry.disposed) return;
      processLoadedSource(img, candidate);
    };
    img.onerror = () => {
      if (entry.disposed) return;
      probeSource(index + 1);
    };
    img.src = candidate;
  }

  entry.handle = {
    isReady: () => entry.ready && !entry.disposed,
    getPromise: () => entry.promise,
    dispose() {
      entry.disposed = true;
      p3_3_cancelIdle(idleHandle);
      idleHandle = null;
      entry.store = null;
      if (p3_3_preloadCache === entry) {
        p3_3_preloadCache = null;
      }
      resolvePromise(null);
    }
  };

  p3_3_preloadCache = entry;
  probeSource(0);
  return entry.handle;
}

export function p3_3_createPhoto({ droneSwarm, onComplete }) {
  let width = Math.max(1, Math.round(window.innerWidth || 1024));
  let height = Math.max(1, Math.round(window.innerHeight || 768));
  let assemblyElapsed = 0;
  let totalElapsed = 0;
  let hasCompleted = false;
  let isDestroyed = false;
  let isGridReady = false;

  let store = null;
  let morphDrones = [];
  let revealStamps = [];
  let stampedRegions = new Set();

  let targetGazeX = 0;
  let targetGazeY = 0;
  let gazeX = 0;
  let gazeY = 0;
  let targetParX = 0;
  let targetParY = 0;
  let parX = 0;
  let parY = 0;
  let targetShiftXRatio = 0;
  let targetShiftYRatio = 0;
  let targetShiftScale = 1;
  let shiftXRatio = 0;
  let shiftYRatio = 0;
  let shiftScale = 1;
  let timeSinceInteraction = P3_3_INACTIVITY_DELAY + 1;

  let nextBlinkTimer = 4.8;
  let blinkProgress = -1;
  const blinkDuration = 0.17;

  const debugEyes = p3_3_isEyeDebugEnabled();
  let debugDragTarget = null;
  let debugHoverTarget = null;
  let debugHudEl = null;
  let debugCopyBtn = null;
  let debugValuesEl = null;

  const ledSprites = {
    pureWhite: p3_3_createLedSprite("255,255,255", "242,244,255"),
    silverMist: p3_3_createLedSprite("224,228,242", "195,204,228"),
    rosePink: p3_3_createLedSprite("255,176,204", "255,120,172"),
    warmGold: p3_3_createLedSprite("255,220,148", "245,188,92"),
    peachSkin: p3_3_createLedSprite("248,208,194", "225,168,154")
  };

  const revealCanvas = document.createElement("canvas");
  const revealCtx = revealCanvas.getContext("2d");

  const compositeCanvas = document.createElement("canvas");
  const compositeCtx = compositeCanvas.getContext("2d");

  function p3_3_syncRevealCanvases() {
    if (!store) return;
    const pxW = Math.max(1, Math.round(store.boxW * store.dpr));
    const pxH = Math.max(1, Math.round(store.boxH * store.dpr));
    revealCanvas.width = pxW;
    revealCanvas.height = pxH;
    compositeCanvas.width = pxW;
    compositeCanvas.height = pxH;
    revealCtx.setTransform(store.dpr, 0, 0, store.dpr, 0, 0);
    compositeCtx.setTransform(store.dpr, 0, 0, store.dpr, 0, 0);
    revealCtx.clearRect(0, 0, store.boxW, store.boxH);
    if (hasCompleted) {
      revealCtx.fillStyle = "#ffffff";
      revealCtx.fillRect(0, 0, store.boxW, store.boxH);
    }
  }

  function p3_3_initMorphDrones() {
    if (!store) return;
    const live = droneSwarm && Array.isArray(droneSwarm.drones) ? droneSwarm.drones : [];
    const desiredCount = p3_3_getDesiredDroneCount(width, height);
    const count = Math.max(desiredCount, live.length);
    const targets = store.precomputedTargets && store.precomputedTargets.length === count
      ? store.precomputedTargets
      : p3_3_pickAnchorCellsFromStore(store, count);
    store.precomputedTargets = null;

    morphDrones = new Array(count);
    revealStamps = [];
    stampedRegions.clear();

    const liveCount = live.length;
    const inheritedTargets = targets.slice(0, liveCount);
    const reinforceTargets = targets.slice(liveCount);

    const sortedLive = live.map((src, idx) => ({ src, idx }));
    sortedLive.sort((a, b) => (a.src.x / width + 0.25 * (a.src.y / height)) - (b.src.x / width + 0.25 * (b.src.y / height)));
    inheritedTargets.sort((a, b) => (a.bu + 0.25 * a.bv) - (b.bu + 0.25 * b.bv));
    reinforceTargets.sort((a, b) => (a.bu + 0.25 * a.bv) - (b.bu + 0.25 * b.bv));

    function makeDroneRecord(startX, startY, startVx, startVy, startZ, startAlpha, radius, startSprite, phase, hoverAmp, hoverSpeed, target, launchTime, index) {
      const wave = target ? target.wave : index % 3;
      const jitter = ((index * 73) % 100) / 100;
      const flightDuration = 2.05 + wave * 0.36 + jitter * 0.85;

      const targetX = store.boxX + target.localX;
      const targetY = store.boxY + target.localY;
      const dx = targetX - startX;
      const dy = targetY - startY;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const perpX = -dy / dist;
      const perpY = dx / dist;
      const zSign = index % 2 === 0 ? 1 : -1;
      const arcMag = Math.min(135, 32 + dist * 0.22) * zSign;
      const liftY = -Math.min(120, 34 + dist * 0.16);

      const ctrl1X = startX + dx * 0.26 + startVx * 0.26 + perpX * arcMag * 0.65;
      const ctrl1Y = startY + dy * 0.22 + startVy * 0.26 + liftY + perpY * arcMag * 0.65;
      const ctrl2X = targetX - dx * 0.22 + perpX * arcMag * 0.45;
      const ctrl2Y = targetY - dy * 0.24 - Math.min(48, dist * 0.10) + perpY * arcMag * 0.45;

      return {
        x: startX,
        y: startY,
        z: startZ,
        zSign,
        startX,
        startY,
        ctrl1X,
        ctrl1Y,
        ctrl2X,
        ctrl2Y,
        target,
        launchTime,
        flightDuration,
        radius,
        startAlpha,
        startSprite,
        hoverPhase: phase,
        hoverAmp,
        hoverSpeed,
        hasArrived: false,
        morphAge: 0
      };
    }

    for (let k = 0; k < liveCount; k += 1) {
      const { src } = sortedLive[k];
      const target = inheritedTargets[k];
      const normX = p3_3_clamp(src.x / Math.max(1, width), 0, 1);
      const jitter = ((k * 37) % 100) / 100;
      const launchTime = normX * 0.42 + jitter * 0.13;
      const startSprite = src.spriteKey && (src.spriteKey === "rosePink" || src.spriteKey === "softPink")
        ? "rosePink"
        : "pureWhite";

      morphDrones[k] = makeDroneRecord(
        src.x,
        src.y,
        src.vx || 0,
        src.vy || 0,
        src.z || 0,
        src.alpha ?? 0.94,
        Math.max(1.05, (src.radius || 1.35) * 0.88),
        startSprite,
        src.phase ?? (k * 0.31),
        src.hoverAmp ?? 0.75,
        src.hoverSpeed ?? 1.4,
        target,
        launchTime,
        k
      );
    }

    const reinCount = reinforceTargets.length;
    for (let j = 0; j < reinCount; j += 1) {
      const target = reinforceTargets[j];
      const streamRatio = reinCount > 1 ? j / (reinCount - 1) : 0.5;
      const seedA = ((j * 0.6180339) % 1);
      const seedB = ((j * 0.3819660) % 1);
      const mod = j % 10;

      let startX = 0;
      let startY = 0;
      let startVx = 0;
      let startVy = 0;

      if (mod < 7) {
        startX = width * p3_3_clamp(0.05 + streamRatio * 0.90 + (seedA - 0.5) * 0.14, 0.02, 0.98);
        startY = height + 16 + seedB * 135;
        startVx = (seedA - 0.5) * 32;
        startVy = -58 - seedB * 40;
      } else if (streamRatio < 0.5) {
        startX = -18 - seedB * 90;
        startY = height * (0.28 + 0.66 * seedA);
        startVx = 48 + seedB * 30;
        startVy = -28;
      } else {
        startX = width + 18 + seedB * 90;
        startY = height * (0.28 + 0.66 * seedA);
        startVx = -48 - seedB * 30;
        startVy = -28;
      }

      const launchTime = 0.05 + seedA * 0.85;
      const startSprite = j % 3 === 0 ? "rosePink" : "pureWhite";

      morphDrones[liveCount + j] = makeDroneRecord(
        startX,
        startY,
        startVx,
        startVy,
        0,
        0.86,
        1.18,
        startSprite,
        j * 0.27,
        0.65,
        1.4,
        target,
        launchTime,
        liveCount + j
      );
    }
  }

  function p3_3_stampCircle(cx, cy, radius) {
    if (radius <= 0.5) return;
    const grad = revealCtx.createRadialGradient(cx, cy, radius * 0.22, cx, cy, radius);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.62, "rgba(255,255,255,0.88)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    revealCtx.fillStyle = grad;
    revealCtx.beginPath();
    revealCtx.arc(cx, cy, radius, 0, Math.PI * 2);
    revealCtx.fill();
  }

  function p3_3_triggerMaskStamp(cell, triggerTime) {
    const maxRadius = Math.max(24, Math.min(48, Math.min(store.boxW, store.boxH) * 0.072));
    const bucketKey = ((cell.col / 3) | 0) * 1000 + ((cell.row / 3) | 0);
    if (!stampedRegions.has(bucketKey)) {
      stampedRegions.add(bucketKey);
      revealStamps.push({
        x: cell.localX,
        y: cell.localY,
        maxRadius,
        age: 0,
        duration: 0.34,
        prevRadius: 0
      });
    }

    if (store.eyeCells.length > 0) {
      for (const ec of store.eyeCells) {
        const d = Math.hypot(ec.localX - cell.localX, ec.localY - cell.localY);
        if (d <= maxRadius * 1.2) {
          const nextUnlock = triggerTime + (d / maxRadius) * 0.26;
          if (nextUnlock < ec.unlockTime) {
            ec.unlockTime = nextUnlock;
          }
        }
      }
    }
  }

  function p3_3_buildFormation(img, sourceName, preserveState) {
    if (!store) store = p3_3_createStore();
    const { rgba, subjectMask } = p3_3_bakeUnderlayPhase(store, width, height, img, sourceName);
    p3_3_bakeAsciiPhase(store, rgba, subjectMask, preserveState && hasCompleted);
    p3_3_syncRevealCanvases();

    if (!preserveState || morphDrones.length === 0) {
      p3_3_initMorphDrones();
    } else {
      for (const d of morphDrones) {
        const prev = d.target;
        const nextRow = Math.min(store.rows - 1, Math.max(0, Math.floor(prev.bv * store.rows)));
        const nextCol = Math.min(store.cols - 1, Math.max(0, Math.floor(prev.bu * store.cols)));
        const mapped = store.cells[nextRow * store.cols + nextCol];
        if (mapped) {
          d.target = mapped;
          if (d.hasArrived) {
            d.x = store.boxX + mapped.localX;
            d.y = store.boxY + mapped.localY;
          }
        }
      }
      if (!hasCompleted) {
        revealCtx.clearRect(0, 0, store.boxW, store.boxH);
        for (const d of morphDrones) {
          if (d.hasArrived) {
            p3_3_stampCircle(d.target.localX, d.target.localY, Math.max(24, store.boxW * 0.072));
          }
        }
      }
    }

    isGridReady = true;
    p3_3_updateDebugHud();
  }

  function p3_3_tryLoadImage(index) {
    if (isDestroyed) return;
    if (index >= P3_3_IMAGE_SOURCES.length) {
      p3_3_buildFormation(null, "procedural", false);
      return;
    }
    const img = new Image();
    const candidate = P3_3_IMAGE_SOURCES[index];
    img.onload = () => {
      if (isDestroyed) return;
      p3_3_buildFormation(img, candidate, false);
    };
    img.onerror = () => {
      if (isDestroyed) return;
      p3_3_tryLoadImage(index + 1);
    };
    img.src = candidate;
  }

  function p3_3_adoptPreloadedCache() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    if (
      p3_3_preloadCache &&
      !p3_3_preloadCache.disposed &&
      p3_3_preloadCache.ready &&
      p3_3_preloadCache.store &&
      p3_3_preloadCache.w === width &&
      p3_3_preloadCache.h === height &&
      p3_3_preloadCache.dpr === dpr
    ) {
      store = p3_3_preloadCache.store;
      p3_3_preloadCache.store = null;
      p3_3_preloadCache.disposed = true;
      p3_3_preloadCache = null;

      p3_3_syncRevealCanvases();
      p3_3_initMorphDrones();
      isGridReady = true;
      p3_3_updateDebugHud();
      return true;
    }
    return false;
  }

  function p3_3_refreshEyeCalibration() {
    if (!isGridReady || !store) return;
    p3_3_extractEyePatchesForStore(store);
    p3_3_renderStaticAsciiForStore(store);
    p3_3_updateDebugHud();
  }

  function p3_3_hitTestDebugEye(clientX, clientY) {
    if (!debugEyes || !isGridReady || !store) return null;
    const drawBoxX = Math.round(store.boxX + parX);
    const drawBoxY = Math.round(store.boxY + parY);
    const bu = (clientX - drawBoxX) / Math.max(1, store.boxW);
    const bv = (clientY - drawBoxY) / Math.max(1, store.boxH);

    const { leftEye, rightEye } = P3_3_CONFIG.EYE_CONFIG;
    const mLeft = p3_3_evalEyeAperture(bu, bv, leftEye);
    const mRight = p3_3_evalEyeAperture(bu, bv, rightEye);
    if (mLeft.r <= 1.45 && mLeft.r <= mRight.r) return "leftEye";
    if (mRight.r <= 1.45) return "rightEye";
    return null;
  }

  function p3_3_formatEyeConfigJson() {
    const { leftEye, rightEye, maxShiftX, maxShiftY, eyeClarityBoost } = P3_3_CONFIG.EYE_CONFIG;
    const fmtEye = (e) => `{ x: ${e.x.toFixed(4)}, y: ${e.y.toFixed(4)}, rx: ${e.rx.toFixed(4)}, ry: ${e.ry.toFixed(4)}, angle: ${e.angle.toFixed(3)} }`;
    return `EYE_CONFIG: {\n  leftEye: ${fmtEye(leftEye)},\n  rightEye: ${fmtEye(rightEye)},\n  maxShiftX: ${maxShiftX},\n  maxShiftY: ${maxShiftY},\n  eyeClarityBoost: ${eyeClarityBoost}\n}`;
  }

  function p3_3_updateDebugHud() {
    if (!debugEyes || !debugValuesEl) return;
    const { leftEye, rightEye } = P3_3_CONFIG.EYE_CONFIG;
    debugValuesEl.textContent =
      `L: ${leftEye.x.toFixed(3)}, ${leftEye.y.toFixed(3)} (${leftEye.rx.toFixed(3)}x${leftEye.ry.toFixed(3)}, ${leftEye.angle.toFixed(2)})\n`
      + `R: ${rightEye.x.toFixed(3)}, ${rightEye.y.toFixed(3)} (${rightEye.rx.toFixed(3)}x${rightEye.ry.toFixed(3)}, ${rightEye.angle.toFixed(2)})`;
  }

  function p3_3_mountDebugHud() {
    if (!debugEyes || debugHudEl || !document.body) return;
    debugHudEl = document.createElement("div");
    debugHudEl.id = "p3-3-eye-debug-hud";
    debugHudEl.style.cssText =
      "position:fixed;top:12px;left:12px;z-index:20;background:rgba(10,10,12,0.88);border:1px solid rgba(240,240,245,0.28);color:#f2f2f7;font:11px/1.45 'Courier New',monospace;padding:8px 10px;border-radius:6px;max-width:320px;user-select:none;";

    debugValuesEl = document.createElement("pre");
    debugValuesEl.style.cssText = "margin:0 0 6px 0;font:inherit;white-space:pre;";

    const hintEl = document.createElement("div");
    hintEl.style.cssText = "color:rgba(240,240,245,0.62);margin-bottom:6px;font-size:10px;";
    hintEl.textContent = "drag eye · wheel: size · shift+wheel: tilt";

    debugCopyBtn = document.createElement("button");
    debugCopyBtn.type = "button";
    debugCopyBtn.textContent = "Copy EYE_CONFIG";
    debugCopyBtn.style.cssText =
      "background:#f2f2f7;color:#050505;border:none;border-radius:4px;padding:4px 8px;font:600 10px 'Courier New',monospace;cursor:pointer;";

    debugCopyBtn.addEventListener("click", () => {
      const payload = p3_3_formatEyeConfigJson();
      if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(payload).catch(() => {});
      }
      debugCopyBtn.textContent = "Copied!";
      setTimeout(() => {
        if (debugCopyBtn) debugCopyBtn.textContent = "Copy EYE_CONFIG";
      }, 1200);
    });

    debugHudEl.appendChild(debugValuesEl);
    debugHudEl.appendChild(hintEl);
    debugHudEl.appendChild(debugCopyBtn);
    document.body.appendChild(debugHudEl);
    p3_3_updateDebugHud();
  }

  function p3_3_unmountDebugHud() {
    if (debugHudEl && debugHudEl.parentNode) {
      debugHudEl.parentNode.removeChild(debugHudEl);
    }
    debugHudEl = null;
    debugCopyBtn = null;
    debugValuesEl = null;
  }

  function p3_3_setLayoutShift(nextXRatio = 0, nextYRatio = 0, nextScale = 1, immediate = false) {
    if (debugEyes) {
      targetShiftXRatio = 0;
      targetShiftYRatio = 0;
      targetShiftScale = 1;
      shiftXRatio = 0;
      shiftYRatio = 0;
      shiftScale = 1;
      return;
    }
    targetShiftXRatio = Number(nextXRatio) || 0;
    targetShiftYRatio = Number(nextYRatio) || 0;
    targetShiftScale = Math.max(0.5, Number(nextScale) || 1);
    if (immediate) {
      shiftXRatio = targetShiftXRatio;
      shiftYRatio = targetShiftYRatio;
      shiftScale = targetShiftScale;
    }
  }

  function p3_3_getLayoutShift() {
    return {
      shiftXRatio,
      shiftYRatio,
      shiftScale,
      targetShiftXRatio,
      targetShiftYRatio,
      targetShiftScale
    };
  }

  function p3_3_getTransformedBox() {
    if (!store) {
      return { x: 0, y: 0, scale: 1 };
    }
    const scale = debugEyes ? 1 : shiftScale;
    const dx = debugEyes ? 0 : shiftXRatio * width;
    const dy = debugEyes ? 0 : shiftYRatio * height;
    const scaledW = store.boxW * scale;
    const scaledH = store.boxH * scale;
    let x = store.boxX + store.boxW * 0.5 + dx - scaledW * 0.5;
    const y = store.boxY + store.boxH * 0.5 + dy - scaledH * 0.5;

    if (dx > 0) {
      const maxX = Math.max(store.boxX, width - 24 - scaledW);
      if (x > maxX) x = maxX;
    }
    return { x, y, scale };
  }

  function p3_3_updatePointerFromClient(clientX, clientY) {
    if (!store) return;
    const { leftEye, rightEye } = P3_3_CONFIG.EYE_CONFIG;
    const tf = p3_3_getTransformedBox();
    const eyeMidX = tf.x + parX + (leftEye.x + rightEye.x) * 0.5 * store.boxW * tf.scale;
    const eyeMidY = tf.y + parY + (leftEye.y + rightEye.y) * 0.5 * store.boxH * tf.scale;

    targetGazeX = p3_3_clamp((clientX - eyeMidX) / Math.max(width * 0.30, 150), -1, 1);
    targetGazeY = p3_3_clamp((clientY - eyeMidY) / Math.max(height * 0.28, 130), -1, 1);

    const normScreenX = p3_3_clamp((clientX / Math.max(1, width)) * 2 - 1, -1, 1);
    const normScreenY = p3_3_clamp((clientY / Math.max(1, height)) * 2 - 1, -1, 1);
    targetParX = normScreenX * 3;
    targetParY = normScreenY * 3;
    timeSinceInteraction = 0;
  }

  function p3_3_onPointerMove(event) {
    if (debugEyes && debugDragTarget && store) {
      const eye = P3_3_CONFIG.EYE_CONFIG[debugDragTarget];
      const drawBoxX = Math.round(store.boxX + parX);
      const drawBoxY = Math.round(store.boxY + parY);
      eye.x = p3_3_clamp((event.clientX - drawBoxX) / Math.max(1, store.boxW), 0.05, 0.95);
      eye.y = p3_3_clamp((event.clientY - drawBoxY) / Math.max(1, store.boxH), 0.05, 0.95);
      p3_3_refreshEyeCalibration();
      return;
    }
    if (debugEyes) {
      debugHoverTarget = p3_3_hitTestDebugEye(event.clientX, event.clientY);
    }
    p3_3_updatePointerFromClient(event.clientX, event.clientY);
  }

  function p3_3_onPointerDown(event) {
    if (debugEyes) {
      if (debugHudEl && event.target && debugHudEl.contains(event.target)) {
        return;
      }
      const hit = p3_3_hitTestDebugEye(event.clientX, event.clientY);
      if (hit) {
        debugDragTarget = hit;
        debugHoverTarget = hit;
        return;
      }
    }
    p3_3_updatePointerFromClient(event.clientX, event.clientY);
  }

  function p3_3_onPointerUp() {
    debugDragTarget = null;
  }

  function p3_3_onWheel(event) {
    if (!debugEyes) return;
    const hit = p3_3_hitTestDebugEye(event.clientX, event.clientY);
    if (!hit) return;
    event.preventDefault();
    const eye = P3_3_CONFIG.EYE_CONFIG[hit];
    if (event.shiftKey) {
      const step = event.deltaY > 0 ? 0.025 : -0.025;
      eye.angle = p3_3_clamp((eye.angle || 0) + step, -0.8, 0.8);
    } else {
      const scale = event.deltaY > 0 ? 0.95 : 1.05;
      eye.rx = p3_3_clamp(eye.rx * scale, 0.012, 0.14);
      eye.ry = p3_3_clamp(eye.ry * scale, 0.008, 0.10);
    }
    p3_3_refreshEyeCalibration();
  }

  function p3_3_onTouchStart(event) {
    if (event.touches && event.touches.length > 0) {
      p3_3_updatePointerFromClient(event.touches[0].clientX, event.touches[0].clientY);
    }
  }

  function p3_3_onTouchMove(event) {
    if (event.touches && event.touches.length > 0) {
      p3_3_updatePointerFromClient(event.touches[0].clientX, event.touches[0].clientY);
    }
  }

  function p3_3_onPointerLeave() {
    debugDragTarget = null;
    timeSinceInteraction = P3_3_INACTIVITY_DELAY + 0.1;
  }

  let listenersBound = false;
  function p3_3_bindListeners() {
    if (listenersBound) return;
    listenersBound = true;
    window.addEventListener("pointermove", p3_3_onPointerMove, { passive: true });
    window.addEventListener("pointerdown", p3_3_onPointerDown, { passive: true });
    window.addEventListener("touchstart", p3_3_onTouchStart, { passive: true });
    window.addEventListener("touchmove", p3_3_onTouchMove, { passive: true });
    window.addEventListener("pointerleave", p3_3_onPointerLeave, { passive: true });
    if (debugEyes) {
      window.addEventListener("pointerup", p3_3_onPointerUp, { passive: true });
      window.addEventListener("wheel", p3_3_onWheel, { passive: false });
    }
  }

  function p3_3_unbindListeners() {
    if (!listenersBound) return;
    listenersBound = false;
    window.removeEventListener("pointermove", p3_3_onPointerMove);
    window.removeEventListener("pointerdown", p3_3_onPointerDown);
    window.removeEventListener("touchstart", p3_3_onTouchStart);
    window.removeEventListener("touchmove", p3_3_onTouchMove);
    window.removeEventListener("pointerleave", p3_3_onPointerLeave);
    if (debugEyes) {
      window.removeEventListener("pointerup", p3_3_onPointerUp);
      window.removeEventListener("wheel", p3_3_onWheel);
    }
  }

  function p3_3_evalBlinkCurve(progress) {
    if (progress < 0) return 0;
    if (progress <= 0.40) {
      const p = progress / 0.40;
      return 1 - Math.pow(1 - p, 2);
    }
    const p = p3_3_clamp((progress - 0.40) / 0.60, 0, 1);
    return Math.pow(1 - p, 1.6);
  }

  function p3_3_updateAll(deltaTime) {
    const dt = Math.min(0.05, Math.max(0, deltaTime));
    totalElapsed += dt;
    timeSinceInteraction += dt;

    if (timeSinceInteraction > P3_3_INACTIVITY_DELAY) {
      targetGazeX = 0;
      targetGazeY = 0;
      targetParX = 0;
      targetParY = 0;
    }

    const easeRate = 1 - Math.pow(1 - 0.10, dt * 60);
    gazeX += (targetGazeX - gazeX) * easeRate;
    gazeY += (targetGazeY - gazeY) * easeRate;
    parX += (targetParX - parX) * easeRate;
    parY += (targetParY - parY) * easeRate;

    if (debugEyes) {
      shiftXRatio = 0;
      shiftYRatio = 0;
      shiftScale = 1;
    } else {
      const shiftEase = 1 - Math.pow(1 - 0.065, dt * 60);
      shiftXRatio += (targetShiftXRatio - shiftXRatio) * shiftEase;
      shiftYRatio += (targetShiftYRatio - shiftYRatio) * shiftEase;
      shiftScale += (targetShiftScale - shiftScale) * shiftEase;
    }

    if (blinkProgress >= 0) {
      blinkProgress += dt / blinkDuration;
      if (blinkProgress >= 1) {
        blinkProgress = -1;
        nextBlinkTimer = 4.5 + Math.random() * 3.0;
      }
    } else {
      nextBlinkTimer -= dt;
      if (nextBlinkTimer <= 0) {
        blinkProgress = 0;
      }
    }

    if (!isGridReady || !store) return;

    if (!hasCompleted) {
      assemblyElapsed += dt;

      for (const d of morphDrones) {
        const tx = store.boxX + d.target.localX;
        const ty = store.boxY + d.target.localY;
        if (!d.hasArrived) {
          if (assemblyElapsed < d.launchTime) {
            const hx = Math.sin(totalElapsed * d.hoverSpeed + d.hoverPhase) * d.hoverAmp;
            const hy = Math.cos(totalElapsed * d.hoverSpeed * 0.78 + d.hoverPhase) * d.hoverAmp;
            d.x = d.startX + hx;
            d.y = d.startY + hy;
            continue;
          }
          const rawT = (assemblyElapsed - d.launchTime) / d.flightDuration;
          const t = p3_3_smoothstep(0, 1, rawT);
          const inv = 1 - t;
          const inv2 = inv * inv;
          const t2 = t * t;

          d.x = inv2 * inv * d.startX + 3 * inv2 * t * d.ctrl1X + 3 * inv * t2 * d.ctrl2X + t2 * t * tx;
          d.y = inv2 * inv * d.startY + 3 * inv2 * t * d.ctrl1Y + 3 * inv * t2 * d.ctrl2Y + t2 * t * ty;
          d.z = Math.sin(Math.PI * t) * d.zSign;

          if (Math.hypot(tx - d.x, ty - d.y) <= P3_3_SNAP_PX || rawT >= 1) {
            d.hasArrived = true;
            d.morphAge = 0;
            d.z = 0;
            p3_3_triggerMaskStamp(d.target, assemblyElapsed);
          }
        } else {
          d.morphAge += dt;
          const snap = Math.min(1, d.morphAge / 0.16);
          d.x += (tx - d.x) * snap;
          d.y += (ty - d.y) * snap;
        }
      }

      if (revealStamps.length > 0) {
        const remaining = [];
        for (const stamp of revealStamps) {
          stamp.age += dt;
          const p = p3_3_smoothstep(0, 1, stamp.age / stamp.duration);
          const curRadius = stamp.maxRadius * p;
          if (curRadius - stamp.prevRadius >= 1.5 || p >= 1) {
            p3_3_stampCircle(stamp.x, stamp.y, curRadius);
            stamp.prevRadius = curRadius;
          }
          if (stamp.age < stamp.duration) {
            remaining.push(stamp);
          }
        }
        revealStamps = remaining;
      }

      if (assemblyElapsed >= 3.95) {
        const globalFill = p3_3_smoothstep(3.95, 5.6, assemblyElapsed);
        revealCtx.save();
        revealCtx.fillStyle = `rgba(255,255,255,${(globalFill * 0.18).toFixed(3)})`;
        revealCtx.fillRect(0, 0, store.boxW, store.boxH);
        revealCtx.restore();
      }

      if (assemblyElapsed >= P3_3_COMPLETE_TIME) {
        hasCompleted = true;
        revealCtx.fillStyle = "#ffffff";
        revealCtx.fillRect(0, 0, store.boxW, store.boxH);
        revealStamps = [];

        if (typeof onComplete === "function") {
          onComplete({
            updateDetails: p3_3_updateAll,
            resizeDetails: p3_3_resize,
            renderFull: p3_3_renderAll,
            setLayoutShift: p3_3_setLayoutShift,
            getLayoutShift: p3_3_getLayoutShift,
            destroy: p3_3_destroyFull
          });
        }
      }
    }
  }

  function p3_3_sampleBilinearPatch(src, pw, ph, sx, sy) {
    const cx = p3_3_clamp(sx, 0, pw - 1.001);
    const cy = p3_3_clamp(sy, 0, ph - 1.001);
    const x0 = cx | 0;
    const y0 = cy | 0;
    const x1 = Math.min(pw - 1, x0 + 1);
    const y1 = Math.min(ph - 1, y0 + 1);
    const fx = cx - x0;
    const fy = cy - y0;

    const i00 = (y0 * pw + x0) * 4;
    const i10 = (y0 * pw + x1) * 4;
    const i01 = (y1 * pw + x0) * 4;
    const i11 = (y1 * pw + x1) * 4;

    const w00 = (1 - fx) * (1 - fy);
    const w10 = fx * (1 - fy);
    const w01 = (1 - fx) * fy;
    const w11 = fx * fy;

    return [
      src[i00] * w00 + src[i10] * w10 + src[i01] * w01 + src[i11] * w11,
      src[i00 + 1] * w00 + src[i10 + 1] * w10 + src[i01 + 1] * w01 + src[i11 + 1] * w11,
      src[i00 + 2] * w00 + src[i10 + 2] * w10 + src[i01 + 2] * w01 + src[i11 + 2] * w11
    ];
  }

  function p3_3_warpAndCompositeEyePatch(ctx, patch, drawBoxX, drawBoxY, blinkT, revealAlpha) {
    if (!patch || revealAlpha <= 0.01) return;

    const { maxShiftX, maxShiftY, eyeClarityBoost } = P3_3_CONFIG.EYE_CONFIG;
    const shiftPxX = gazeX * maxShiftX * patch.rxP;
    const shiftPxY = gazeY * maxShiftY * patch.ryP;
    const underlayGain = p3_3_clamp(P3_3_CONFIG.UNDERLAY_REALISM, 0, 1);

    const { pw, ph, cxP, cyP, rxP, ryP, cosA, sinA, src, warpedRgb, outImageData } = patch;
    const out = outImageData.data;

    for (let py = 0; py < ph; py += 1) {
      const dy = py - cyP;
      for (let px = 0; px < pw; px += 1) {
        const dx = px - cxP;
        const u = (dx * cosA + dy * sinA) / rxP;
        const v = (-dx * sinA + dy * cosA) / ryP;
        const taper = Math.max(0.14, 1 - u * u * 0.55);
        const r = Math.hypot(u, v / taper);
        const outIdx = (py * pw + px) * 4;
        const wIdx = (py * pw + px) * 3;

        if (r >= 1.0) {
          out[outIdx + 3] = 0;
          warpedRgb[wIdx] = src[outIdx];
          warpedRgb[wIdx + 1] = src[outIdx + 1];
          warpedRgb[wIdx + 2] = src[outIdx + 2];
          continue;
        }

        const feather = 1 - p3_3_smoothstep(0.74, 1.0, r);
        const w = 1 - p3_3_smoothstep(0.28, 0.84, r);

        let sx = px - shiftPxX * w;
        let sy = py - shiftPxY * w;

        if (blinkT > 0.004) {
          const topV = -taper;
          const botV = taper;
          const lidShiftV = blinkT * (botV - topV) * 0.96;
          if (v < topV + lidShiftV) {
            const sampleV = v - lidShiftV;
            const lidDx = (u * rxP) * cosA - (sampleV * ryP) * sinA;
            const lidDy = (u * rxP) * sinA + (sampleV * ryP) * cosA;
            sx = cxP + lidDx;
            sy = cyP + lidDy;
          }
        }

        const rgb = p3_3_sampleBilinearPatch(src, pw, ph, sx, sy);
        let rr = rgb[0];
        let gg = rgb[1];
        let bb = rgb[2];

        const clarity = eyeClarityBoost * w;
        if (clarity > 0.005) {
          const lum = 0.299 * rr + 0.587 * gg + 0.114 * bb;
          const pivot = 112;
          const contrastScale = 1 + clarity * 1.15;
          rr = p3_3_clamp(pivot + (rr - pivot) * contrastScale + (rr - lum) * clarity * 0.2, 0, 255);
          gg = p3_3_clamp(pivot + (gg - pivot) * contrastScale + (gg - lum) * clarity * 0.2, 0, 255);
          bb = p3_3_clamp(pivot + (bb - pivot) * contrastScale + (bb - lum) * clarity * 0.2, 0, 255);
        }

        warpedRgb[wIdx] = rr;
        warpedRgb[wIdx + 1] = gg;
        warpedRgb[wIdx + 2] = bb;

        out[outIdx] = Math.round(5 + (rr - 5) * underlayGain);
        out[outIdx + 1] = Math.round(5 + (gg - 5) * underlayGain);
        out[outIdx + 2] = Math.round(5 + (bb - 5) * underlayGain);
        out[outIdx + 3] = Math.round(feather * 255 * revealAlpha);
      }
    }

    patch.outCtx.putImageData(outImageData, 0, 0);
    ctx.drawImage(
      patch.outCanvas,
      drawBoxX + patch.logX,
      drawBoxY + patch.logY,
      patch.logW,
      patch.logH
    );
  }

  function p3_3_renderWarpedEyeMicroAscii(ctx, drawBoxX, drawBoxY, leftReveal, rightReveal) {
    if (!store || store.eyeCells.length === 0) return;

    const { eyeCells, eyePatches, patchScale, lumP4, lumSpan, fontSize } = store;
    const rampLen = P3_3_ASCII_RAMP.length;
    ctx.font = `600 ${fontSize.toFixed(2)}px "Courier New", Courier, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (let i = 0; i < eyeCells.length; i += 1) {
      const cell = eyeCells[i];
      const info = cell.eyeInfo;
      const patch = info.side === "left" ? eyePatches.left : eyePatches.right;
      if (!patch) continue;

      const eyeReveal = hasCompleted
        ? 1
        : Math.max(
          info.side === "left" ? leftReveal : rightReveal,
          p3_3_clamp((assemblyElapsed - cell.unlockTime) / 0.35, 0, 1)
        );
      if (eyeReveal <= 0.01) continue;

      const lx = p3_3_clamp(Math.round((cell.localX - patch.logX) * patchScale), 0, patch.pw - 1);
      const ly = p3_3_clamp(Math.round((cell.localY - patch.logY) * patchScale), 0, patch.ph - 1);
      const wIdx = (ly * patch.pw + lx) * 3;

      const rr = patch.warpedRgb[wIdx];
      const gg = patch.warpedRgb[wIdx + 1];
      const bb = patch.warpedRgb[wIdx + 2];
      const lum0 = 0.299 * rr + 0.587 * gg + 0.114 * bb;

      const norm = p3_3_clamp((lum0 - lumP4) / lumSpan, 0, 1);
      const gamma = Math.pow(norm, 0.92);
      const finalLum = (gamma * 0.75 + (gamma * gamma * (3 - 2 * gamma)) * 0.25) * 255 * cell.maskVal;
      if (finalLum < 12) continue;

      const normLum = (finalLum - 12) / 243;
      const charIndex = Math.min(rampLen - 1, Math.max(1, Math.floor(normLum * rampLen)));
      const ch = P3_3_ASCII_RAMP[charIndex];
      const style = p3_3_formatGlyphStyle(rr, gg, bb, lum0, finalLum);

      ctx.fillStyle = style;
      ctx.globalAlpha = cell.maskVal * eyeReveal;
      ctx.fillText(ch, drawBoxX + cell.localX, drawBoxY + cell.localY);
    }
  }

  function p3_3_renderDebugEyes(ctx, drawBoxX, drawBoxY) {
    if (!store) return;
    const { leftEye, rightEye } = P3_3_CONFIG.EYE_CONFIG;
    const entries = [
      { key: "leftEye", eye: leftEye },
      { key: "rightEye", eye: rightEye }
    ];

    for (const entry of entries) {
      const { key, eye } = entry;
      const cx = drawBoxX + eye.x * store.boxW;
      const cy = drawBoxY + eye.y * store.boxH;
      const rx = eye.rx * store.boxW;
      const ry = eye.ry * store.boxH;
      const angle = eye.angle || 0;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const isHot = debugDragTarget === key || debugHoverTarget === key;

      ctx.strokeStyle = isHot ? "rgba(0, 255, 255, 0.98)" : "rgba(0, 235, 255, 0.72)";
      ctx.lineWidth = isHot ? 1.6 : 1.15;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      const steps = 40;
      for (let s = 0; s <= steps; s += 1) {
        const theta = (s / steps) * Math.PI * 2;
        const u = Math.cos(theta);
        const taper = Math.max(0.14, 1 - u * u * 0.55);
        const v = Math.sin(theta) * taper;
        const lx = u * rx;
        const ly = v * ry;
        const px = cx + lx * cosA - ly * sinA;
        const py = cy + lx * sinA + ly * cosA;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = isHot ? "#ffffff" : "rgba(0, 235, 255, 0.9)";
      ctx.beginPath();
      ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function p3_3_renderAll(ctx, elapsed) {
    const now = Number.isFinite(elapsed) ? elapsed : totalElapsed;
    if (!isGridReady || !store) {
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      return;
    }

    const { boxW, boxH, fontSize, eyeCells, eyePatches, peakHighlights, hybridPortraitCanvas } = store;
    const tf = p3_3_getTransformedBox();
    const drawBoxX = Math.round(tf.x + parX);
    const drawBoxY = Math.round(tf.y + parY);
    const blinkT = p3_3_evalBlinkCurve(blinkProgress);

    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    ctx.translate(drawBoxX, drawBoxY);
    if (tf.scale !== 1) {
      ctx.scale(tf.scale, tf.scale);
    }

    if (hasCompleted) {
      ctx.globalAlpha = 1;
      ctx.drawImage(hybridPortraitCanvas, 0, 0, boxW, boxH);
    } else {
      compositeCtx.globalCompositeOperation = "source-over";
      compositeCtx.clearRect(0, 0, boxW, boxH);
      compositeCtx.drawImage(revealCanvas, 0, 0, boxW, boxH);
      compositeCtx.globalCompositeOperation = "source-in";
      compositeCtx.drawImage(hybridPortraitCanvas, 0, 0, boxW, boxH);
      compositeCtx.globalCompositeOperation = "source-over";

      ctx.globalAlpha = 1;
      ctx.drawImage(compositeCanvas, 0, 0, boxW, boxH);
    }

    let leftMinUnlock = 2.0;
    let rightMinUnlock = 2.0;
    if (!hasCompleted && eyeCells.length > 0) {
      leftMinUnlock = 5.0;
      rightMinUnlock = 5.0;
      for (let i = 0; i < eyeCells.length; i += 1) {
        const ec = eyeCells[i];
        if (ec.eyeInfo.side === "left" && ec.unlockTime < leftMinUnlock) {
          leftMinUnlock = ec.unlockTime;
        } else if (ec.eyeInfo.side === "right" && ec.unlockTime < rightMinUnlock) {
          rightMinUnlock = ec.unlockTime;
        }
      }
    }

    const leftReveal = hasCompleted
      ? 1
      : p3_3_clamp((assemblyElapsed - leftMinUnlock) / 0.45, 0, 1);
    const rightReveal = hasCompleted
      ? 1
      : p3_3_clamp((assemblyElapsed - rightMinUnlock) / 0.45, 0, 1);

    p3_3_warpAndCompositeEyePatch(ctx, eyePatches.left, 0, 0, blinkT, leftReveal);
    p3_3_warpAndCompositeEyePatch(ctx, eyePatches.right, 0, 0, blinkT, rightReveal);
    p3_3_renderWarpedEyeMicroAscii(ctx, 0, 0, leftReveal, rightReveal);

    if (hasCompleted && peakHighlights.length > 0) {
      ctx.font = `600 ${fontSize.toFixed(2)}px "Courier New", Courier, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.shadowColor = "#ffffff";
      ctx.shadowBlur = 2.5;
      for (let i = 0; i < peakHighlights.length; i += 1) {
        const cell = peakHighlights[i];
        const pulse = Math.max(0, Math.sin(now * 2.4 + cell.phase));
        if (pulse < 0.35) continue;
        ctx.fillStyle = P3_3_CONFIG.ASCII_COLOR_MODE === "mono" ? "#ffd6e0" : "#ffffff";
        ctx.globalAlpha = (pulse - 0.35) * 0.85;
        ctx.fillText(pulse > 0.88 ? "*" : cell.ch, cell.localX, cell.localY);
      }
      ctx.shadowBlur = 0;
    }

    if (!hasCompleted) {
      ctx.font = `600 ${fontSize.toFixed(2)}px "Courier New", Courier, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#ffffff";
      for (let i = 0; i < morphDrones.length; i += 1) {
        const d = morphDrones[i];
        if (!d.hasArrived) {
          const progress = d.launchTime >= assemblyElapsed
            ? 0
            : p3_3_smoothstep(0, 1, (assemblyElapsed - d.launchTime) / d.flightDuration);
          const spriteKey = progress > 0.58 ? d.target.spriteKey : d.startSprite;
          const sprite = ledSprites[spriteKey] || ledSprites.pureWhite;
          const zScale = 1 + 0.26 * d.z;
          const drawSize = 10.5 * (d.radius / 1.25) * zScale;
          const drawX = d.x - tf.x + parX * (progress - 1);
          const drawY = d.y - tf.y + parY * (progress - 1);
          ctx.globalAlpha = p3_3_clamp((d.startAlpha * (1 - progress) + 0.86 * progress) + 0.08 * d.z, 0.2, 1);
          ctx.drawImage(sprite, drawX - drawSize * 0.5, drawY - drawSize * 0.5, drawSize, drawSize);
        } else {
          const morphT = d.morphAge / P3_3_MORPH_DURATION;
          if (morphT >= 1) continue;
          const dotAlpha = 1 - morphT;
          const sprite = ledSprites[d.target.spriteKey] || ledSprites.pureWhite;
          const drawSize = 11 * (d.radius / 1.25) * (1 - 0.35 * morphT);
          const tx = d.target.localX;
          const ty = d.target.localY;
          ctx.globalAlpha = dotAlpha * 0.85;
          ctx.drawImage(sprite, tx - drawSize * 0.5, ty - drawSize * 0.5, drawSize, drawSize);

          ctx.globalAlpha = Math.sin(morphT * Math.PI) * 0.9;
          ctx.fillText(d.target.ch, tx, ty);
        }
      }
    }

    if (debugEyes) {
      p3_3_renderDebugEyes(ctx, 0, 0);
    }

    ctx.restore();
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  }

  function p3_3_resize(nextWidth, nextHeight) {
    const rw = Math.max(1, Math.round(nextWidth));
    const rh = Math.max(1, Math.round(nextHeight));
    if (rw === width && rh === height && isGridReady) {
      return;
    }
    width = rw;
    height = rh;
    if (isGridReady && store) {
      p3_3_buildFormation(store.loadedImage, store.loadedSource, true);
    }
  }

  function p3_3_destroyFull() {
    isDestroyed = true;
    store = null;
    morphDrones = [];
    revealStamps = [];
    stampedRegions.clear();
    debugDragTarget = null;
    debugHoverTarget = null;
    p3_3_unbindListeners();
    p3_3_unmountDebugHud();
  }

  p3_3_mountDebugHud();
  p3_3_bindListeners();
  if (!p3_3_adoptPreloadedCache()) {
    p3_3_tryLoadImage(0);
  }

  return {
    resize: p3_3_resize,
    update: p3_3_updateAll,
    render: p3_3_renderAll,
    setLayoutShift: p3_3_setLayoutShift,
    getLayoutShift: p3_3_getLayoutShift,
    destroy() {
      if (!hasCompleted) {
        p3_3_destroyFull();
      }
    }
  };
}
