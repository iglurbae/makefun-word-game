// main.js — boots CHAINFORGE, runs the round loop, and serves the
// deterministic ?shot= demo states (demo.js) used for screenshots.
import { createGame, submitWord, tick } from "./state.js";
import { demoBad, demoCover } from "./demo.js";
import { gainLine, renderEnd, renderFeedback, renderPlay, showScreen } from "./render.js";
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
      `${result.reason} ${gainLine(state.lastGain)} · +${seconds}s`,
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
    const g = state.lastGain;
    const seconds = 2 + (g.cardHit ? 3 : 0) + (g.questHit ? 8 : 0);
    renderFeedback("bonus", `Quest complete! ${gainLine(g)} · +${seconds}s`);
    document.getElementById("word-input").value = "atlas";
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
