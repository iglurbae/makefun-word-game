// main.js — boots CHAINFORGE, runs the round loop, and serves deterministic ?shot= demo states for screenshots.
import { createGame, submitWord, tick } from "./state.js";
import { CONSTRAINTS } from "./constraints.js";
import { renderEnd, renderFeedback, renderPlay, showScreen } from "./render.js";
import { bindButtons, bindInput } from "./input.js";
import { playBad, playBonus, playEnd, playGood } from "./sound.js";

let state = null;
let rafId = null;
let lastTs = 0;

function startRound(seed) {
  state = createGame(seed);
  showScreen("play");
  renderPlay(state);
  renderFeedback("", "The forge is lit. Your first word starts with the glowing letter.");
  lastTs = performance.now();
  cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(loop);
  inputCtl.focus();
}

function loop(ts) {
  const dt = Math.min(0.25, (ts - lastTs) / 1000);
  lastTs = ts;
  tick(state, dt);
  renderPlay(state);
  if (state.over) {
    playEnd();
    renderEnd(state);
    showScreen("end");
    return;
  }
  rafId = requestAnimationFrame(loop);
}

function handleSubmit(value) {
  if (!state || state.over) return;
  const result = submitWord(state, value);
  if (result.ok) {
    if (result.cardHit || result.questHit) playBonus(); else playGood();
    const seconds = 2 + (result.cardHit ? 3 : 0) + (result.questHit ? 8 : 0);
    renderFeedback(
      result.questHit || result.cardHit ? "bonus" : "good",
      `${result.reason} +${result.points} pts · +${seconds}s`,
    );
  } else {
    playBad();
    renderFeedback("bad", `${result.reason} (−2s, combo broken)`);
  }
  renderPlay(state);
  if (state.over) {
    playEnd();
    renderEnd(state);
    showScreen("end");
  }
}

// Fixed, good-looking states for screenshots: real chains played through the
// rules. The cover state: 10 words forged, combo ×5, quest PIANO completed on
// the way, rare ore mined in NEXUS and SAXOPHONE, the last word (EMPTY)
// hitting the "no letter A" card, and a fresh quest (YOGURT) ready to play —
// every system visible in one frame.
function demoCover(seed, ended) {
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
  demo.quest = "piano";
  demo.timeLeft = 75;
  demo.over = false;
  for (const word of ["elephant", "tiger", "rocket", "tulip", "piano", "ocean", "nexus", "saxophone", "engine"]) {
    submitWord(demo, word);
  }
  demo.constraint = CONSTRAINTS.find((c) => c.id === "noA");
  submitWord(demo, "empty");
  // The chain now ends in Y and the fresh quest is YOGURT: ready to play.
  demo.quest = "yogurt";
  demo.constraint = CONSTRAINTS.find((c) => c.id === "hasK");
  demo.timeLeft = ended ? 0 : 38;
  demo.over = ended;
  return demo;
}

// The feedback state: a wrong word just cost 2 seconds and broke the combo.
function demoBad(seed) {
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
  demo.quest = "rocket";
  demo.timeLeft = 75;
  demo.over = false;
  submitWord(demo, "elephant");
  submitWord(demo, "tiger");
  demo.constraint = CONSTRAINTS.find((c) => c.id === "noE");
  const result = submitWord(demo, "zebra");
  demo.timeLeft = 51;
  return { demo, result };
}

function shotMode(params) {
  const shot = params.get("shot");
  const seed = Number(params.get("seed") || 1);
  document.body.classList.add("shot");
  if (shot === "start") {
    showScreen("howto");
  } else if (shot === "play") {
    state = demoCover(seed, false);
    showScreen("play");
    renderPlay(state);
    renderFeedback("bonus", `Constraint card hit! +${state.lastGain.points} pts · +5s`);
    document.getElementById("word-input").value = "yogurt";
  } else if (shot === "bad") {
    const { demo, result } = demoBad(seed);
    state = demo;
    showScreen("play");
    renderPlay(state);
    renderFeedback("bad", `${result.reason} (−2s, combo broken)`);
    document.getElementById("word-input").value = "zebra";
  } else if (shot === "end") {
    state = demoCover(seed, true);
    renderEnd(state);
    showScreen("end");
  }
}

const inputCtl = bindInput({ onSubmit: handleSubmit, onClear: () => renderFeedback("", "") });
bindButtons({
  onStart: () => startRound(Date.now() % 2147483647),
  onAgain: () => startRound(Date.now() % 2147483647),
});

const params = new URLSearchParams(location.search);
if (params.has("shot")) {
  shotMode(params);
} else {
  showScreen("howto");
}
