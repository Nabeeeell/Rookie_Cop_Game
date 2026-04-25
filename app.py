import pygame
import numpy as np
import random
import math
import sys
import os

pygame.init()
os.environ.setdefault('SDL_AUDIODRIVER', 'pulse')

try:
    pygame.mixer.init(frequency=22050, size=-16, channels=1, buffer=512)
    AUDIO_OK = True
except:
    AUDIO_OK = False

# ── Constants ──────────────────────────────────────────────────────────────────
W, H = 1024, 768
FPS  = 60

TURN_TIME_DRAIN    = 10.0
NPC_TALK_DRAIN     = 5.0
WRONG_ARREST_DRAIN = 15.0
START_TIME         = 180.0

C_BG        = (8,   8,  12)
C_STREET    = (18,  18, 24)
C_SIDEWALK  = (28,  28, 36)
C_DARK      = (4,    4,  8)
C_AMBER     = (255, 180, 40)
C_AMBER_DIM = (120,  80, 15)
C_RED       = (200,  30, 30)
C_RED_DIM   = (80,   10, 10)
C_CYAN      = (40,  200, 200)
C_WHITE     = (220, 220, 220)
C_GRAY      = (90,   90, 100)
C_PANEL     = (12,  12,  18)
C_NPC_GOOD  = (80,  160, 80)
C_NPC_BAD   = (160,  60, 60)
C_GREEN     = (40,  200, 120)

RANKS = ["Rookie", "Officer", "Detective", "Sergeant", "Lieutenant", "Chief"]

HEIGHTS      = ["short", "average", "tall"]
HAIR_COLORS  = ["black", "brown", "blonde", "red", "gray", "white"]
SHIRT_COLORS = {
    "red":    (180, 40,  40),
    "blue":   (40,  80,  180),
    "green":  (40,  140, 60),
    "yellow": (200, 180, 40),
    "white":  (200, 200, 200),
    "black":  (30,  30,  30),
    "purple": (120, 40,  160),
    "orange": (200, 100, 30),
}
PANTS_COLORS = {
    "black":  (25,  25,  25),
    "navy":   (20,  30,  80),
    "gray":   (90,  90,  90),
    "brown":  (90,  60,  30),
    "khaki":  (150, 130, 80),
    "green":  (40,  80,  40),
}
HAIR_PIXEL_COLORS = {
    "black":  (20,  20,  20),
    "brown":  (80,  45,  15),
    "blonde": (200, 170, 80),
    "red":    (160, 50,  20),
    "gray":   (140, 140, 140),
    "white":  (220, 220, 220),
}

ROAD_NAMES = [
    "Main Street", "Dark Alley", "Market Square", "Harbour Road",
    "Church Lane", "Industrial Block", "East Quarter",
    "West End", "The Docks", "Backstreet",
]

# ── Dialogue pools ─────────────────────────────────────────────────────────────
WITNESS_DIALOGUES = [
    "I clearly saw someone with {hair} hair.",
    "The suspect wore a {shirt} shirt.",
    "Pretty sure they were {height}.",
    "I saw them heading toward {location}.",
    "They looked nervous near {location}.",
    "Definitely had {pants} pants on.",
    "Officer, the one you want has {hair} hair and a {shirt} shirt.",
]

CONFUSED_DIALOGUES = [
    "I think they had {hair} hair... maybe.",
    "Could've been a {shirt} shirt. Hard to tell.",
    "I saw someone near {location}, maybe your suspect.",
    "They looked {height}, or maybe average height.",
    "Someone ran past — think they wore {pants} pants?",
    "It all happened so fast. Could be {hair} hair.",
]

MISLEADER_DIALOGUES = [
    "You're wasting time. Look near {location}.",
    "The suspect definitely had {hair} hair.",
    "I saw a {height} person in a {shirt} shirt — definitely them.",
    "You're looking in the wrong district, cop.",
    "Try {location}, I saw someone suspicious there.",
    "Nah, the person had {pants} pants, I'm sure of it.",
]

# ── Audio ──────────────────────────────────────────────────────────────────────
def generate_eerie_tone(freq=55, duration=4.0, sr=22050, volume=0.18):
    t     = np.linspace(0, duration, int(sr * duration), False)
    wave  = np.sin(2 * np.pi * freq       * t) * 0.5
    wave += np.sin(2 * np.pi * freq * 1.5 * t) * 0.25
    wave += np.sin(2 * np.pi * freq * 2.0 * t) * 0.12
    wave *= 1 + 0.3 * np.sin(2 * np.pi * 0.15 * t)
    wave += np.random.normal(0, 0.018, wave.shape)
    fade  = int(sr * 0.6)
    wave[:fade]  *= np.linspace(0, 1, fade)
    wave[-fade:] *= np.linspace(1, 0, fade)
    wave  = np.clip(wave * volume, -1, 1)
    return pygame.sndarray.make_sound((wave * 32767).astype(np.int16))

def generate_radio_static(duration=0.4, sr=22050):
    t       = np.linspace(0, duration, int(sr * duration), False)
    noise   = np.random.normal(0, 0.6, t.shape)
    carrier = np.sin(2 * np.pi * 800 * t)
    wave    = noise * carrier * 0.4
    fade    = int(sr * 0.05)
    wave[:fade]  *= np.linspace(0, 1, fade)
    wave[-fade:] *= np.linspace(1, 0, fade)
    return pygame.sndarray.make_sound((np.clip(wave, -1, 1) * 32767).astype(np.int16))

def generate_tick(sr=22050):
    t    = np.linspace(0, 0.08, int(sr * 0.08), False)
    wave = np.sin(2 * np.pi * 1200 * t) * np.exp(-t * 60) * 0.5
    return pygame.sndarray.make_sound((np.clip(wave, -1, 1) * 32767).astype(np.int16))

if AUDIO_OK:
    try:
        eerie_sound  = generate_eerie_tone(freq=55, duration=4.0)
        eerie_sound2 = generate_eerie_tone(freq=73, duration=3.5, volume=0.10)
        radio_static = generate_radio_static()
        tick_sound   = generate_tick()
        eerie_sound.play(loops=-1, fade_ms=3000)
        eerie_sound2.play(loops=-1, fade_ms=5000)
    except:
        AUDIO_OK = False

# ── Fonts ──────────────────────────────────────────────────────────────────────
try:
    F_TITLE = pygame.font.SysFont("couriernew", 48, bold=True)
    F_LARGE = pygame.font.SysFont("couriernew", 28, bold=True)
    F_MED   = pygame.font.SysFont("couriernew", 20)
    F_SMALL = pygame.font.SysFont("couriernew", 15)
    F_TINY  = pygame.font.SysFont("couriernew", 12)
except:
    F_TITLE = pygame.font.SysFont("monospace",  48, bold=True)
    F_LARGE = pygame.font.SysFont("monospace",  28, bold=True)
    F_MED   = pygame.font.SysFont("monospace",  20)
    F_SMALL = pygame.font.SysFont("monospace",  15)
    F_TINY  = pygame.font.SysFont("monospace",  12)

# ── Helpers ────────────────────────────────────────────────────────────────────
def txt(surf, text, font, color, cx, cy, alpha=255):
    s = font.render(text, True, color)
    s.set_alpha(alpha)
    surf.blit(s, s.get_rect(center=(cx, cy)))

def txt_left(surf, text, font, color, x, y, alpha=255):
    s = font.render(text, True, color)
    s.set_alpha(alpha)
    surf.blit(s, (x, y))

def draw_glitch_text(surf, text, font, color, cx, cy, glitch=False):
    if glitch and random.random() < 0.15:
        offset = random.randint(-4, 4)
        r_col  = (min(255, color[0]+80), color[1]//2, color[2]//2)
        s = font.render(text, True, r_col)
        surf.blit(s, s.get_rect(center=(cx + offset, cy)))
    else:
        txt(surf, text, font, color, cx, cy)

def lerp_color(a, b, t):
    return tuple(int(a[i] + (b[i]-a[i])*t) for i in range(3))

# ── Particle ───────────────────────────────────────────────────────────────────
class Particle:
    def __init__(self, x, y, color):
        self.x, self.y  = x, y
        self.vx = random.uniform(-1.5, 1.5)
        self.vy = random.uniform(-2.5, -0.5)
        self.life     = random.randint(30, 80)
        self.max_life = self.life
        self.color    = color
        self.size     = random.randint(2, 5)

    def update(self):
        self.x  += self.vx
        self.y  += self.vy
        self.vy += 0.05
        self.life -= 1

    def draw(self, surf):
        alpha = int(255 * self.life / self.max_life)
        r = pygame.Surface((self.size*2, self.size*2), pygame.SRCALPHA)
        pygame.draw.circle(r, (*self.color, alpha), (self.size, self.size), self.size)
        surf.blit(r, (int(self.x)-self.size, int(self.y)-self.size))

# ── NPC ────────────────────────────────────────────────────────────────────────
class NPC:
    def __init__(self, is_suspect=False, npc_type="confused"):
        self.is_suspect  = is_suspect
        self.npc_type    = npc_type   # witness / confused / misleader / neutral
        self.arrested    = False
        self.talked_to   = False
        self.lookalike   = False

        self.height      = random.choice(HEIGHTS)
        self.hair_color  = random.choice(HAIR_COLORS)
        self.shirt_name  = random.choice(list(SHIRT_COLORS.keys()))
        self.pants_name  = random.choice(list(PANTS_COLORS.keys()))
        self.shirt_color = SHIRT_COLORS[self.shirt_name]
        self.pants_color = PANTS_COLORS[self.pants_name]
        self.hair_pixel  = HAIR_PIXEL_COLORS[self.hair_color]

        self.body_h = {"short": 20, "average": 26, "tall": 34}[self.height]
        self.body_w = {"short": 16, "average": 14, "tall": 11}[self.height]
        self.head_r = {"short": 7,  "average": 8,  "tall": 9 }[self.height]

        self.anim_tick = random.randint(0, 30)

        if npc_type == "witness":
            self.marker_color = C_NPC_GOOD
        elif npc_type == "misleader":
            self.marker_color = C_NPC_BAD
        else:
            self.marker_color = None

    def get_description_traits(self):
        return {
            "height":     self.height,
            "hair_color": self.hair_color,
            "shirt":      self.shirt_name,
            "pants":      self.pants_name,
        }

    def get_dialogue(self, suspect_traits, road_names):
        fake_hair     = random.choice([h for h in HAIR_COLORS if h != suspect_traits["hair_color"]])
        fake_shirt    = random.choice([s for s in SHIRT_COLORS if s != suspect_traits["shirt"]])
        fake_height   = random.choice([h for h in HEIGHTS if h != suspect_traits["height"]])
        fake_pants    = random.choice([p for p in PANTS_COLORS if p != suspect_traits["pants"]])
        fake_location = random.choice(road_names)
        real_location = suspect_traits.get("location", fake_location)

        if self.npc_type == "witness":
            template = random.choice(WITNESS_DIALOGUES)
            line = template.format(
                hair=suspect_traits["hair_color"],
                shirt=suspect_traits["shirt"],
                height=suspect_traits["height"],
                pants=suspect_traits["pants"],
                location=real_location,
            )
            return {"speaker": "Witness", "truth": True, "line": line}

        elif self.npc_type == "confused":
            template = random.choice(CONFUSED_DIALOGUES)
            line = template.format(
                hair=random.choice([suspect_traits["hair_color"], fake_hair]),
                shirt=random.choice([suspect_traits["shirt"],      fake_shirt]),
                height=random.choice([suspect_traits["height"],    fake_height]),
                pants=random.choice([suspect_traits["pants"],      fake_pants]),
                location=random.choice(road_names),
            )
            return {"speaker": "Confused Bystander", "truth": "partial", "line": line}

        else:  # misleader or neutral
            template = random.choice(MISLEADER_DIALOGUES)
            line = template.format(
                hair=fake_hair,
                shirt=fake_shirt,
                height=fake_height,
                pants=fake_pants,
                location=fake_location,
            )
            return {"speaker": "Misleader", "truth": False, "line": line}

    def get_label(self):
        h_map = {"short": "S", "average": "M", "tall": "T"}
        tag = ""
        if self.npc_type == "witness":   tag = " [W]"
        elif self.npc_type == "misleader": tag = " [!]"
        elif self.lookalike:               tag = " [~]"
        return f"{h_map[self.height]} | {self.hair_color[:3].upper()} | {self.shirt_name[:3].upper()}{tag}"

    def draw(self, surf, x, y):
        self.anim_tick += 1
        bob = math.sin(self.anim_tick * 0.12) * 1.5

        sh = pygame.Surface((28, 10), pygame.SRCALPHA)
        pygame.draw.ellipse(sh, (0, 0, 0, 60), (0, 0, 28, 10))
        surf.blit(sh, (x - 14, y + self.body_h // 2 + 2))

        pygame.draw.rect(surf, self.pants_color,
                         (x - self.body_w // 2,
                          y - self.body_h // 2 + self.body_h // 2 + int(bob),
                          self.body_w, self.body_h // 2), border_radius=3)

        pygame.draw.rect(surf, self.shirt_color,
                         (x - self.body_w // 2,
                          y - self.body_h // 2 + int(bob),
                          self.body_w, self.body_h // 2 + 2), border_radius=4)

        head_y = y - self.body_h // 2 - self.head_r + int(bob)
        pygame.draw.circle(surf, (200, 160, 120), (x, head_y), self.head_r)
        pygame.draw.arc(surf, self.hair_pixel,
                        (x - self.head_r, head_y - self.head_r,
                         self.head_r * 2, self.head_r * 2),
                        0, math.pi, 4)

        # Lookalike cyan dot
        if self.lookalike:
            pygame.draw.circle(surf, C_CYAN, (x + self.head_r + 4, head_y - 4), 5)

        if self.marker_color and not self.talked_to:
            pulse = abs(math.sin(self.anim_tick * 0.08)) * 0.7 + 0.3
            icon  = pygame.Surface((14, 14), pygame.SRCALPHA)
            pygame.draw.circle(icon, (*self.marker_color, int(200 * pulse)), (7, 7), 7)
            surf.blit(icon, (x - 7, y - self.body_h // 2 - self.head_r * 2 - 14 + int(bob)))
            label = "W" if self.marker_color == C_NPC_GOOD else "!"
            ls = F_TINY.render(label, True, C_WHITE)
            ls.set_alpha(int(200 * pulse))
            surf.blit(ls, (x - 4, y - self.body_h // 2 - self.head_r * 2 - 12 + int(bob)))

        if self.arrested:
            pygame.draw.line(surf, C_RED, (x-15, y-30), (x+15, y+10), 3)
            pygame.draw.line(surf, C_RED, (x+15, y-30), (x-15, y+10), 3)

# ── Road Scene ─────────────────────────────────────────────────────────────────
class RoadScene:
    def __init__(self, name, npcs):
        self.name  = name
        self.npcs  = npcs
        self.left  = None
        self.right = None

# ── Streetlight ────────────────────────────────────────────────────────────────
class Streetlight:
    def __init__(self, x, y):
        self.x, self.y = x, y
        self.flicker   = random.random() < 0.3
        self.flicker_t = 0
        self.on        = True

    def update(self):
        if self.flicker:
            self.flicker_t += 1
            if self.flicker_t > random.randint(40, 120):
                self.on = not self.on
                self.flicker_t = 0

    def draw(self, surf):
        pygame.draw.rect(surf, C_GRAY, (self.x-2, self.y-80, 4, 80))
        pygame.draw.rect(surf, C_GRAY, (self.x-2, self.y-80, 20, 4))
        col = C_AMBER if self.on else C_AMBER_DIM
        pygame.draw.circle(surf, col, (self.x+18, self.y-80), 6)
        if self.on:
            glow = pygame.Surface((120, 120), pygame.SRCALPHA)
            for r in range(50, 0, -10):
                a = int(12 * (1-r/50))
                pygame.draw.circle(glow, (255, 200, 80, a), (60, 60), r)
            surf.blit(glow, (self.x+18-60, self.y-80-60))

# ── Building ───────────────────────────────────────────────────────────────────
class Building:
    def __init__(self, x, y, w, h):
        self.rect_obj = pygame.Rect(x, y, w, abs(h))
        if h < 0:
            self.rect_obj = pygame.Rect(x, y+h, w, abs(h))
        self.windows = []
        rx, ry, rw, rh = self.rect_obj
        for wy in range(ry+10, ry+rh-10, 20):
            for wx in range(rx+8, rx+rw-8, 16):
                self.windows.append((wx, wy, random.random() < 0.4))
        self.color = random.choice([(22,22,30),(18,20,28),(25,18,22),(20,24,26)])

    def draw(self, surf):
        pygame.draw.rect(surf, self.color, self.rect_obj)
        pygame.draw.rect(surf, (40,40,55), self.rect_obj, 1)
        for wx, wy, lit in self.windows:
            wc = random.choice([C_AMBER_DIM,(30,30,60),(40,20,20)]) if lit else (8,8,12)
            pygame.draw.rect(surf, wc, (wx,wy,8,10))

# ── Rain ───────────────────────────────────────────────────────────────────────
class Rain:
    def __init__(self):
        self.drops = [(random.randint(0,W), random.randint(0,H),
                       random.uniform(6,14), random.uniform(1,3)) for _ in range(180)]

    def update(self):
        self.drops = [((x+spd*0.3),(y+spd)%H,spd,a) for x,y,spd,a in self.drops]

    def draw(self, surf):
        for x,y,spd,a in self.drops:
            pygame.draw.line(surf,(80,100,140),(int(x),int(y)),(int(x+1),int(y+spd)),1)

# ── Vignette ───────────────────────────────────────────────────────────────────
vignette_surf = pygame.Surface((W,H), pygame.SRCALPHA)
for _vy in range(H):
    for _vx in range(W):
        dx = abs(_vx-W//2)/(W//2)
        dy = abs(_vy-H//2)/(H//2)
        d  = min(1.0, math.hypot(dx,dy)*1.2)
        if d > 0.5:
            a = int(200*((d-0.5)/0.5)**2)
            vignette_surf.set_at((_vx,_vy),(0,0,0,a))

# ── Result Flash ───────────────────────────────────────────────────────────────
class ResultFlash:
    def __init__(self, text, color, duration=90):
        self.text     = text
        self.color    = color
        self.duration = duration
        self.timer    = 0

    def update(self): self.timer += 1
    def done(self):   return self.timer >= self.duration

    def draw(self, surf):
        alpha  = int(255*(1-self.timer/self.duration))
        offset = -self.timer*0.8
        s = F_TITLE.render(self.text, True, self.color)
        s.set_alpha(alpha)
        surf.blit(s, s.get_rect(center=(W//2, H//2+offset)))

# ── Dialogue Box ───────────────────────────────────────────────────────────────
class DialogueBox:
    def __init__(self, clue_dict):
        self.speaker  = clue_dict["speaker"]
        self.line     = clue_dict["line"]
        self.truth    = clue_dict["truth"]
        self.timer    = 0
        self.duration = 240
        self.displayed = 0

    def update(self):
        self.timer += 1
        if self.displayed < len(self.line):
            self.displayed += 1

    def done(self): return self.timer >= self.duration

    def draw(self, surf):
        alpha = 255
        if self.timer > self.duration - 40:
            alpha = int(255*(self.duration-self.timer)/40)

        bw, bh = 620, 130
        bx, by = W//2-bw//2, H-bh-20
        box = pygame.Surface((bw,bh), pygame.SRCALPHA)
        box.fill((8,8,14,220))
        surf.blit(box,(bx,by))

        if self.truth == True:
            border_col = C_NPC_GOOD
            tag = "✓ RELIABLE"
        elif self.truth == "partial":
            border_col = C_AMBER
            tag = "~ UNCERTAIN"
        else:
            border_col = C_NPC_BAD
            tag = "✗ SUSPICIOUS"

        pygame.draw.rect(surf, border_col, (bx,by,bw,bh), 2, border_radius=4)

        sp = F_SMALL.render(f"{self.speaker}  [{tag}]", True, C_AMBER)
        sp.set_alpha(alpha)
        surf.blit(sp,(bx+14,by+10))

        words = self.line[:self.displayed].split(" ")
        lines = []
        cur   = ""
        for w in words:
            test = cur+w+" "
            if F_SMALL.size(test)[0] > bw-28:
                lines.append(cur); cur = w+" "
            else:
                cur = test
        lines.append(cur)

        for i,ln in enumerate(lines[:3]):
            ls = F_SMALL.render(ln, True, C_WHITE)
            ls.set_alpha(alpha)
            surf.blit(ls,(bx+14, by+36+i*22))

# ── Radio Panel ────────────────────────────────────────────────────────────────
class RadioPanel:
    def __init__(self, traits):
        self.traits = traits
        self.alpha  = 0
        self.static_played = False

    def update(self):
        if not self.static_played and AUDIO_OK:
            try: radio_static.play()
            except: pass
            self.static_played = True
        if self.alpha < 240:
            self.alpha += 12

    def draw(self, surf, game):
        overlay = pygame.Surface((W,H), pygame.SRCALPHA)
        overlay.fill((0,0,0,int(self.alpha*0.6)))
        surf.blit(overlay,(0,0))

        pw, ph = 520, 420
        px, py = W//2-pw//2, H//2-ph//2
        panel  = pygame.Surface((pw,ph), pygame.SRCALPHA)
        panel.fill((8,8,14,230))
        surf.blit(panel,(px,py))

        pulse = abs(math.sin(pygame.time.get_ticks()*0.003))*0.5+0.5
        pygame.draw.rect(surf,(int(180*pulse),20,20),(px,py,pw,ph),2)
        pygame.draw.rect(surf,(20,8,8),(px,py,pw,44))
        txt(surf,"◼  DISPATCH RADIO  ◼",F_LARGE,C_RED,W//2,py+22)
        txt(surf,"SUSPECT DESCRIPTION:",F_MED,C_AMBER,W//2,py+72)

        all_lines = [
            f"HEIGHT  :  {self.traits['height'].upper()}",
            f"HAIR    :  {self.traits['hair_color'].upper()}",
            f"SHIRT   :  {self.traits['shirt'].upper()}",
            f"PANTS   :  {self.traits['pants'].upper()}",
        ]

        # Higher rank = fewer clues shown
        remove_count = min(3, game.rank_idx)
        shown_lines  = random.sample(all_lines, max(1, len(all_lines)-remove_count))

        for i, line in enumerate(shown_lines):
            txt(surf, line, F_MED, C_WHITE, W//2, py+118+i*42)

        if remove_count > 0:
            txt(surf, f"[ {remove_count} TRAIT(S) REDACTED — SIGNAL LOST ]",
                F_TINY, C_RED, W//2, py+118+len(shown_lines)*42+8)

        txt(surf,"⚠  EVERY MOVE COSTS TIME  ⚠",F_SMALL,C_RED,W//2,py+330)
        txt(surf,"A/D = safe route  |  Z/C = fast risky route",F_TINY,C_GRAY,W//2,py+354)
        txt(surf,"E = talk to NPC  |  CLICK = arrest  |  Q = freeze  |  R = +15s",F_TINY,C_GRAY,W//2,py+374)
        if int(pygame.time.get_ticks()/500)%2==0:
            txt(surf,"[ PRESS SPACE TO BEGIN ]",F_SMALL,C_CYAN,W//2,py+400)

# ── HUD ────────────────────────────────────────────────────────────────────────
def draw_hud(surf, time_left, rank_idx, score, level, location_name, game):
    pygame.draw.rect(surf, C_PANEL, (0,0,W,68))
    pygame.draw.line(surf, C_RED_DIM, (0,68),(W,68),1)

    ratio   = max(0, time_left/START_TIME)
    bar_w   = int(300*ratio)
    bar_col = lerp_color(C_RED, C_AMBER, ratio)
    pygame.draw.rect(surf,(30,10,10),(14,14,300,22),border_radius=4)
    if bar_w > 0:
        pygame.draw.rect(surf, bar_col,(14,14,bar_w,22),border_radius=4)
    pygame.draw.rect(surf,C_GRAY,(14,14,300,22),1,border_radius=4)

    mins = int(time_left)//60
    secs = int(time_left)%60
    txt_left(surf,f"TIME  {mins}:{secs:02d}",F_SMALL,C_WHITE,18,17)

    rank_str = RANKS[min(rank_idx,len(RANKS)-1)]
    txt(surf,f"RANK: {rank_str.upper()}",F_MED,C_AMBER,W//2,26)
    txt_left(surf,f"SCORE: {score}",F_MED,C_CYAN,W-210,14)
    txt_left(surf,f"{location_name}",F_TINY,C_GRAY,W-210,40)

    for i in range(len(RANKS)):
        col = C_AMBER if i <= rank_idx else (30,30,40)
        pygame.draw.circle(surf,col,(W//2+120+i*20,52),5)

    # Ability HUD
    fz_col = C_CYAN if game.freeze_uses > 0 and game.freeze_cooldown <= 0 else C_GRAY
    tb_col = C_GREEN if game.timeboost_uses > 0 and game.timeboost_cooldown <= 0 else C_GRAY

    fz_cd  = f"CD:{int(game.freeze_cooldown)}s" if game.freeze_cooldown > 0 else "READY"
    tb_cd  = f"CD:{int(game.timeboost_cooldown)}s" if game.timeboost_cooldown > 0 else "READY"

    if game.freeze_active:
        fz_label = f"[Q] FREEZE ACTIVE! {game.freeze_timer:.1f}s"
    else:
        fz_label = f"[Q] FREEZE [{game.freeze_uses}]  {fz_cd}"

    txt_left(surf, fz_label, F_TINY, fz_col, 14, 50)
    txt_left(surf, f"[R] +15s [{game.timeboost_uses}]  {tb_cd}", F_TINY, tb_col, 220, 50)

# ── Draw player ────────────────────────────────────────────────────────────────
def draw_player(surf):
    x, y = W//2, H-120
    t    = pygame.time.get_ticks()/1000
    bob  = math.sin(t*2.0)*2

    sh = pygame.Surface((34,10), pygame.SRCALPHA)
    pygame.draw.ellipse(sh,(0,0,0,80),(0,0,34,10))
    surf.blit(sh,(x-17,y+18))

    pygame.draw.rect(surf,(10,20,60),(x-10,y+int(bob),9,18),border_radius=2)
    pygame.draw.rect(surf,(10,20,60),(x+1, y+int(bob),9,18),border_radius=2)
    pygame.draw.rect(surf,(20,50,110),(x-12,y-18+int(bob),24,22),border_radius=4)
    pygame.draw.polygon(surf,C_AMBER,[(x,y-14+int(bob)),(x-4,y-9+int(bob)),(x+4,y-9+int(bob))])
    pygame.draw.circle(surf,(200,160,120),(x,y-28+int(bob)),10)
    pygame.draw.rect(surf,(10,30,80),(x-11,y-40+int(bob),22,7),border_radius=2)
    pygame.draw.rect(surf,(10,30,80),(x-13,y-34+int(bob),26,4),border_radius=2)
    pygame.draw.circle(surf,C_AMBER,(x+8,y-6+int(bob)),3)

    lbl = F_TINY.render("YOU",True,C_GREEN)
    surf.blit(lbl,lbl.get_rect(center=(x,y+36)))

# ── Draw choices ───────────────────────────────────────────────────────────────
def draw_choices(surf, left_name, right_name, can_left, can_right):
    by = H-55

    lx = 120
    lcol = C_AMBER if can_left else C_GRAY
    pygame.draw.polygon(surf,lcol,[(lx-30,by),(lx,by-20),(lx,by+20)])
    pygame.draw.rect(surf,lcol,(lx,by-10,30,20),border_radius=3)
    ln = F_TINY.render(left_name[:14],True,C_WHITE)
    surf.blit(ln,ln.get_rect(center=(lx-10,by+36)))
    surf.blit(F_TINY.render("[A]=safe  [Z]=fast",True,C_GRAY),
              F_TINY.render("[A]=safe  [Z]=fast",True,C_GRAY).get_rect(center=(lx-10,by+50)))

    rx = W-120
    rcol = C_AMBER if can_right else C_GRAY
    pygame.draw.polygon(surf,rcol,[(rx+30,by),(rx,by-20),(rx,by+20)])
    pygame.draw.rect(surf,rcol,(rx-30,by-10,30,20),border_radius=3)
    rn = F_TINY.render(right_name[:14],True,C_WHITE)
    surf.blit(rn,rn.get_rect(center=(rx+10,by+36)))
    surf.blit(F_TINY.render("[D]=safe  [C]=fast",True,C_GRAY),
              F_TINY.render("[D]=safe  [C]=fast",True,C_GRAY).get_rect(center=(rx+10,by+50)))

    stay = F_TINY.render("[ E ] TALK TO NEARBY NPC  (-5s)",True,C_GRAY)
    surf.blit(stay,stay.get_rect(center=(W//2,by+50)))

# ── Game ───────────────────────────────────────────────────────────────────────
class Game:
    def __init__(self):
        self.screen = pygame.display.set_mode((W,H))
        pygame.display.set_caption("ROOKIE COP — Time Is Running Out")
        self.clock  = pygame.time.Clock()
        self.state  = "menu"
        self.reset()

    def reset(self):
        self.time_left  = START_TIME
        self.rank_idx   = 0
        self.score      = 0
        self.level      = 1
        self.particles  = []
        self.flashes    = []
        self.dialogue   = None
        self.rain       = Rain()
        self.buildings  = self._make_buildings()
        self.lights     = [Streetlight(x,H//2+10) for x in range(80,W-80,160)]
        self.noise_surf = self._make_noise()

        # Special abilities
        self.freeze_uses       = 2
        self.timeboost_uses    = 2
        self.freeze_active     = False
        self.freeze_timer      = 0.0
        self.freeze_cooldown   = 0.0
        self.timeboost_cooldown= 0.0

        self.scenes        = []
        self.current_scene = 0
        self.suspect_traits= {}
        self.radio         = None

        self._build_world()
        self.state = "menu"

    def _make_noise(self):
        ns = pygame.Surface((W,H))
        ns.fill(C_BG)
        for _ in range(3000):
            x,y = random.randint(0,W-1),random.randint(0,H-1)
            v   = random.randint(0,30)
            ns.set_at((x,y),(v,v,v+5))
        return ns

    def _make_buildings(self):
        blds = []
        x = 0
        while x < W:
            w=random.randint(60,140); h=random.randint(80,200)
            blds.append(Building(x,58,w,-h)); x+=w+random.randint(2,10)
        x = 0
        while x < W:
            w=random.randint(60,120); h=random.randint(60,150)
            blds.append(Building(x,H-h,w,h)); x+=w+random.randint(2,8)
        return blds

    def _build_world(self):
        self.scenes = []
        road_pool   = random.sample(ROAD_NAMES, min(8,len(ROAD_NAMES)))
        suspect_scene_idx = random.randint(0,len(road_pool)-1)

        for i, name in enumerate(road_pool):
            # Scale NPC count with rank
            base_min  = 2 + self.rank_idx
            base_max  = 4 + self.rank_idx
            npc_count = random.randint(base_min, min(base_max, 8))
            sus_in_here = (i == suspect_scene_idx)
            sus_placed  = False
            npcs = []

            for j in range(npc_count):
                is_sus = sus_in_here and not sus_placed and \
                         (j == npc_count-1 or random.random() < 0.5)
                if is_sus:
                    sus_placed = True

                if is_sus:
                    ntype = "confused"
                else:
                    roll = random.random()
                    if roll < 0.35:
                        ntype = "witness"
                    elif roll < 0.70:
                        ntype = "confused"
                    else:
                        ntype = "misleader"

                npcs.append(NPC(is_suspect=is_sus, npc_type=ntype))

            if sus_in_here and not sus_placed:
                npcs[-1] = NPC(is_suspect=True, npc_type="confused")

            self.scenes.append(RoadScene(name, npcs))

        for i, scene in enumerate(self.scenes):
            scene.left  = (i-1) if i > 0                    else None
            scene.right = (i+1) if i < len(self.scenes)-1   else None

        self.current_scene = 0

        for scene in self.scenes:
            for npc in scene.npcs:
                if npc.is_suspect:
                    self.suspect_traits = npc.get_description_traits()
                    self.suspect_traits["location"] = scene.name
                    break

        # Lookalike NPCs at rank >= 2
        if self.rank_idx >= 2:
            for scene in self.scenes:
                for npc in scene.npcs:
                    if not npc.is_suspect and random.random() < 0.18:
                        npc.height     = self.suspect_traits["height"]
                        npc.hair_color = self.suspect_traits["hair_color"]
                        npc.body_h     = {"short":20,"average":26,"tall":34}[npc.height]
                        npc.body_w     = {"short":16,"average":14,"tall":11}[npc.height]
                        npc.head_r     = {"short":7, "average":8, "tall":9 }[npc.height]
                        npc.hair_pixel = HAIR_PIXEL_COLORS[npc.hair_color]
                        npc.lookalike  = True

        self.radio = RadioPanel(self.suspect_traits)

    # ── Abilities ──────────────────────────────────────────────────────────────
    def activate_freeze(self):
        if self.freeze_uses > 0 and self.freeze_cooldown <= 0 and not self.freeze_active:
            self.freeze_active  = True
            self.freeze_timer   = 5.0
            self.freeze_cooldown= 30.0
            self.freeze_uses   -= 1
            self.flashes.append(ResultFlash("TIME FROZEN!", C_CYAN, 70))

    def activate_timeboost(self):
        if self.timeboost_uses > 0 and self.timeboost_cooldown <= 0:
            self.time_left          += 15
            self.timeboost_cooldown  = 30.0
            self.timeboost_uses     -= 1
            self.flashes.append(ResultFlash("+15 SECONDS!", C_GREEN, 70))

    # ── Movement ───────────────────────────────────────────────────────────────
    def go_left(self, risky=False):
        sc = self.scenes[self.current_scene]
        if sc.left is not None:
            self.current_scene = sc.left
            drain = 5 if risky else 14
            label = "FAST ROUTE  -5s" if risky else "SAFE ROUTE  -14s"
            col   = C_RED if risky else C_NPC_GOOD
            self.time_left = max(0, self.time_left-drain)
            self.flashes.append(ResultFlash(f"← {label}", col, 55))
            self.dialogue = None
            if AUDIO_OK:
                try: tick_sound.play()
                except: pass

    def go_right(self, risky=False):
        sc = self.scenes[self.current_scene]
        if sc.right is not None:
            self.current_scene = sc.right
            drain = 5 if risky else 14
            label = "FAST ROUTE  -5s" if risky else "SAFE ROUTE  -14s"
            col   = C_RED if risky else C_NPC_GOOD
            self.time_left = max(0, self.time_left-drain)
            self.flashes.append(ResultFlash(f"→ {label}", col, 55))
            self.dialogue = None
            if AUDIO_OK:
                try: tick_sound.play()
                except: pass

    # ── Talk / Arrest ──────────────────────────────────────────────────────────
    def handle_talk(self, npc):
        if npc.arrested: return
        self.time_left = max(0, self.time_left-NPC_TALK_DRAIN)

        clue = npc.get_dialogue(self.suspect_traits, ROAD_NAMES)
        self.dialogue = DialogueBox(clue)

        if not npc.talked_to:
            if npc.npc_type == "witness":
                self.time_left += 8
                self.flashes.append(ResultFlash("+8s  GOOD TIP!", C_NPC_GOOD, 70))
            elif npc.npc_type == "misleader":
                self.time_left = max(0, self.time_left-6)
                self.flashes.append(ResultFlash("-6s  LIED!", C_NPC_BAD, 70))
            npc.talked_to    = True
            npc.marker_color = None

        if AUDIO_OK:
            try: tick_sound.play()
            except: pass

    def handle_arrest(self, npc):
        if npc.arrested: return
        npc.arrested = True

        scene     = self.scenes[self.current_scene]
        positions = self._npc_positions(scene)
        idx       = scene.npcs.index(npc)
        nx, ny    = positions[idx]

        col = C_AMBER if npc.is_suspect else C_RED
        for _ in range(35):
            self.particles.append(Particle(nx,ny,col))

        if npc.is_suspect:
            self.score    += 100+int(self.time_left)*2
            self.rank_idx  = min(self.rank_idx+1,len(RANKS)-1)
            self.flashes.append(ResultFlash("SUSPECT CAUGHT!",C_AMBER))
            if self.rank_idx == len(RANKS)-1:
                self.state = "win"
            else:
                self.level += 1
                pygame.time.set_timer(pygame.USEREVENT,2400)
        else:
            self.rank_idx  = max(self.rank_idx-1,0)
            penalty = WRONG_ARREST_DRAIN + (self.rank_idx*5)
            self.time_left = max(0, self.time_left-penalty)
            self.flashes.append(ResultFlash(f"WRONG PERSON!  -{int(penalty)}s",C_RED))

    def _npc_positions(self, scene):
        count = len(scene.npcs)
        xs    = [int(W*(i+1)/(count+1)) for i in range(count)]
        return [(x, H//2-20) for x in xs]

    # ── Scene draw ─────────────────────────────────────────────────────────────
    def draw_scene(self):
        s = self.screen
        s.blit(self.noise_surf,(0,0))
        for b in self.buildings: b.draw(s)

        pygame.draw.rect(s,C_STREET,(0,H//2-60,W,160))
        pygame.draw.line(s,(40,40,55),(0,H//2+20),(W,H//2+20),2)
        for lx in range(0,W,60):
            pygame.draw.rect(s,(35,35,48),(lx,H//2-4,30,5))
        pygame.draw.rect(s,C_SIDEWALK,(0,62,W,40))
        pygame.draw.rect(s,C_SIDEWALK,(0,H-80,W,80))

        self.rain.draw(s)
        for lt in self.lights: lt.draw(s)

        scene     = self.scenes[self.current_scene]
        positions = self._npc_positions(scene)
        for npc,(nx,ny) in zip(scene.npcs,positions):
            npc.draw(s,nx,ny)
            lb = F_TINY.render(npc.get_label(),True,C_GRAY)
            s.blit(lb,lb.get_rect(center=(nx,ny+60)))
            mx,my = pygame.mouse.get_pos()
            dist  = math.hypot(mx-nx,my-ny)
            if dist < 40 and not npc.arrested:
                ring = pygame.Surface((90,90),pygame.SRCALPHA)
                alpha= max(0,int(160*(1-dist/40)))
                pygame.draw.circle(ring,(255,220,80,alpha),(45,45),44,2)
                s.blit(ring,(nx-45,ny-45))

        draw_player(s)
        for p in self.particles: p.draw(s)
        s.blit(vignette_surf,(0,0))

        loc = F_MED.render(f"[ {scene.name.upper()} ]",True,C_AMBER)
        s.blit(loc,loc.get_rect(center=(W//2,82)))

    # ── Menu screens ───────────────────────────────────────────────────────────
    def draw_menu(self):
        s = self.screen
        s.fill(C_DARK)
        for y in range(0,H,3): pygame.draw.line(s,(0,0,0),(0,y),(W,y),1)
        t = pygame.time.get_ticks()/1000
        draw_glitch_text(s,"ROOKIE  COP",F_TITLE,
                          (int(200*(0.85+0.15*math.sin(t*7.3))),30,30),W//2,170,glitch=True)
        txt(s,"TIME IS RUNNING OUT",F_LARGE,C_AMBER,W//2,248)
        txt(s,"A NOIR DETECTIVE GAME",F_MED,C_GRAY,W//2,286)

        controls = [
            ("A / D",          "Safe route left/right  (-14s, reliable NPCs)"),
            ("Z / C",          "Fast route left/right  (-5s, risky NPCs)"),
            ("E near NPC",     "Talk  (-5s, witness = +8s, misleader = -6s)"),
            ("CLICK NPC",      "Arrest  (wrong = -15s+ rank penalty)"),
            ("Q",              "Freeze time for 5s  [2 uses, 30s cooldown]"),
            ("R",              "+15 seconds  [2 uses, 30s cooldown]"),
            ("Green dot [W]",  "Witness — gives accurate clue"),
            ("Red dot [!]",    "Misleader — gives false info"),
            ("Cyan dot [~]",   "Lookalike — shares traits, not the suspect"),
        ]
        for i,(k,v) in enumerate(controls):
            txt(s,f"{k:<18} — {v}",F_TINY,C_GRAY,W//2,370+i*24)

        if int(t*1.5)%2==0:
            txt(s,"[ PRESS ENTER TO START ]",F_LARGE,C_CYAN,W//2,600)
        txt(s,"Catch the suspect  —  Climb to Chief",F_TINY,C_GRAY,W//2,H-26)
        s.blit(vignette_surf,(0,0))

    def draw_gameover(self):
        s = self.screen
        s.fill(C_DARK)
        for y in range(0,H,3): pygame.draw.line(s,(0,0,0),(0,y),(W,y),1)
        t = pygame.time.get_ticks()/1000
        draw_glitch_text(s,"TIME'S UP",F_TITLE,C_RED,W//2,220,glitch=True)
        txt(s,f"RANK REACHED:  {RANKS[self.rank_idx].upper()}",F_LARGE,C_AMBER,W//2,310)
        txt(s,f"FINAL SCORE:   {self.score}",F_LARGE,C_WHITE,W//2,358)
        if int(t*1.5)%2==0:
            txt(s,"[ PRESS ENTER TO RETRY ]",F_MED,C_CYAN,W//2,460)
        s.blit(vignette_surf,(0,0))

    def draw_win(self):
        s = self.screen
        s.fill((4,4,2))
        t = pygame.time.get_ticks()/1000
        draw_glitch_text(s,"CHIEF OF POLICE",F_TITLE,C_AMBER,W//2,200)
        txt(s,"YOU MADE IT TO THE TOP.",F_LARGE,C_WHITE,W//2,290)
        txt(s,f"FINAL SCORE:  {self.score}",F_LARGE,C_CYAN,W//2,340)
        for i in range(6):
            pulse = abs(math.sin(t*2+i*0.5))
            pygame.draw.circle(s,(int(255*pulse),int(180*pulse),0),(W//2-75+i*30,410),10)
        if int(t*1.5)%2==0:
            txt(s,"[ PRESS ENTER TO PLAY AGAIN ]",F_MED,C_CYAN,W//2,480)
        s.blit(vignette_surf,(0,0))

    # ── Main loop ──────────────────────────────────────────────────────────────
    def run(self):
        while True:
            dt = self.clock.tick(FPS)/1000.0

            for event in pygame.event.get():
                if event.type == pygame.QUIT:
                    pygame.quit(); sys.exit()

                if event.type == pygame.USEREVENT:
                    self._build_world()
                    self.state = "radio"
                    pygame.time.set_timer(pygame.USEREVENT,0)

                if event.type == pygame.KEYDOWN:
                    if event.key == pygame.K_ESCAPE:
                        pygame.quit(); sys.exit()

                    if self.state == "menu" and event.key == pygame.K_RETURN:
                        self._build_world(); self.state = "radio"

                    elif self.state == "radio" and event.key == pygame.K_SPACE:
                        self.state = "play"

                    elif self.state in ("gameover","win") and event.key == pygame.K_RETURN:
                        self.reset()

                    elif self.state == "play":
                        if   event.key == pygame.K_a:     self.go_left(False)
                        elif event.key == pygame.K_z:     self.go_left(True)
                        elif event.key == pygame.K_d:     self.go_right(False)
                        elif event.key == pygame.K_c:     self.go_right(True)
                        elif event.key == pygame.K_LEFT:  self.go_left(False)
                        elif event.key == pygame.K_RIGHT: self.go_right(False)
                        elif event.key == pygame.K_q:     self.activate_freeze()
                        elif event.key == pygame.K_r:     self.activate_timeboost()
                        elif event.key == pygame.K_e:
                            scene     = self.scenes[self.current_scene]
                            positions = self._npc_positions(scene)
                            mx,my     = pygame.mouse.get_pos()
                            closest,closest_d = None, 999
                            for npc,(nx,ny) in zip(scene.npcs,positions):
                                d = math.hypot(mx-nx,my-ny)
                                if d < closest_d and not npc.arrested:
                                    closest_d = d; closest = npc
                            if closest and closest_d < 120:
                                self.handle_talk(closest)

                if event.type == pygame.MOUSEBUTTONDOWN and self.state == "play":
                    mx,my     = event.pos
                    scene     = self.scenes[self.current_scene]
                    positions = self._npc_positions(scene)
                    for npc,(nx,ny) in zip(scene.npcs,positions):
                        if not npc.arrested and math.hypot(mx-nx,my-ny) < 40:
                            self.handle_arrest(npc); break

            # ── Update ─────────────────────────────────────────────────────────
            if self.state == "play":
                self.rain.update()
                for lt in self.lights: lt.update()

                self.particles = [p for p in self.particles if p.life > 0]
                for p in self.particles: p.update()

                self.flashes = [f for f in self.flashes if not f.done()]
                for f in self.flashes: f.update()

                if self.dialogue:
                    self.dialogue.update()
                    if self.dialogue.done(): self.dialogue = None

                # Cooldowns
                if self.freeze_cooldown > 0:   self.freeze_cooldown    -= dt
                if self.timeboost_cooldown > 0: self.timeboost_cooldown -= dt

                # Freeze logic
                if self.freeze_active:
                    self.freeze_timer -= dt
                    if self.freeze_timer <= 0:
                        self.freeze_active = False
                else:
                    self.time_left -= dt

                if self.time_left <= 0:
                    self.time_left = 0; self.state = "gameover"

            elif self.state == "radio":
                self.radio.update()

            # ── Draw ───────────────────────────────────────────────────────────
            if self.state == "menu":
                self.draw_menu()

            elif self.state == "radio":
                self.draw_scene()
                self.radio.draw(self.screen, self)

            elif self.state == "play":
                self.draw_scene()

                scene = self.scenes[self.current_scene]
                left_name  = self.scenes[scene.left].name  if scene.left  is not None else "DEAD END"
                right_name = self.scenes[scene.right].name if scene.right is not None else "DEAD END"
                draw_choices(self.screen,left_name,right_name,
                             scene.left is not None, scene.right is not None)

                draw_hud(self.screen,self.time_left,self.rank_idx,
                         self.score,self.level,scene.name,self)

                for f in self.flashes: f.draw(self.screen)
                if self.dialogue: self.dialogue.draw(self.screen)

                # Freeze overlay
                if self.freeze_active:
                    fz = pygame.Surface((W,H),pygame.SRCALPHA)
                    fz.fill((0,200,255,18))
                    self.screen.blit(fz,(0,0))
                    txt(self.screen,f"⏸  TIME FROZEN  {self.freeze_timer:.1f}s",
                        F_MED,C_CYAN,W//2,90)

                # Low time pulse
                if self.time_left < 30 and not self.freeze_active:
                    pulse = abs(math.sin(pygame.time.get_ticks()*0.006))
                    ws    = pygame.Surface((W,H),pygame.SRCALPHA)
                    ws.fill((150,0,0,int(25*pulse)))
                    self.screen.blit(ws,(0,0))
                    if int(pygame.time.get_ticks()/400)%2==0:
                        txt(self.screen,"⚠  TIME RUNNING OUT  ⚠",F_MED,C_RED,W//2,90)

                # Suspect reminder top right
                if self.suspect_traits:
                    lines = [
                        "LOOKING FOR:",
                        f"↕ {self.suspect_traits['height']}",
                        f"✦ {self.suspect_traits['hair_color']} hair",
                        f"▣ {self.suspect_traits['shirt']} shirt",
                        f"▣ {self.suspect_traits['pants']} pants",
                    ]
                    for i,ln in enumerate(lines):
                        col = C_AMBER if i==0 else C_WHITE
                        txt_left(self.screen,ln,F_TINY,col,W-158,72+i*16)

            elif self.state == "gameover":
                self.draw_gameover()
            elif self.state == "win":
                self.draw_win()

            pygame.display.flip()

if __name__ == "__main__":
    Game().run()