import { unlockAudio } from "../core-audio.js";

const P1_1_ENVELOPE_LINES = [
  "+-----------------+",
  "|\\               /|",
  "| \\             / |",
  "|  \\     .     /  |",
  "|   +---------+   |",
  "|  /           \\  |",
  "| /             \\ |",
  "+-----------------+"
];

const P1_1_HINT_GAP = 24;
const P1_1_HIT_PADDING = 28;

export function p1_1_createEnvelope({ canvas, uiLayer, onComplete }) {
  let width = 0;
  let height = 0;
  let centerX = 0;
  let centerY = 0;
  let fontSize = 13;
  let lineHeight = 18;
  let envelopeWidth = 210;
  let envelopeHeight = 198;
  let hitbox = { left: 0, right: 0, top: 0, bottom: 0 };

  let isClosing = false;
  let isCompleted = false;
  let hintElement = null;

  function p1_1_createHint() {
    const existing = document.getElementById("p1-1-hint");
    if (existing) {
      existing.remove();
    }
    const hint = document.createElement("p");
    hint.id = "p1-1-hint";
    hint.textContent = "Tap to open.";
    uiLayer.appendChild(hint);
    hintElement = hint;
  }

  function p1_1_updateLayout() {
    if (width <= 0 || height <= 0) {
      return;
    }

    const maxByWidth = Math.floor((width * 0.56) / (19 * 0.61));
    const maxByHeight = Math.floor((height * 0.24) / (P1_1_ENVELOPE_LINES.length * 1.32));
    fontSize = Math.max(9.5, Math.min(12.5, maxByWidth, maxByHeight));
    lineHeight = Math.round(fontSize * 1.32);

    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.save();
      ctx.font = `${fontSize}px "Courier New", Courier, monospace`;
      envelopeWidth = ctx.measureText(P1_1_ENVELOPE_LINES[0]).width;
      ctx.restore();
    } else {
      envelopeWidth = 19 * fontSize * 0.6;
    }

    envelopeHeight = P1_1_ENVELOPE_LINES.length * lineHeight;
    centerX = width * 0.5;
    centerY = height * 0.45;

    hitbox = {
      left: centerX - envelopeWidth * 0.5 - P1_1_HIT_PADDING,
      right: centerX + envelopeWidth * 0.5 + P1_1_HIT_PADDING,
      top: centerY - envelopeHeight * 0.5 - P1_1_HIT_PADDING,
      bottom: centerY + envelopeHeight * 0.5 + P1_1_HIT_PADDING
    };

    if (hintElement) {
      const hintTop = Math.round(centerY + envelopeHeight * 0.5 + P1_1_HINT_GAP);
      hintElement.style.setProperty("--p1-1-hint-top", `${hintTop}px`);
    }
  }

  function p1_1_isPointInside(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    return (
      x >= hitbox.left &&
      x <= hitbox.right &&
      y >= hitbox.top &&
      y <= hitbox.bottom
    );
  }

  function p1_1_fadeOutHint() {
    if (!hintElement) {
      return;
    }
    const hintToRemove = hintElement;
    hintElement = null;
    const currentOpacity = window.getComputedStyle(hintToRemove).opacity;
    hintToRemove.style.opacity = currentOpacity;
    hintToRemove.style.animation = "none";
    void hintToRemove.offsetWidth;
    hintToRemove.classList.add("p1-1-hint-hidden");
    hintToRemove.style.opacity = "";
    window.setTimeout(() => {
      if (hintToRemove.parentNode) {
        hintToRemove.parentNode.removeChild(hintToRemove);
      }
    }, 500);
  }

  function p1_1_triggerOpen() {
    unlockAudio();
    if (isClosing || isCompleted) {
      return;
    }
    isClosing = true;
    isCompleted = true;
    p1_1_fadeOutHint();
    p1_1_unbindEvents();
    if (typeof onComplete === "function") {
      onComplete({
        lines: P1_1_ENVELOPE_LINES,
        centerX,
        centerY,
        fontSize,
        lineHeight
      });
    }
  }

  function p1_1_onPointerDown(event) {
    if (!p1_1_isPointInside(event.clientX, event.clientY)) {
      return;
    }
    p1_1_triggerOpen();
  }

  function p1_1_onClick(event) {
    if (!p1_1_isPointInside(event.clientX, event.clientY)) {
      return;
    }
    p1_1_triggerOpen();
  }

  function p1_1_onPointerMove(event) {
    if (isClosing || isCompleted) {
      canvas.style.cursor = "default";
      return;
    }
    canvas.style.cursor = p1_1_isPointInside(event.clientX, event.clientY) ? "pointer" : "default";
  }

  function p1_1_bindEvents() {
    canvas.addEventListener("pointerdown", p1_1_onPointerDown);
    canvas.addEventListener("click", p1_1_onClick);
    canvas.addEventListener("pointermove", p1_1_onPointerMove);
  }

  function p1_1_unbindEvents() {
    canvas.removeEventListener("pointerdown", p1_1_onPointerDown);
    canvas.removeEventListener("click", p1_1_onClick);
    canvas.removeEventListener("pointermove", p1_1_onPointerMove);
    canvas.style.cursor = "default";
  }

  function p1_1_cleanup() {
    p1_1_unbindEvents();
    if (hintElement && hintElement.parentNode) {
      hintElement.parentNode.removeChild(hintElement);
    }
    hintElement = null;
  }

  p1_1_createHint();
  p1_1_bindEvents();

  return {
    resize(nextWidth, nextHeight) {
      width = nextWidth;
      height = nextHeight;
      p1_1_updateLayout();
    },

    update() {
    },

    render(ctx, elapsed) {
      if (isCompleted) {
        return;
      }

      const breath = 0.5 + 0.5 * Math.sin(elapsed * 1.65);
      const scale = 1 + Math.sin(elapsed * 1.65) * 0.015;
      const finalAlpha = 0.84 + 0.16 * breath;

      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.scale(scale, scale);
      ctx.font = `${fontSize}px "Courier New", Courier, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.shadowColor = `rgba(232, 86, 118, ${(0.7 * finalAlpha).toFixed(3)})`;
      ctx.shadowBlur = 10 + 8 * breath;
      ctx.fillStyle = `rgba(242, 125, 150, ${finalAlpha.toFixed(3)})`;

      const startY = -((P1_1_ENVELOPE_LINES.length - 1) * lineHeight) * 0.5;
      for (let i = 0; i < P1_1_ENVELOPE_LINES.length; i += 1) {
        ctx.fillText(P1_1_ENVELOPE_LINES[i], 0, startY + i * lineHeight);
      }

      ctx.restore();
    },

    destroy() {
      isCompleted = true;
      p1_1_cleanup();
    }
  };
}
