let coreAudioContext = null;
let coreAudioElement = null;
let coreAudioUnlocked = false;

export function unlockAudio() {
  if (coreAudioUnlocked) {
    if (coreAudioContext && coreAudioContext.state === "suspended") {
      coreAudioContext.resume().catch(() => {});
    }
    return true;
  }

  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      if (!coreAudioContext) {
        coreAudioContext = new AudioCtx();
      }
      if (coreAudioContext.state === "suspended") {
        coreAudioContext.resume().catch(() => {});
      }
      const buffer = coreAudioContext.createBuffer(1, 1, 22050);
      const source = coreAudioContext.createBufferSource();
      source.buffer = buffer;
      source.connect(coreAudioContext.destination);
      source.start(0);
    }

    if (!coreAudioElement) {
      coreAudioElement = new Audio();
      coreAudioElement.preload = "auto";
      coreAudioElement.loop = true;
    }

    coreAudioUnlocked = true;
    return true;
  } catch {
    return false;
  }
}

export function coreSetAudioTrack(src) {
  if (!coreAudioElement) {
    coreAudioElement = new Audio();
    coreAudioElement.preload = "auto";
    coreAudioElement.loop = true;
  }
  coreAudioElement.src = src;
}

export function corePlayAudio() {
  if (!coreAudioElement || !coreAudioElement.src) {
    return Promise.resolve(false);
  }
  return coreAudioElement
    .play()
    .then(() => true)
    .catch(() => false);
}

export function corePauseAudio() {
  if (coreAudioElement) {
    coreAudioElement.pause();
  }
}

export function coreIsAudioUnlocked() {
  return coreAudioUnlocked;
}
