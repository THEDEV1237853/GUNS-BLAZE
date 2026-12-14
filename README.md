# GUNS BLAZE

A 3D browser first-person shooter built with Three.js and WebSockets, featuring an animated 3D main menu, multiplayer lobbies, AI bot practice, 4 detailed 3D weapons, 5 tactical operators, full settings, and the **Dust Yard** desert compound map.

**Play Live:** https://thedev1237853.github.io/GUNS-BLAZE/

## Features
- **3D Main Menu & Showcase:** Interactive 3D operator & weapon showcase (drag to rotate), callsign customization, Operators selector, Armory inspector, Settings, and Controls reference.
- **4 Detailed 3D Weapons:**
  - `1` **AK-47** (Assault Rifle) — full-auto with curved bakelite magazine, wood furniture, iron sights, and recoil.
  - `2` **Glock-18** (Pistol) — semi-auto sidearm with serrated slide, glowing sight dot, and fast mobility.
  - `3` **Combat Knife** (Melee) — high-mobility melee slash with forged steel clip-point blade.
  - `4` **AWP-R** (Bolt-Action Sniper) — high-damage sniper rifle with 14° optical scope overlay and bolt-cycle animation.
- **5 Tactical Operators:** `Viper`, `Ghost`, `Ranger`, `Frost`, and `Blaze` — articulated 3D models with helmets, goggles, plate carriers, mag pouches, backpacks, radio antennas, and crouching/walking animations.
- **Dust Yard Map:** Desert compound with interior/rooftop buildings and staircases, a central elevated sniper tower, shipping containers, wooden crates, oil barrels, sandbag cover, parked vehicles, palm trees, procedural textures, dynamic shadows, and a live minimap.
- **Multiplayer & Lobbies:**
  - Dedicated Node.js WebSocket server (`server.js`) with public/password-protected lobby browser, waiting room chat, host controls, authoritative hit/kill tracking, respawns, and post-match scoreboards.
  - Automatic **Peer-to-Peer Room Code** multiplayer fallback when hosted statically (e.g. GitHub Pages), plus custom `wss://` server connection support.
  - **Practice vs Bots** offline mode with configurable bot count (1–10), difficulty (`Easy` / `Normal` / `Hard`), score limit, and timer.
- **Settings (Menu & In-Game Pause):** Mouse sensitivity, scope sensitivity, Invert Y, Toggle ADS, FOV, Graphics quality (`Low` / `Medium` / `High`), Crosshair color, FPS counter, Name tags, and Master volume (saved in `localStorage`).

## Controls
| Key | Action |
|---|---|
| `W A S D` | Move |
| `Mouse` | Look |
| `LMB` / `RMB` | Fire / Aim (Scope) |
| `1` `2` `3` `4` / `Wheel` | Switch weapons |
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
