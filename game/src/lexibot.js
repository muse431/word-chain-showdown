// lexibot.js — Lexibot, the robot across the arena. It answers the chain from the
// same word bank the player is judged by, and it plays fair: it can only use
// unused words that start with the letter the chain demands.
//
// Its weakness is the twist of the game: when few words start with the demanded
// letter, its candidate pool runs dry and it can STUMBLE — freeze, time out and
// hand the player the stump bonus. Its style sharpens as the chain grows: early
// it reaches for short everyday words, later it hunts for trap endings of its own.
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
  const fightsBack = chainLength >= 6 && rng() < 0.6;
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
