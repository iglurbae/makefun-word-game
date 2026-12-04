// render.js — draws the three screens (how-to, play, end) from game state:
// the HUD, the quest card (with a "ready" glow when the quest word can be
// played), the constraint card, the chain tiles, floating score popups, and
// the end-of-round verdict with quests, ore and best word.
import { RARE_LETTERS, ROUND_SECONDS, cardPoints, longestWord, nextLetter, questReady, rankTitle } from "./state.js";

const el = (id) => document.getElementById(id);

export function showScreen(name) {
  for (const id of ["screen-howto", "screen-play", "screen-end"]) {
    el(id).classList.toggle("hidden", id !== `screen-${name}`);
  }
}

// A chain tile shows the game's rules at a glance: the first letter is the
// link from the previous word (amber), the last letter is the link to the
// next one (ember), and any rare ore letters (Q/Z/X/J) glow gold.
function tile(word, isLast) {
  const span = document.createElement("span");
  span.className = "tile" + (isLast ? " last" : "");
  [...word].forEach((ch, i) => {
    const letter = document.createElement(i === 0 ? "b" : "span");
    if (i === word.length - 1 && word.length > 1) letter.className = "last-letter";
    else if (i > 0 && RARE_LETTERS.includes(ch)) letter.className = "ore";
    letter.textContent = i === 0 ? ch.toUpperCase() : ch;
    span.appendChild(letter);
  });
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

function renderQuest(state) {
  const card = el("quest-card");
  const ready = questReady(state);
  card.classList.toggle("ready", ready);
  el("quest-word").textContent = state.quest.toUpperCase();
  el("quest-hint").textContent = ready
    ? "The chain ends on its letter — play it now for +50 pts, +8s!"
    : `Steer the chain to a word ending in “${state.quest[0].toUpperCase()}”, then play it: +50 pts, +8s`;
  el("quest-count").textContent = `Quests done: ${state.questsDone} · Forge heat +${state.questsDone}`;
}

function renderPopup(state) {
  const pop = el("popup");
  if (!state.lastGain) {
    pop.textContent = "";
    pop.className = "popup";
    return;
  }
  const g = state.lastGain;
  pop.textContent = `+${g.points}${g.questHit ? " QUEST!" : g.cardHit ? " CARD!" : g.ore > 0 ? " ORE!" : ""}`;
  pop.className = "popup show" + (g.questHit ? " quest" : g.cardHit ? " card" : "");
  // Restart the float animation on every gain.
  pop.classList.remove("float");
  void pop.offsetWidth;
  pop.classList.add("float");
}

export function renderPlay(state) {
  el("hud-score").textContent = String(state.score);
  el("hud-combo").textContent = `×${state.combo} ${"🔥".repeat(Math.max(1, state.combo - 1))}`;
  el("hud-words").textContent = String(state.chain.length - 1);
  el("hud-time").textContent = formatTime(state.timeLeft);
  el("timer-bar").style.width = `${Math.min(100, (state.timeLeft / ROUND_SECONDS) * 100)}%`;
  el("constraint-text").textContent = state.constraint.label;
  el("constraint-reward").textContent = `+${cardPoints(state)} pts, +3s`;
  el("constraint-icon").textContent = state.constraint.icon;
  el("constraint-card").className = `card cat-${state.constraint.cat}`;
  el("next-letter").textContent = nextLetter(state).toUpperCase();
  renderQuest(state);
  renderChain(el("chain"), state.chain);
  renderPopup(state);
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
  el("end-quests").textContent = String(state.questsDone);
  el("end-ore").textContent = String(state.oreMined);
  el("end-bestword").textContent =
    state.bestWord.word ? `${state.bestWord.word} (+${state.bestWord.points})` : "—";
  renderChain(el("end-chain"), state.chain);
}
