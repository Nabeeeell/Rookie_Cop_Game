import Phaser from "phaser";
import { endSession, sendEvent, startSession } from "../api";

let zzfxX: AudioContext;

// ZzFX - Tiny Audio Generator
const zzfx = (p: any[]) => {
  if (!zzfxX) {
    const AudioCtor = window.AudioContext || (window as any).webkitAudioContext;
    zzfxX = new AudioCtor();
  }
  const audioContext = zzfxX;
  if (audioContext.state === "suspended") {
    void audioContext.resume();
  }
  const sampleRate = 44100;
  const volume = p[0] || 1;
  const randomness = p[1] || 0;
  const frequency = p[2] || 220;
  const attack = p[3] || 0;
  const sustain = p[4] || 0;
  const release = p[5] || 0.1;
  const shape = p[6] || 0;
  const shapeCurve = p[7] || 1;
  const slide = p[8] || 0;
  const deltaSlide = p[9] || 0;
  const pitchJump = p[10] || 0;
  const pitchJumpTime = p[11] || 0;
  const repeatTime = p[12] || 0;
  const noise = p[13] || 0;
  const modulation = p[14] || 0;
  const bitCrush = p[15] || 0;
  const delay = p[16] || 0;
  const sustainVolume = p[17] || 1;
  const decay = p[18] || 0;
  const tremolo = p[19] || 0;

  const length = (attack + decay + sustain + release + delay) * sampleRate | 0;
  const buffer = audioContext.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);

  let f = frequency * (1 + randomness * (Math.random() * 2 - 1));
  let s = slide * sampleRate / 500;
  let d = deltaSlide * sampleRate ** 2 / 5e5;
  let j = pitchJump * sampleRate / 500;
  let t = pitchJumpTime * sampleRate / 500;
  let r = repeatTime * sampleRate / 500;
  let m = modulation * sampleRate / 500;
  let n = noise * sampleRate / 500;
  let b = bitCrush * sampleRate / 500;
  let h = delay * sampleRate / 500;
  
  let v = 0;
  let c = 0;
  let a = 0;

  for (let i = 0; i < length; i++) {
    if (i < h) continue;
    if (r && i % (r | 0) === 0) {
      f = frequency * (1 + randomness * (Math.random() * 2 - 1));
      s = slide * sampleRate / 500;
      d = deltaSlide * sampleRate ** 2 / 5e5;
    }
    if (t && i === (t | 0)) f += j;
    f += s += d;
    c += f * Math.PI * 2 / sampleRate;
    if (m) c += Math.sin(i * m * Math.PI * 2 / sampleRate) * randomness;
    
    let x = shape === 1 ? Math.sign(Math.sin(c)) :
            shape === 2 ? Math.abs(Math.sin(c)) :
            shape === 3 ? Math.sin(c) :
            Math.sin(c + Math.sin(c) * shapeCurve);
            
    if (n) x += (Math.random() * 2 - 1) * n / sampleRate;
    if (b && i % (b | 0) === 0) a = x;
    if (b) x = a;

    let env = i < attack * sampleRate ? i / (attack * sampleRate) :
              i < (attack + decay) * sampleRate ? 1 - (i - attack * sampleRate) / (decay * sampleRate) * (1 - sustainVolume) :
              i < (attack + decay + sustain) * sampleRate ? sustainVolume :
              i < length ? sustainVolume * (1 - (i - (attack + decay + sustain) * sampleRate) / (release * sampleRate)) : 0;
    
    if (tremolo) env *= 1 - tremolo + tremolo * Math.sin(i * Math.PI * 2 * 10 / sampleRate);
    data[i] = x * env * volume;
  }

  const source = audioContext.createBufferSource();
  source.buffer = buffer;
  source.connect(audioContext.destination);
  source.start();
};

const SFX = {
  MOVE: [1.5, , 441, .01, .07, .09, 1, 3.4, , , , , , .1, , .1, .02, .7, .01],
  TALK: [0.8, , 620, .01, .15, .2, , .4, 1, , , , , , , , , .8, .05],
  ARREST: [2.5, , 120, .05, .2, .5, 1, 1.2, -5, , , , , 1, , , .1, .5, .1],
  WRONG: [1.2, , 40, .1, , .8, 4, 5, , , , , , 2, , , , .5, .2],
  FREEZE: [1, , 880, .01, .5, .6, , .1, , , 500, .1, , , , , .2, .5, .05],
  BOOST: [1, , 560, .02, .2, .3, , 1.5, , , , , , , , , , .6, .1],
  RADIO: [0.5, , 180, .01, .2, .4, 4, , , , , , .05, 1, , , , .5, .05],
  BEEP: [0.3, , 95, .01, , .05, , , , , , , , , , , , .5],
  WIN: [1.5, , 440, .1, .5, 1, , 1.1, , , 200, .5, .2, , , , , .7, .1],
  HORN: [2.5, 0, 80, 0.4, 0.5, 1.5, 2, 0.5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1.0, 0], // Deep war horn
  ALARM: [0.6, , 900, .01, .05, .05, 1, 2, , , , , , , , , , .6, .02], // Fast klaxon
  ACHIEVEMENT: [1.2, , 600, .05, .2, .8, , .8, , , 50, .1, .1, , , , .1, .8, .1] // Reward chime
};

const W = 1024;
const H = 768;
const START_TIME = 180;
const TALK_DRAIN = 5;
const WRONG_ARREST_DRAIN = 15;

const RANKS = ["Rookie", "Officer", "Detective", "Sergeant", "Lieutenant", "Chief"];
const HEIGHTS = ["short", "average", "tall"] as const;
const HAIR_COLORS = ["black", "brown", "blonde", "red", "gray", "white"] as const;
const SHIRT_COLORS: Record<string, number> = {
  red: 0xb43a3a,
  blue: 0x345bc7,
  green: 0x348a42,
  yellow: 0xc8b343,
  white: 0xd8d8d8,
  black: 0x222222,
  purple: 0x7933a3,
  orange: 0xd06d2b
};
const PANTS_COLORS: Record<string, number> = {
  black: 0x1b1b1b,
  navy: 0x19285e,
  gray: 0x696969,
  brown: 0x6b4528,
  khaki: 0x9d8758,
  green: 0x315a34
};
const HAIR_PIXEL: Record<string, number> = {
  black: 0x181818,
  brown: 0x6a3f18,
  blonde: 0xd2b15a,
  red: 0xb24a24,
  gray: 0x9a9a9a,
  white: 0xe4e4e4
};
const ROADS = [
  "Main Street",
  "Dark Alley",
  "Market Square",
  "Harbour Road",
  "Church Lane",
  "Industrial Block",
  "East Quarter",
  "West End",
  "The Docks",
  "Backstreet"
];
const WITNESS_DIALOGUES = [
  "I clearly saw someone with {hair} hair.",
  "The suspect wore a {shirt} shirt.",
  "Pretty sure they were {height}.",
  "I saw them heading toward {location}.",
  "Definitely had {pants} pants on."
];
const CONFUSED_DIALOGUES = [
  "I think they had {hair} hair... maybe.",
  "Could've been a {shirt} shirt. Hard to tell.",
  "I saw someone near {location}, maybe your suspect.",
  "They looked {height}, or maybe average height."
];
const MISLEADER_DIALOGUES = [
  "You're wasting time. Look near {location}.",
  "The suspect definitely had {hair} hair.",
  "I saw a {height} person in a {shirt} shirt. Definitely them.",
  "Nah, the person had {pants} pants, I'm sure of it."
];

type GameState = "menu" | "radio" | "play" | "gameover" | "win";
type NpcType = "witness" | "confused" | "misleader";
type Height = (typeof HEIGHTS)[number];

type Traits = {
  height: Height;
  hair: string;
  shirt: string;
  pants: string;
  location: string;
};

type Npc = {
  id: string;
  isSuspect: boolean;
  type: NpcType;
  arrested: boolean;
  talkedTo: boolean;
  lookalike: boolean;
  height: Height;
  hair: string;
  shirt: string;
  pants: string;
  x: number;
  y: number;
};

type RoadScene = {
  name: string;
  npcs: Npc[];
  left: number | null;
  right: number | null;
};

type Dialogue = {
  speaker: string;
  line: string;
  truth: true | false | "partial";
  ttl: number;
};

type Flash = {
  text: string;
  color: number;
  ttl: number;
};

type RunInfo = {
  run_id: string;
};

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function sample<T>(arr: T[], count: number): T[] {
  return Phaser.Utils.Array.Shuffle([...arr]).slice(0, count);
}

function formatTemplate(template: string, traits: Record<string, string>): string {
  return template.replace(/\{(\w+)}/g, (_, key: string) => traits[key] ?? "");
}

function outside(value: readonly string[], actual: string): string {
  return pick(value.filter((v) => v !== actual));
}

class RookieCopScene extends Phaser.Scene {
  private g!: Phaser.GameObjects.Graphics;
  private hud!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private centerText!: Phaser.GameObjects.Text;
  private subText!: Phaser.GameObjects.Text;
  private dialogueText!: Phaser.GameObjects.Text;
  private helpText!: Phaser.GameObjects.Text;
  private frameTexts: Phaser.GameObjects.Text[] = [];
  private state: GameState = "menu";
  private timeLeft = START_TIME;
  private rankIdx = 0;
  private score = 0;
  private level = 1;
  private scenes: RoadScene[] = [];
  private currentScene = 0;
  private suspect!: Traits;
  private dialogue: Dialogue | null = null;
  private flash: Flash | null = null;
  private freezeUses = 2;
  private boostUses = 2;
  private freezeTimer = 0;
  private freezeCooldown = 0;
  private boostCooldown = 0;
  private lowTimeBeep = 0;
  private run: RunInfo | null = null;
  private caseSaved = false;
  private rainParticles!: Phaser.GameObjects.Particles.ParticleEmitter;
  private lightsEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
  private isTransitioning = false;
  private dialogueTypewriterTimer: Phaser.Time.TimerEvent | null = null;
  private fullDialogueLine = "";
  private currentDialogueIndex = 0;

  constructor() {
    super("rookie-cop");
  }

  create(): void {
    this.g = this.add.graphics();
    this.hud = this.add.text(16, 12, "", {
      fontFamily: "Outfit",
      fontSize: "16px",
      fontStyle: "600",
      color: "#f8fafc",
      stroke: "#000",
      strokeThickness: 2
    }).setDepth(10);
    this.timerText = this.add.text(96, 28, "", {
      fontFamily: "Outfit",
      fontSize: "34px",
      fontStyle: "bold",
      color: "#7cff8a",
      stroke: "#000",
      strokeThickness: 6
    }).setOrigin(0.5).setDepth(12);
    this.centerText = this.add.text(W / 2, 180, "", {
      fontFamily: "Outfit",
      fontSize: "56px",
      fontStyle: "bold",
      color: "#f0b34d",
      align: "center",
      stroke: "#000",
      strokeThickness: 4
    }).setOrigin(0.5).setDepth(10);
    this.subText = this.add.text(W / 2, 258, "", {
      fontFamily: "Inter",
      fontSize: "22px",
      color: "#b7beca",
      align: "center"
    }).setOrigin(0.5).setDepth(10);
    this.dialogueText = this.add.text(W / 2, H - 122, "", {
      fontFamily: "Caveat",
      fontSize: "36px",
      color: "#f0b34d",
      align: "center",
      wordWrap: { width: 700 }
    }).setOrigin(0.5).setDepth(10);
    this.helpText = this.add.text(W / 2, H - 35, "", {
      fontFamily: "Outfit",
      fontSize: "20px",
      fontStyle: "700",
      color: "#f8fafc",
      align: "center",
      stroke: "#000",
      strokeThickness: 5
    }).setOrigin(0.5).setDepth(10);

    this.input.keyboard?.on("keydown", (event: KeyboardEvent) => this.handleKey(event));
    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => this.handlePointer(pointer));

    // Particles for atmosphere
    const rain = this.add.graphics();
    rain.fillStyle(0x596f9a, 0.4);
    rain.fillRect(0, 0, 2, 10);
    rain.generateTexture("rain-drop", 2, 10);
    rain.destroy();

    this.rainParticles = this.add.particles(0, 0, "rain-drop", {
      x: { min: 0, max: W },
      y: -20,
      lifespan: 1500,
      speedY: { min: 600, max: 900 },
      scaleY: { min: 1, max: 2 },
      quantity: 3,
      alpha: { start: 0.4, end: 0 }
    });

    this.resetGame();
  }

  update(_: number, deltaMs: number): void {
    const dt = deltaMs / 1000;
    if (this.state === "play") {
      this.updatePlay(dt);
    }
    this.draw();
  }

  private resetGame(): void {
    this.timeLeft = START_TIME;
    this.rankIdx = 0;
    this.score = 0;
    this.level = 1;
    this.freezeUses = 2;
    this.boostUses = 2;
    this.freezeTimer = 0;
    this.freezeCooldown = 0;
    this.boostCooldown = 0;
    this.dialogue = null;
    this.flash = null;
    this.run = null;
    this.caseSaved = false;
    this.buildWorld();
    this.state = "menu";
  }

  private async beginRun(): Promise<void> {
    this.caseSaved = false;
    try {
      this.run = await startSession("local-detective");
    } catch {
      this.run = null;
    }
    this.buildWorld();
    this.state = "radio";
    zzfx(SFX.RADIO);
  }

  private buildWorld(): void {
    const roadPool = sample(ROADS, 8);
    const suspectSceneIndex = Phaser.Math.Between(0, roadPool.length - 1);
    this.scenes = roadPool.map((name, sceneIndex) => {
      const npcCount = Phaser.Math.Between(2 + this.rankIdx, Math.min(4 + this.rankIdx, 8));
      let suspectPlaced = false;
      const npcs: Npc[] = [];

      for (let i = 0; i < npcCount; i += 1) {
        const shouldPlaceSuspect =
          sceneIndex === suspectSceneIndex && !suspectPlaced && (i === npcCount - 1 || Math.random() < 0.45);
        if (shouldPlaceSuspect) suspectPlaced = true;
        const roll = Math.random();
        const type: NpcType = shouldPlaceSuspect ? "confused" : roll < 0.35 ? "witness" : roll < 0.7 ? "confused" : "misleader";
        npcs.push(this.createNpc(`${sceneIndex}-${i}`, shouldPlaceSuspect, type));
      }

      return { name, npcs, left: null, right: null };
    });

    this.scenes.forEach((scene, index) => {
      scene.left = index > 0 ? index - 1 : null;
      scene.right = index < this.scenes.length - 1 ? index + 1 : null;
      this.placeNpcs(scene);
    });
    this.currentScene = 0;

    const suspectScene = this.scenes.find((scene) => scene.npcs.some((npc) => npc.isSuspect)) ?? this.scenes[0];
    const suspectNpc = suspectScene.npcs.find((npc) => npc.isSuspect) ?? suspectScene.npcs[0];
    suspectNpc.isSuspect = true;
    this.suspect = {
      height: suspectNpc.height,
      hair: suspectNpc.hair,
      shirt: suspectNpc.shirt,
      pants: suspectNpc.pants,
      location: suspectScene.name
    };

    if (this.rankIdx >= 2) {
      this.scenes.forEach((scene) => {
        scene.npcs.forEach((npc) => {
          if (!npc.isSuspect && Math.random() < 0.2) {
            npc.height = this.suspect.height;
            npc.hair = this.suspect.hair;
            npc.lookalike = true;
          }
        });
      });
    }
  }

  private createNpc(id: string, isSuspect: boolean, type: NpcType): Npc {
    return {
      id,
      isSuspect,
      type,
      arrested: false,
      talkedTo: false,
      lookalike: false,
      height: pick(HEIGHTS),
      hair: pick(HAIR_COLORS),
      shirt: pick(Object.keys(SHIRT_COLORS)),
      pants: pick(Object.keys(PANTS_COLORS)),
      x: 0,
      y: H / 2 - 15
    };
  }

  private placeNpcs(scene: RoadScene): void {
    scene.npcs.forEach((npc, index) => {
      npc.x = Math.floor(W * (index + 1) / (scene.npcs.length + 1));
      npc.y = H / 2 - 20;
    });
  }

  private updatePlay(dt: number): void {
    if (this.freezeCooldown > 0) this.freezeCooldown = Math.max(0, this.freezeCooldown - dt);
    if (this.boostCooldown > 0) this.boostCooldown = Math.max(0, this.boostCooldown - dt);
    if (this.flash) {
      this.flash.ttl -= dt;
      if (this.flash.ttl <= 0) this.flash = null;
    }
    if (this.dialogue) {
      this.dialogue.ttl -= dt;
      if (this.dialogue.ttl <= 0) this.dialogue = null;
    }
    if (this.freezeTimer > 0) {
      this.freezeTimer = Math.max(0, this.freezeTimer - dt);
    } else {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
    }
    if (this.timeLeft < 10) {
      this.lowTimeBeep -= dt;
      if (this.lowTimeBeep <= 0) {
        zzfx(SFX.ALARM);
        this.lowTimeBeep = 0.5; // Faster alarm
      }
    } else if (this.timeLeft < 28) {
      this.lowTimeBeep -= dt;
      if (this.lowTimeBeep <= 0) {
        zzfx(SFX.BEEP);
        this.lowTimeBeep = 0.8;
      }
    }
    if (this.timeLeft <= 0) {
      this.state = "gameover";
      this.cameras.main.shake(500, 0.05);
      zzfx(SFX.HORN);
      void this.saveRun(false);
    }
  }

  private spawnFloatingText(x: number, y: number, msg: string, color: string): void {
    const ft = this.add.text(x, y, msg, {
      fontFamily: "Outfit", fontSize: "32px", fontStyle: "bold", color, stroke: "#000", strokeThickness: 4
    }).setOrigin(0.5).setDepth(20);
    this.tweens.add({
      targets: ft,
      y: y - 80,
      alpha: 0,
      duration: 1500,
      ease: "Cubic.easeOut",
      onComplete: () => ft.destroy()
    });
  }

  private spawnStamp(text: string, color: string): void {
    const stamp = this.add.text(W / 2, H / 2 - 50, text, {
      fontFamily: "Outfit", fontSize: "100px", fontStyle: "bold", color, stroke: "#000", strokeThickness: 10
    }).setOrigin(0.5).setAngle(-15).setDepth(30).setAlpha(0).setScale(3);
    
    this.tweens.add({
      targets: stamp,
      scale: 1,
      alpha: 1,
      duration: 250,
      ease: "Bounce.easeOut",
      onComplete: () => {
        this.cameras.main.shake(300, 0.03);
        this.tweens.add({ targets: stamp, alpha: 0, delay: 1000, duration: 500, onComplete: () => stamp.destroy() });
      }
    });
  }

  private handleKey(event: KeyboardEvent): void {
    const key = event.key.toLowerCase();
    if (this.state === "menu" && key === "enter") {
      void this.beginRun();
      return;
    }
    if (this.state === "radio" && (key === " " || key === "spacebar")) {
      this.state = "play";
      zzfx(SFX.MOVE);
      return;
    }
    if ((this.state === "gameover" || this.state === "win") && key === "enter") {
      this.resetGame();
      return;
    }
    if (this.state !== "play") return;

    if (key === "a" || key === "arrowleft") this.move(-1, false);
    if (key === "d" || key === "arrowright") this.move(1, false);
    if (key === "z") this.move(-1, true);
    if (key === "c") this.move(1, true);
    if (key === "e") this.talkToNearest();
    if (key === "q") this.activateFreeze();
    if (key === "r") this.activateBoost();
  }

  private handlePointer(pointer: Phaser.Input.Pointer): void {
    if (this.state !== "play") return;
    const npc = this.sceneNpcAt(pointer.x, pointer.y, 42);
    if (npc) this.arrest(npc);
  }

  private move(direction: -1 | 1, fast: boolean): void {
    const scene = this.scenes[this.currentScene];
    const target = direction < 0 ? scene.left : scene.right;
    if (target === null) {
      this.flash = { text: "DEAD END", color: 0xd64747, ttl: 1.0 };
      this.playTone(95, 0.08, "square");
      return;
    }
    this.currentScene = target;
    const drain = fast ? 5 : 14;
    this.timeLeft = Math.max(0, this.timeLeft - drain);
    this.dialogue = null;
    this.flash = {
      text: `${direction < 0 ? "<" : ">"} ${fast ? "FAST ROUTE" : "SAFE ROUTE"} -${drain}s`,
      color: fast ? 0xd64747 : 0x62d27c,
      ttl: 1.1
    };
    
    this.isTransitioning = true;
    this.cameras.main.fadeOut(150, 0, 0, 0);
    this.cameras.main.once("camerafadeoutcomplete", () => {
      this.cameras.main.fadeIn(150, 0, 0, 0);
      this.isTransitioning = false;
    });

    this.spawnFloatingText(W / 2, H / 2, `-${drain}s`, "#d64747");
    zzfx(SFX.MOVE);
    void this.logEvent("move", { direction, fast, location: this.scenes[this.currentScene].name, drain });
  }

  private talkToNearest(): void {
    const pointer = this.input.activePointer;
    const npc = this.sceneNpcAt(pointer.x, pointer.y, 130);
    if (!npc || npc.arrested) {
      this.flash = { text: "NO ONE CLOSE ENOUGH", color: 0x98a1b3, ttl: 0.9 };
      return;
    }
    this.timeLeft = Math.max(0, this.timeLeft - TALK_DRAIN);
    const newDialogue = this.makeDialogue(npc);
    this.startTypewriter(newDialogue);
    
    if (!npc.talkedTo) {
      npc.talkedTo = true;
      if (npc.type === "witness") {
        this.timeLeft += 8;
        this.spawnFloatingText(npc.x, npc.y - 120, "+8s", "#62d27c");
        zzfx(SFX.ACHIEVEMENT);
      } else if (npc.type === "misleader") {
        this.timeLeft = Math.max(0, this.timeLeft - 6);
        this.spawnFloatingText(npc.x, npc.y - 120, "-6s", "#d64747");
        this.cameras.main.shake(150, 0.01);
        zzfx(SFX.HORN);
      } else {
        this.spawnFloatingText(npc.x, npc.y - 120, "?", "#f0b34d");
        zzfx(SFX.TALK);
      }
    } else {
      zzfx(SFX.TALK);
    }
    void this.logEvent("talk", { npc_type: npc.type, truth: newDialogue.truth, location: this.scenes[this.currentScene].name });
  }

  private startTypewriter(dialogue: Dialogue): void {
    if (this.dialogueTypewriterTimer) this.dialogueTypewriterTimer.destroy();
    this.dialogue = { ...dialogue, line: "" };
    this.fullDialogueLine = dialogue.line;
    this.currentDialogueIndex = 0;

    this.dialogueTypewriterTimer = this.time.addEvent({
      delay: 30,
      callback: () => {
        if (this.currentDialogueIndex < this.fullDialogueLine.length) {
          this.dialogue!.line += this.fullDialogueLine[this.currentDialogueIndex];
          this.currentDialogueIndex++;
        } else {
          this.dialogueTypewriterTimer?.destroy();
        }
      },
      loop: true
    });
  }

  private arrest(npc: Npc): void {
    if (npc.arrested) return;
    npc.arrested = true;
    if (npc.isSuspect) {
      this.score += 100 + Math.floor(this.timeLeft) * 2;
      this.rankIdx = Math.min(this.rankIdx + 1, RANKS.length - 1);
      this.spawnStamp("CASE CLOSED", "#62d27c");
      zzfx(SFX.ACHIEVEMENT);
      void this.logEvent("arrest", { correct: true, score: this.score, rank: RANKS[this.rankIdx] });
      if (this.rankIdx === RANKS.length - 1) {
        this.state = "win";
        void this.saveRun(true);
      } else {
        this.level += 1;
        this.timeLeft = Math.min(START_TIME, this.timeLeft + 20);
        this.time.delayedCall(2500, () => {
          this.buildWorld();
          this.state = "radio";
        });
      }
    } else {
      const penalty = WRONG_ARREST_DRAIN + this.rankIdx * 5;
      this.rankIdx = Math.max(0, this.rankIdx - 1);
      this.timeLeft = Math.max(0, this.timeLeft - penalty);
      this.spawnStamp("WRONG SUSPECT", "#d64747");
      this.spawnFloatingText(npc.x, npc.y - 120, `-${penalty}s`, "#d64747");
      this.cameras.main.shake(400, 0.04);
      zzfx(SFX.HORN);
      void this.logEvent("arrest", { correct: false, penalty, location: this.scenes[this.currentScene].name });
    }
  }

  private activateFreeze(): void {
    if (this.freezeUses <= 0 || this.freezeCooldown > 0 || this.freezeTimer > 0) return;
    this.freezeUses -= 1;
    this.freezeTimer = 5;
    this.freezeCooldown = 30;
    this.flash = { text: "TIME FROZEN", color: 0x46d9ff, ttl: 1.1 };
    zzfx(SFX.FREEZE);
    void this.logEvent("ability", { ability: "freeze" });
  }

  private activateBoost(): void {
    if (this.boostUses <= 0 || this.boostCooldown > 0) return;
    this.boostUses -= 1;
    this.boostCooldown = 30;
    this.timeLeft = Math.min(START_TIME + 30, this.timeLeft + 15);
    this.flash = { text: "+15 SECONDS", color: 0x62d27c, ttl: 1.1 };
    zzfx(SFX.BOOST);
    void this.logEvent("ability", { ability: "boost" });
  }

  private sceneNpcAt(x: number, y: number, radius: number): Npc | null {
    const scene = this.scenes[this.currentScene];
    let best: Npc | null = null;
    let bestD = Number.POSITIVE_INFINITY;
    scene.npcs.forEach((npc) => {
      const d = Phaser.Math.Distance.Between(x, y, npc.x, npc.y);
      if (d < radius && d < bestD && !npc.arrested) {
        best = npc;
        bestD = d;
      }
    });
    return best;
  }

  private makeDialogue(npc: Npc): Dialogue {
    const fake = {
      hair: outside(HAIR_COLORS, this.suspect.hair),
      shirt: outside(Object.keys(SHIRT_COLORS), this.suspect.shirt),
      height: outside(HEIGHTS, this.suspect.height),
      pants: outside(Object.keys(PANTS_COLORS), this.suspect.pants),
      location: pick(ROADS)
    };
    if (npc.type === "witness") {
      return {
        speaker: "Witness",
        truth: true,
        ttl: 4.5,
        line: formatTemplate(pick(WITNESS_DIALOGUES), this.suspect)
      };
    }
    if (npc.type === "confused") {
      return {
        speaker: "Confused Bystander",
        truth: "partial",
        ttl: 4.5,
        line: formatTemplate(pick(CONFUSED_DIALOGUES), {
          hair: Math.random() < 0.55 ? this.suspect.hair : fake.hair,
          shirt: Math.random() < 0.55 ? this.suspect.shirt : fake.shirt,
          height: Math.random() < 0.55 ? this.suspect.height : fake.height,
          pants: Math.random() < 0.55 ? this.suspect.pants : fake.pants,
          location: pick(ROADS)
        })
      };
    }
    return {
      speaker: "Misleader",
      truth: false,
      ttl: 4.5,
      line: formatTemplate(pick(MISLEADER_DIALOGUES), fake)
    };
  }

  private async logEvent(event_type: "move" | "talk" | "arrest" | "ability", payload: Record<string, string | number | boolean>): Promise<void> {
    if (!this.run) return;
    try {
      await sendEvent({ run_id: this.run.run_id, event_type, payload });
    } catch {
      // Gameplay must not depend on API availability.
    }
  }

  private async saveRun(won: boolean): Promise<void> {
    if (this.caseSaved) return;
    this.caseSaved = true;
    if (!this.run) return;
    try {
      await endSession({
        run_id: this.run.run_id,
        score: this.score,
        rank_reached: RANKS[this.rankIdx],
        won
      });
    } catch {
      // Local play still completes if JSON API is not running.
    }
  }

  private draw(): void {
    this.frameTexts.forEach((text) => text.destroy());
    this.frameTexts = [];
    this.g.clear();
    this.drawCity();
    if (this.state === "menu") this.drawMenu();
    if (this.state === "radio") this.drawRadio();
    if (this.state === "play") this.drawPlay();
    if (this.state === "gameover") this.drawEnd(false);
    if (this.state === "win") this.drawEnd(true);
  }

  private drawCity(): void {
    this.g.fillStyle(0x07090e, 1).fillRect(0, 0, W, H);
    for (let i = 0; i < 36; i += 1) {
      const x = i * 34 + ((i * 23) % 17);
      const bh = 90 + ((i * 37) % 160);
      this.g.fillStyle(i % 3 === 0 ? 0x171d27 : i % 3 === 1 ? 0x121821 : 0x1a151d, 1);
      this.g.fillRect(x, 62, 32 + (i % 4) * 10, bh);
      for (let wy = 82; wy < 62 + bh - 10; wy += 28) {
        if ((wy + i) % 3 === 0) this.g.fillStyle(0x6e5421, 0.7).fillRect(x + 8, wy, 7, 11);
      }
    }
    this.g.fillStyle(0x171923, 1).fillRect(0, H / 2 - 62, W, 160);
    this.g.lineStyle(2, 0x30384a, 1).lineBetween(0, H / 2 + 20, W, H / 2 + 20);
    for (let x = 0; x < W; x += 70) this.g.fillStyle(0x313242, 1).fillRect(x, H / 2 - 4, 34, 5);
    this.g.fillStyle(0x222631, 1).fillRect(0, 64, W, 38).fillRect(0, H - 82, W, 82);
    for (let x = 75; x < W; x += 160) {
      const flicker = Math.sin(this.time.now * 0.004 + x) > -0.8;
      this.g.fillStyle(0x626875, 1).fillRect(x, H / 2 - 86, 4, 96).fillRect(x, H / 2 - 86, 24, 4);
      this.g.fillStyle(flicker ? 0xf0b34d : 0x65491c, 1).fillCircle(x + 24, H / 2 - 86, 7);
      if (flicker) this.g.fillStyle(0xf0b34d, 0.08).fillCircle(x + 24, H / 2 - 60, 64);
    }
    for (let i = 0; i < 160; i += 1) {
      const x = (i * 79 + this.time.now * 0.08) % W;
      const y = (i * 47 + this.time.now * 0.34) % H;
      this.g.lineStyle(1, 0x596f9a, 0.55).lineBetween(x, y, x + 2, y + 13);
    }
    this.g.fillStyle(0x000000, 0.28).fillRect(0, 0, W, H);
  }

  private drawMenu(): void {
    this.timerText.setText("");
    this.centerText.setText("ROOKIE COP").setColor("#f0b34d").setPosition(W / 2, 172);
    this.subText.setText("TIME IS RUNNING OUT").setColor("#d64747").setPosition(W / 2, 245);
    this.dialogueText.setText("");
    this.helpText.setText("ENTER start | A/D safe route | Z/C fast route | E talk | click arrest | Q freeze | R boost");
    this.hud.setText("");
    this.g.lineStyle(2, 0xf0b34d, 0.7).strokeRect(260, 325, 505, 145);
    this.addMenuLine("Find the suspect by questioning witnesses.", 355);
    this.addMenuLine("Wrong arrests cost rank and time.", 388);
    this.addMenuLine("Reach Chief before the clock runs out.", 421);
  }

  private addMenuLine(text: string, y: number): void {
    this.g.fillStyle(0x0c111a, 0.85).fillRect(300, y - 5, 420, 24);
    this.g.lineStyle(1, 0x30384a, 1).strokeRect(300, y - 5, 420, 24);
    this.frameText(W / 2, y + 7, text, 15, "#cbd5e1");
  }

  private drawRadio(): void {
    this.timerText.setText("");
    this.centerText.setText("DISPATCH RADIO").setColor("#d64747").setPosition(W / 2, 158);
    this.subText.setText(`CASE ${this.level}: SUSPECT DESCRIPTION`).setColor("#f0b34d").setPosition(W / 2, 225);
    this.hud.setText("");
    this.dialogueText.setText("");
    this.g.fillStyle(0x090b12, 0.92).fillRoundedRect(265, 260, 495, 300, 6);
    this.g.lineStyle(2, 0xd64747, 1).strokeRoundedRect(265, 260, 495, 300, 6);
    const all = [
      `HEIGHT: ${this.suspect.height.toUpperCase()}`,
      `HAIR: ${this.suspect.hair.toUpperCase()}`,
      `SHIRT: ${this.suspect.shirt.toUpperCase()}`,
      `PANTS: ${this.suspect.pants.toUpperCase()}`
    ];
    const shown = sample(all, Math.max(1, all.length - Math.min(3, this.rankIdx)));
    shown.forEach((line, i) => this.drawPanelText(line, 337 + i * 42, "#ffffff", 22));
    if (shown.length < all.length) this.drawPanelText(`${all.length - shown.length} TRAIT(S) REDACTED`, 520, "#d64747", 14);
    this.helpText.setText("SPACE begin pursuit");
  }

  private drawPanelText(text: string, y: number, color: string, size: number): void {
    this.frameText(W / 2, y, text, size, color);
  }

  private drawPlay(): void {
    const scene = this.scenes[this.currentScene];
    this.centerText.setText("").setPosition(W / 2, 180);
    this.subText.setText("");
    
    if (this.timeLeft < 15) {
      const pulse = Math.sin(this.time.now * 0.01) * 0.2 + 0.2;
      this.g.fillStyle(0xd64747, pulse).fillRect(0, 0, W, H);
      this.g.fillStyle(0x345bc7, 0.4 - pulse).fillRect(0, 0, W, H);
    }
    
    this.drawNpcs(scene);
    this.drawPlayer();
    this.drawHud(scene);
    this.drawChoices(scene);
    this.drawDialogue();
    this.drawFlash();
  }

  private drawNpcs(scene: RoadScene): void {
    const pointer = this.input.activePointer;
    scene.npcs.forEach((npc) => {
      const hovered = Phaser.Math.Distance.Between(pointer.x, pointer.y, npc.x, npc.y) < 60 && !npc.arrested;
      const isInterrogating = hovered && this.dialogue !== null;
      
      const scale = isInterrogating ? 1.5 : (hovered ? 1.1 : 1);
      const cy = npc.y - (scale > 1 ? 20 : 0);
      
      if (isInterrogating) {
        // Spotlight effect
        this.g.fillStyle(0x000000, 0.7).fillRect(0, 0, W, H);
        this.g.fillStyle(0xffffff, 0.15).fillCircle(npc.x, cy - 20, 120);
      } else if (hovered) {
        this.g.lineStyle(3, 0xf0b34d, 0.8).strokeCircle(npc.x, cy - 20, 50 * scale);
      }
      
      const height = (npc.height === "short" ? 42 : npc.height === "average" ? 50 : 60) * scale;
      const width = (npc.height === "tall" ? 16 : 22) * scale;
      
      // Shadow
      this.g.fillStyle(0x000000, 0.35).fillEllipse(npc.x, npc.y + height / 2, 45 * scale, 12 * scale);
      // Pants
      this.g.fillStyle(PANTS_COLORS[npc.pants], 1).fillRoundedRect(npc.x - width / 2, cy, width, height / 2, 4 * scale);
      // Shirt
      this.g.fillStyle(SHIRT_COLORS[npc.shirt], 1).fillRoundedRect(npc.x - width / 2, cy - height / 2, width, height / 2 + 3, 4 * scale);
      // Head
      this.g.fillStyle(0xd4a06d, 1).fillCircle(npc.x, cy - height / 2 - 12 * scale, 12 * scale);
      
      // Face Details
      this.g.fillStyle(0x000000, 0.8);
      // Eyes
      this.g.fillCircle(npc.x - 4 * scale, cy - height / 2 - 14 * scale, 2 * scale);
      this.g.fillCircle(npc.x + 4 * scale, cy - height / 2 - 14 * scale, 2 * scale);
      
      if (npc.type === "misleader") {
        // Shady sunglasses
        this.g.fillRect(npc.x - 7 * scale, cy - height / 2 - 16 * scale, 14 * scale, 4 * scale);
        // Smirk
        this.g.lineStyle(2, 0x000, 0.8).beginPath().moveTo(npc.x, cy - height / 2 - 6 * scale).lineTo(npc.x + 5 * scale, cy - height / 2 - 8 * scale).strokePath();
      } else if (npc.type === "witness") {
        // Glasses
        this.g.lineStyle(1, 0x000, 1).strokeCircle(npc.x - 4 * scale, cy - height / 2 - 14 * scale, 3 * scale);
        this.g.strokeCircle(npc.x + 4 * scale, cy - height / 2 - 14 * scale, 3 * scale);
        this.g.lineBetween(npc.x - 1 * scale, cy - height / 2 - 14 * scale, npc.x + 1 * scale, cy - height / 2 - 14 * scale);
      }
      
      // Hair / Hat
      const hairColor = npc.hair === "white" ? 0xffffff : npc.hair === "black" ? 0x050505 : HAIR_PIXEL[npc.hair];
      if (npc.type === "confused") {
        // Keep cap for style, but always show visible hair fringe so clues remain accurate.
        this.g.fillStyle(hairColor, 1).fillEllipse(npc.x, cy - height / 2 - 19 * scale, 16 * scale, 9 * scale);
        this.g.lineStyle(1.5 * scale, npc.hair === "white" ? 0x222222 : 0xe5e7eb, 0.95)
          .strokeEllipse(npc.x, cy - height / 2 - 19 * scale, 16 * scale, 9 * scale);
        this.g.fillStyle(0x2c2f38, 1).fillEllipse(npc.x, cy - height / 2 - 24 * scale, 18 * scale, 8 * scale);
        this.g.fillRect(npc.x - 10 * scale, cy - height / 2 - 30 * scale, 20 * scale, 8 * scale);
      } else {
        this.g.fillStyle(hairColor, 1).fillCircle(npc.x, cy - height / 2 - 20 * scale, 10 * scale);
        this.g.lineStyle(1.5 * scale, npc.hair === "white" ? 0x222222 : 0x0f172a, 0.9)
          .strokeCircle(npc.x, cy - height / 2 - 20 * scale, 10 * scale);
      }

      if (npc.arrested) {
        this.g.lineStyle(6, 0xd64747, 0.9).lineBetween(npc.x - 30 * scale, cy - 60 * scale, npc.x + 30 * scale, cy + 40 * scale);
        this.g.lineStyle(6, 0xd64747, 0.9).lineBetween(npc.x + 30 * scale, cy - 60 * scale, npc.x - 30 * scale, cy + 40 * scale);
      }
    });
  }

  private drawPlayer(): void {
    const x = W / 2;
    const y = H - 142;
    this.g.fillStyle(0x000000, 0.45).fillEllipse(x, y + 30, 58, 14);
    this.g.fillStyle(0x183d82, 1).fillRoundedRect(x - 18, y - 8, 36, 42, 5);
    this.g.fillStyle(0x071333, 1).fillRoundedRect(x - 18, y + 28, 15, 28, 3);
    this.g.fillStyle(0x071333, 1).fillRoundedRect(x + 3, y + 28, 15, 28, 3);
    this.g.fillStyle(0xd4a06d, 1).fillCircle(x, y - 24, 14);
    this.g.fillStyle(0x0b225a, 1).fillRoundedRect(x - 18, y - 43, 36, 9, 2).fillRect(x - 22, y - 36, 44, 5);
    this.g.fillStyle(0xf0b34d, 1).fillTriangle(x, y - 4, x - 6, y + 7, x + 6, y + 7);
  }

  private drawHud(scene: RoadScene): void {
    const mins = Math.floor(this.timeLeft / 60);
    const secs = Math.floor(this.timeLeft % 60).toString().padStart(2, "0");
    const freeze = this.freezeTimer > 0 ? `ACTIVE ${this.freezeTimer.toFixed(1)}s` : this.freezeCooldown > 0 ? `${Math.ceil(this.freezeCooldown)}s` : "READY";
    const boost = this.boostCooldown > 0 ? `${Math.ceil(this.boostCooldown)}s` : "READY";
    this.g.fillStyle(0x07090e, 0.98).fillRect(0, 0, W, 78);
    this.g.lineStyle(2, 0x1e293b, 1).lineBetween(0, 78, W, 78);
    
    // Timer Bar
    this.g.fillStyle(0x1a0a0a, 1).fillRoundedRect(16, 15, 260, 22, 4);
    this.g.fillStyle(this.timeLeft < 15 ? 0xd64747 : 0xf0b34d, 1).fillRoundedRect(16, 15, 260 * Math.max(0, this.timeLeft / START_TIME), 22, 4);
    const timerColor = this.timeLeft < 15 ? "#ff5c5c" : this.timeLeft < 40 ? "#ffd24a" : "#7cff8a";
    const timerScale = this.timeLeft < 15 ? 1.08 + Math.sin(this.time.now * 0.018) * 0.08 : 1;
    this.timerText
      .setText(`${mins}:${secs}`)
      .setColor(timerColor)
      .setScale(timerScale);
    this.hud.setPosition(210, 10);
    
    this.hud.setText(
      `RANK ${RANKS[this.rankIdx].toUpperCase()}   SCORE ${this.score}   LEVEL ${this.level}\n` +
      `FREEZE ${this.freezeUses} ${freeze}   BOOST ${this.boostUses} ${boost}   ${scene.name.toUpperCase()}`
    );
    this.drawControlHints();
    this.helpText.setText("");
    
    // Suspect Profile Card
    this.g.fillStyle(0x0b0f18, 0.95).fillRoundedRect(W - 220, 90, 204, 136, 8);
    this.g.lineStyle(2, 0xf0b34d, 0.8).strokeRoundedRect(W - 220, 90, 204, 136, 8);
    // Pin graphic
    this.g.fillStyle(0x8b0000, 1).fillCircle(W - 118, 96, 4);
    
    this.frameText(W - 118, 115, "SUSPECT PROFILE", 16, "#f0b34d");
    this.frameText(W - 118, 143, `${this.suspect.height} height`, 14, "#ffffff");
    this.frameText(W - 118, 167, `${this.suspect.hair} hair`, 14, "#ffffff");
    this.frameText(W - 118, 191, `${this.suspect.shirt} shirt`, 14, "#ffffff");
    this.frameText(W - 118, 215, `${this.suspect.pants} pants`, 14, "#ffffff");
  }

  private drawControlHints(): void {
    const panelX = 16;
    const panelY = 84;
    const panelW = 760;
    const panelH = 66;
    this.g.fillStyle(0x000000, 0.72).fillRoundedRect(panelX, panelY, panelW, panelH, 8);
    this.g.lineStyle(2, 0xf0b34d, 0.75).strokeRoundedRect(panelX, panelY, panelW, panelH, 8);

    const hints = [
      { x: 88, y: 103, w: 130, key: "A / D", action: "SAFE", accent: 0x62d27c },
      { x: 228, y: 103, w: 130, key: "Z / C", action: "FAST", accent: 0xd64747 },
      { x: 368, y: 103, w: 130, key: "E", action: "TALK", accent: 0x46d9ff },
      { x: 538, y: 103, w: 190, key: "CLICK", action: "ARREST", accent: 0xf0b34d },
      { x: 132, y: 131, w: 220, key: "Q", action: "FREEZE TIME", accent: 0x46d9ff },
      { x: 378, y: 131, w: 220, key: "R", action: "BOOST +15s", accent: 0x62d27c },
      { x: 622, y: 131, w: 144, key: "ESC", action: "BACK", accent: 0x9ca3af }
    ];

    hints.forEach((hint) => {
      const left = hint.x - hint.w / 2;
      this.g.fillStyle(0x0b0f18, 0.95).fillRoundedRect(left, hint.y - 12, hint.w, 24, 5);
      this.g.lineStyle(1.5, hint.accent, 0.95).strokeRoundedRect(left, hint.y - 12, hint.w, 24, 5);
      this.frameText(hint.x, hint.y + 1, `${hint.key}  ${hint.action}`, 13, "#f8fafc");
    });
  }

  private drawChoices(scene: RoadScene): void {
    this.g.fillStyle(scene.left === null ? 0x1e293b : 0xf0b34d, 1).fillTriangle(82, H - 76, 122, H - 104, 122, H - 48);
    this.g.fillStyle(scene.right === null ? 0x1e293b : 0xf0b34d, 1).fillTriangle(W - 82, H - 76, W - 122, H - 104, W - 122, H - 48);
    const left = scene.left === null ? "DEAD END" : this.scenes[scene.left].name;
    const right = scene.right === null ? "DEAD END" : this.scenes[scene.right].name;
    this.frameText(116, H - 34, left.toUpperCase().slice(0, 16), 14, "#cbd5e1");
    this.frameText(W - 116, H - 34, right.toUpperCase().slice(0, 16), 14, "#cbd5e1");
  }

  private drawDialogue(): void {
    if (!this.dialogue) {
      this.dialogueText.setText("");
      return;
    }
    const color = this.dialogue.truth === true ? 0x62d27c : this.dialogue.truth === "partial" ? 0xf0b34d : 0xd64747;
    // Paper note background
    this.g.fillStyle(0xf5f5dc, 0.98).fillRoundedRect(185, H - 220, 654, 140, 4);
    this.g.lineStyle(2, 0xd2b48c, 1).strokeRoundedRect(185, H - 220, 654, 140, 4);
    // Pin
    this.g.fillStyle(color, 1).fillCircle(195, H - 210, 5);
    
    // Scribbled text (Caveat font)
    this.dialogueText.setText(`${this.dialogue.speaker}:\n"${this.dialogue.line}"`).setColor("#222").setPosition(W / 2, H - 150);
  }

  private drawFlash(): void {
    if (!this.flash) return;
    this.g.fillStyle(0x000000, 0.38).fillRoundedRect(280, 275, 465, 74, 5);
    this.frameText(W / 2, 312, this.flash.text, 30, `#${this.flash.color.toString(16).padStart(6, "0")}`);
  }

  private drawEnd(won: boolean): void {
    this.timerText.setText("");
    this.centerText.setText(won ? "CHIEF OF POLICE" : "TIME'S UP").setColor(won ? "#f0b34d" : "#d64747").setPosition(W / 2, 210);
    this.subText.setText(`FINAL SCORE ${this.score} | RANK ${RANKS[this.rankIdx].toUpperCase()}`).setColor("#ffffff").setPosition(W / 2, 300);
    this.dialogueText.setText("");
    this.helpText.setText("ENTER play again");
    this.hud.setText("");
    if (won) zzfx(SFX.WIN);
  }

  private playTone(freq: number, duration: number, type: OscillatorType = "square"): void {
    // Deprecated in favor of zzfx
  }

  private frameText(x: number, y: number, text: string, size: number, color: string): Phaser.GameObjects.Text {
    const label = this.add.text(x, y, text, {
      fontFamily: "Outfit",
      fontSize: `${size}px`,
      color,
      align: "center",
      stroke: "#000",
      strokeThickness: size > 20 ? 4 : 2
    }).setOrigin(0.5).setDepth(15);
    this.frameTexts.push(label);
    return label;
  }
}

export function mountRookieCopGame(parent: HTMLElement): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    width: W,
    height: H,
    parent,
    backgroundColor: "#07090e",
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH
    },
    physics: {
      default: "arcade"
    },
    scene: RookieCopScene
  });
}
