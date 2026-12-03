// word-bank.js — loads the embedded word bank and answers every question the game
// asks about words: is it in the bank, does it start with the letter the chain
// demands, has it been played already, and how many words could still follow
// from a given letter (the pool Lexibot's fate depends on).
import { WORDS_CSV } from './words-data.js';

const WORDS = WORDS_CSV.split(',');
const SET = new Set(WORDS);

// Index by first letter once, so pool lookups during play stay cheap.
const BY_FIRST = new Map();
for (const word of WORDS) {
  const letter = word[0];
  if (!BY_FIRST.has(letter)) BY_FIRST.set(letter, []);
  BY_FIRST.get(letter).push(word);
}

/** Total number of words in the bank. */
export function wordCount() {
  return WORDS.length;
}

/** The letters at least one bank word starts with, a-z order. */
export function bankLetters() {
  return [...BY_FIRST.keys()].sort();
}

/** True when `word` (already lowercased) is a word the bank knows. */
export function isWord(word) {
  return SET.has(word);
}

/** Every unused word that starts with `letter`, in bank order. */
export function poolFor(letter, used) {
  const all = BY_FIRST.get(letter) || [];
  return all.filter((word) => !used.has(word));
}

/** How many unused words start with `letter` — Lexibot's visible lifeline. */
export function poolSize(letter, used) {
  return poolFor(letter, used).length;
}

/**
 * Judge a word the player typed. Returns { ok: true } or
 * { ok: false, reason, message } with reason one of
 * 'empty' | 'short' | 'letter' | 'repeat' | 'unknown'.
 */
export function validate(raw, requiredLetter, used) {
  const word = (raw || '').trim().toLowerCase();
  if (word.length === 0) return { ok: false, reason: 'empty', message: 'Type a word first.' };
  if (!/^[a-z]+$/.test(word)) return { ok: false, reason: 'unknown', message: 'Letters only — no spaces or symbols.' };
  if (word.length < 3) return { ok: false, reason: 'short', message: 'Words need at least 3 letters.' };
  if (requiredLetter && word[0] !== requiredLetter) {
    return { ok: false, reason: 'letter', message: `Must start with ${requiredLetter.toUpperCase()}.` };
  }
  if (used.has(word)) return { ok: false, reason: 'repeat', message: 'Already in the chain — no repeats.' };
  if (!SET.has(word)) return { ok: false, reason: 'unknown', message: 'Not in the word bank.' };
  return { ok: true, word };
}
