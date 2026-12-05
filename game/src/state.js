// state.js — CHAINFORGE rules: the round state, scoring, and word validation.
// The twist beyond plain chaining: the forge deals a QUEST WORD to steer the
// chain toward (play it legally for a big bonus), rare letters Q/Z/X/J are
// "ore" worth extra points, every quest completed raises the forge HEAT
// (Warm → Hot → Blazing → Inferno) so constraint cards pay more, and the
// NEXT constraint card is always previewed so a player can plan two words
// ahead. Every word's score is broken down in the open: base length × combo,
// plus card, ore and quest bonuses.
import { isWord, randomQuest, randomStarter } from "./words.js";
import { pickConstraint } from "./constraints.js";

export const ROUND_SECONDS = 75;
export const GOOD_BONUS_SECONDS = 2;
export const BAD_PENALTY_SECONDS = 2;
export const CARD_POINTS = 15;
export const CARD_BONUS_SECONDS = 3;
export const MAX_COMBO = 5;
export const QUEST_POINTS = 50;
export const QUEST_BONUS_SECONDS = 8;
export const ORE_POINTS_PER_LETTER = 5;
export const RARE_LETTERS = "qzxj";

// Constraint cards pay more as the forge heats up (one heat per quest done).
export function cardPoints(state) {
  return CARD_POINTS + 5 * state.questsDone;
}

// The forge heat ladder: one step per quest completed, capped at Inferno.
export const HEAT_LEVELS = ["Warm", "Hot", "Blazing", "Inferno"];

export function heatLevel(state) {
  return HEAT_LEVELS[Math.min(state.questsDone, HEAT_LEVELS.length - 1)];
}

// How many heat pips are lit (1 at Warm, up to one per level).
export function heatPips(state) {
  return Math.min(state.questsDone + 1, HEAT_LEVELS.length);
}

// Count the rare "ore" letters (Q, Z, X, J) in a word.
export function oreIn(word) {
  let n = 0;
  for (const c of word) if (RARE_LETTERS.includes(c)) n += 1;
  return n;
}

// Small deterministic RNG (mulberry32) so demo/shot states are reproducible.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createGame(seed) {
  const rng = makeRng(seed);
  const starter = randomStarter(rng);
  const used = new Set([starter]);
  const constraint = pickConstraint(rng, null);
  return {
    rng,
    chain: [starter],
    used,
    score: 0,
    combo: 1,
    bestCombo: 1,
    cardsHit: 0,
    questsDone: 0,
    oreMined: 0,
    bestWord: { word: "", points: 0 },
    lastGain: null,
    quest: randomQuest(rng, used),
    timeLeft: ROUND_SECONDS,
    constraint,
    // The card after this one, always shown: plan two words ahead.
    nextConstraint: pickConstraint(rng, constraint.id),
    over: false,
  };
}

// Is the quest word playable right now (does the chain end on its letter)?
export function questReady(state) {
  return state.quest[0] === nextLetter(state);
}

export function nextLetter(state) {
  const last = state.chain[state.chain.length - 1];
  return last[last.length - 1];
}

// Validate and play a word. Returns { ok, reason, points, cardHit }.
export function submitWord(state, raw) {
  if (state.over) return { ok: false, reason: "The round is over.", points: 0, cardHit: false };
  const word = String(raw || "").trim().toLowerCase();
  const fail = (reason) => {
    state.combo = 1;
    state.lastGain = null;
    state.timeLeft = Math.max(0, state.timeLeft - BAD_PENALTY_SECONDS);
    if (state.timeLeft <= 0) state.over = true;
    return { ok: false, reason, points: 0, cardHit: false, questHit: false, ore: 0 };
  };
  if (!/^[a-z]+$/.test(word)) return fail("Letters only — no spaces or symbols.");
  if (word.length < 3) return fail("Too short: words need at least 3 letters.");
  if (word[0] !== nextLetter(state)) return fail(`Must start with “${nextLetter(state).toUpperCase()}”.`);
  if (state.used.has(word)) return fail("Already forged in this chain.");
  if (!isWord(word)) return fail(`“${word}” is not in the forge dictionary.`);

  const cardHit = state.constraint.test(word);
  const questHit = word === state.quest;
  const ore = oreIn(word);
  // The score, broken down in the open: length × combo, then each bonus.
  const base = word.length * state.combo;
  const cardPts = cardHit ? cardPoints(state) : 0;
  const orePts = ore * ORE_POINTS_PER_LETTER;
  const questPts = questHit ? QUEST_POINTS : 0;
  const points = base + cardPts + orePts + questPts;
  state.score += points;
  state.chain.push(word);
  state.used.add(word);
  state.combo = Math.min(MAX_COMBO, state.combo + 1);
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  state.timeLeft +=
    GOOD_BONUS_SECONDS +
    (cardHit ? CARD_BONUS_SECONDS : 0) +
    (questHit ? QUEST_BONUS_SECONDS : 0);
  if (cardHit) state.cardsHit += 1;
  state.oreMined += ore;
  if (points > state.bestWord.points) state.bestWord = { word, points };
  state.lastGain = { word, points, base, cardPts, orePts, questPts, cardHit, questHit, ore };
  if (questHit) {
    state.questsDone += 1;
    state.quest = randomQuest(state.rng, state.used);
  }
  // Deal the next turn: the previewed card becomes the card in play.
  state.constraint = state.nextConstraint;
  state.nextConstraint = pickConstraint(state.rng, state.constraint.id);
  const reason = questHit
    ? "Quest complete!"
    : cardHit
      ? "Constraint card hit!"
      : ore > 0
        ? `Rare ore mined! (${ore}× Q/Z/X/J)`
        : "Forged!";
  return { ok: true, reason, points, cardHit, questHit, ore };
}

export function tick(state, dtSeconds) {
  if (state.over) return;
  state.timeLeft -= dtSeconds;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.over = true;
  }
}

// The rank ladder, best first: [score needed, title].
const RANKS = [
  [750, "Lexicon Lord"],
  [500, "Chainmaster"],
  [300, "Wordsmith"],
  [150, "Apprentice Smith"],
  [0, "Spark"],
];

export function rankTitle(score) {
  for (const [at, title] of RANKS) if (score >= at) return title;
  return "Spark";
}

// The next rank up and how far through the current one the score sits:
// { title, at, floor, frac } with frac in [0, 1), or null at the top rank.
export function nextRank(score) {
  for (let i = RANKS.length - 1; i >= 0; i--) {
    const [at, title] = RANKS[i];
    if (score < at) {
      const floor = i + 1 < RANKS.length ? RANKS[i + 1][0] : 0;
      return { title, at, floor, frac: (score - floor) / (at - floor) };
    }
  }
  return null;
}

export function longestWord(state) {
  return state.chain.reduce((best, w) => (w.length > best.length ? w : best), "");
}
