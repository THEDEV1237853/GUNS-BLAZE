# GUNS BLAZE

A 3D browser first-person shooter built with Three.js and WebSockets, featuring an animated 3D main menu, multiplayer lobbies, AI bot practice, 8 realistic 3D weapons (2 of each class), 5 tactical operators, full settings, and the **Dust Yard** desert compound map.

**Play Live:** https://thedev1237853.github.io/GUNS-BLAZE/

## Features
- **3D Main Menu & Showcase:** Interactive 3D operator & weapon showcase (drag to rotate), callsign customization, Operators selector, Armory inspector with category filters, Settings, and Controls reference.
- **8 Detailed 3D Weapons (2 per Class):**
  - **Assault Rifles:**
    - `1` **AK-47** — full-auto with milled receiver, wood furniture, curved bakelite magazine, slant brake, and iron sights.
    - `2` **M4A1 Tactical** — high-RPM tactical carbine with forged AR receiver, quad-rail handguard, EOTech holographic sight, PEQ-15 laser module, angled foregrip, windowed PMAG, and SOPMOD stock.
  - **Pistols:**
    - `3` **Glock-18** — agile semi-auto sidearm with serrated slide, glowing sight dot, and underbarrel tactical light.
    - `4` **Desert Eagle .50** — heavy brushed-steel .50 AE magnum hand cannon with triangular fluted barrel, top Weaver rail, and high headshot damage.
  - **Melee:**
    - `5` **Combat Knife** — forged clip-point Bowie blade with spine serrations and textured rubber grip.
    - `6` **Karambit Fade** — curved hawkbill crescent blade with anodized fade finish, carbon-fiber handle, finger ring, spin-draw, and rapid slash.
  - **Snipers:**
    - `7` **AWP-R** — bolt-action precision sniper with fluted barrel, notched Picatinny rail, rear monopod, 14° scope, and bolt-cycle animation.
    - `8` **Barrett M82 .50** — semi-auto anti-materiel .50 BMG rifle with fluted heavy barrel, arrowhead tank brake, 10-round box mag, folding carry handle, and 12° scope.
- **5 Tactical Operators:** `Viper`, `Ghost`, `Ranger`, `Frost`, and `Blaze` — articulated 3D models with helmets, goggles, plate carriers, mag pouches, backpacks, radio antennas, and crouching/walking animations.
- **Dust Yard Map:** Desert compound with interior/rooftop buildings and staircases, a central elevated sniper tower, shipping containers, wooden crates, oil barrels, sandbag cover, parked vehicles, palm trees, procedural textures, dynamic shadows, and a live minimap.
- **Multiplayer & Lobbies:**
  - Dedicated Node.js WebSocket server (`server.js`) with public/password-protected lobby browser, waiting room chat, host controls, authoritative hit/kill tracking, respawns, and post-match scoreboards.
  - Automatic **Peer-to-Peer Room Code** multiplayer fallback when hosted statically (e.g. GitHub Pages), plus custom `wss://` server connection support.
  - **Practice vs Bots** offline mode with configurable bot count (1–10), difficulty (`Easy` / `Normal` / `Hard`), score limit, and timer.
- **Settings (Menu & In-Game Pause):** Touchpad mode, mouse sensitivity, scope sensitivity, Invert Y, Toggle ADS, FOV, Graphics quality (`Low` / `Medium` / `High`), Crosshair color, FPS counter, Name tags, and Master volume (saved in `localStorage`).

## Controls
| Key | Action |
|---|---|
| `W A S D` | Move |
| `Touchpad` / `Mouse` / `Arrows` | Look |
| `LMB` / `F` | Fire / Stab (great for laptop touchpads) |
| `RMB` / `E` / `2-Finger Tap` | Aim / Scope (quick 2-finger tap toggles!) |
| `1`–`8` / `Scroll` | Switch weapons |
| `Q` | Previous weapon |
| `R` | Reload |
| `Space` | Jump |
| `Shift` | Sprint |
| `C` / `Ctrl` | Crouch |
| `Alt` | Quiet walk |
| `Tab` | Scoreboard |
| `T` / `Enter` | Chat |
| `Esc` | Pause menu |

## Run Locally (with Dedicated WebSocket Server)
```bash
npm install
npm start
```
Then open `http://localhost:3000`.
