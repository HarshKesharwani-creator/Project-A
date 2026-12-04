const P1_2_PROMPT_TEXT = "Quick calibration needed. Trace the dotted line to continue.";
const P1_2_DISSOLVE_DURATION = 0.8;
const P1_2_CHAR_INTERVAL = 0.036;
const P1_2_SENTENCE_PAUSE = 0.24;
const P1_2_COMPLETE_DELAY = 0.22;

const P1_2_FALLBACK_LINES = [
  "+-----------------+",
  "|\\               /|",
  "| \\             / |",
  "|  \\     .     /  |",
  "|   +---------+   |",
  "|  /           \\  |",
  "| /             \\ |",
  "+-----------------+"
];

export function p1_2_createPrompt({ canvas, uiLayer, envelopeSnapshot, onComplete }) {
  let width = 0;
  let height = 0;
  let particles = [];
  let dissolveElapsed = 0;
  let typingElapsed = 0;
  let typedCount = 0;
  let pauseTimer = 0;
  let completeTimer = 0;
  let typingFinished = false;
  let hasCompleted = false;

  let promptElement = null;
  let textSpan = null;
  let cursorSpan = null;

  function p1_2_createPromptElement() {
    const existing = document.getElementById("p1-2-prompt");
    if (existing) {
      existing.remove();
    }

    const p = document.createElement("p");
    p.id = "p1-2-prompt";

    const text = document.createElement("span");
    text.className = "p1-2-text";

    const cursor = document.createElement("span");
    cursor.className = "p1-2-cursor";
    cursor.setAttribute("aria-hidden", "true");

    p.appendChild(text);
    p.appendChild(cursor);
    uiLayer.appendChild(p);

    promptElement = p;
    textSpan = text;
    cursorSpan = cursor;
  }

  function p1_2_initDissolveParticles() {
    const snapshot = envelopeSnapshot || {};
    const lines = snapshot.lines || P1_2_FALLBACK_LINES;
    const fontSize = snapshot.fontSize || 11;
    const lineHeight = snapshot.lineHeight || Math.round(fontSize * 1.32);
    const centerX = snapshot.centerX || (width > 0 ? width * 0.5 : window.innerWidth * 0.5);
    const centerY = snapshot.centerY || (height > 0 ? height * 0.45 : window.innerHeight * 0.45);

    const ctx = canvas.getContext("2d");
    let charWidth = fontSize * 0.6;
    if (ctx) {
      ctx.save();
      ctx.font = `${fontSize}px "Courier New", Courier, monospace`;
      charWidth = ctx.measureText("M").width;
      ctx.restore();
    }

    const rowCount = lines.length;
    const startY = centerY - ((rowCount - 1) * lineHeight) * 0.5;
    particles = [];

    for (let row = 0; row < rowCount; row += 1) {
      const line = lines[row];
      const colCount = line.length;
      const startX = centerX - ((colCount - 1) * charWidth) * 0.5;
      const rowNorm = row / Math.max(1, rowCount - 1);

      for (let col = 0; col < colCount; col += 1) {
        const ch = line[col];
        if (ch === " ") {
          continue;
        }
        const colOffset = col - (colCount - 1) * 0.5;
        particles.push({
          ch,
          x: startX + col * charWidth,
          y: startY + row * lineHeight,
          vx: colOffset * 2.4 + (Math.random() - 0.5) * 16,
          vy: -(34 + (1 - rowNorm) * 32 + Math.random() * 24),
          rotation: 0,
          vr: (colOffset >= 0 ? 1 : -1) * (0.25 + Math.random() * 0.6),
          delay: rowNorm * 0.12 + Math.random() * 0.08,
          fontSize
        });
      }
    }
  }

  p1_2_createPromptElement();
  p1_2_initDissolveParticles();

  return {
    resize(nextWidth, nextHeight) {
      width = nextWidth;
      height = nextHeight;
    },

    update(deltaTime) {
      dissolveElapsed += deltaTime;

      for (const p of particles) {
        if (dissolveElapsed <= p.delay) {
          continue;
        }
        p.x += p.vx * deltaTime;
        p.y += p.vy * deltaTime;
        p.vy -= 14 * deltaTime;
        p.rotation += p.vr * deltaTime;
      }

      if (hasCompleted) {
        return;
      }

      if (typingFinished) {
        completeTimer += deltaTime;
        if (completeTimer >= P1_2_COMPLETE_DELAY && dissolveElapsed >= P1_2_DISSOLVE_DURATION) {
          hasCompleted = true;
          if (typeof onComplete === "function") {
            onComplete({ promptElement });
          }
        }
        return;
      }

      if (pauseTimer > 0) {
        pauseTimer -= deltaTime;
        return;
      }

      typingElapsed += deltaTime;
      while (typingElapsed >= P1_2_CHAR_INTERVAL && typedCount < P1_2_PROMPT_TEXT.length) {
        typingElapsed -= P1_2_CHAR_INTERVAL;
        typedCount += 1;
        textSpan.textContent = P1_2_PROMPT_TEXT.slice(0, typedCount);

        if (P1_2_PROMPT_TEXT[typedCount - 1] === "." && typedCount < P1_2_PROMPT_TEXT.length) {
          pauseTimer = P1_2_SENTENCE_PAUSE;
          break;
        }
      }

      if (typedCount >= P1_2_PROMPT_TEXT.length) {
        typingFinished = true;
      }
    },

    render(ctx) {
      if (dissolveElapsed > P1_2_DISSOLVE_DURATION + 0.25) {
        return;
      }

      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (const p of particles) {
        const localTime = dissolveElapsed - p.delay;
        if (localTime <= 0) {
          ctx.font = `${p.fontSize}px "Courier New", Courier, monospace`;
          ctx.shadowColor = "rgba(232, 86, 118, 0.65)";
          ctx.shadowBlur = 12;
          ctx.fillStyle = "rgba(242, 125, 150, 0.94)";
          ctx.fillText(p.ch, p.x, p.y);
          continue;
        }

        const progress = Math.min(1, localTime / P1_2_DISSOLVE_DURATION);
        if (progress >= 1) {
          continue;
        }

        const alpha = Math.pow(1 - progress, 1.6) * 0.94;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.font = `${p.fontSize}px "Courier New", Courier, monospace`;
        ctx.shadowColor = `rgba(232, 86, 118, ${(0.65 * alpha).toFixed(3)})`;
        ctx.shadowBlur = 10 * (1 - progress * 0.6);
        ctx.fillStyle = `rgba(242, 125, 150, ${alpha.toFixed(3)})`;
        ctx.fillText(p.ch, 0, 0);
        ctx.restore();
      }

      ctx.restore();
    },

    destroy() {
      if (!hasCompleted && promptElement && promptElement.parentNode) {
        promptElement.parentNode.removeChild(promptElement);
      }
      promptElement = null;
      textSpan = null;
      cursorSpan = null;
    }
  };
}
