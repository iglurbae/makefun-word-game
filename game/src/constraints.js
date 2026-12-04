// constraints.js — the constraint cards: optional bonuses dealt one per turn.
// Each card carries a big icon and a category so the card reads at a glance:
// len (amber) · has (cyan) · no (red) · end (green) · shape (violet).
const VOWELS = "aeiou";

export const CONSTRAINTS = [
  { id: "long6", label: "6+ letters", icon: "6+", cat: "len", test: (w) => w.length >= 6 },
  { id: "long8", label: "8+ letters", icon: "8+", cat: "len", test: (w) => w.length >= 8 },
  { id: "exact5", label: "exactly 5 letters", icon: "=5", cat: "len", test: (w) => w.length === 5 },
  { id: "short4", label: "4 letters or fewer", icon: "≤4", cat: "len", test: (w) => w.length <= 4 },
  { id: "hasK", label: "contains K", icon: "K", cat: "has", test: (w) => w.includes("k") },
  { id: "hasZ", label: "contains Z", icon: "Z", cat: "has", test: (w) => w.includes("z") },
  { id: "hasX", label: "contains X", icon: "X", cat: "has", test: (w) => w.includes("x") },
  { id: "hasQ", label: "contains Q", icon: "Q", cat: "has", test: (w) => w.includes("q") },
  { id: "noE", label: "no letter E", icon: "ØE", cat: "no", test: (w) => !w.includes("e") },
  { id: "noA", label: "no letter A", icon: "ØA", cat: "no", test: (w) => !w.includes("a") },
  { id: "endVowel", label: "ends in a vowel", icon: "→V", cat: "end", test: (w) => VOWELS.includes(w[w.length - 1]) },
  { id: "endConsonant", label: "ends in a consonant", icon: "→C", cat: "end", test: (w) => !VOWELS.includes(w[w.length - 1]) },
  { id: "double", label: "has a double letter", icon: "AA", cat: "shape", test: (w) => /(.)\1/.test(w) },
  { id: "vowelHeavy", label: "3+ vowels", icon: "AEI", cat: "shape", test: (w) => [...w].filter((c) => VOWELS.includes(c)).length >= 3 },
];

export function pickConstraint(rng, avoidId) {
  let card = CONSTRAINTS[Math.floor(rng() * CONSTRAINTS.length)];
  if (card.id === avoidId) {
    card = CONSTRAINTS[(CONSTRAINTS.indexOf(card) + 1) % CONSTRAINTS.length];
  }
  return card;
}
