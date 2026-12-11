const LANE_X = [16.66, 50, 83.33];
const TRAFFIC_CLASSES = [
  "traffic-blue",
  "traffic-cream",
  "traffic-olive",
  "traffic-plum",
  "traffic-rust",
];
const CROWD_SHIRTS = [
  "#d9483b",
  "#2a7f62",
  "#e6a817",
  "#3b6ea5",
  "#c86432",
  "#7d4e6d",
  "#f4a261",
];

const LOCAL_KEY = "street_rush_golden_save_v2";

const state = {
  running: false,
  paused: false,
  lane: 1,
  score: 0,
  runCoins: 0,
  totalCoins: 0,
  highScore: 0,
  selectedCar: "rally",
  unlockedCars: ["rally"],
  speed: 5.2,
  roadOffset: 0,
  kerbOffset: 0,
  hype: 15,
  entities: [],
  spawnTimer: 0,
  coinTimer: 0,
  flashTimer: 0,
  soundOn: true,
  rafId: null,
  lastTime: 0,
};

// Lightweight Web Audio Sound Effects
const SFX = {
  ctx: null,
  tone(freq, type = "sine", dur = 0.08, vol = 0.09) {
    if (!state.soundOn) return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + dur);
  },
  steer() { this.tone(300, "triangle", 0.05, 0.07); },
  coin() { this.tone(860, "sine", 0.09, 0.1); },
  cheer() {
    this.tone(540, "triangle", 0.08, 0.09);
    setTimeout(() => this.tone(720, "triangle", 0.1, 0.09), 65);
  },
  crash() { this.tone(115, "sawtooth", 0.3, 0.16); },
};

// DOM References
const dom = {
  stage: document.getElementById("stage"),
  road: document.getElementById("road"),
  lane1: document.getElementById("lane-1"),
  lane2: document.getElementById("lane-2"),
  kerbLeft: document.getElementById("kerb-left"),
  kerbRight: document.getElementById("kerb-right"),
  entityLayer: document.getElementById("entity-layer"),
  popupLayer: document.getElementById("popup-layer"),
  playerCar: document.getElementById("player-car"),
  overlay: document.getElementById("overlay"),
  overlayTag: document.getElementById("overlay-tag"),
  overlayTitle: document.getElementById("overlay-title"),
  overlayDesc: document.getElementById("overlay-desc"),
  startBtn: document.getElementById("start-btn"),
  score: document.getElementById("score"),
  bestScore: document.getElementById("best-score"),
  coins: document.getElementById("coins"),
  speed: document.getElementById("speed"),
  hypeFill: document.getElementById("hype-fill"),
  hypeStatus: document.getElementById("hype-status"),
  btnSound: document.getElementById("btn-sound"),
  btnInfo: document.getElementById("btn-info"),
  btnLeft: document.getElementById("btn-left"),
  btnRight: document.getElementById("btn-right"),
  infoModal: document.getElementById("info-modal"),
  btnCloseInfo: document.getElementById("btn-close-info"),
  btnGotIt: document.getElementById("btn-got-it"),
  pausePill: document.getElementById("pause-pill"),
};

// Build animated crowd spectators along both sidewalks
function buildCrowd() {
  ["crowd-left", "crowd-right"].forEach((id) => {
    const strip = document.getElementById(id);
    strip.innerHTML = "";
    for (let r = 0; r < 12; r++) {
      const row = document.createElement("div");
      row.className = "crowd-row";
      for (let c = 0; c < 2; c++) {
        const fan = document.createElement("div");
        fan.className = "spectator";
        fan.style.background =
          CROWD_SHIRTS[Math.floor(Math.random() * CROWD_SHIRTS.length)];
        fan.style.animationDelay = `${(Math.random() * 0.7).toFixed(2)}s`;
        row.appendChild(fan);
      }
      strip.appendChild(row);
    }
  });
}

function triggerCameraFlash() {
  const side = Math.random() < 0.5 ? "crowd-left" : "crowd-right";
  const box = document.getElementById(side);
  const flash = document.createElement("div");
  flash.className = "camera-flash";
  flash.style.top = `${Math.random() * 88 + 6}%`;
  flash.style.left = `${Math.random() * 55 + 22}%`;
  box.appendChild(flash);
  setTimeout(() => flash.remove(), 300);
}

function showPopup(label, laneIdx, topPx) {
  const el = document.createElement("div");
  el.className = "float-text";
  el.textContent = label;
  el.style.left = `${LANE_X[laneIdx]}%`;
  el.style.top = `${Math.max(16, topPx)}px`;
  dom.popupLayer.appendChild(el);
  setTimeout(() => el.remove(), 720);
}

// LocalStorage Fallback + Python Server Sync
function saveLocal() {
  try {
    localStorage.setItem(
      LOCAL_KEY,
      JSON.stringify({
        high_score: state.highScore,
        total_coins: state.totalCoins,
        selected_car: state.selectedCar,
        unlocked_cars: state.unlockedCars,
      })
    );
  } catch (_) {}
}

async function loadProfile() {
  try {
    const res = await fetch("/api/data");
    if (!res.ok) throw new Error("No server");
    const data = await res.json();
    state.highScore = data.high_score || 0;
    state.totalCoins = data.total_coins || 0;
    state.selectedCar = data.selected_car || "rally";
    state.unlockedCars = data.unlocked_cars || ["rally"];
  } catch (_) {
    try {
      const raw = localStorage.getItem(LOCAL_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        state.highScore = data.high_score || 0;
        state.totalCoins = data.total_coins || 0;
        state.selectedCar = data.selected_car || "rally";
        state.unlockedCars = data.unlocked_cars || ["rally"];
      }
    } catch (_) {}
  }
  updateHUD();
  updateGarageUI();
  applyPlayerCar();
}

async function saveRun() {
  const finalScore = Math.floor(state.score);
  try {
    const res = await fetch("/api/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ score: finalScore, coins: state.runCoins }),
    });
    if (!res.ok) throw new Error("Save failed");
    const data = await res.json();
    state.highScore = data.high_score;
    state.totalCoins = data.total_coins;
  } catch (_) {
    if (finalScore > state.highScore) state.highScore = finalScore;
    state.totalCoins += state.runCoins;
  }
  saveLocal();
  updateHUD();
  updateGarageUI();
}

function applyPlayerCar() {
  dom.playerCar.className = `car player-car car-${state.selectedCar}`;
  dom.playerCar.style.left = `${LANE_X[state.lane]}%`;
}

function updateGarageUI() {
  document.querySelectorAll(".car-opt").forEach((btn) => {
    const car = btn.dataset.car;
    const cost = parseInt(btn.dataset.cost, 10);
    const small = btn.querySelector("small");
    btn.classList.toggle("active", car === state.selectedCar);
    if (state.unlockedCars.includes(car)) {
      small.textContent = car === state.selectedCar ? "EQUIPPED" : "OWNED";
    } else {
      small.textContent = `${cost} COINS`;
    }
  });
}

function updateHUD() {
  dom.score.textContent = Math.floor(state.score);
  dom.bestScore.textContent = state.highScore;
  dom.coins.textContent = state.running
    ? state.totalCoins + state.runCoins
    : state.totalCoins;
  dom.speed.textContent = `${Math.floor(state.speed * 18)}`;

  dom.hypeFill.style.width = `${Math.min(100, state.hype)}%`;
  if (state.hype >= 75) {
    dom.hypeStatus.textContent = "CROWD WILD!";
    dom.stage.classList.add("crowd-wild");
  } else if (state.hype >= 40) {
    dom.hypeStatus.textContent = "CHEERING";
    dom.stage.classList.remove("crowd-wild");
  } else {
    dom.hypeStatus.textContent = "WARM UP";
    dom.stage.classList.remove("crowd-wild");
  }
}

function steer(dir) {
  if (!state.running || state.paused) return;
  const nextLane = Math.max(0, Math.min(2, state.lane + dir));
  if (nextLane === state.lane) return;
  state.lane = nextLane;
  SFX.steer();
  dom.playerCar.style.left = `${LANE_X[state.lane]}%`;

  const tilt = dir < 0 ? "tilt-left" : "tilt-right";
  dom.playerCar.classList.add(tilt);
  setTimeout(() => dom.playerCar.classList.remove(tilt), 120);
}

function spawnTraffic() {
  // Prevent blocking all 3 lanes simultaneously near the top
  const recentLanes = state.entities
    .filter((e) => e.type === "car" && e.y < 140)
    .map((e) => e.lane);

  const openLanes = [0, 1, 2].filter((l) => !recentLanes.includes(l));
  if (openLanes.length <= 1 && recentLanes.length >= 2) return;

  const pool = openLanes.length > 0 ? openLanes : [0, 1, 2];
  const laneIdx = pool[Math.floor(Math.random() * pool.length)];

  const el = document.createElement("div");
  const color =
    TRAFFIC_CLASSES[Math.floor(Math.random() * TRAFFIC_CLASSES.length)];
  el.className = `car ${color}`;
  el.style.left = `${LANE_X[laneIdx]}%`;
  el.style.top = "-96px";
  el.innerHTML = `
    <div class="headlight left"></div>
    <div class="headlight right"></div>
    <div class="windshield"></div>
    <div class="roof"></div>
    <div class="rear-glass"></div>
    <div class="taillight left"></div>
    <div class="taillight right"></div>
  `;
  dom.entityLayer.appendChild(el);

  state.entities.push({
    type: "car",
    lane: laneIdx,
    y: -96,
    passed: false,
    el,
  });
}

function spawnCoin() {
  const laneIdx = Math.floor(Math.random() * 3);
  // Avoid placing coin right on top of a spawning car
  const overlapsCar = state.entities.some(
    (e) => e.type === "car" && e.lane === laneIdx && e.y < 80
  );
  if (overlapsCar) return;

  const el = document.createElement("div");
  el.className = "coin";
  el.textContent = "$";
  el.style.left = `${LANE_X[laneIdx]}%`;
  el.style.top = "-38px";
  dom.entityLayer.appendChild(el);

  state.entities.push({
    type: "coin",
    lane: laneIdx,
    y: -38,
    el,
  });
}

function startGame() {
  cancelAnimationFrame(state.rafId);
  dom.entityLayer.innerHTML = "";
  dom.popupLayer.innerHTML = "";

  state.running = true;
  state.paused = false;
  state.lane = 1;
  state.score = 0;
  state.runCoins = 0;
  state.speed = 5.2;
  state.hype = 20;
  state.entities = [];
  state.spawnTimer = 0;
  state.coinTimer = 0;
  state.flashTimer = 0;
  state.lastTime = performance.now();

  dom.overlay.classList.add("hidden");
  dom.pausePill.classList.add("hidden");
  dom.stage.classList.remove("shake", "crowd-wild");
  applyPlayerCar();
  updateHUD();
  state.rafId = requestAnimationFrame(gameLoop);
}

function endGame() {
  state.running = false;
  state.paused = false;
  cancelAnimationFrame(state.rafId);
  SFX.crash();
  dom.stage.classList.add("shake");
  dom.stage.classList.remove("crowd-wild");

  saveRun();

  dom.overlayTag.textContent = "CRASHED ON TRACK";
  dom.overlayTitle.textContent = `SCORE: ${Math.floor(state.score)}`;
  dom.overlayDesc.textContent = `You banked +${state.runCoins} coin${state.runCoins === 1 ? "" : "s"} this run! Unlock new cars below or jump back in.`;
  dom.startBtn.textContent = "RACE AGAIN";
  dom.overlay.classList.remove("hidden");
}

function openInfoModal() {
  if (state.running && !state.paused) {
    state.paused = true;
    cancelAnimationFrame(state.rafId);
    dom.pausePill.classList.remove("hidden");
  }
  dom.infoModal.classList.remove("hidden");
}

function closeInfoModal() {
  dom.infoModal.classList.add("hidden");
  if (state.running && state.paused) {
    state.paused = false;
    dom.pausePill.classList.add("hidden");
    state.lastTime = performance.now();
    state.rafId = requestAnimationFrame(gameLoop);
  }
}

function gameLoop(now) {
  if (!state.running || state.paused) return;

  // Normalize frame delta to 60fps so laptop & mobile run at identical speed
  const dt = Math.min(2.2, (now - state.lastTime) / 16.67);
  state.lastTime = now;

  // Scroll lane dashes & racing kerbs
  state.roadOffset = (state.roadOffset + state.speed * 1.35 * dt) % 74;
  state.kerbOffset = (state.kerbOffset + state.speed * 1.35 * dt) % 36;
  dom.lane1.style.transform = `translate(-50%, ${state.roadOffset}px)`;
  dom.lane2.style.transform = `translate(-50%, ${state.roadOffset}px)`;
  dom.kerbLeft.style.transform = `translateY(${state.kerbOffset}px)`;
  dom.kerbRight.style.transform = `translateY(${state.kerbOffset}px)`;

  // Speed & distance score
  state.speed = Math.min(13.0, state.speed + 0.0022 * dt);
  const hypeMultiplier = state.hype >= 75 ? 0.28 : 0.14;
  state.score += state.speed * hypeMultiplier * dt;
  state.hype = Math.max(10, state.hype - 0.045 * dt);

  // Crowd camera flashes
  state.flashTimer += dt;
  const flashThreshold = state.hype >= 75 ? 11 : 34;
  if (state.flashTimer >= flashThreshold) {
    state.flashTimer = 0;
    triggerCameraFlash();
  }

  // Spawn traffic
  state.spawnTimer += dt;
  const spawnInterval = Math.max(27, 64 - state.speed * 2.9);
  if (state.spawnTimer >= spawnInterval) {
    state.spawnTimer = 0;
    spawnTraffic();
  }

  // Spawn coins
  state.coinTimer += dt;
  if (state.coinTimer >= 54) {
    state.coinTimer = 0;
    spawnCoin();
  }

  const roadHeight = dom.road.clientHeight;
  const carHeight = dom.playerCar.offsetHeight || 84;
  const playerTop = roadHeight - 18 - carHeight;
  const playerBottom = roadHeight - 18;

  for (let i = state.entities.length - 1; i >= 0; i--) {
    const item = state.entities[i];
    item.y += (item.type === "car" ? state.speed * 0.92 : state.speed) * dt;
    item.el.style.top = `${item.y}px`;

    if (item.type === "car") {
      const itemH = item.el.offsetHeight || 84;
      const carTop = item.y + 8;
      const carBottom = item.y + itemH - 8;

      if (
        item.lane === state.lane &&
        carBottom > playerTop + 8 &&
        carTop < playerBottom - 8
      ) {
        endGame();
        return;
      }

      // Close overtake in adjacent lane -> Crowd Cheer
      if (
        !item.passed &&
        item.y > playerTop &&
        Math.abs(item.lane - state.lane) === 1
      ) {
        item.passed = true;
        state.score += 50;
        state.hype = Math.min(100, state.hype + 18);
        SFX.cheer();
        showPopup("CROWD CHEER +50!", state.lane, playerTop - 16);
        triggerCameraFlash();
        triggerCameraFlash();
      }
    } else if (item.type === "coin") {
      const coinBottom = item.y + 30;
      if (
        item.lane === state.lane &&
        coinBottom > playerTop &&
        item.y < playerBottom
      ) {
        state.runCoins += 1;
        state.score += 25;
        state.hype = Math.min(100, state.hype + 8);
        SFX.coin();
        showPopup("+1 COIN", state.lane, playerTop - 10);
        item.el.remove();
        state.entities.splice(i, 1);
        continue;
      }
    }

    if (item.y > roadHeight + 45) {
      item.el.remove();
      state.entities.splice(i, 1);
    }
  }

  updateHUD();
  state.rafId = requestAnimationFrame(gameLoop);
}

// Button & Keyboard Controls
dom.startBtn.addEventListener("click", startGame);
dom.btnLeft.addEventListener("click", () => steer(-1));
dom.btnRight.addEventListener("click", () => steer(1));

dom.btnSound.addEventListener("click", () => {
  state.soundOn = !state.soundOn;
  dom.btnSound.textContent = state.soundOn ? "🔊" : "🔇";
});

dom.btnInfo.addEventListener("click", openInfoModal);
dom.btnCloseInfo.addEventListener("click", closeInfoModal);
dom.btnGotIt.addEventListener("click", closeInfoModal);
dom.infoModal.addEventListener("click", (e) => {
  if (e.target === dom.infoModal) closeInfoModal();
});

// Garage Car Selection / Unlock
document.querySelectorAll(".car-opt").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const car = btn.dataset.car;
    const cost = parseInt(btn.dataset.cost, 10);

    try {
      const res = await fetch("/api/car", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ car, cost }),
      });
      if (res.ok) {
        const data = await res.json();
        state.totalCoins = data.total_coins;
        state.selectedCar = data.selected_car;
        state.unlockedCars = data.unlocked_cars;
        SFX.coin();
      }
    } catch (_) {
      if (state.unlockedCars.includes(car)) {
        state.selectedCar = car;
        SFX.steer();
      } else if (state.totalCoins >= cost) {
        state.totalCoins -= cost;
        state.unlockedCars.push(car);
        state.selectedCar = car;
        SFX.coin();
      }
    }
    saveLocal();
    updateHUD();
    updateGarageUI();
    applyPlayerCar();
  });
});

// Keyboard Steering
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !dom.infoModal.classList.contains("hidden")) {
    closeInfoModal();
    return;
  }
  if (!dom.infoModal.classList.contains("hidden")) return;

  if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") steer(-1);
  if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") steer(1);
  if (e.key === "Enter" && !state.running) startGame();
});

// Mobile Swipe Steering directly on the Track
let touchStartX = null;
let touchStartY = null;

dom.stage.addEventListener(
  "touchstart",
  (e) => {
    if (!state.running || state.paused) return;
    const touch = e.touches[0];
    touchStartX = touch.clientX;
    touchStartY = touch.clientY;
  },
  { passive: true }
);

dom.stage.addEventListener(
  "touchend",
  (e) => {
    if (!state.running || state.paused || touchStartX === null) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - touchStartX;
    const dy = touch.clientY - touchStartY;

    if (Math.abs(dx) > 24 && Math.abs(dx) > Math.abs(dy)) {
      steer(dx > 0 ? 1 : -1);
    } else if (Math.abs(dx) <= 12 && Math.abs(dy) <= 12) {
      // Quick tap left/right half of road also steers
      const rect = dom.stage.getBoundingClientRect();
      steer(touch.clientX < rect.left + rect.width / 2 ? -1 : 1);
    }

    touchStartX = null;
    touchStartY = null;
  },
  { passive: true }
);

buildCrowd();
loadProfile();
