# GUNS BLAZE

A 3D browser first-person shooter built with Three.js and WebSockets, featuring an animated 3D main menu, multiplayer lobbies, AI bot practice, 8 realistic 3D weapons (2 of each class), 5 tactical operators, full settings, and the **Dust Yard** desert compound map.

**Play Live:** https://thedev1237853.github.io/GUNS-BLAZE/

## Features
- **3D Main Menu & Showcase:** Interactive 3D operator & weapon showcase (drag to rotate), callsign customization, Operators selector, Armory inspector with category filters, Settings, and Controls reference.
- **3-Slot Loadout & Gunsmith (Stuff for Guns):**
  - Equip **3 weapons** into **Slot 1, Slot 2, and Slot 3** from 8 detailed 3D models (default: `1 AK-47`, `2 Glock-18`, `3 AWP-R`) — editable from the Main Menu **Loadout & Gunsmith** screen or live mid-match from **Pause -> Loadout & Mods**.
  - **Live 3D Gun Attachments & Camos:**
    - **Optics:** Stock Sights, Red Dot, Holo Sight, ACOG 2.5x / 10x Thermal Tactical Scope.
    - **Muzzle:** Standard, Suppressor (quiet stealth audio, hides flash & reduces minimap ping), Compensator (-28% recoil), Heavy Barrel (+range & tighter spread).
    - **Underbarrel:** Vertical Foregrip, Angled Grip (+ADS speed), Tactical Laser (visible 3D laser beam, -35% hipfire spread).
    - **Magazine:** Standard, Extended Mag (+40% capacity & reserve), Fast Mag (-30% reload time).
    - **Camo / Finish & Melee Wraps:** Factory, Desert Tan, Arctic Frost, Carbon Gold, Crimson Blaze, Neon Cyber + paracord melee wraps.
- **8 Detailed 3D Weapons (2 per Class):**
  - **Assault Rifles:** **AK-47**, **M4A1 Tactical**
  - **Pistols:** **Glock-18**, **Desert Eagle .50**
  - **Melee:** **Combat Knife**, **Karambit Fade**
  - **Snipers:** **AWP-R**, **Barrett M82 .50**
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
| `1`–`3` / `Scroll` | Switch between your 3 Gun Slots |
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
