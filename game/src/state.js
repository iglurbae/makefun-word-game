// state.js — CHAINFORGE rules: the round state, scoring, and word validation.
// The twist beyond plain chaining: the forge deals a QUEST WORD to steer the
// chain toward (play it legally for a big bonus), rare letters Q/Z/X/J are
// "ore" worth extra points, and every quest completed raises the forge HEAT,
// which makes constraint cards pay more.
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
    constraint: pickConstraint(rng, null),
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
  const points =
    word.length * state.combo +
    (cardHit ? cardPoints(state) : 0) +
    ore * ORE_POINTS_PER_LETTER +
    (questHit ? QUEST_POINTS : 0);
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
  state.lastGain = { word, points, cardHit, questHit, ore };
  if (questHit) {
    state.questsDone += 1;
    state.quest = randomQuest(state.rng, state.used);
  }
  state.constraint = pickConstraint(state.rng, state.constraint.id);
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

export function rankTitle(score) {
  if (score >= 750) return "Lexicon Lord";
  if (score >= 500) return "Chainmaster";
  if (score >= 300) return "Wordsmith";
  if (score >= 150) return "Apprentice Smith";
  return "Spark";
}

export function longestWord(state) {
  return state.chain.reduce((best, w) => (w.length > best.length ? w : best), "");
}
