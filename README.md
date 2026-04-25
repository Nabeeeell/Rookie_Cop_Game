# 🕵️ Rookie Cop: Noir Investigation

A fast-paced, Noir-themed investigation arcade game built with a modern stack. Hunt down suspects across the dark streets of the city, question witnesses, and climb the ranks from Rookie to Chief.

---

## 🚀 Quick Start

### 1. Prerequisites
- **Node.js** (v18+)
- **Python 3.9+**

### 2. Installation
Install dependencies for the entire monorepo:
```bash
npm install
```

### 3. Running the Project

**Start the Backend API:**
```bash
npm run dev:api
```
*API serves at: `http://127.0.0.1:8000`*

**Start the Web Application:**
```bash
npm run dev:web
```
*Game accessible at: `http://localhost:3000`*

---

## 🎮 Game Mechanics

Your goal is to identify and arrest the suspect based on descriptions provided over the dispatch radio.

### Controls
| Key | Action |
| :--- | :--- |
| **ENTER** | Start Game / Play Again |
| **SPACE** | Begin pursuit after reading dispatch |
| **A / D** | Safe Move Left/Right (-14s) |
| **Z / C** | Fast Move Left/Right (-5s) |
| **E** | Talk to NPC near cursor |
| **Click** | Arrest NPC |
| **Q** | **Ability:** Freeze Time (5s) |
| **R** | **Ability:** Time Boost (+15s) |

### Investigation Tips
- **Witnesses [W]**: Provide 100% accurate information and grant a +8s time bonus.
- **Confused Bystanders**: Provide partial or potentially inaccurate clues.
- **Misleaders [!]**: Deliberately give wrong info and drain -6s of your time.
- **Lookalikes [~]**: Innocent people who share traits with the suspect.

---

## 🛠 Tech Stack

- **Frontend**: React + TypeScript + Phaser 3 (Arcade Physics)
- **Styling**: Tailwind CSS + Vanilla CSS (Glassmorphism UI)
- **Backend**: FastAPI (Python)
- **Audio**: ZzFX (Synthesized High-Fidelity Retro Sound)
- **Storage**: JSON-based local persistence

---

## 🏗 Project Structure

- `apps/web`: The core game and React frontend.
- `services/api`: FastAPI backend for handling game sessions and leaderboard.
- `packages/`: Shared game content and contract placeholders.
- `app.py`: Legacy Pygame prototype.

---


