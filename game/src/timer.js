// timer.js — the per-turn countdown, drawn as a ring around the letter the chain
// demands. Driven by requestAnimationFrame; the ring drains, shifts green ->
// amber -> red, and the number in the middle counts whole seconds down.
// Expiry is a callback, so the state machine in main.js decides what a timeout
// costs. A `frozen` fraction can be set instead, for screenshots.

export class TurnTimer {
  /**
   * @param {SVGCircleElement} ring  the circle whose stroke shows the fraction left
   * @param {HTMLElement} label      the element showing whole seconds left
   * @param {number} circumference   the ring's stroke-dasharray length
   */
  constructor(ring, label, circumference) {
    this.ring = ring;
    this.label = label;
    this.circumference = circumference;
    this.raf = 0;
    this.expiresAt = 0;
    this.totalMs = 0;
    this.onExpire = null;
  }

  /** Paint a fixed fraction (0..1) without running — used by shot scenes. */
  setFraction(fraction, seconds) {
    const left = Math.max(0, Math.min(1, fraction));
    this.ring.style.strokeDashoffset = String(this.circumference * (1 - left));
    this.ring.style.stroke = left > 0.5 ? 'var(--good)' : left > 0.25 ? 'var(--warn)' : 'var(--bad)';
    this.label.textContent = String(seconds);
    // v3: the last 3 seconds blink red, so the fuse running out is readable
    // at a glance instead of only as a draining ring.
    this.label.classList.toggle('urgent', seconds <= 3 && seconds > 0);
  }

  /** Start a fresh countdown of `seconds`; onExpire fires once at zero. */
  start(seconds, onExpire) {
    this.cancel();
    this.totalMs = seconds * 1000;
    this.expiresAt = performance.now() + this.totalMs;
    this.onExpire = onExpire;
    const tick = () => {
      const leftMs = this.expiresAt - performance.now();
      if (leftMs <= 0) {
        this.setFraction(0, 0);
        const fire = this.onExpire;
        this.onExpire = null;
        if (fire) fire();
        return;
      }
      this.setFraction(leftMs / this.totalMs, Math.ceil(leftMs / 1000));
      this.raf = requestAnimationFrame(tick);
    };
    tick();
  }

  /** Stop the countdown without firing it. */
  cancel() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.onExpire = null;
    this.label.classList.remove('urgent');
  }
}

/** The fuse: 13 seconds for the first links, never less than 6. */
export const TURN_MAX_SECONDS = 13;
export const TURN_MIN_SECONDS = 6;
export const TURN_SHRINK_PER_LINK = 0.3;

/** Seconds the player gets for a turn: the longer the chain, the shorter the fuse. */
export function turnSeconds(chainLength) {
  return Math.max(TURN_MIN_SECONDS, TURN_MAX_SECONDS - chainLength * TURN_SHRINK_PER_LINK);
}
