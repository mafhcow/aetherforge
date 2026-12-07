# AETHERFORGE

**Aetherforge** is a long-form browser idle incremental game built with zero external dependencies, pure ES modules, a deterministic headless simulation engine, chunked browser cookie autosaving with strict forward-only save migrations (`v1`–`v5`), a spoiler-free 10-Phase Codex Wiki, and an automated 100-day balance & pacing simulator.

Inspired by **Trimps**, **Antimatter Dimensions**, and **NGU Idle**, Aetherforge spans **10 Phases (~3 months of human-schedule play)** featuring 14 cascading generator tiers, continuous Focus training with Echo Memory catch-up, Rift Expeditions with branching sectors, stances, live Combat Breakdown inspection, and 9 Challenges/Trials, an expandable **3×3 → 6×6 Resonance Circuit Grid** with Thermal Tempering, Boss Hazards & Parallel Timelines II/III, **Temporal Incubators**, and **4 Prestige Layers** (Collapse, Convergence, Eternity Horizon, and Cosmic Transcendence) culminating in **Zone 200 Omega Victory**.

## Quick Start

Requires **Node.js 20+** (tested on Node 24).

```bash
# Start local HTTP server (http://127.0.0.1:4173)
node server.mjs

# Run unit test suite (engine, grid, prestige, v1/v2/v3/v4->v5 migrations & cookie save)
node --test test/engine.test.mjs

# Run automated 100-day Human-Schedule balance & pacing simulation (all 10 Phases)
node sim/simulate.mjs
```

> **Why use `node server.mjs` instead of opening `index.html` via `file://`?**  
> Modern browsers restrict `document.cookie` on `file://` origins. Serving over `http://127.0.0.1:4173` enables native chunked cookie autosaving (while `localStorage` automatically serves as a fallback if opened directly).

## Project Structure

```text
aetherforge/
├── index.html                  # Semantic UI shell, Automation Strip & modals
├── styles.css                  # Cosmic-forge dark theme & responsive layout
├── wiki.html                   # Spoiler-free 10-Phase Codex & Wiki page
├── wiki.css                    # Wiki layout & phase-pill styles
├── server.mjs                  # Zero-dependency local HTTP server
├── package.json                # Project metadata & scripts
├── README.md                   # Project overview & quick start
├── docs/
│   ├── ARCHITECTURE.md         # Module-by-module design, v5 migrations & extension guide
│   └── BALANCE_AND_SIMULATION.md # 10-phase 3-month pacing roadmap & simulator guide
├── .agents/
│   └── skills/
│       └── aetherforge-dev/
│           └── SKILL.md        # Topline agent development skill & runbook
├── src/
│   ├── engine/                 # Pure, DOM-free deterministic game engine
│   │   ├── config.mjs          # Centralized balance & progression tables (SAVE_VERSION = 5)
│   │   ├── state.mjs           # Save schema, factory & defaults merger
│   │   ├── migrations.mjs      # Forward-only v1 -> v2 -> v3 -> v4 -> v5 save migration pipeline
│   │   ├── format.mjs          # Number & duration formatters
│   │   ├── grid.mjs            # 3×3..6×6 Thermal Grid, Hazards & Parallel Timelines II/III
│   │   ├── incubators.mjs      # Multi-hour/overnight Temporal Incubators
│   │   ├── multipliers.mjs     # Pure read-only multiplier & Forge math
│   │   ├── rift.mjs            # Rift combat, Sectors, Stances, Relics & multi-phase Walls
│   │   ├── prestige.mjs        # Collapse, Challenges/Trials, Convergence, Eternity & Transcendence
│   │   ├── engine.mjs          # Tick loop, offline progress & public facade
│   │   └── save.mjs            # Checksummed AF5:... base64url + chunked cookie storage
│   ├── ui/                     # Browser presentation & input layer
│   │   ├── tooltip.mjs         # 0.5s delayed, live-refreshing formula tooltips
│   │   ├── renderers.mjs       # Persistent-DOM panel renderers & Combat Breakdown modal
│   │   └── app.mjs             # App lifecycle, 20 FPS loop, hotkeys, autosave & events
│   └── wiki/                   # Spoiler-free phase-gated Codex Wiki
│       ├── wikiData.mjs        # Single-source minPhase-tagged knowledge base (Phases I–X)
│       └── wikiApp.mjs         # Phase filter, free peeking & live config.mjs tables
├── sim/
│   └── simulate.mjs            # Automated 100-day Human-Schedule pacing & wall tester
└── test/
    └── engine.test.mjs         # Deterministic unit & v1/v2/v3/v4->v5 legacy save tests
```

## Documentation

- [Architecture & Module Guide](docs/ARCHITECTURE.md)
- [Balance & Pacing Simulation Guide](docs/BALANCE_AND_SIMULATION.md)
- [Agent Development Skill](.agents/skills/aetherforge-dev/SKILL.md)
