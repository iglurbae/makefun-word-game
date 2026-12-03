// state.js — CHAINFORGE rules: the round state, scoring, and word validation.
import { isWord, randomStarter } from "./words.js";
import { pickConstraint } from "./constraints.js";

export const ROUND_SECONDS = 75;
export const GOOD_BONUS_SECONDS = 2;
export const BAD_PENALTY_SECONDS = 2;
export const CARD_POINTS = 15;
export const CARD_BONUS_SECONDS = 3;
export const MAX_COMBO = 5;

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
  return {
    rng,
    chain: [starter],
    used: new Set([starter]),
    score: 0,
    combo: 1,
    bestCombo: 1,
    cardsHit: 0,
    timeLeft: ROUND_SECONDS,
    constraint: pickConstraint(rng, null),
    over: false,
  };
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
    state.timeLeft = Math.max(0, state.timeLeft - BAD_PENALTY_SECONDS);
    if (state.timeLeft <= 0) state.over = true;
    return { ok: false, reason, points: 0, cardHit: false };
  };
  if (!/^[a-z]+$/.test(word)) return fail("Letters only — no spaces or symbols.");
  if (word.length < 3) return fail("Too short: words need at least 3 letters.");
  if (word[0] !== nextLetter(state)) return fail(`Must start with “${nextLetter(state).toUpperCase()}”.`);
  if (state.used.has(word)) return fail("Already forged in this chain.");
  if (!isWord(word)) return fail(`“${word}” is not in the forge dictionary.`);

  const cardHit = state.constraint.test(word);
  const points = word.length * state.combo + (cardHit ? CARD_POINTS : 0);
  state.score += points;
  state.chain.push(word);
  state.used.add(word);
  state.combo = Math.min(MAX_COMBO, state.combo + 1);
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  state.timeLeft += GOOD_BONUS_SECONDS + (cardHit ? CARD_BONUS_SECONDS : 0);
  if (cardHit) state.cardsHit += 1;
  state.constraint = pickConstraint(state.rng, state.constraint.id);
  return { ok: true, reason: cardHit ? "Constraint card hit!" : "Forged!", points, cardHit };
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
  if (score >= 550) return "Lexicon Lord";
  if (score >= 350) return "Chainmaster";
  if (score >= 200) return "Wordsmith";
  if (score >= 100) return "Apprentice Smith";
  return "Spark";
}

export function longestWord(state) {
  return state.chain.reduce((best, w) => (w.length > best.length ? w : best), "");
}
