const P3_4_CONFIG = {
  captionText: "Just like I\u2019ve always told you\u2014this is the face, and especially those eyes, that make me forget almost everything and keep me looking for hours.",
  buttonText: "One last thing I want to say for now",
  captionDelayMs: 1800,
  typeSpeedMs: 36,
  commaPauseMs: 140,
  dashPauseMs: 190,
  buttonDelayAfterCaptionMs: 750
};

function p3_4_createEnvelopeIcon() {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS
    ? document.createElementNS(ns, "svg")
    : document.createElement("svg");
  svg.setAttribute("class", "p3-4-btn-envelope");
  svg.setAttribute("width", "18");
  svg.setAttribute("height", "14");
  svg.setAttribute("viewBox", "0 0 18 14");
  svg.setAttribute("aria-hidden", "true");

  const rect = document.createElementNS
    ? document.createElementNS(ns, "rect")
    : document.createElement("rect");
  rect.setAttribute("x", "1");
  rect.setAttribute("y", "1");
  rect.setAttribute("width", "16");
  rect.setAttribute("height", "12");
  rect.setAttribute("rx", "2");
  rect.setAttribute("fill", "none");
  rect.setAttribute("stroke", "currentColor");
  rect.setAttribute("stroke-width", "1.4");

  const flap = document.createElementNS
    ? document.createElementNS(ns, "path")
    : document.createElement("path");
  flap.setAttribute("d", "M1.5 2 L9 8.2 L16.5 2");
  flap.setAttribute("fill", "none");
  flap.setAttribute("stroke", "currentColor");
  flap.setAttribute("stroke-width", "1.4");
  flap.setAttribute("stroke-linecap", "round");
  flap.setAttribute("stroke-linejoin", "round");

  svg.appendChild(rect);
  svg.appendChild(flap);
  return svg;
}

export function p3_4_createUnlock({ uiLayer, droneSwarm, photoOverlay, onPhaseComplete, onEnterPhase4 }) {
  let hasUnlocked = false;
  let isDestroyed = false;
  let isEnteringPhase4 = false;
  let overlayDetached = false;
  let hasStartedCaption = false;
  let viewportWidth = Math.max(1, Math.round(window.innerWidth || 1024));

  let scrimEl = null;
  let wrapEl = null;
  let captionEl = null;
  let nextBtnEl = null;

  let captionDelayTimer = 0;
  let typeTimer = 0;
  let buttonDelayTimer = 0;
  let exitTimer = 0;

  function p3_4_onNextClick() {
    if (isDestroyed || isEnteringPhase4) {
      return;
    }
    isEnteringPhase4 = true;
    if (nextBtnEl) {
      nextBtnEl.classList.add("p3-4-btn-locked");
      nextBtnEl.removeEventListener("click", p3_4_onNextClick);
    }
    if (scrimEl) {
      scrimEl.classList.add("p3-4-exiting");
    }
    if (wrapEl) {
      wrapEl.classList.add("p3-4-exiting");
    }

    exitTimer = window.setTimeout(() => {
      if (isDestroyed) {
        return;
      }
      if (typeof onEnterPhase4 === "function") {
        onEnterPhase4();
      }
    }, 300);
  }

  function p3_4_applyPortraitShift(nextWidth) {
    if (!photoOverlay || typeof photoOverlay.setLayoutShift !== "function") {
      return;
    }
    if (nextWidth >= 768) {
      photoOverlay.setLayoutShift(0.16, 0, 0.96);
    } else {
      photoOverlay.setLayoutShift(0.05, -0.06, 0.90);
    }
  }

  function p3_4_mountCaptionUI() {
    const host = uiLayer || document.getElementById("core-ui-layer") || document.body;
    if (!host) {
      return;
    }

    const oldScrim = document.getElementById("p3-4-scrim");
    if (oldScrim) oldScrim.remove();
    const oldWrap = document.getElementById("p3-4-caption-wrap");
    if (oldWrap) oldWrap.remove();

    scrimEl = document.createElement("div");
    scrimEl.id = "p3-4-scrim";
    scrimEl.setAttribute("aria-hidden", "true");

    wrapEl = document.createElement("div");
    wrapEl.id = "p3-4-caption-wrap";

    captionEl = document.createElement("p");
    captionEl.id = "p3-4-caption";
    const textNode = document.createTextNode("");
    const cursorEl = document.createElement("span");
    cursorEl.className = "p3-4-cursor";
    cursorEl.setAttribute("aria-hidden", "true");
    captionEl.appendChild(textNode);
    captionEl.appendChild(cursorEl);

    nextBtnEl = document.createElement("button");
    nextBtnEl.id = "p3-4-next-btn";
    nextBtnEl.type = "button";

    const envelopeIcon = p3_4_createEnvelopeIcon();
    const btnTextSpan = document.createElement("span");
    btnTextSpan.className = "p3-4-btn-text";
    btnTextSpan.textContent = P3_4_CONFIG.buttonText;
    const arrowSpan = document.createElement("span");
    arrowSpan.className = "p3-4-btn-arrow";
    arrowSpan.setAttribute("aria-hidden", "true");
    arrowSpan.textContent = "\u2192";

    nextBtnEl.appendChild(envelopeIcon);
    nextBtnEl.appendChild(btnTextSpan);
    nextBtnEl.appendChild(arrowSpan);
    nextBtnEl.addEventListener("click", p3_4_onNextClick);

    wrapEl.appendChild(captionEl);
    wrapEl.appendChild(nextBtnEl);
    host.appendChild(scrimEl);
    host.appendChild(wrapEl);

    const fullCaption = P3_4_CONFIG.captionText;
    let charIndex = 0;

    function p3_4_typeStep() {
      if (isDestroyed) {
        return;
      }
      if (charIndex < fullCaption.length) {
        charIndex += 1;
        textNode.textContent = fullCaption.slice(0, charIndex);
        const ch = fullCaption.charAt(charIndex - 1);
        const nextDelay = ch === "\u2014"
          ? P3_4_CONFIG.dashPauseMs
          : ch === ","
            ? P3_4_CONFIG.commaPauseMs
            : P3_4_CONFIG.typeSpeedMs;
        typeTimer = window.setTimeout(p3_4_typeStep, nextDelay);
      } else {
        captionEl.classList.add("p3-4-caption-done");
        buttonDelayTimer = window.setTimeout(() => {
          if (isDestroyed || !nextBtnEl) {
            return;
          }
          nextBtnEl.classList.add("p3-4-btn-visible");
        }, P3_4_CONFIG.buttonDelayAfterCaptionMs);
      }
    }

    captionDelayTimer = window.setTimeout(() => {
      if (isDestroyed) {
        return;
      }
      hasStartedCaption = true;
      p3_4_applyPortraitShift(viewportWidth);
      if (scrimEl) scrimEl.classList.add("p3-4-visible");
      if (wrapEl) wrapEl.classList.add("p3-4-visible");
      p3_4_typeStep();
    }, P3_4_CONFIG.captionDelayMs);
  }

  function p3_4_cleanupUI() {
    window.clearTimeout(captionDelayTimer);
    window.clearTimeout(typeTimer);
    window.clearTimeout(buttonDelayTimer);
    window.clearTimeout(exitTimer);
    if (nextBtnEl) {
      nextBtnEl.removeEventListener("click", p3_4_onNextClick);
    }
    if (scrimEl && scrimEl.parentNode) {
      scrimEl.parentNode.removeChild(scrimEl);
    }
    if (wrapEl && wrapEl.parentNode) {
      wrapEl.parentNode.removeChild(wrapEl);
    }
    scrimEl = null;
    wrapEl = null;
    captionEl = null;
    nextBtnEl = null;
  }

  p3_4_mountCaptionUI();

  return {
    detachOverlay() {
      overlayDetached = true;
      return photoOverlay;
    },

    resize(nextWidth, nextHeight) {
      viewportWidth = Math.max(1, Math.round(nextWidth || window.innerWidth || 1024));
      if (hasStartedCaption) {
        p3_4_applyPortraitShift(viewportWidth);
      }
      if (photoOverlay && typeof photoOverlay.resizeDetails === "function") {
        photoOverlay.resizeDetails(nextWidth, nextHeight);
      }
    },

    update(deltaTime) {
      if (photoOverlay && typeof photoOverlay.updateDetails === "function") {
        photoOverlay.updateDetails(deltaTime);
      } else if (droneSwarm) {
        droneSwarm.update(deltaTime);
      }
      if (!hasUnlocked) {
        hasUnlocked = true;
        if (typeof onPhaseComplete === "function") {
          onPhaseComplete();
        }
      }
    },

    render(ctx, elapsed) {
      if (photoOverlay && typeof photoOverlay.renderFull === "function") {
        photoOverlay.renderFull(ctx, elapsed);
        return;
      }
      if (photoOverlay && typeof photoOverlay.renderDetails === "function") {
        photoOverlay.renderDetails(ctx, elapsed);
      }
      if (droneSwarm) {
        droneSwarm.render(ctx, elapsed);
      }
    },

    destroy() {
      isDestroyed = true;
      p3_4_cleanupUI();
      if (!overlayDetached && photoOverlay && typeof photoOverlay.destroy === "function") {
        photoOverlay.destroy();
      }
    }
  };
}
