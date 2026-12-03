// chain-board.js — draws the chain itself: every word played becomes a brick,
// your bricks teal, Lexibot's violet, laid in a winding row that snakes down
// the arena and scrolls so the newest word is always in view. Inside a brick
// the first letter is underlined (where it linked in) and the last letter is
// bold — gold when it is one of the trap letters Q X Z J V.
// It also draws Lexibot's "thinking slot": the visible pool of words that
// could still answer, draining as the chain eats them.
import { endsHard } from './score.js';

function brick(entry, isNewest) {
  const el = document.createElement('div');
  el.className = `brick ${entry.by}${isNewest ? ' fresh' : ''}`;
  const word = entry.word;
  const first = document.createElement('span');
  first.className = 'fl';
  first.textContent = word[0];
  const middle = document.createTextNode(word.slice(1, -1));
  const last = document.createElement('span');
  last.className = `ll${endsHard(word) ? ' hard' : ''}`;
  last.textContent = word[word.length - 1];
  const who = document.createElement('small');
  who.textContent = entry.by === 'you' ? 'YOU' : 'LEXIBOT';
  el.title = `${word.toUpperCase()} — ends on ${word[word.length - 1].toUpperCase()}`;
  el.append(first, middle, last, who);
  return el;
}

/** Re-render the whole chain; `entries` is [{ word, by: 'you' | 'bot' }]. */
export function renderChain(container, entries) {
  container.textContent = '';
  entries.forEach((entry, index) => {
    if (index > 0) {
      const arrow = document.createElement('span');
      arrow.className = 'arrow';
      arrow.textContent = '➜';
      container.append(arrow);
    }
    container.append(brick(entry, index === entries.length - 1));
  });
  container.scrollTop = container.scrollHeight;
}

/**
 * Show Lexibot's lifeline: how many unused words start with `letter`.
 * Pips cap at 12; a pool of 3 or fewer turns the slot panicked red.
 */
export function renderPool(el, letter, count) {
  el.textContent = '';
  const head = document.createElement('div');
  head.className = 'pool-head';
  head.textContent = count === 1
    ? `1 word starts with ${letter.toUpperCase()}`
    : `${count} words start with ${letter.toUpperCase()}`;
  const pips = document.createElement('div');
  pips.className = 'pips';
  const shown = Math.min(12, count);
  for (let i = 0; i < shown; i += 1) {
    const pip = document.createElement('i');
    pips.append(pip);
  }
  if (count > 12) {
    const more = document.createElement('b');
    more.textContent = '+';
    pips.append(more);
  }
  el.append(head, pips);
  el.classList.toggle('panic', count <= 3);
  el.classList.toggle('empty', count === 0);
}
