export function p2_2_createScroll({ uiLayer, onUntie }) {
  let wrapper = null;
  let ropeButton = null;
  let hintElement = null;
  let isUntied = false;
  let untieTimer = 0;

  function p2_2_mount() {
    const existing = document.getElementById("p2-2-scroll-wrapper");
    if (existing) {
      existing.remove();
    }

    const wrap = document.createElement("div");
    wrap.id = "p2-2-scroll-wrapper";

    const roll = document.createElement("div");
    roll.className = "p2-2-scroll-roll";

    const leftCap = document.createElement("span");
    leftCap.className = "p2-2-rod-cap p2-2-rod-left";
    leftCap.setAttribute("aria-hidden", "true");

    const rightCap = document.createElement("span");
    rightCap.className = "p2-2-rod-cap p2-2-rod-right";
    rightCap.setAttribute("aria-hidden", "true");

    const rope = document.createElement("button");
    rope.id = "p2-2-rope";
    rope.type = "button";
    rope.setAttribute("aria-label", "Untie ribbon");

    roll.appendChild(leftCap);
    roll.appendChild(rope);
    roll.appendChild(rightCap);

    const hint = document.createElement("p");
    hint.id = "p2-2-hint";
    hint.textContent = "Tap the ribbon to untie.";

    wrap.appendChild(roll);
    wrap.appendChild(hint);
    uiLayer.appendChild(wrap);

    wrapper = wrap;
    ropeButton = rope;
    hintElement = hint;

    ropeButton.addEventListener("pointerdown", p2_2_handleUntie);
    ropeButton.addEventListener("click", p2_2_handleUntie);

    window.requestAnimationFrame(() => {
      if (wrapper) {
        wrapper.classList.add("p2-2-visible");
      }
    });
  }

  function p2_2_handleUntie(event) {
    event.preventDefault();
    if (isUntied) {
      return;
    }
    isUntied = true;

    if (ropeButton) {
      ropeButton.classList.add("p2-2-untied");
      ropeButton.removeEventListener("pointerdown", p2_2_handleUntie);
      ropeButton.removeEventListener("click", p2_2_handleUntie);
    }
    if (hintElement) {
      hintElement.classList.add("p2-2-hint-hidden");
    }

    untieTimer = window.setTimeout(() => {
      if (wrapper) {
        wrapper.classList.add("p2-2-fading");
      }
      untieTimer = window.setTimeout(() => {
        p2_2_cleanup();
        if (typeof onUntie === "function") {
          onUntie();
        }
      }, 360);
    }, 320);
  }

  function p2_2_cleanup() {
    window.clearTimeout(untieTimer);
    if (ropeButton) {
      ropeButton.removeEventListener("pointerdown", p2_2_handleUntie);
      ropeButton.removeEventListener("click", p2_2_handleUntie);
    }
    if (wrapper && wrapper.parentNode) {
      wrapper.parentNode.removeChild(wrapper);
    }
    wrapper = null;
    ropeButton = null;
    hintElement = null;
  }

  p2_2_mount();

  return {
    resize() {},
    update() {},
    render() {},
    destroy() {
      p2_2_cleanup();
    }
  };
}
