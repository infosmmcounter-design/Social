/** Soft, short chime for new activity — no external audio file. */

let sharedCtx: AudioContext | null = null;
let unlocked = false;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedCtx || sharedCtx.state === "closed") {
    sharedCtx = new Ctx();
  }
  return sharedCtx;
}

/** Call from a user gesture so later chimes are not blocked by autoplay rules. */
export function unlockNotifyAudio() {
  const ctx = getCtx();
  if (!ctx) return;
  unlocked = true;
  if (ctx.state === "suspended") {
    void ctx.resume().catch(() => undefined);
  }
}

export function playNotifyChime() {
  if (typeof window === "undefined") return;
  try {
    const ctx = getCtx();
    if (!ctx) return;

    const run = () => {
      const now = ctx.currentTime;
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.gain.exponentialRampToValueAtTime(0.12, now + 0.018);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      master.connect(ctx.destination);

      const freqs = [988, 1319];
      for (let i = 0; i < freqs.length; i++) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freqs[i];
        const t0 = now + i * 0.045;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.22 / (i + 1), t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
        osc.connect(g);
        g.connect(master);
        osc.start(t0);
        osc.stop(t0 + 0.22);
      }
    };

    if (ctx.state === "suspended") {
      void ctx
        .resume()
        .then(() => {
          unlocked = true;
          run();
        })
        .catch(() => {
          if (unlocked) run();
        });
      return;
    }
    run();
  } catch {
    /* ignore autoplay / unsupported */
  }
}
