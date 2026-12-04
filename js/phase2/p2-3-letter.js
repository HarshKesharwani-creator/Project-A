export const P2_3_LETTER_BLOCKS = {
  greeting: "Hey,",
  paragraphs: [
    "I really wanted to gift you something meaningful. Materialistic things have never really been my style\u2014they rarely carry the feeling you actually want to give.",
    "Then I remembered how you wished for a handwritten letter, so I built you this digital one instead.",
    "I know it took me a little time, but that was only because I wanted every little piece of it to be as perfect as it could possibly get."
  ],
  signoff: "\u2014 Worth the wait, I hope."
};

export const P2_3_LETTER_TEXT = [
  P2_3_LETTER_BLOCKS.greeting,
  ...P2_3_LETTER_BLOCKS.paragraphs,
  P2_3_LETTER_BLOCKS.signoff
].join("\n\n");

export function p2_3_createLetter({ uiLayer, onLetterReady }) {
  let container = null;
  let unrollTimer = 0;
  let sweepTimer = 0;

  function p2_3_mount() {
    const existing = document.getElementById("p2-3-scroll-container");
    if (existing) {
      existing.remove();
    }

    const scrollWrap = document.createElement("section");
    scrollWrap.id = "p2-3-scroll-container";
    scrollWrap.setAttribute("aria-label", "Letter");

    const topRod = document.createElement("div");
    topRod.className = "p2-3-rod";

    const body = document.createElement("div");
    body.id = "p2-3-scroll-body";

    const letter = document.createElement("div");
    letter.className = "p2-3-letter-text";

    const greetingEl = document.createElement("p");
    greetingEl.className = "p2-3-letter-greeting";
    greetingEl.textContent = P2_3_LETTER_BLOCKS.greeting;
    letter.appendChild(greetingEl);

    for (const paraText of P2_3_LETTER_BLOCKS.paragraphs) {
      const p = document.createElement("p");
      p.className = "p2-3-letter-para";
      p.textContent = paraText;
      letter.appendChild(p);
    }

    const signoffEl = document.createElement("p");
    signoffEl.className = "p2-3-letter-signoff";
    signoffEl.textContent = P2_3_LETTER_BLOCKS.signoff;
    letter.appendChild(signoffEl);

    body.appendChild(letter);

    const bottomRod = document.createElement("div");
    bottomRod.className = "p2-3-rod";

    scrollWrap.appendChild(topRod);
    scrollWrap.appendChild(body);
    scrollWrap.appendChild(bottomRod);
    uiLayer.appendChild(scrollWrap);

    container = scrollWrap;

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (container) {
          container.classList.add("p2-3-unrolled");
        }
      });
    });

    unrollTimer = window.setTimeout(() => {
      if (typeof onLetterReady === "function") {
        onLetterReady();
      }
    }, 920);
  }

  function p2_3_sweepAway() {
    if (!container) {
      return;
    }
    const target = container;
    container = null;
    target.classList.add("p2-4-swept");
    sweepTimer = window.setTimeout(() => {
      if (target.parentNode) {
        target.parentNode.removeChild(target);
      }
    }, 2600);
  }

  function p2_3_cleanup() {
    window.clearTimeout(unrollTimer);
    window.clearTimeout(sweepTimer);
    if (container && container.parentNode) {
      container.parentNode.removeChild(container);
    }
    const leftover = document.getElementById("p2-3-scroll-container");
    if (leftover && leftover.parentNode) {
      leftover.parentNode.removeChild(leftover);
    }
    container = null;
  }

  p2_3_mount();

  return {
    sweepAway: p2_3_sweepAway,
    resize() {},
    update() {},
    render() {},
    destroy() {
      p2_3_cleanup();
    }
  };
}
