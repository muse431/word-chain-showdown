// lexibot.js — Lexibot, the robot across the arena. It answers the chain from the
// same word bank the player is judged by, and it plays fair: it can only use
// unused words that start with the letter the chain demands.
//
// Its weakness is the twist of the game: when few words start with the demanded
// letter, its candidate pool runs dry and it can STUMBLE — freeze, time out and
// hand the player the stump bonus. Its style sharpens as the chain grows: early
// it reaches for short everyday words, later it hunts for trap endings of its own.
// v2: the fight-back chance now climbs with the chain (about 0.63 at link 6 to
// 0.90 at link 15), so a late-game trap is answered in kind more often than not —
// while the stumble chances on a dry pool (<=3) are unchanged. botMood() turns
// the same pool size into the face and big status word the bot card shows, so
// Lexibot's panic is readable in a still frame: CALM -> WORRIED -> PANICKED.
import { poolFor } from './word-bank.js';
import { endsHard } from './score.js';

/** Letters so starved of openers that a pool this small means real danger. */
export function stumbleChance(poolLength) {
  if (poolLength <= 0) return 1;
  if (poolLength === 1) return 0.75;
  if (poolLength === 2) return 0.5;
  if (poolLength === 3) return 0.25;
  return 0;
}

/** Milliseconds Lexibot appears to think, quicker as the duel heats up. */
export function thinkMs(chainLength, rng = Math.random) {
  const base = Math.max(420, 1150 - chainLength * 65);
  return Math.round(base * (0.75 + rng() * 0.5));
}

/**
 * Lexibot's visible mood from the size of the pool it faces. The face and the
 * big status word change together, so the mood reads in a still screenshot:
 *   pool > 6   -> CALM     (plenty of answers, robot face)
 *   pool 4..6  -> WORRIED  (getting thin, uneasy face)
 *   pool 1..3  -> PANICKED (nearly dry, sweating face)
 *   pool 0     -> STUMPED  (nothing left, frozen face)
 * `cls` is the CSS class the bot card wears for the mood.
 */
export function botMood(poolLength) {
  if (poolLength <= 0) return { face: '😱', word: 'STUMPED', cls: 'panicked' };
  if (poolLength <= 3) return { face: '😰', word: 'PANICKED', cls: 'panicked' };
  if (poolLength <= 6) return { face: '😬', word: 'WORRIED', cls: 'worried' };
  return { face: '🤖', word: 'CALM', cls: 'calm' };
}

/**
 * Take Lexibot's turn. Returns either
 *   { stumped: true, pool }                    — it froze; the trap worked
 *   { stumped: false, word, pool }             — its answer and the pool it faced
 * `rng` is injectable so screenshots and tests can be deterministic.
 */
export function takeTurn(requiredLetter, used, chainLength, rng = Math.random) {
  const pool = poolFor(requiredLetter, used);
  if (pool.length === 0 || rng() < stumbleChance(pool.length)) {
    return { stumped: true, pool: pool.length };
  }
  let word;
  // Late game it fights back: the longer the chain, the more likely it answers
  // with a trap ending of its own, so a player who keeps ending on hard letters
  // gets hard letters back. Chance climbs 0.63 (link 6) -> 0.90 (link 15+).
  // The dry-pool stumble above still applies first: a pool of <=3 can stall it
  // no matter how late the game is.
  const fightBackP = chainLength < 6 ? 0 : Math.min(0.9, 0.45 + chainLength * 0.03);
  const fightsBack = rng() < fightBackP;
  if (fightsBack) {
    const traps = pool.filter(endsHard);
    if (traps.length > 0) word = traps[Math.floor(rng() * traps.length)];
  }
  if (word === undefined) {
    if (chainLength < 6) {
      // Early game: favour the short, familiar end of the pool. Sorting by
      // (length, word) keeps the choice stable for a given pool and seed.
      const sorted = [...pool].sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
      const familiar = sorted.slice(0, Math.max(1, Math.floor(sorted.length / 2)));
      word = familiar[Math.floor(rng() * familiar.length)];
    } else {
      word = pool[Math.floor(rng() * pool.length)];
    }
  }
  return { stumped: false, word, pool: pool.length };
}
