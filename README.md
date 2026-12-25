# Robo Soccer Arena 3D

**English** · [Bahasa Indonesia](README.id.md)

![Robo Soccer Arena: a gold team and a blue team face each other at the centre circle](public/og.jpg)

### [▶ Play it now: robo-soccer-arena.web.app](https://robo-soccer-arena.web.app)

**Contents:** [About](#about-the-game) · [Features](#what-is-in-the-game) · [Arenas](#arenas) · [How to play](#how-to-play) · [Collection](#collection) · [How it works](#how-it-works) · [Repository](#what-is-in-this-repository) · [Run it](#run-it-yourself) · [Status](#status) · [Credits](#credits)

## About the game

Robo Soccer Arena is a 3D soccer game where every player is a humanoid robot. Two teams of three or five robots play a three-minute match, and the team with more goals wins.

You control one robot at a time and switch between teammates. AI controls the others. In weapon mode, robots also have a battery, three weapons and three skills, so you can stop an attack by shutting a robot down for a few seconds. Classic mode leaves all of that out.

Everything runs in the browser, with no install and no account. It works on a laptop with a keyboard and on a phone with touch controls. The in-game text and commentary are in Indonesian.

![A robot from Team A scores in a five against five match](docs/media/gameplay.webp)

| | |
|---|---|
| ![Main menu with both teams lined up](docs/media/menu.webp) | ![Weapon mode on the rooftop arena, two robots behind shields](docs/media/rooftop.webp) |
| Main menu | Weapon mode on the city rooftop |
| ![Match on Mars](docs/media/mars.webp) | ![A chest opening in the collection screen](docs/media/chest.webp) |
| Mars, where low gravity keeps the ball in the air | Opening a chest for a new skin |

## What is in the game

- **Two modes.** Ball and weapons, or classic soccer without weapons
- **Three against three or five against five.** Alone against AI, or online with up to ten people
- **Five arenas.** Each one changes how the ball rolls and bounces
- **Online rooms.** Share a five-character code, and AI takes the empty seats
- **AI teammates and opponents.** Three difficulty levels
- **Three cameras.** Behind the robot, through its eyes, or broadcast view
- **Collection.** 34 robot skins, balls and emotes, paid for with coins earned by playing. They change looks only, and nothing costs real money
- **Presentation.** Indonesian commentary, goal replays, a crowd that reacts, and original menu music

## Arenas

| | Arena | Ball behaviour |
|---|---|---|
| <img src="public/arena/utama.jpg" width="230" alt=""> | **Arena Utama**<br>Indoor stadium | Normal speed and bounce |
| <img src="public/arena/pantai.jpg" width="230" alt=""> | **Pantai Senja**<br>Beach at sunset | Sand slows the ball, so short passes work best |
| <img src="public/arena/kota.jpg" width="230" alt=""> | **Atap Kota**<br>City rooftop at night | Hard floor, the ball travels further |
| <img src="public/arena/pabrik.jpg" width="230" alt=""> | **Pabrik Robot**<br>Robot factory | Steel floor with the strongest bounce |
| <img src="public/arena/mars.jpg" width="230" alt=""> | **Koloni Mars**<br>Mars colony | Low gravity and long, high flights |

## How to play

1. Open the [game](https://robo-soccer-arena.web.app) and press any key or tap the screen.
2. Choose **Tanding** to play against AI. Pick the arena, mode, team size and difficulty, then press **Kick-off**.
3. To play with friends, choose **Main bareng**, then **Buat ruang** to create a room. Send them the code or the link.
4. Score more goals than the other team in three minutes. When you play alone, you are Team A in white and orange.

### Laptop

| Key | Action |
|---|---|
| `W` `A` `S` `D` | Move |
| `Shift` | Sprint, uses stamina |
| `Space` | Kick, hold for more power |
| `E` | Pass |
| `F` | Tackle |
| `Q` | Switch player |
| Mouse | Turn the camera. Click the arena to lock the pointer |
| `T` `G` `B` | Emotes, while standing still |
| `M` | Sound: off, low, full |
| `Esc` | Pause |

Weapon mode adds these:

| Key | Action |
|---|---|
| Left click | Fire, or kick while carrying the ball |
| `1` `2` `3` or scroll | Change weapon |
| `R` or right click | Shield, or Lightning Kick while carrying the ball |
| `C` | Dash |

### Phone

![Touch controls during a match](docs/media/phone.webp)

Move with the stick on the left and use the buttons on the right. Swipe the screen to turn the camera. The face button at the top opens the emotes.

The game goes full screen on the first tap. Safari on iPhone does not allow that, so use **Share > Add to Home Screen** there.

### Weapon mode rules

- The robot carrying the ball cannot fire, so passing and protection from teammates matter.
- An empty battery shuts a robot down for three seconds. It restarts with a short shield.
- Skill energy fills over time, and faster from hits, passes, tackles and saves.

| Weapon | Use |
|---|---|
| Pulsa | Rapid shots that drain the battery bit by bit |
| Meriam Dorong | A blast that throws opponents and the ball |
| Kait Magnet | Pulls in a loose ball or an opponent |

| Skill | Energy | Effect |
|---|---|---|
| Dash | 30 | A short burst of speed |
| Perisai (shield) | 45 | Blocks shots, tackles and the Lightning Kick |
| Tendangan Petir (Lightning Kick) | 65 | The ball goes through any robot without a shield |

## Collection

![All 14 robot skins, 10 balls and 10 emotes with their rarity](docs/media/collection.webp)

There are 34 items: 14 robot skins, 10 balls and 10 emotes. Three of them are yours from the start. The rest come out of chests, which a robot opens by kicking the ball at them.

A finished match pays 100 coins for a win, 60 for a draw and 40 for a loss, plus 10 for each team goal up to five. One chest costs 100 coins.

| Rarity | Chance |
|---|---|
| Biasa (common) | 55% |
| Langka (rare) | 30% |
| Epik (epic) | 12% |
| Legendaris (legendary) | 3% |

Every ten chests include at least one epic or legendary item. Duplicates turn into coins. The collection is stored in the browser, so clearing the site data erases it.

## How it works

```mermaid
flowchart LR
  P["Keyboard, mouse, touch"] --> S
  A["AI robots"] --> S
  S["Match simulation<br/>rules, combat, Rapier physics<br/>120 steps per second"] --> E["Events<br/>goal, tackle, hit"]
  S --> V["3D view<br/>Three.js and React Three Fiber"]
  E --> F["Sound, commentary, effects"]
  S <-->|"WebRTC, or Firebase as backup"| G["Other players' browsers"]
```

**Simulation.** A match runs in [`src/match/simulation.js`](src/match/simulation.js) at 120 physics steps per second, separate from the frame rate. At 60 steps, a fast ball could get stuck where the floor meets the wall.

**AI.** Each robot reviews its options every 0.13 to 0.38 seconds, depending on difficulty. It scores shots by the space defenders leave, and passes by lane clearance and forward progress. All levels run at the same speed. Only their decisions and aim differ. The code is in [`src/ai/`](src/ai).

**Online play.** The room creator's browser runs the match for everyone. State goes directly between browsers over WebRTC 30 times per second. If a network blocks that, it goes through Firebase 10 times per second. Players see their own robot move at once, and it is corrected when the host's state arrives. The code is in [`src/net/`](src/net).

**Performance.** Stands, crowd and scenery are merged or drawn as instances, and graphics quality adapts to the device. On the development laptop (Quadro M1000M), a match with ten different skins ran at 60 FPS in a 733 × 742 window.

Built with React, Vite, Three.js, React Three Fiber, Drei, Rapier and Firebase, in plain JavaScript.

## What is in this repository

```text
├── src/
│   ├── match/        match rules, simulation, combat, replays, game state
│   ├── ai/           decisions for AI robots
│   ├── robot/        robot model, animation, skins, emotes, weapons
│   ├── ball/         ball, kicking and passing, ball skins
│   ├── stadium/      pitch, goals, stands, crowd, five arena themes
│   ├── scene/        camera, lighting, adaptive graphics quality
│   ├── vfx/          particles, trails, shields, projectiles, chest scene
│   ├── input/        keyboard, mouse and touch input
│   ├── net/          rooms, WebRTC, Firebase relay, host and client sessions
│   ├── collection/   coins, chest odds, saved items
│   ├── commentary/   commentary lines and voice clips
│   ├── audio/        sound engine, synthesised effects, music player
│   ├── ui/           menus, HUD, touch controls
│   └── config/       all tuning values in one place
├── public/           music, sound effects, voice clips, images, app icons
├── scripts/          commentary voice generator
├── docs/             design, roadmap, task list and setup guides (Indonesian)
├── database.rules.json   security rules for the online rooms
└── firebase.json         hosting settings
```

## Run it yourself

You need Node.js 22.13 or newer and a browser with WebGL 2.

```bash
git clone https://github.com/AkbarL090/robo-soccer-arena.git
cd robo-soccer-arena
npm install
npm run dev
```

Open the address shown in the terminal, usually `http://localhost:5173`. Add `?debug` to see the colliders and frame rate. To test on a phone in the same Wi-Fi network, run `npm run dev -- --host`.

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run lint` | Checks the code with ESLint |
| `npm run build` | Production build in `dist/` |
| `npm run preview` | Serves the production build |
| `npm run voice` | Generates commentary clips, needs your own API key |

To use your own Firebase project, follow [docs/ONLINE.md](docs/ONLINE.md). Keys belong in `.env.local`, which Git ignores.

**Low frame rate?** Turn on graphics acceleration in the browser settings and restart the browser. On a laptop with two GPUs, set the browser to high performance in the Windows graphics settings. You can also lower **Grafis** in the game settings.

## Status

The game is complete and playable. Online play was tested with two browser tabs on one laptop. Matches between separate networks, iPhone, Safari and Firefox have not been tested yet. Open items are in [docs/TASKS.md](docs/TASKS.md).

## Credits

Made by [AkbarL090](https://github.com/AkbarL090), with Claude as coding assistant.

| Asset | Source |
|---|---|
| Robots, arenas, skins and images | Made for this game |
| Menu music | Written for this game, played with the FluidR3 GM sound bank (MIT) |
| Sound effects | Browser synthesis and [earshot](https://github.com/Leonxlnx/earshot) (MIT, CC0 material) |
| Commentary voice | Generated with [ElevenLabs](https://elevenlabs.io) on the free plan, non-commercial use only |
| Saira Condensed font | Omnibus-Type, SIL Open Font License 1.1 |

You are welcome to read the code. It has no open-source licence yet, so please ask before reusing it.
