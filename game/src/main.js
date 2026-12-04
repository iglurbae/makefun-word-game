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
    renderFeedback(
      result.questHit || result.cardHit ? "bonus" : "good",
      `${result.reason} +${result.points} pts`,
    );
  } else {
    playBad();
    renderFeedback("bad", result.reason);
  }
  renderPlay(state);
  if (state.over) {
    playEnd();
    renderEnd(state);
    showScreen("end");
  }
}

// A fixed, good-looking mid-round state for screenshots: a real chain played
// through the rules, with the quest word PIANO completed along the way and a
// fresh quest (YOGURT) ready to play, so the stills show the quest card lit.
function demoState(seed, ended) {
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
  for (const word of ["elephant", "tiger", "rocket", "tulip", "piano", "ocean", "nectar", "raspberry"]) {
    submitWord(demo, word);
  }
  // The chain now ends in Y and the fresh quest is YOGURT: ready to play.
  demo.quest = "yogurt";
  demo.constraint = CONSTRAINTS.find((c) => c.id === "long6");
  demo.timeLeft = ended ? 0 : 42;
  demo.over = ended;
  return demo;
}

function shotMode(params) {
  const shot = params.get("shot");
  const seed = Number(params.get("seed") || 1);
  document.body.classList.add("shot");
  if (shot === "start") {
    showScreen("howto");
  } else if (shot === "play") {
    state = demoState(seed, false);
    showScreen("play");
    renderPlay(state);
    renderFeedback("bonus", `Quest complete! New quest: ${state.quest.toUpperCase()} — play it now!`);
    document.getElementById("word-input").value = "yogurt";
  } else if (shot === "end") {
    state = demoState(seed, true);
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
