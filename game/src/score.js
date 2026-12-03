// score.js — the scoring rules of LAST LETTER, kept in one place so the numbers
// on screen always come from the same arithmetic the feedback pops announce.
//
//   word points  = letters x 10, multiplied by the current COMBO
//   hard ending  = a word ending in Q X Z J or V pays +15 and feeds the combo
//   combo        = consecutive hard endings by the player: x1, x2, x3, ...
//   stump bonus  = +50 every time Lexibot cannot answer

export const HARD_ENDINGS = new Set(['q', 'x', 'z', 'j', 'v']);
export const STUMP_BONUS = 50;
export const HARD_BONUS = 15;
export const POINTS_PER_LETTER = 10;

/** True when `word` ends on one of the trap letters Q X Z J V. */
export function endsHard(word) {
  return HARD_ENDINGS.has(word[word.length - 1]);
}

export function createScore() {
  return {
    score: 0,
    combo: 0, // consecutive hard endings right now
    bestCombo: 0,
    longest: '', // longest word the player has played
    stumps: 0, // times Lexibot failed to answer

    /**
     * Score a word the player just played. Returns the breakdown the UI pops:
     * { points, hard, combo } where combo is the multiplier that applied.
     */
    scoreWord(word) {
      const hard = endsHard(word);
      this.combo = hard ? this.combo + 1 : 0;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      const multiplier = Math.max(1, this.combo);
      let points = word.length * POINTS_PER_LETTER * multiplier;
      if (hard) points += HARD_BONUS;
      this.score += points;
      if (word.length > this.longest.length) this.longest = word;
      return { points, hard, combo: multiplier };
    },

    /** Lexibot could not answer: the trap worked. */
    awardStump() {
      this.stumps += 1;
      this.score += STUMP_BONUS;
      return STUMP_BONUS;
    },

    /** The game-over numbers, in the shape screens.js fills in. */
    stats(chainLength) {
      return {
        score: this.score,
        chainLength,
        longest: this.longest,
        bestCombo: this.bestCombo,
        stumps: this.stumps,
      };
    },
  };
}
