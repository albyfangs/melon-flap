# Melon Flap: Cloud Hop (v3.1)

A responsive, zero-dependency HTML5 Canvas browser game where an **animated smiley watermelon** flaps into the clouds across **288 escalating levels** and **12 sky biomes**, styled in **`"Fira Code", monospace`**, with **relational database persistence** for every player's run and **Top 100 Ranking Leaderboard**, interactive **Settings with Fullscreen toggle**, and **short UTM-free `noindex` pretty shareable hyperlinks** — ready for **mobile, tablet, desktop, GitHub, self-hosted servers, and WordPress**.

---

## Key Features

- **Animated Smiley Watermelon Avatar**: Custom HiDPI vector-rendered watermelon with striped emerald rind, crimson flesh, flying seeds, blinking glossy eyes, rosy cheeks, animated flapping wings, squash-and-stretch physics, and reactive expressions.
- **288 Escalating Levels Across 12 Sky Biomes**:
  - Smoothly scales from **Level 1 (`Sunny Cumulus`)** through **Level 288 (`Celestial Apex`)** across 12 smoothly blended sky palettes.
  - Monotonically increasing difficulty: scroll speed (`188 -> 345 px/s`), gap size (`182 -> 118 px`), moving storm-cloud gates (`0% -> 92%`), wind streaks, and scaling gate/star values.
  - Interactive `1-288` starting level picker on the menu with live difficulty telemetry (`Tier`, `Speed`, `Gap`, `Moving %`).
- **Persistent Database for All Scores, Results & Top 100 Leaderboard**:
  - **Self-Hosted / Local (`server.py` + SQLite)**: Built-in zero-dependency Python 3 server backed by `data/melon_flap.db` (SQLite WAL mode) storing **every** player's complete run (`run_uid`, `player_name`, `score`, `level`, `gates`, `stars`, `best_streak`, `perfects`, `victory`, `device_type`, `created_at`) and serving `GET`/`POST`/`PATCH /api/leaderboard` and `GET /api/runs/:id`.
  - **WordPress (`wp_melon_flap_runs` MySQL Table)**: Custom WordPress database table created via `dbDelta()` on activation/upgrade, preserving every visitor's run permanently via prepared-statement REST API routes (`/wp-json/melon-flap/v1/leaderboard`) with token-verified `PATCH` username editing.
  - **Portable SQL Schema (`database/schema.sql`)**: Ready for PostgreSQL / Supabase, MySQL, or SQLite.
  - **Offline / Static Fallback**: On static-only hosts (such as GitHub Pages without a custom API), runs are durably preserved locally in `localStorage` with a live `DB: LIVE` / `DB: LOCAL` status badge.
- **Short, UTM-Free Pretty Shareable Hyperlink (`noindex`)**:
  - Pulls the live canonical URL (`window.location.href`, WordPress `get_permalink()`, or optional `share_url` Pretty Link), strips `index.html` and all UTM/tracking parameters, and appends `#beat/<username>-<score>-l<level>`.
  - Automatically outputs `<meta name="robots" content="noindex, follow">` when opened via a shareable challenge hyperlink (via synchronous `<head>` script, `hashchange` sync, `rel="noopener noreferrer nofollow"`, and WordPress `wp_robots` / `wp_head` hooks) while keeping the main canonical game page indexable.
- **Settings Panel, Background Music ("Not so far away") & Fullscreen Toggle (`F`)**:
  - Original looping procedural Web Audio background track **"Not so far away"** (inspired by the floating sky-city of Gonryun — 86 BPM, G Major / E Minor pentatonic, Guzheng/Pipa plucks, Dizi bamboo flute melody, warm sky piano pads, temple delay, and light woodblock/shaker percussion; zero external MP3 dependencies).
  - Dedicated **Settings** modal accessible from the HUD, Main Menu, and Pause screen with persistent ON/OFF switches for **Fullscreen Mode** (native Fullscreen API + viewport CSS fallback for iOS Safari & WordPress embeds), **Background Music**, **Sound Effects**, **Screen Shake**, and **Haptic Vibration**.
- **Web-Browser Gaming Industry Best Practices**:
  - `"Fira Code", monospace` with `tabular-nums` (zero counter jitter) and crisp inline SVG HUD icons (no emoji clutter).
  - 120Hz fixed-timestep physics accumulator, HiDPI Retina scaling (capped at 2x DPR), `ResizeObserver` responsive adaptation across mobile/tablet/desktop, 44x44px ergonomic touch targets, safe-area inset padding, 48ms impact hit-stop, procedural Web Audio SFX, input-safe keyboard hotkeys, tab-visibility auto-pause, and `prefers-reduced-motion` support.

---

## Controls

| Action | Mobile / Tablet | Desktop |
| --- | --- | --- |
| **Flap** | Tap anywhere on sky | Click, `Space`, `ArrowUp`, or `W` |
| **Fullscreen** | Settings -> Fullscreen or HUD icon | `F` |
| **Pause / Resume** | Tap Pause icon | `P` or `Esc` |
| **Mute / Unmute** | Tap Sound icon | `M` |
| **Quick Restart** | Tap Play Again | `R` (or `Space` on result screen) |

---

## Repository Structure (GitHub Ready)

```text
.
├── index.html                           # Standalone responsive entry page (GitHub Pages root)
├── server.py                            # Zero-dependency Python 3 + SQLite database server
├── manifest.json                        # PWA Web App Manifest
├── LICENSE                              # MIT License
├── README.md                            # Project documentation
├── .gitignore
├── .github/
│   └── workflows/
│       └── deploy-pages.yml             # Automatic GitHub Pages deployment workflow
├── database/
│   └── schema.sql                       # Portable SQL schema (SQLite / PostgreSQL / MySQL)
├── assets/
│   ├── favicon.svg                      # Smiley watermelon app icon
│   └── og-preview.svg                   # Social share preview banner
├── css/
│   └── game.css                         # Scoped (.mf-*) responsive Fira Code stylesheet
├── js/
│   ├── config.js                        # 288-level procedural curve, 12 sky biomes, tiers
│   ├── storage.js                       # Persistent user preferences & game username
│   ├── leaderboard.js                   # Database-backed Top 100 client + local fallback
│   ├── audio.js                         # Zero-dependency procedural Web Audio synthesizer
│   ├── particles.js                     # Cloud puffs, watermelon seeds, sparkles, confetti, wind
│   ├── watermelon.js                    # Animated smiley watermelon renderer & physics
│   ├── obstacles.js                     # Static & moving cloud gates + floating Sky Stars
│   ├── renderer.js                      # 12-biome smoothly blended parallax sky & cloud bed
│   ├── engine.js                        # 120Hz fixed-timestep engine, Settings & pretty links
│   └── main.js                          # Auto-mount bootstrapper
├── scripts/
│   └── build-wp-plugin.py               # Syncs assets & builds wordpress/melon-flap-clouds.zip
└── wordpress/
    ├── melon-flap-clouds/               # WordPress plugin (shortcode + MySQL DB + REST API)
    │   ├── melon-flap-clouds.php
    │   ├── readme.txt
    │   └── assets/
    └── melon-flap-clouds.zip            # Ready-to-upload WordPress plugin archive
```

---

## Quick Start (With Live SQLite Database)

Run the included zero-dependency Python 3 server to play with full SQLite database persistence (`data/melon_flap.db`):

```bash
python3 server.py --port 8765
```

Open `http://127.0.0.1:8765/` in your browser. Every completed run and result stat is permanently stored in `data/melon_flap.db` and ranked in real time.

### REST API Endpoints (`server.py` & WordPress)

- `GET /api/leaderboard` (WP: `/wp-json/melon-flap/v1/leaderboard`) — Fetch Top 100 ranked scores & total preserved runs.
- `POST /api/leaderboard` — Save a completed run (`name`, `score`, `level`, `gates`, `stars`, `bestStreak`, `perfects`, `victory`, `deviceType`) and receive exact global rank + `editToken`.
- `PATCH /api/leaderboard/:id` — Update the saved `name` (game username) on a run using its `editToken`.
- `GET /api/runs/:id` — Retrieve a preserved run record by ID (`server.py`).
- `GET /api/health` — Database health check (`server.py`).

---

## Deploy to GitHub & GitHub Pages

1. Push this repository to GitHub on `main`:
   ```bash
   git init
   git add .
   git commit -m "Release v3.0: Melon Flap Cloud Hop"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
2. In GitHub, open **Settings -> Pages -> Build and deployment -> Source** and select **GitHub Actions**.
3. [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) publishes the static game automatically. To connect a centralized cloud database to a static GitHub Pages deployment, host `server.py` (or any API using `database/schema.sql`) and set `data-leaderboard-url="https://your-api-domain/api/leaderboard"` on `#melon-flap-root` in `index.html`.

---

## WordPress Integration

### Option 1: Install the Included WordPress Plugin (Recommended)

1. In WordPress Admin, go to **Plugins -> Add New -> Upload Plugin**.
2. Upload [`wordpress/melon-flap-clouds.zip`](wordpress/melon-flap-clouds.zip), click **Install Now**, then **Activate**. Activation automatically creates the custom `wp_melon_flap_runs` MySQL table.
3. Embed anywhere with:
   ```text
   [melon_flap_clouds]
   ```
4. Optional shortcode attributes (`level` supports `1-288`; `music` supports `on|off`; `share_url` supports custom Pretty Links):
   ```text
   [melon_flap_clouds height="700px" max_width="960px" level="1" fullscreen="true" sound="on" music="on" share_url=""]
   ```

> After modifying `css/game.css` or `js/*.js`, run `python3 scripts/build-wp-plugin.py` to refresh the plugin assets and regenerate `wordpress/melon-flap-clouds.zip`.

### Option 2: Responsive Iframe Embed

```html
<div style="width:100%;max-width:960px;height:680px;margin:1.5rem auto;border-radius:20px;overflow:hidden;box-shadow:0 20px 50px rgba(15,23,42,0.22);">
  <iframe
    src="https://your-game-host.example/"
    title="Melon Flap: Cloud Hop"
    style="width:100%;height:100%;border:0;display:block;"
    allow="fullscreen"
    loading="lazy"
  ></iframe>
</div>
```

---

## License

Released under the [MIT License](LICENSE).
