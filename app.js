// Come eseguire: apri index.html in un browser moderno.
const SCREENS = {
  welcome: "screen-welcome",
  character: "screen-character",
  game1: "screen-game1",
  game2: "screen-game2",
  game3: "screen-game3",
  complete: "screen-complete",
  leaderboard: "screen-leaderboard",
  settings: "screen-settings",
};

const characters = [
  {
    id: "account",
    emoji: "🚀",
    role: "ACCOUNT",
    power: "ACCELERATE",
    description:
      "Velocizzi relazioni, chiudi deal, decidi al volo. Il tuo potere è far muovere le cose. Veloce.",
  },
  {
    id: "payroll",
    emoji: "⚙️",
    role: "PAYROLL SPECIALIST",
    power: "AUTOMATE",
    description:
      "Automatizzi processi, elimini errori, fluisci. Il tuo potere è trasformare il caos in sistema.",
  },
  {
    id: "onboarding",
    emoji: "🤝",
    role: "ONBOARDING MANAGER",
    power: "CONNECT",
    description:
      "Connetti persone, crea network, comunica. Il tuo potere è trasformare estranei in guerrieri.",
  },
  {
    id: "sales",
    emoji: "💪",
    role: "SALES",
    power: "CLOSE",
    description:
      "Chiudi ostacoli, vendi veloce, libera il percorso. Il tuo potere è rimuovere ogni barriera.",
  },
  {
    id: "developer",
    emoji: "🔗",
    role: "SOFTWARE DEVELOPER",
    power: "INTEGRATE",
    description:
      "Integri sistemi, collochi processi, unifica. Il tuo potere è far parlare i sistemi tra loro.",
  },
  {
    id: "designer",
    emoji: "✨",
    role: "PRODUCT DESIGNER",
    power: "SIMPLIFY",
    description:
      "Semplifichi UX, tagli rumore, design puro. Il tuo potere è rendere complesso semplice.",
  },
];

const state = {
  screen: "welcome",
  lastScreen: "welcome",
  name: "",
  characterId: "",
  points: 0,
  game1: { score: 0 },
  game2: { score: 0 },
  game3: { score: 0 },
};

let game1TimerId = null;
let game1Start = null;
let game2TimerId = null;
let game2Start = null;
let game2Selection = [];
let game3Animation = null;
let game3StartTime = null;
let game3Remaining = 30;
let game3Attempts = 0;
let game3Running = false;
let game3CleanRun = true;

const dom = {
  screens: document.querySelectorAll(".screen"),
  topbarName: document.getElementById("topbarName"),
  topbarRole: document.getElementById("topbarRole"),
  topbarPower: document.getElementById("topbarPower"),
  topbarPoints: document.getElementById("topbarPoints"),
  startBtn: document.getElementById("startBtn"),
  missionBtn: document.getElementById("missionBtn"),
  characterGrid: document.getElementById("characterGrid"),
  playerName: document.getElementById("playerName"),
  game1Form: document.getElementById("game1Form"),
  game1Timer: document.getElementById("game1Timer"),
  game1Recap: document.getElementById("game1Recap"),
  game2Timer: document.getElementById("game2Timer"),
  game2Status: document.getElementById("game2Status"),
  game2Recap: document.getElementById("game2Recap"),
  game3Timer: document.getElementById("game3Timer"),
  game3Attempts: document.getElementById("game3Attempts"),
  runnerCanvas: document.getElementById("runnerCanvas"),
  moveUpBtn: document.getElementById("moveUpBtn"),
  moveDownBtn: document.getElementById("moveDownBtn"),
  retryBtn: document.getElementById("retryBtn"),
  completeGame3Btn: document.getElementById("completeGame3Btn"),
  totalScore: document.getElementById("totalScore"),
  scoreGame1: document.getElementById("scoreGame1"),
  scoreGame2: document.getElementById("scoreGame2"),
  scoreGame3: document.getElementById("scoreGame3"),
  scoreRole: document.getElementById("scoreRole"),
  scorePower: document.getElementById("scorePower"),
  saveScoreBtn: document.getElementById("saveScoreBtn"),
  leaderboardList: document.getElementById("leaderboardList"),
  leaderboardStandalone: document.getElementById("leaderboardStandalone"),
  leaderboardLink: document.getElementById("leaderboardLink"),
  resetLeaderboardBtn: document.getElementById("resetLeaderboardBtn"),
  backFromLeaderboard: document.getElementById("backFromLeaderboard"),
  editProfileBtn: document.getElementById("editProfileBtn"),
  settingsName: document.getElementById("settingsName"),
  saveSettingsBtn: document.getElementById("saveSettingsBtn"),
  backSettingsBtn: document.getElementById("backSettingsBtn"),
};

const STORAGE_KEY = "jet-hr-onboarding";
const LEADERBOARD_KEY = "jet-hr-leaderboard";

const seedLeaderboard = [
  {
    name: "Alice Chiello",
    role: "Account",
    power: "ACCELERATE",
    points: 180,
    date: "2024-06-01",
  },
];

const adjacency = {
  A: ["C", "E"],
  C: ["D"],
  D: ["B", "H"],
  B: [],
  E: ["F"],
  F: ["G"],
  G: ["B"],
  H: ["I"],
  I: ["B"],
};

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return;
  try {
    const parsed = JSON.parse(saved);
    Object.assign(state, parsed);
  } catch (error) {
    console.warn("State restore failed", error);
  }
}

function ensureLeaderboardSeed() {
  const stored = localStorage.getItem(LEADERBOARD_KEY);
  if (stored) return;
  localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(seedLeaderboard));
}

function getLeaderboard() {
  const stored = localStorage.getItem(LEADERBOARD_KEY);
  if (!stored) return [...seedLeaderboard];
  try {
    return JSON.parse(stored);
  } catch (error) {
    return [...seedLeaderboard];
  }
}

function setLeaderboard(entries) {
  localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(entries));
}

function formatTime(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function showScreen(screenKey) {
  if ((screenKey === "leaderboard" || screenKey === "settings") && state.screen !== screenKey) {
    state.lastScreen = state.screen;
  }
  if (state.screen === "game1" && screenKey !== "game1") {
    stopGame1Timer();
  }
  if (state.screen === "game2" && screenKey !== "game2") {
    stopGame2Timer();
  }
  if (state.screen === "game3" && screenKey !== "game3") {
    game3Running = false;
    cancelAnimationFrame(game3Animation);
  }
  state.screen = screenKey;
  dom.screens.forEach((screen) => {
    screen.classList.toggle("active", screen.id === SCREENS[screenKey]);
  });
  saveState();
  if (screenKey === "game1") startGame1();
  if (screenKey === "game2") startGame2();
  if (screenKey === "game3") startGame3();
  if (screenKey === "complete") renderComplete();
  if (screenKey === "leaderboard") renderLeaderboard(dom.leaderboardStandalone);
  if (screenKey === "settings") {
    dom.settingsName.value = state.name || "";
  }
}

function updateTopbar() {
  const character = characters.find((item) => item.id === state.characterId);
  dom.topbarName.textContent = state.name || "Player";
  dom.topbarRole.textContent = character ? character.role : "Nessun ruolo";
  dom.topbarPower.textContent = character ? character.power : "---";
  dom.topbarPoints.textContent = state.points;
}

function renderCharacters() {
  dom.characterGrid.innerHTML = "";
  characters.forEach((character) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "card";
    card.setAttribute("role", "listitem");
    card.dataset.characterId = character.id;
    card.innerHTML = `
      <h3>${character.emoji} ${character.role}</h3>
      <p class="power">Superpower: ${character.power}</p>
      <p>${character.description}</p>
    `;
    card.addEventListener("click", () => {
      state.characterId = character.id;
      document
        .querySelectorAll(".card")
        .forEach((item) => item.classList.remove("selected"));
      card.classList.add("selected");
      updateTopbar();
      saveState();
    });
    if (state.characterId === character.id) {
      card.classList.add("selected");
    }
    dom.characterGrid.appendChild(card);
  });
}

function validateProfile() {
  const nameValue = dom.playerName.value.trim();
  if (nameValue) state.name = nameValue;
  if (!state.name || !state.characterId) {
    alert("Inserisci nome giocatore e scegli un personaggio prima di continuare.");
    return false;
  }
  updateTopbar();
  saveState();
  return true;
}

function startGame1() {
  dom.game1Form.reset();
  dom.game1Recap.hidden = true;
  dom.game1Form.hidden = false;
  game1Start = performance.now();
  if (game1TimerId) clearInterval(game1TimerId);
  game1TimerId = setInterval(() => {
    const elapsed = performance.now() - game1Start;
    dom.game1Timer.textContent = formatTime(elapsed);
  }, 250);
}

function stopGame1Timer() {
  if (game1TimerId) clearInterval(game1TimerId);
  game1TimerId = null;
}

function handleGame1Submit(event) {
  event.preventDefault();
  stopGame1Timer();
  const elapsed = performance.now() - game1Start;
  const answers = {
    q1: "SI",
    q2: "NO",
    q3: "NO",
    q4: "NO",
    q5: "SI",
  };
  let correct = 0;
  Object.entries(answers).forEach(([key, value]) => {
    const selected = dom.game1Form.querySelector(`input[name="${key}"]:checked`);
    if (selected && selected.value === value) correct += 1;
  });
  const baseScore = correct * 10;
  const seconds = Math.floor(elapsed / 1000);
  let bonus = 0;
  if (seconds < 60) {
    bonus = Math.min(20, Math.floor((60 - seconds) / 5) * 5);
  }
  const total = baseScore + bonus;
  state.game1.score = total;
  state.points = state.game1.score + state.game2.score + state.game3.score;
  saveState();
  updateTopbar();
  dom.game1Recap.hidden = false;
  dom.game1Form.hidden = true;
  dom.game1Recap.innerHTML = `
    <h2>Recap Game 1</h2>
    <p>Corrette: ${correct}/5</p>
    <p>Punti base: ${baseScore}</p>
    <p>Bonus velocità: ${bonus}</p>
    <p><strong>Totale Game 1: ${total}</strong></p>
    <button class="primary-button" id="game1Next" type="button">PROSSIMO: GAME 2</button>
  `;
  document.getElementById("game1Next").addEventListener("click", () => showScreen("game2"));
}

function startGame2() {
  game2Selection = [];
  dom.game2Status.textContent = "Percorso attuale: -";
  dom.game2Recap.hidden = true;
  document.querySelectorAll(".node").forEach((node) => node.classList.remove("active"));
  game2Start = performance.now();
  if (game2TimerId) clearInterval(game2TimerId);
  game2TimerId = setInterval(() => {
    const elapsed = performance.now() - game2Start;
    dom.game2Timer.textContent = formatTime(elapsed);
  }, 250);
}

function stopGame2Timer() {
  if (game2TimerId) clearInterval(game2TimerId);
  game2TimerId = null;
}

function updateGame2Status() {
  dom.game2Status.textContent = `Percorso attuale: ${game2Selection.join(" → ") || "-"}`;
}

function handleNodeClick(event) {
  const node = event.currentTarget.dataset.node;
  if (game2Selection.length === 0) {
    if (node !== "A") {
      dom.game2Status.textContent = "Devi iniziare da START A.";
      return;
    }
    game2Selection.push(node);
  } else {
    const last = game2Selection[game2Selection.length - 1];
    if (!adjacency[last] || !adjacency[last].includes(node)) {
      dom.game2Status.textContent = "Percorso non valido. Reset.";
      game2Selection = [];
      document.querySelectorAll(".node").forEach((item) => item.classList.remove("active"));
      return;
    }
    game2Selection.push(node);
  }
  document.querySelector(`.node[data-node="${node}"]`).classList.add("active");
  updateGame2Status();
  if (node === "B") finalizeGame2();
}

function finalizeGame2() {
  stopGame2Timer();
  const elapsed = performance.now() - game2Start;
  const optimalPath = ["A", "C", "D", "B"];
  const isOptimal = JSON.stringify(game2Selection) === JSON.stringify(optimalPath);
  const isValid = game2Selection[0] === "A" && game2Selection[game2Selection.length - 1] === "B";
  let baseScore = 0;
  if (isOptimal) baseScore = 80;
  else if (isValid) baseScore = 40;
  const seconds = Math.floor(elapsed / 1000);
  let bonus = 0;
  if (seconds < 30) bonus = 20;
  else if (seconds <= 60) bonus = 10;
  const total = baseScore + bonus;
  state.game2.score = total;
  state.points = state.game1.score + state.game2.score + state.game3.score;
  saveState();
  updateTopbar();
  dom.game2Recap.hidden = false;
  dom.game2Recap.innerHTML = `
    <h2>Recap Game 2</h2>
    <p>Percorso scelto: ${game2Selection.join(" → ")}</p>
    <p>Punti base: ${baseScore}</p>
    <p>Bonus tempo: ${bonus}</p>
    <p><strong>Totale Game 2: ${total}</strong></p>
    <button class="primary-button" id="game2Next" type="button">PROSSIMO: GAME 3</button>
  `;
  document.getElementById("game2Next").addEventListener("click", () => showScreen("game3"));
}

const runner = {
  lane: 1,
  obstacles: [],
  speed: 220,
  spawnTimer: 0,
  width: 960,
  height: 360,
};

function resizeCanvas() {
  const rect = dom.runnerCanvas.getBoundingClientRect();
  runner.width = rect.width;
  runner.height = rect.height;
  dom.runnerCanvas.width = rect.width * window.devicePixelRatio;
  dom.runnerCanvas.height = rect.height * window.devicePixelRatio;
}

function resetRunner() {
  runner.lane = 1;
  runner.obstacles = [];
  runner.spawnTimer = 0;
  game3Remaining = 30;
  game3CleanRun = true;
  dom.game3Timer.textContent = game3Remaining;
}

function startGame3() {
  cancelAnimationFrame(game3Animation);
  game3Running = true;
  dom.retryBtn.hidden = true;
  dom.completeGame3Btn.hidden = true;
  resetRunner();
  resizeCanvas();
  game3StartTime = performance.now();
  game3Attempts += 1;
  dom.game3Attempts.textContent = game3Attempts;
  game3Animation = requestAnimationFrame(stepGame3);
}

function endGame3(success) {
  game3Running = false;
  cancelAnimationFrame(game3Animation);
  if (success) {
    const baseScore = 120;
    const bonus = game3CleanRun ? 30 : 0;
    state.game3.score = baseScore + bonus;
    state.points = state.game1.score + state.game2.score + state.game3.score;
    dom.completeGame3Btn.hidden = false;
  } else {
    state.game3.score = 0;
    dom.retryBtn.hidden = false;
  }
  saveState();
  updateTopbar();
}

function stepGame3(timestamp) {
  if (!game3Running) return;
  const ctx = dom.runnerCanvas.getContext("2d");
  const delta = (timestamp - game3StartTime) / 1000;
  game3StartTime = timestamp;

  game3Remaining -= delta;
  if (game3Remaining <= 0) {
    dom.game3Timer.textContent = "0";
    endGame3(true);
    return;
  }
  dom.game3Timer.textContent = Math.ceil(game3Remaining).toString();

  runner.spawnTimer += delta;
  if (runner.spawnTimer > 1.2) {
    runner.spawnTimer = 0;
    const lane = Math.floor(Math.random() * 3);
    runner.obstacles.push({
      lane,
      x: runner.width + 60,
      width: 48,
      height: 48,
    });
  }

  ctx.save();
  ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
  ctx.clearRect(0, 0, runner.width, runner.height);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, runner.width, runner.height);
  ctx.font = "12px Arial";
  ctx.textBaseline = "middle";

  const laneHeight = runner.height / 3;
  const playerY = laneHeight * runner.lane + laneHeight / 2 - 20;
  const playerX = 60;
  ctx.fillStyle = "#fff";
  ctx.fillRect(playerX, playerY, 40, 40);

  runner.obstacles.forEach((obstacle) => {
    obstacle.x -= runner.speed * delta;
    const y = laneHeight * obstacle.lane + laneHeight / 2 - obstacle.height / 2;
    ctx.fillStyle = "#fff";
    ctx.fillRect(obstacle.x, y, obstacle.width, obstacle.height);
    ctx.fillStyle = "#000";
    ctx.fillText("FORM", obstacle.x + 4, y + 28);
  });

  runner.obstacles = runner.obstacles.filter((obstacle) => obstacle.x + obstacle.width > 0);

  const collision = runner.obstacles.some((obstacle) => {
    const y = laneHeight * obstacle.lane + laneHeight / 2 - obstacle.height / 2;
    return (
      obstacle.x < playerX + 40 &&
      obstacle.x + obstacle.width > playerX &&
      y < playerY + 40 &&
      y + obstacle.height > playerY
    );
  });

  if (collision) {
    game3CleanRun = false;
    ctx.restore();
    endGame3(false);
    return;
  }

  ctx.restore();
  game3Animation = requestAnimationFrame(stepGame3);
}

function moveLane(direction) {
  if (!game3Running) return;
  if (direction === "up" && runner.lane > 0) runner.lane -= 1;
  if (direction === "down" && runner.lane < 2) runner.lane += 1;
}

function renderComplete() {
  dom.totalScore.textContent = state.points;
  dom.scoreGame1.textContent = state.game1.score;
  dom.scoreGame2.textContent = state.game2.score;
  dom.scoreGame3.textContent = state.game3.score;
  const character = characters.find((item) => item.id === state.characterId);
  dom.scoreRole.textContent = character ? character.role : "-";
  dom.scorePower.textContent = character ? character.power : "-";
  renderLeaderboard(dom.leaderboardList);
}

function renderLeaderboard(target) {
  const entries = getLeaderboard()
    .sort((a, b) => b.points - a.points)
    .slice(0, 10);
  target.innerHTML = "";
  entries.forEach((entry) => {
    const item = document.createElement("li");
    item.textContent = `${entry.name} — ${entry.role} — ${entry.points} punti — ${entry.date}`;
    target.appendChild(item);
  });
}

function saveScore() {
  const character = characters.find((item) => item.id === state.characterId);
  if (!character || !state.name) return;
  const entries = getLeaderboard();
  entries.push({
    name: state.name,
    role: character.role,
    power: character.power,
    points: state.points,
    date: new Date().toISOString().split("T")[0],
  });
  setLeaderboard(entries);
  renderLeaderboard(dom.leaderboardList);
  renderLeaderboard(dom.leaderboardStandalone);
}

function resetLeaderboard() {
  if (!confirm("Vuoi davvero resettare la leaderboard?")) return;
  setLeaderboard([...seedLeaderboard]);
  renderLeaderboard(dom.leaderboardList);
  renderLeaderboard(dom.leaderboardStandalone);
}

function init() {
  ensureLeaderboardSeed();
  loadState();
  renderCharacters();
  updateTopbar();

  if (state.name) dom.playerName.value = state.name;

  if (state.screen && SCREENS[state.screen]) showScreen(state.screen);

  dom.startBtn.addEventListener("click", () => showScreen("character"));
  dom.missionBtn.addEventListener("click", () => {
    if (!validateProfile()) return;
    showScreen("game1");
  });
  dom.game1Form.addEventListener("submit", handleGame1Submit);
  document.querySelectorAll(".node").forEach((node) => node.addEventListener("click", handleNodeClick));
  dom.retryBtn.addEventListener("click", () => startGame3());
  dom.completeGame3Btn.addEventListener("click", () => showScreen("complete"));
  dom.saveScoreBtn.addEventListener("click", saveScore);
  dom.resetLeaderboardBtn.addEventListener("click", resetLeaderboard);
  dom.leaderboardLink.addEventListener("click", () => showScreen("leaderboard"));
  dom.backFromLeaderboard.addEventListener("click", () => showScreen(state.lastScreen || "welcome"));
  dom.editProfileBtn.addEventListener("click", () => showScreen("settings"));
  dom.saveSettingsBtn.addEventListener("click", () => {
    const value = dom.settingsName.value.trim();
    if (value) {
      state.name = value;
      dom.playerName.value = value;
      saveState();
      updateTopbar();
    }
    showScreen(state.lastScreen || "welcome");
  });
  dom.backSettingsBtn.addEventListener("click", () => showScreen(state.lastScreen || "welcome"));

  window.addEventListener("keydown", (event) => {
    if (event.key === "ArrowUp") moveLane("up");
    if (event.key === "ArrowDown") moveLane("down");
  });
  dom.moveUpBtn.addEventListener("click", () => moveLane("up"));
  dom.moveDownBtn.addEventListener("click", () => moveLane("down"));
  window.addEventListener("resize", resizeCanvas);
}

init();
