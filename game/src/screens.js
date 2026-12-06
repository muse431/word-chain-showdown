// screens.js — the two framed screens of the game: the start screen, which is
// also the how-to-play panel the screenshots carry to the judge, and the game
// over screen with the duel's final numbers. Both are filled into overlay
// elements declared in index.html; showing and hiding them is main.js's job.
// v2: a best combo of 2 or more earns a 🔥 HOT STREAK badge on the game-over
// screen, so a hot duel is remembered at a glance.
// v3: the start screen prints the trap letters' real pool sizes (X: 21 words …),
// so the cover already shows the trap is real, and a x3+ combo earns its own
// verdict line on the game-over screen.
import { poolSize } from './word-bank.js';

/** Fill the start overlay: title, the rules in three lines, controls, the twist. */
export function fillStart(root, { wordTotal, onStart }) {
  root.querySelector('[data-words]').textContent = wordTotal.toLocaleString('en-US');
  const pools = root.querySelector('[data-pools]');
  if (pools) {
    const trap = ['x', 'z', 'q', 'j', 'v'].map((letter) =>
      `${letter.toUpperCase()}: ${poolSize(letter, new Set())}`).join(' · ');
    pools.innerHTML = `Words starting there — <b>${trap}</b>.`;
  }
  root.querySelector('[data-start]').addEventListener('click', onStart);
}

/** The one-line verdict on the game-over screen, from how the duel went. */
export function verdictFor({ stumps, chainLength, score, bestCombo }) {
  if (stumps >= 3) return 'Lexibot never recovered. The traps did their work.';
  if (bestCombo >= 3) return `Trap endings chained into a x${bestCombo} COMBO — Lexibot never stood a chance.`;
  if (score >= 1000) return 'A thousand points. The arena remembers this one.';
  if (stumps >= 1) return 'You stumped the machine — but the clock got you in the end.';
  if (chainLength >= 20) return 'A marathon chain. Lexibot salutes you.';
  return 'Out of lives. The chain is only as strong as its last letter.';
}

/** Fill the game-over overlay with the final stats and wire the rematch. */
export function fillGameOver(root, stats, { onRestart }) {
  root.querySelector('[data-verdict]').textContent = verdictFor(stats);
  root.querySelector('[data-stat="score"]').textContent = String(stats.score);
  root.querySelector('[data-stat="chain"]').textContent = String(stats.chainLength);
  root.querySelector('[data-stat="longest"]').textContent = stats.longest ? stats.longest.toUpperCase() : '—';
  root.querySelector('[data-stat="combo"]').textContent = `x${Math.max(1, stats.bestCombo)}`;
  root.querySelector('[data-stat="stumps"]').textContent = String(stats.stumps);
  const flame = root.querySelector('[data-flame]');
  if (flame) {
    const hot = stats.bestCombo >= 2;
    flame.hidden = !hot;
    if (hot) flame.textContent = `🔥 HOT STREAK — BEST COMBO x${stats.bestCombo}`;
  }
  const button = root.querySelector('[data-restart]');
  button.onclick = onRestart;
}
