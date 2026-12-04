import { P4_CONTENT } from "./p4-content.js";

function p4_2_appendWithLineBreaks(targetEl, text) {
  const lines = String(text).split("\n");
  for (let i = 0; i < lines.length; i += 1) {
    if (i > 0) {
      targetEl.appendChild(document.createElement("br"));
    }
    if (lines[i]) {
      targetEl.appendChild(document.createTextNode(lines[i]));
    }
  }
}

function p4_2_appendHighlightedText(parentEl, rawText) {
  const parts = String(rawText).split(/(\*[^*]+\*|~[^~]+~)/g);
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      const span = document.createElement("span");
      span.className = "p4-2-hl-rose";
      p4_2_appendWithLineBreaks(span, part.slice(1, -1));
      parentEl.appendChild(span);
    } else if (part.startsWith("~") && part.endsWith("~") && part.length > 2) {
      const span = document.createElement("span");
      span.className = "p4-2-hl-gold";
      p4_2_appendWithLineBreaks(span, part.slice(1, -1));
      parentEl.appendChild(span);
    } else {
      p4_2_appendWithLineBreaks(parentEl, part);
    }
  }
}

export function p4_2_createEpilogue({ uiLayer, onScroll }) {
  let scrollStage = null;
  let scrollHint = null;
  let observer = null;
  let isDestroyed = false;
  let typeTimer = 0;
  let startTimer = 0;
  let doneTimer = 0;
  let revealables = [];
  let openingComplete = false;

  function p4_2_revealVisibleItems() {
    if (!scrollStage || !openingComplete) return;
    const stageRect = scrollStage.getBoundingClientRect();
    const viewBottom = stageRect.height > 0 ? stageRect.bottom : window.innerHeight;
    const thresholdY = viewBottom - stageRect.height * 0.06;

    for (const item of revealables) {
      if (item.classList.contains("p4-2-visible")) continue;
      const rect = item.getBoundingClientRect();
      if (rect.top <= thresholdY) {
        item.classList.add("p4-2-visible");
        if (observer) observer.unobserve(item);
      }
    }
  }

  function p4_2_handleScroll() {
    if (!scrollStage) return;
    const top = scrollStage.scrollTop;
    if (typeof onScroll === "function") {
      onScroll(top);
    }
    if (scrollHint && top > 24) {
      scrollHint.classList.remove("p4-2-hint-visible");
    }
    p4_2_revealVisibleItems();
  }

  function p4_2_mount() {
    const existingStage = document.getElementById("p4-2-scroll-stage");
    if (existingStage) existingStage.remove();
    const existingHint = document.getElementById("p4-2-scroll-hint");
    if (existingHint) existingHint.remove();

    scrollStage = document.createElement("div");
    scrollStage.id = "p4-2-scroll-stage";
    scrollStage.setAttribute("role", "region");
    scrollStage.setAttribute("aria-label", "Epilogue message");

    const column = document.createElement("article");
    column.id = "p4-2-reading-column";

    const openingEl = document.createElement("p");
    openingEl.id = "p4-2-opening";
    openingEl.className = "p4-2-opening";
    const openingTextNode = document.createTextNode("");
    const caretEl = document.createElement("span");
    caretEl.className = "p4-2-caret";
    caretEl.setAttribute("aria-hidden", "true");
    openingEl.appendChild(openingTextNode);
    openingEl.appendChild(caretEl);

    const stanzasWrap = document.createElement("div");
    stanzasWrap.id = "p4-2-stanzas";
    stanzasWrap.className = "p4-2-stanzas";

    revealables = [];
    for (const paraText of P4_CONTENT.paragraphs) {
      const p = document.createElement("p");
      p.className = "p4-2-stanza";
      p4_2_appendHighlightedText(p, paraText);
      stanzasWrap.appendChild(p);
      revealables.push(p);
    }

    const signoff = document.createElement("footer");
    signoff.id = "p4-2-signoff";
    signoff.className = "p4-2-signoff";

    const hairline = document.createElement("div");
    hairline.className = "p4-2-hairline";
    hairline.setAttribute("aria-hidden", "true");
    signoff.appendChild(hairline);

    if (P4_CONTENT.signature) {
      const sigEl = document.createElement("p");
      sigEl.className = "p4-2-signature";
      sigEl.textContent = P4_CONTENT.signature;
      signoff.appendChild(sigEl);
    }

    if (P4_CONTENT.dateLabel && P4_CONTENT.dateLabel.trim()) {
      const dateEl = document.createElement("p");
      dateEl.className = "p4-2-date";
      dateEl.textContent = P4_CONTENT.dateLabel;
      signoff.appendChild(dateEl);
    }

    if (P4_CONTENT.asciiMark) {
      const markEl = document.createElement("p");
      markEl.className = "p4-2-ascii-mark";
      markEl.setAttribute("aria-hidden", "true");
      markEl.textContent = P4_CONTENT.asciiMark;
      signoff.appendChild(markEl);
    }

    if (P4_CONTENT.revisitHint && P4_CONTENT.revisitHint.trim()) {
      const hintEl = document.createElement("p");
      hintEl.className = "p4-2-revisit-hint";
      hintEl.textContent = P4_CONTENT.revisitHint;
      signoff.appendChild(hintEl);
    }

    revealables.push(signoff);

    column.appendChild(openingEl);
    column.appendChild(stanzasWrap);
    column.appendChild(signoff);
    scrollStage.appendChild(column);
    uiLayer.appendChild(scrollStage);

    scrollHint = document.createElement("div");
    scrollHint.id = "p4-2-scroll-hint";
    scrollHint.textContent = "scroll";
    uiLayer.appendChild(scrollHint);

    if (typeof IntersectionObserver === "function") {
      observer = new IntersectionObserver(
        (entries) => {
          if (!openingComplete) return;
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add("p4-2-visible");
              observer.unobserve(entry.target);
            }
          }
        },
        { root: scrollStage, rootMargin: "0px 0px -6% 0px", threshold: 0.1 }
      );
      for (const item of revealables) {
        observer.observe(item);
      }
    }

    scrollStage.addEventListener("scroll", p4_2_handleScroll, { passive: true });

    const fullOpening = P4_CONTENT.openingLine || "";
    let charIndex = 0;

    function p4_2_typeStep() {
      if (isDestroyed) return;
      if (charIndex < fullOpening.length) {
        charIndex += 1;
        openingTextNode.textContent = fullOpening.slice(0, charIndex);
        const ch = fullOpening[charIndex - 1];
        const delay = ch === "," || ch === "." ? 85 : 32;
        typeTimer = window.setTimeout(p4_2_typeStep, delay);
      } else {
        doneTimer = window.setTimeout(() => {
          if (isDestroyed) return;
          openingEl.classList.add("p4-2-opening-done");
          openingComplete = true;
          stanzasWrap.classList.add("p4-2-stanzas-ready");
          p4_2_revealVisibleItems();
          if (scrollHint && scrollStage.scrollHeight > scrollStage.clientHeight + 24 && scrollStage.scrollTop <= 24) {
            scrollHint.classList.add("p4-2-hint-visible");
          }
        }, 380);
      }
    }

    startTimer = window.setTimeout(p4_2_typeStep, 320);
  }

  p4_2_mount();

  return {
    resize() {
      p4_2_revealVisibleItems();
    },

    destroy() {
      isDestroyed = true;
      window.clearTimeout(startTimer);
      window.clearTimeout(typeTimer);
      window.clearTimeout(doneTimer);
      if (observer) {
        observer.disconnect();
        observer = null;
      }
      if (scrollStage) {
        scrollStage.removeEventListener("scroll", p4_2_handleScroll);
        if (scrollStage.parentNode) scrollStage.parentNode.removeChild(scrollStage);
      }
      if (scrollHint && scrollHint.parentNode) {
        scrollHint.parentNode.removeChild(scrollHint);
      }
      scrollStage = null;
      scrollHint = null;
      revealables = [];
    }
  };
}
