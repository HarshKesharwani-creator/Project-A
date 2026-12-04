import { p1_1_createEnvelope } from "./p1-1-envelope.js";
import { p1_2_createPrompt } from "./p1-2-prompt.js";
import { p1_3_createTrace } from "./p1-3-trace.js";
import { p1_4_createMorph } from "./p1-4-morph.js";
import { p1_5_createAccept } from "./p1-5-accept.js";

export function p1CreateController({ canvas, uiLayer, onPhaseComplete }) {
  let width = 0;
  let height = 0;
  let currentStep = "P1.1";
  let activeModule = null;
  let morphModule = null;
  let lastTraceData = null;

  function p1MountStep(step, payload = null) {
    if (activeModule && typeof activeModule.destroy === "function") {
      activeModule.destroy();
    }
    activeModule = null;
    currentStep = step;

    if (step === "P1.1") {
      if (morphModule && typeof morphModule.destroy === "function") {
        morphModule.destroy();
      }
      morphModule = null;
      activeModule = p1_1_createEnvelope({
        canvas,
        uiLayer,
        onComplete: (envelopeSnapshot) => p1TransitionTo("P1.2", { envelopeSnapshot })
      });
    } else if (step === "P1.2") {
      activeModule = p1_2_createPrompt({
        canvas,
        uiLayer,
        envelopeSnapshot: payload ? payload.envelopeSnapshot : null,
        onComplete: ({ promptElement }) => p1TransitionTo("P1.3", { promptElement })
      });
    } else if (step === "P1.3") {
      activeModule = p1_3_createTrace({
        canvas,
        promptElement: payload ? payload.promptElement : null,
        onComplete: (traceData) => p1TransitionTo("P1.4", { traceData })
      });
    } else if (step === "P1.4") {
      lastTraceData = payload ? payload.traceData : null;
      if (morphModule && typeof morphModule.destroy === "function") {
        morphModule.destroy();
      }
      morphModule = p1_4_createMorph({
        canvas,
        traceData: lastTraceData,
        onComplete: () => p1TransitionTo("P1.5")
      });
      if (width > 0 && height > 0) {
        morphModule.resize(width, height);
      }
    } else if (step === "P1.5") {
      activeModule = p1_5_createAccept({
        canvas,
        uiLayer,
        morphModule,
        onComplete: () => {
          if (typeof onPhaseComplete === "function") {
            onPhaseComplete();
          }
        }
      });
    }

    if (activeModule && typeof activeModule.resize === "function" && width > 0 && height > 0) {
      activeModule.resize(width, height);
    }
  }

  function p1TransitionTo(nextStep, payload = null) {
    p1MountStep(nextStep, payload);
  }

  p1MountStep("P1.1");

  return {
    getStep() {
      return currentStep;
    },

    getTraceData() {
      return lastTraceData;
    },

    transitionTo: p1TransitionTo,

    completePhase() {
      if (typeof onPhaseComplete === "function") {
        onPhaseComplete();
      }
    },

    resize(nextWidth, nextHeight) {
      width = nextWidth;
      height = nextHeight;
      if (morphModule && typeof morphModule.resize === "function") {
        morphModule.resize(width, height);
      }
      if (activeModule && typeof activeModule.resize === "function") {
        activeModule.resize(width, height);
      }
    },

    update(deltaTime, elapsed) {
      if (morphModule && typeof morphModule.update === "function") {
        morphModule.update(deltaTime, elapsed);
      }
      if (activeModule && typeof activeModule.update === "function") {
        activeModule.update(deltaTime, elapsed);
      }
    },

    render(ctx, elapsed) {
      if (morphModule && typeof morphModule.draw === "function") {
        morphModule.draw(ctx, elapsed);
      }
      if (activeModule && typeof activeModule.render === "function") {
        activeModule.render(ctx, elapsed);
      }
    },

    destroy() {
      if (morphModule && typeof morphModule.destroy === "function") {
        morphModule.destroy();
      }
      morphModule = null;
      if (activeModule && typeof activeModule.destroy === "function") {
        activeModule.destroy();
      }
      activeModule = null;
    }
  };
}
