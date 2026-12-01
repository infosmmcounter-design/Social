/** Soft, short chime for new activity — no external audio file. */
export function playNotifyChime() {
  if (typeof window === "undefined") return;
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.09, now + 0.02);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
    master.connect(ctx.destination);

    const freqs = [880, 1174];
    for (let i = 0; i < freqs.length; i++) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freqs[i];
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.18 / (i + 1), now + 0.015 + i * 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22 + i * 0.06);
      osc.connect(g);
      g.connect(master);
      osc.start(now + i * 0.04);
      osc.stop(now + 0.35 + i * 0.05);
    }
    window.setTimeout(() => {
      void ctx.close().catch(() => undefined);
    }, 500);
  } catch {
    /* ignore autoplay / unsupported */
  }
}
