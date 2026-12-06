// main.js — the state machine of LAST LETTER — Word Chain Showdown.
//
// Screens: start -> duel -> game over. Inside the duel the turn alternates:
// Lexibot opens, then the player answers against the countdown ring; a valid
// word is scored and handed to Lexibot, which either answers or stalls on a
// trap letter and pays the stump bonus. Invalid words and timeouts cost the
// player a life; at zero lives the duel ends on the game-over screen.
// The ?shot= scenes at the bottom stage deterministic frames for screenshots.
// v2: every pool render also updates Lexibot's face + big mood word (botMood),
// and every scored word updates the combo flame badge (setFlame).
// v3: pops write the persistent last-play strip (feedback.js), the pool shows
// sample words (chain-board.js), shot scenes read live pool sizes instead of
// hard-coded counts, and a lost life also flashes the lives box.
import { isWord, poolFor, poolSize, validate, wordCount } from './word-bank.js';
import { createScore, STUMP_BONUS } from './score.js';
import { takeTurn, thinkMs, botMood } from './lexibot.js';
import { TurnTimer, turnSeconds } from './timer.js';
import { renderChain, renderPool } from './chain-board.js';
import { initFeedback, pop, shake, flash, setFlame } from './feedback.js';
import { fillStart, fillGameOver } from './screens.js';

const $ = (id) => document.getElementById(id);
const els = {
  score: $('score'), combo: $('combo'), chainCount: $('chain-count'), lives: $('lives'),
  chain: $('chain'), pool: $('pool'), letter: $('required-letter'), seconds: $('seconds'),
  note: $('turn-note'), botStatus: $('bot-status'), form: $('word-form'), input: $('word-input'),
  hint: $('hint'), start: $('screen-start'), over: $('screen-over'), app: $('app'),
  status: $('status'), flame: $('flame'), botFace: $('bot-face'), botMood: $('bot-mood'),
  livesBox: $('lives-box'),
};
const RING_CIRCUMFERENCE = 527.8; // 2 * pi * r(84), matches style.css
const timer = new TurnTimer($('ring-fg'), els.seconds, RING_CIRCUMFERENCE);
// v3: feedback pops also write the persistent last-play strip, so the latest
// score / combo / stump / lost life stays readable after the pop fades.
initFeedback($('pops'), $('last-play'));

// Words Lexibot may open a duel with; filtered against the bank at load.
const STARTERS = ['apple', 'tiger', 'planet', 'sunset', 'magic', 'rocket', 'garden', 'puzzle',
  'velvet', 'winter', 'summer', 'bridge', 'castle', 'dragon', 'forest', 'harbor', 'island',
  'jungle', 'orange', 'pencil', 'rabbit', 'saddle', 'temple', 'window', 'yellow', 'zebra',
  'monkey', 'banana', 'camera', 'dinner', 'engine'].filter(isWord);

const G = {
  screen: 'start',
  lives: 3,
  score: createScore(),
  chain: [], // [{ word, by }]
  used: new Set(),
  required: null, // letter the next word must start with
  busy: false, // true while Lexibot is thinking / a scene is resolving
};

function updateHud() {
  els.score.textContent = String(G.score.score);
  els.combo.textContent = `x${Math.max(1, G.score.combo)}`;
  els.chainCount.textContent = String(G.chain.length);
  els.lives.textContent = '♥'.repeat(G.lives) + '♡'.repeat(Math.max(0, 3 - G.lives));
  setFlame(els.flame, G.score.combo);
}

function setHint(text, isError = false) {
  els.hint.textContent = text;
  els.hint.classList.toggle('error', isError);
}

/** Show Lexibot's mood from the pool it faces: face + big status word. */
function showBotMood(poolCount) {
  const mood = botMood(poolCount);
  els.botFace.textContent = mood.face;
  els.botMood.textContent = mood.word;
  els.botMood.className = `bot-mood mood-${mood.cls}`;
}

function showPoolFor(letter) {
  const count = poolSize(letter, G.used);
  renderPool(els.pool, letter, count, G.used);
  showBotMood(count);
}

function startDuel() {
  G.screen = 'duel';
  G.lives = 3;
  G.score = createScore();
  G.chain = [];
  G.used = new Set();
  G.busy = false;
  els.start.hidden = true;
  els.over.hidden = true;
  els.input.value = '';
  const opening = STARTERS[Math.floor(Math.random() * STARTERS.length)];
  playBotWord(opening, 'Lexibot opens the duel.');
  updateHud();
  playerTurn();
}

function playBotWord(word, statusLine) {
  G.used.add(word);
  G.chain.push({ word, by: 'bot' });
  G.required = word[word.length - 1];
  renderChain(els.chain, G.chain);
  els.botStatus.textContent = statusLine || `Lexibot plays ${word.toUpperCase()}.`;
}

function playerTurn() {
  if (G.screen !== 'duel') return;
  G.busy = false;
  els.letter.textContent = G.required.toUpperCase();
  showPoolFor(G.required);
  els.note.textContent = 'Your move — beat the ring.';
  els.status.textContent = `Your word must start with ${G.required.toUpperCase()}.`;
  if (poolSize(G.required, G.used) === 0) {
    pop('CHAIN DEAD-END!', 'bad');
    els.botStatus.textContent = `No word in the bank starts with ${G.required.toUpperCase()} any more.`;
    setTimeout(gameOver, 900);
    return;
  }
  timer.start(turnSeconds(G.chain.length), onPlayerTimeout);
  els.input.focus();
}

function onPlayerTimeout() {
  if (G.screen !== 'duel' || G.busy) return;
  loseLife('Time up! The ring ran out.');
}

function loseLife(message) {
  G.lives -= 1;
  updateHud();
  pop('-1 LIFE', 'bad');
  flash(els.input, 'red');
  flash(els.livesBox, 'red');
  shake(els.input);
  setHint(message, true);
  els.status.textContent = message;
  if (G.lives <= 0) {
    timer.cancel();
    setTimeout(gameOver, 700);
    return;
  }
  timer.start(turnSeconds(G.chain.length), onPlayerTimeout);
  els.input.focus();
}

function submitWord(raw) {
  if (G.screen !== 'duel' || G.busy) return false;
  const verdict = validate(raw, G.required, G.used);
  if (!verdict.ok) {
    loseLife(verdict.message);
    return false;
  }
  const word = verdict.word;
  G.busy = true;
  timer.cancel();
  G.used.add(word);
  G.chain.push({ word, by: 'you' });
  renderChain(els.chain, G.chain);
  const scored = G.score.scoreWord(word);
  pop(`+${scored.points}`, 'good');
  if (scored.combo >= 2) pop(`🔥 COMBO x${scored.combo} 🔥`, 'combo');
  else if (scored.hard) pop('TRAP ENDING!', 'combo');
  if (scored.hard) flash(els.chain, 'gold');
  setHint(scored.hard
    ? `${word.toUpperCase()} ends on a trap letter. Watch Lexibot sweat.`
    : 'End a word on X Z Q J V to trap Lexibot — few words start there.');
  els.input.value = '';
  updateHud();
  G.required = word[word.length - 1];
  setTimeout(botTurn, 650);
  return true;
}

function botTurn() {
  if (G.screen !== 'duel') return;
  els.letter.textContent = G.required.toUpperCase();
  showPoolFor(G.required);
  els.note.textContent = 'Lexibot is thinking…';
  els.botStatus.textContent = `Lexibot hunts for a ${G.required.toUpperCase()} word…`;
  timer.setFraction(1, Math.ceil(turnSeconds(G.chain.length)));
  const delay = thinkMs(G.chain.length);
  setTimeout(() => {
    if (G.screen !== 'duel') return;
    const result = takeTurn(G.required, G.used, G.chain.length);
    if (result.stumped) {
      const bonus = G.score.awardStump();
      pop(`LEXIBOT STUMPED! +${bonus}`, 'stump');
      flash(els.pool, 'gold');
      els.botStatus.textContent = result.pool === 0
        ? '⚡ Nothing in the bank. I stall. You win this round.'
        : `⚡ Only ${result.pool} left — too risky. I stall!`;
      els.note.textContent = `Lexibot stalled — play another ${G.required.toUpperCase()} word!`;
      updateHud();
      setTimeout(playerTurn, 1000);
      return;
    }
    playBotWord(result.word);
    updateHud();
    setTimeout(playerTurn, 450);
  }, delay);
}

function gameOver() {
  if (G.screen === 'over') return;
  G.screen = 'over';
  timer.cancel();
  fillGameOver(els.over, G.score.stats(G.chain.length), { onRestart: startDuel });
  els.over.hidden = false;
  els.status.textContent = 'Game over.';
}

els.form.addEventListener('submit', (event) => {
  event.preventDefault();
  submitWord(els.input.value);
});
document.addEventListener('keydown', (event) => {
  if (G.screen === 'duel' && document.activeElement !== els.input && !event.metaKey && !event.ctrlKey) {
    els.input.focus();
  }
});
fillStart(els.start, { wordTotal: wordCount(), onStart: startDuel });

// A small handle for local testing and scripted play.
window.LL = {
  start: startDuel,
  submit: submitWord,
  state: () => ({
    screen: G.screen, lives: G.lives, score: G.score.score,
    chain: G.chain.map((e) => e.word), required: G.required,
  }),
};

// ---- Screenshot scenes: deterministic frames, no live timers ----
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot);

function stageEntries(pairs) {
  G.chain = pairs.map(([word, by]) => ({ word, by }));
  G.used = new Set(G.chain.map((e) => e.word));
  renderChain(els.chain, G.chain);
}

function stageShot(name) {
  els.start.hidden = true;
  G.screen = 'duel';
  if (name === 'start') {
    G.screen = 'start';
    els.start.hidden = false;
    return;
  }
  if (name === 'gameover') {
    // A valid 12-link chain as scenery behind the panel.
    stageEntries([['sunset', 'bot'], ['tiger', 'you'], ['rabbit', 'bot'], ['tornado', 'you'],
      ['onyx', 'bot'], ['xenon', 'you'], ['nebula', 'bot'], ['avocado', 'you'], ['orbit', 'bot'],
      ['tulip', 'you'], ['planet', 'bot'], ['trumpet', 'you']]);
    G.score.score = 640; G.score.longest = 'xylophone'; G.score.bestCombo = 3; G.score.stumps = 2;
    G.lives = 0;
    updateHud();
    fillGameOver(els.over, {
      score: 640, chainLength: 12, longest: 'xylophone', bestCombo: 3, stumps: 2,
    }, { onRestart: startDuel });
    els.over.hidden = false;
    G.screen = 'over';
    return;
  }
  if (name === 'stumped') {
    stageEntries([['sunset', 'bot'], ['trumpet', 'you'], ['tornado', 'bot'], ['onyx', 'you']]);
    G.score.scoreWord('trumpet');
    const onyx = G.score.scoreWord('onyx');
    G.score.awardStump();
    // Earlier in this duel the X pool was drained link by link (off-screen
    // bricks); only 3 X words are left, so the pool reads PANICKED.
    for (const w of ['xebec', 'xebecs', 'xenon', 'xenons', 'xeric', 'xerography',
      'xerox', 'xeroxed', 'xeroxes', 'xeroxing', 'xmas', 'xray', 'xrayed',
      'xraying', 'xrays', 'xylem', 'xylitols', 'xylophone']) G.used.add(w);
    G.required = 'x';
    els.letter.textContent = 'X';
    timer.setFraction(0.8, 10);
    showPoolFor('x');
    els.pool.classList.add('panic');
    pop('LEXIBOT STUMPED! +50', 'stump', { sticky: true });
    const left = poolSize('x', G.used);
    els.botStatus.textContent = `⚡ Only ${left} X word${left === 1 ? '' : 's'} left — I… I stall!`;
    els.note.textContent = 'Lexibot stalled — play another X word!';
    setHint(`ONYX ends on a trap letter — and it paid +${onyx.points}.`);
    updateHud();
    return;
  }
  // 'chain' (and any other name): a duel in full swing, player to move on X.
  stageEntries([['planet', 'bot'], ['tiger', 'you'], ['rabbit', 'bot'], ['tornado', 'you'], ['onyx', 'bot']]);
  G.score.scoreWord('tiger');
  const tornado = G.score.scoreWord('tornado');
  G.required = 'x';
  els.letter.textContent = 'X';
  timer.setFraction(0.55, 7);
  showPoolFor('x');
  els.botStatus.textContent = 'Lexibot plays ONYX. X is a tough one…';
  els.note.textContent = 'Your move — beat the ring.';
  els.input.value = 'xe';
  // The +70 for TORNADO is still on screen as a sticky pop and on the
  // last-play strip, so the frame shows the game's feedback, not just its board.
  pop(`+${tornado.points}`, 'good', { sticky: true });
  setHint(`Only ${poolSize('x', G.used)} words start with X — but XENON is in the bank.`);
  updateHud();
}
