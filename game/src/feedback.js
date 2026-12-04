// feedback.js — the loud, readable reactions: floating score pops over the arena
// (+70, COMBO x3, LEXIBOT STUMPED! +50, -1 LIFE), a red shake for a rejected
// word and a gold flash for a trap ending. Every pop is plain DOM with a CSS
// animation; in screenshot scenes a pop can be made sticky so it stays framed.
// v2: pops are bigger, and a combo lights the flame badge beside the COMBO box
// (setFlame): one flame at x2, two at x3+, so a hot streak is visible even
// between pops.

let layer = null;

/** Point feedback at the pop layer element (called once from main.js). */
export function initFeedback(el) {
  layer = el;
}

/**
 * Float a message up from the middle of the arena.
 * kind: 'good' | 'bad' | 'combo' | 'stump' | 'info'.
 * With { sticky: true } the pop does not fade (screenshot scenes).
 */
export function pop(text, kind = 'info', { sticky = false } = {}) {
  if (!layer) return null;
  // Never let pops pile up: at most three on screen, the oldest leaves first.
  while (layer.children.length >= 3) layer.firstElementChild.remove();
  const el = document.createElement('div');
  el.className = `pop ${kind}${sticky ? ' sticky' : ''}`;
  el.textContent = text;
  layer.append(el);
  if (!sticky) {
    el.addEventListener('animationend', () => el.remove());
  }
  return el;
}

/** Shake an element sideways — a word was rejected. */
export function shake(el) {
  el.classList.remove('shake');
  void el.offsetWidth; // restart the animation
  el.classList.add('shake');
}

/** Brief coloured outline pulse — gold for trap endings, red for lost lives. */
export function flash(el, kind) {
  const cls = kind === 'gold' ? 'flash-gold' : 'flash-red';
  el.classList.remove('flash-gold', 'flash-red');
  void el.offsetWidth;
  el.classList.add(cls);
}

/**
 * Light (or douse) the flame badge beside the COMBO box. A combo of 2 shows one
 * flame, 3 or more shows two — the streak stays visible after the pop fades.
 * A broken combo (combo < 2) hides the badge again.
 */
export function setFlame(el, combo) {
  if (!el) return;
  if (combo >= 3) {
    el.hidden = false;
    el.textContent = '🔥🔥';
  } else if (combo === 2) {
    el.hidden = false;
    el.textContent = '🔥';
  } else {
    el.hidden = true;
  }
}
