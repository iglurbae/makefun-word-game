// demo.js — fixed, good-looking states for screenshots (?shot=… in main.js).
// Every demo chain is really played through the rules in state.js, with the
// quest word and constraint cards dealt the way the forge deals them, so a
// screenshot always shows a state a player could actually reach.
import { createGame, submitWord } from "./state.js";
import { CONSTRAINTS } from "./constraints.js";

const card = (id) => CONSTRAINTS.find((c) => c.id === id);

// A blank round on the start word FORGE, ready to play a scripted chain.
function freshRound(seed) {
  const demo = createGame(seed);
  demo.chain = ["forge"];
  demo.used = new Set(["forge"]);
  demo.score = 0;
  demo.combo = 1;
  demo.bestCombo = 1;
  demo.cardsHit = 0;
  demo.questsDone = 0;
  demo.oreMined = 0;
  demo.bestWord = { word: "", points: 0 };
  demo.lastGain = null;
  demo.timeLeft = 75;
  demo.over = false;
  return demo;
}

// The cover state: 13 words forged at combo ×5, three quests completed so
// the forge burns at Inferno heat, rare ore mined in NEXUS, SAXOPHONE, TOPAZ
// and ZEBRA, and the last word (ZEBRA) completing the quest, hitting the
// "ends in a vowel" card and mining ore all at once. A fresh quest (ATLAS)
// is ready to play, the card in play is "exactly 5 letters" — ATLAS hits it
// — and the next card (contains K) is already previewed.
export function demoCover(seed, ended) {
  const demo = freshRound(seed);
  demo.quest = "piano";
  for (const word of ["elephant", "tiger", "rocket", "tulip", "piano", "ocean", "nexus"]) {
    submitWord(demo, word);
  }
  demo.constraint = card("long8");
  submitWord(demo, "saxophone");
  submitWord(demo, "engine");
  demo.constraint = card("noA");
  submitWord(demo, "empty");
  demo.quest = "yogurt";
  submitWord(demo, "yogurt");
  demo.constraint = card("hasZ");
  submitWord(demo, "topaz");
  demo.quest = "zebra";
  demo.constraint = card("endVowel");
  submitWord(demo, "zebra");
  // The chain now ends in A and the fresh quest is ATLAS: ready to play.
  demo.quest = "atlas";
  demo.constraint = card("exact5");
  demo.nextConstraint = card("hasK");
  demo.timeLeft = ended ? 0 : 29;
  demo.over = ended;
  return demo;
}

// The feedback state: seven words in, one quest done (Hot heat), combo ×5 —
// and the player just typed ZEBRA when the chain ends in S. The wrong word
// cost 2 seconds, broke the combo, and the timer is in the red.
export function demoBad(seed) {
  const demo = freshRound(seed);
  demo.quest = "piano";
  for (const word of ["elephant", "tiger", "rocket", "tulip", "piano", "ocean", "nexus"]) {
    submitWord(demo, word);
  }
  demo.quest = "quartz";
  demo.constraint = card("double");
  demo.nextConstraint = card("long6");
  const result = submitWord(demo, "zebra");
  demo.timeLeft = 14;
  return { demo, result };
}
