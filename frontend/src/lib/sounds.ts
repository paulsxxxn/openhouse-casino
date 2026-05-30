/**
 * Synthetic coin sounds via the Web Audio API.
 * All functions are no-ops on the server or when audio is unavailable.
 */

let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!ctx) ctx = new AudioContext();
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function ramp(
  param: AudioParam,
  from: number,
  to: number,
  startT: number,
  endT: number,
) {
  param.setValueAtTime(from, startT);
  param.linearRampToValueAtTime(to, endT);
}

/** Click/tick burst — sounds like a coin edge hitting a surface */
function tick(c: AudioContext, t: number, freq: number, vol: number) {
  const osc  = c.createOscillator();
  const gain = c.createGain();
  osc.connect(gain);
  gain.connect(c.destination);
  osc.type = "sine";
  osc.frequency.value = freq;
  ramp(gain.gain, 0, vol,   t, t + 0.003);
  ramp(gain.gain, vol, 0,   t + 0.003, t + 0.04);
  osc.start(t);
  osc.stop(t + 0.045);
}

/**
 * Coin spin: rapid ticks that decelerate, then a metallic landing ring.
 * Designed to last ~1.8 s so it covers the committing → reveal window.
 */
export function playCoinSpin(): void {
  const c = getCtx();
  if (!c) return;
  const now = c.currentTime;

  // Decelerating tick sequence — intervals grow as the coin slows
  const tickTimes = [0, 0.055, 0.105, 0.150, 0.192, 0.232, 0.270, 0.310,
                     0.355, 0.405, 0.462, 0.527, 0.602, 0.690, 0.795];
  tickTimes.forEach((t, i) => {
    const progress = i / tickTimes.length;
    tick(c, now + t, 2400 - progress * 600, 0.10 + progress * 0.05);
  });

  // Landing thud (low thump)
  {
    const osc  = c.createOscillator();
    const gain = c.createGain();
    osc.connect(gain);
    gain.connect(c.destination);
    osc.type = "sine";
    osc.frequency.setValueAtTime(380, now + 0.82);
    osc.frequency.exponentialRampToValueAtTime(90, now + 1.05);
    ramp(gain.gain, 0, 0.30, now + 0.82, now + 0.825);
    ramp(gain.gain, 0.30, 0, now + 0.825, now + 1.10);
    osc.start(now + 0.82);
    osc.stop(now + 1.15);
  }

  // Metallic ring (high shimmer after landing)
  [1600, 2400, 3200].forEach((freq, i) => {
    const osc  = c.createOscillator();
    const gain = c.createGain();
    osc.connect(gain);
    gain.connect(c.destination);
    osc.type = "sine";
    osc.frequency.value = freq;
    const t0 = now + 0.83 + i * 0.01;
    ramp(gain.gain, 0, 0.06 - i * 0.015, t0, t0 + 0.005);
    ramp(gain.gain, 0.06 - i * 0.015, 0, t0 + 0.005, t0 + 0.7);
    osc.start(t0);
    osc.stop(t0 + 0.75);
  });
}

/** Win fanfare — three ascending chime notes */
export function playWin(): void {
  const c = getCtx();
  if (!c) return;
  const now = c.currentTime;

  [523, 659, 784].forEach((freq, i) => {
    const osc  = c.createOscillator();
    const gain = c.createGain();
    osc.connect(gain);
    gain.connect(c.destination);
    osc.type = "sine";
    osc.frequency.value = freq;
    const t = now + i * 0.13;
    ramp(gain.gain, 0, 0.18, t, t + 0.01);
    ramp(gain.gain, 0.18, 0, t + 0.01, t + 0.4);
    osc.start(t);
    osc.stop(t + 0.45);
  });
}

/** Lose sound — two descending dull thuds */
export function playLose(): void {
  const c = getCtx();
  if (!c) return;
  const now = c.currentTime;

  [280, 210].forEach((freq, i) => {
    const osc  = c.createOscillator();
    const gain = c.createGain();
    osc.connect(gain);
    gain.connect(c.destination);
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now + i * 0.18);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.6, now + i * 0.18 + 0.25);
    ramp(gain.gain, 0, 0.20, now + i * 0.18, now + i * 0.18 + 0.01);
    ramp(gain.gain, 0.20, 0, now + i * 0.18 + 0.01, now + i * 0.18 + 0.30);
    osc.start(now + i * 0.18);
    osc.stop(now + i * 0.18 + 0.35);
  });
}
