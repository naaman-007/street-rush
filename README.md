<div align="center">
  <img src="./assets/banner.svg" alt="STREET RUSH — Golden Hour Rally Animated Banner" width="100%" />

  <br />
  <br />

  <a href="https://naaman-007.github.io/street-rush/">
    <img src="https://img.shields.io/badge/%E2%96%B6_PLAY_LIVE_NOW-d9483b?style=for-the-badge" alt="Play Street Rush Live" height="36" />
  </a>

  <br />
  <br />

  ![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
  ![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
  ![JavaScript](https://img.shields.io/badge/Vanilla_JS_DOM-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
  ![Python](https://img.shields.io/badge/Python_3-3776AB?style=for-the-badge&logo=python&logoColor=white)
  ![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-2a7f62?style=for-the-badge)

  <p>
    <strong>A handcrafted Golden Hour street-racing arcade game with cheering roadside crowds, close-overtake hype mechanics, an unlockable car garage, and Python-backed local persistence.</strong>
  </p>

  <p>
    <a href="https://naaman-007.github.io/street-rush/"><strong>Live Demo</strong></a> •
    <a href="#-quick-start">Quick Start</a> •
    <a href="#-how-to-play--controls">Controls</a> •
    <a href="#-scoreboard--crowd-hype">Scoring</a> •
    <a href="#-unlockable-garage">Garage</a> •
    <a href="#-project-structure">Structure</a>
  </p>
</div>

<img src="./assets/road-divider.svg" alt="Animated Road Divider" width="100%" />

## ✨ Highlights

* **Golden Hour Street Rally UI:** Warm cream paper HUD, crisp dark ink outlines, hard offset shadows, highway-yellow lane dividers, and scrolling red/cream racing kerbs.
* **Living Roadside Crowd:** Spectators line both sidewalks, bounce to the action, snap camera flashes, and go **CROWD WILD** when you chain close overtakes.
* **Laptop & Mobile Ready:** Fits cleanly inside `100dvh` with zero page scrolling, frame-rate normalized physics (`requestAnimationFrame`), keyboard support, on-screen buttons, and direct **touch-swipe / tap steering**.
* **Built-In Driver Briefing (`i` Modal):** Tap the top-right `i` button anytime to auto-pause your race and check controls and scoring rules.
* **Dual Persistence:** Saves your Best Score, Coin Bank, and Unlocked Cars to `save.json` via Python's built-in `ThreadingHTTPServer`, with automatic `localStorage` fallback for static hosting (like GitHub Pages).

---

## 🎮 How to Play & Controls

| Platform | Steer Left | Steer Right | Start / Restart | Pause & Info |
| :--- | :--- | :--- | :--- | :--- |
| **Laptop / Desktop** | `←` or `A` | `→` or `D` | `Enter` or Click **START RACE** | Click **`i`** (`Esc` to close) |
| **Mobile / Tablet** | **Swipe Left** or tap **◀ LEFT** | **Swipe Right** or tap **RIGHT ▶** | Tap **START RACE** | Tap **`i`** |

> **Pro Tip:** On mobile, you can also quick-tap the left or right half of the road for instant lane changes.

---

## 🏆 Scoreboard & Crowd Hype

| Action | Reward | Effect |
| :--- | :--- | :--- |
| **Driving Distance** | Continuous Score | Faster speed increases your points-per-second rate |
| **Close Overtake** | **+50 PTS** | Pass in the adjacent lane next to traffic to trigger a **Crowd Cheer**, camera flashes, and `+18%` Crowd Hype |
| **Gold Coin Pickup** | **+25 PTS & +1 Coin** | Adds to your Garage Coin Bank and boosts Crowd Hype (`+8%`) |
| **CROWD WILD (75%+ Hype)** | **2x Distance Score** | Roadside spectators jump rapidly while camera flashes intensify |

---

## 🚗 Unlockable Garage

<div align="center">
  <img src="./assets/garage-showcase.svg" alt="STREET RUSH Unlockable Garage Showcase" width="100%" />
</div>

---

## 🚀 Quick Start

**Play instantly in your browser (Laptop & Mobile):** [https://naaman-007.github.io/street-rush/](https://naaman-007.github.io/street-rush/)

Or run locally with Python 3 (zero `pip install` needed):

### 1. Clone the Repository
```bash
git clone [https://github.com/naaman-007/street-rush.git](https://github.com/naaman-007/street-rush.git)
cd street-rush

No packages or `pip install` needed — only standard **Python 3**.

### 1. Clone the Repository
```bash
git clone https://github.com/<your-username>/street-rush.git
cd street-rush
```

### 2. Run the Python Backend
```bash
python server.py
```

### 3. Play on Laptop or Mobile
* **Laptop:** Open [`http://localhost:8000`](http://localhost:8000) in your browser.
* **Mobile (Same Wi-Fi):** Find your computer's local IP (`ipconfig` on Windows / `ifconfig` on macOS/Linux) and visit `http://<YOUR-LOCAL-IP>:8000` on your phone.

> **Playing on GitHub Pages?** Just enable GitHub Pages on the `main` branch (`/` root) — the game detects when `server.py` isn't running and automatically switches saving to browser `localStorage`.

---

## 📁 Project Structure

```text
street-rush/
├── assets/
│   ├── banner.svg            # Animated Golden Hour Rally hero banner
│   ├── garage-showcase.svg   # Animated 3-car unlockable garage visual
│   └── road-divider.svg      # Animated horizontal road strip divider
├── server.py                 # Zero-dependency Python HTTP server & JSON save API
├── index.html                # Responsive layout, HUD, road track & Info modal
├── style.css                 # Golden Hour Street Rally styling & keyframe animations
├── app.js                    # DOM game loop, swipe/keyboard controls & Web Audio SFX
├── .gitignore                # Keeps save.json & Python cache out of Git
└── README.md                 # Project documentation
```

---

<img src="./assets/road-divider.svg" alt="Animated Road Divider" width="100%" />

<div align="center">
  <sub>Built with pure HTML, CSS, JavaScript DOM & Python by <strong>naman soni</strong></sub>
</div>
