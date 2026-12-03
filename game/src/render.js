// render.js — draws the three screens (how-to, play, end) from game state.
import { ROUND_SECONDS, longestWord, nextLetter, rankTitle } from "./state.js";

const el = (id) => document.getElementById(id);

export function showScreen(name) {
  for (const id of ["screen-howto", "screen-play", "screen-end"]) {
    el(id).classList.toggle("hidden", id !== `screen-${name}`);
  }
}

function tile(word, isLast) {
  const span = document.createElement("span");
  span.className = "tile" + (isLast ? " last" : "");
  span.innerHTML = `<b>${word[0].toUpperCase()}</b>${word.slice(1)}`;
  return span;
}

export function renderChain(container, chain) {
  container.textContent = "";
  chain.forEach((word, i) => {
    if (i > 0) {
      const arrow = document.createElement("span");
      arrow.className = "arrow";
      arrow.textContent = "→";
      container.appendChild(arrow);
    }
    container.appendChild(tile(word, i === chain.length - 1));
  });
}

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function renderPlay(state) {
  el("hud-score").textContent = String(state.score);
  el("hud-combo").textContent = `×${state.combo}`;
  el("hud-words").textContent = String(state.chain.length - 1);
  el("hud-time").textContent = formatTime(state.timeLeft);
  el("timer-bar").style.width = `${Math.min(100, (state.timeLeft / ROUND_SECONDS) * 100)}%`;
  el("constraint-text").textContent = state.constraint.label;
  el("next-letter").textContent = nextLetter(state).toUpperCase();
  renderChain(el("chain"), state.chain);
}

export function renderFeedback(kind, message) {
  const fb = el("feedback");
  fb.className = `feedback ${kind}`;
  fb.textContent = message;
  if (kind === "bad") {
    const input = el("word-input");
    input.classList.remove("shake");
    void input.offsetWidth;
    input.classList.add("shake");
  }
}

export function renderEnd(state) {
  el("end-rank").textContent = rankTitle(state.score);
  el("end-score").textContent = String(state.score);
  el("end-words").textContent = String(state.chain.length - 1);
  el("end-longest").textContent = longestWord(state) || "—";
  el("end-combo").textContent = `×${state.bestCombo}`;
  el("end-cards").textContent = String(state.cardsHit);
  renderChain(el("end-chain"), state.chain);
}
