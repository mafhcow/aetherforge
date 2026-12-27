# Aetherforge Architecture & Module Guide

This document describes the module boundaries, data flow, invariants, and extension patterns for Aetherforge (10-Phase ~3-Month Edition, Save Schema `v5`). It is designed to keep the codebase clean and maintainable as new mechanics, prestige layers, and UI views are added over time.

---

## Core Architectural Principles

1. **Strict Engine / UI Separation**: Nothing inside `src/engine/` may access `window`, `document`, DOM APIs, or timers (the sole exception is `save.mjs`, which accepts an injectable `doc` parameter so cookie logic is 100% unit-testable in Node).
2. **Single Source of Truth for Balance (`config.mjs`)**: Every cost curve, scaling exponent, unlock threshold, tier, perk, grid node, incubator, challenge, and prestige upgrade lives in `src/engine/config.mjs`. Avoid scattering magic numbers inside logic or UI code.
3. **Pure Derivation (`multipliers.mjs` & `grid.mjs`)**: Computing multipliers, costs, and stats must never mutate `state`. Both the simulation tick and the UI telemetry (including the live Rift Combat Breakdown Modal) read from the exact same functions so displayed numbers always match simulation behavior.
4. **Deterministic Simulation**: `tick(state, dtSeconds)` is purely a function of `(state, dtSeconds)`. It never calls `Date.now()` or `Math.random()`. This allows fast headless 100-day balance simulations (`sim/simulate.mjs`) and exact offline progress replay.
5. **Persistent-DOM UI Rendering (`src/ui/renderers.mjs`)**: Never overwrite interactive button containers with `.innerHTML` on the 50ms tick loop (which breaks human clicks, 200ms holds, and hover tooltips). Create DOM nodes once and patch text/attributes/classes in place.
6. **Strict Forward-Only Save Compatibility (`src/engine/migrations.mjs`)**: **NON-NEGOTIABLE REQUIREMENT.** Game updates must NEVER break pre-existing player saves (cookies or exported `AF<ver>:...` strings). Whenever state schema changes:
   - Increment `SAVE_VERSION` in `src/engine/config.mjs` (currently `5`).
   - Add a pure versioned migration step (`v -> v+1`) in `src/engine/migrations.mjs`.
   - Default all new fields in `createInitialState()` and `mergeWithDefaults()` (`src/engine/state.mjs`).
   - Preserve frozen legacy save fixture tests (`v1`, `v2`, `v3`, `v4`) in `test/engine.test.mjs` proving older saves still migrate and tick cleanly.
7. **Mandatory Wiki Maintenance (`src/wiki/wikiData.mjs`)**: Aetherforge ships with a single-source, spoiler-free, phase-gated Wiki (`wiki.html`, `src/wiki/wikiData.mjs`, `src/wiki/wikiApp.mjs`) covering Phases I–X with free peeking. Whenever mechanics, phases, Grid nodes, Rift sectors, prestige layers, or strategies are added or changed, **the Wiki MUST be updated in the same change** using `minPhase` tags (never duplicate articles per phase).
8. **Branch, Merge & Push Rule (NON-NEGOTIABLE)**: Perform all future development on `dev` or feature branches; `main` tracks the live GitHub Pages deployment. **NEVER merge into `main` or push to `origin` unless the user explicitly asks to merge or push.**
9. **Version & CHANGELOG Rule**: Keep `GAME_VERSION` in `src/engine/config.mjs` synced with `"version"` in `package.json` (rendered in both `index.html` and `wiki.html`), and record ongoing changes under `[Unreleased]` in `CHANGELOG.md` (promoting to a versioned section on release).
10. **Optimization Rigor & Mandatory Manual Wiki Solution Audit (NON-NEGOTIABLE)**:
    - Every spatial puzzle solver (`sim/*_solvers.mjs`, `sim/*_sim.mjs`) MUST enforce structural placement constraints (e.g., rim-only nodes on the rim, directional inverters/pipes with valid targets), penalize dead/zero-contribution elements, use multi-cell moves + exhaustive post-SA polish (1-cell coordinate descent + 2-cell swap polish), and use serious search budgets backed by cross-profile memoization caches rather than shallow budgets.
    - **ALL final Wiki blueprints** (Resonance/Astral/Sovereign/Axiom Grids, Flux Manifolds, Tessellation Vaults, Prism Conduits, Stellar Astrolabes, and any future minigame) **MUST be manually audited by the agent** before committing to `src/wiki/wikiData.mjs` — never paste raw solver output uninspected. See the full audit checklist in `docs/BALANCE_AND_SIMULATION.md` ("Optimization Rigor & Mandatory Manual Wiki Audit Standard").

---

## Dependency Graph

```text
config.mjs  (pure data — 14 Tiers, 16 Grid Nodes, 4 Incubators, 9 Challenges, 4 Prestige Layers)
   ▲
   ├── state.mjs        (v5 schema, factory & defaults merger)
   ├── migrations.mjs   (ordered forward-only v1 -> v2 -> v3 -> v4 -> v5 pipeline)
   ├── grid.mjs         (3×3..6×6 adjacency, Thermal Load/Tempering, Hazards, Parallel Timelines II & III)
   ├── incubators.mjs   (multi-hour/overnight Temporal Incubators & Auto-Harvest)
   ├── multipliers.mjs  (pure derived multipliers & Forge math)
   ├── rift.mjs         (combat, Constructs, Sectors, Stances, Relics & multi-phase Walls)
   ├── prestige.mjs     (Collapse, Challenges/Trials, Convergence, Eternity, Transcendence)
   └── engine.mjs       (tick loop, offline progress, Forge/Focus/Grid/Loadout actions, public facade)
         ▲
         ├── src/ui/tooltip.mjs    (0.5s delayed, live-refreshing formula tooltips)
         ├── src/ui/renderers.mjs  (persistent-DOM view renderers & Combat Breakdown modal)
         ├── src/ui/app.mjs        (20 FPS loop, cookie autosave, hotkeys, event delegation)
         ├── src/wiki/wikiApp.mjs  (spoiler-free 10-phase Codex & dynamic config tables)
         ├── sim/simulate.mjs      (100-day human-schedule balance & pacing simulator)
         └── test/engine.test.mjs  (deterministic unit & v1/v2/v3/v4->v5 migration tests)
```

---

## Module Reference

### `src/engine/config.mjs`
Central registry of all game definitions and tunable balance parameters:
- `GAME_VERSION = '1.0.0'`: SemVer release version synced with `package.json` and displayed in the Game & Wiki headers.
- `SAVE_VERSION = 5`: Integer schema version stamped onto encoded saves (`AF5:...`).
- `FORGE_TIERS`: 14 cascading generator tiers (`T1` Spark Emitter through `T14` Omega Singularity) with `baseCost`, `costScale`, `baseProd`, `unlockZone`, `unlockAether`, `milestoneStep`, and `milestoneMult`.
- `FOCUS_CHANNELS`: 4 NGU-style continuous training bars (`overclock`, `refining`, `harmonizing`, `probing`).
- `RIFT_STANCES` & `RIFT_SECTORS`: 4 combat formations (`balanced`, `vanguard`, `bastion`, `scavenger`) and 3 expedition routes (`core`, `nebula`, `breach`).
- `GRID_NODES`: 16 Resonance Circuit node types spanning Phases II–X (from `catalyst` and `amplifier` through `omega_relay`, `astral_prism`, `cosmic_cryo`, `timeline_anchor`, and `omega_core`).
- `INCUBATORS`: 4 multi-hour growth chambers (`forge_seed` 1h, `combat_seed` 3h, `focus_seed` 6h, `prestige_seed` 12h) with 300% over-ripening.
- `COLLAPSE_PERKS`: 9 Singularity Shards upgrades, including 3 permanent automation unlocks (`isAutomation: true`).
- `CHALLENGES`: 9 rule-twist runs across 3 tiers — Tier 1 Collapse Challenges (3), Tier 2 Ascension Trials (3), and Tier 3 Cosmic Trials (3: `cosmic_entropy`, `void_eclipse`, `omega_gauntlet`).
- `CONVERGENCE_UPGRADES`, `ETERNITY_UPGRADES`, `ETERNITY_MILESTONES`, `TRANSCENDENCE_UPGRADES`, `TRANSCENDENCE_MILESTONES`: Full upgrade & milestone tables for Prestige Layers 2, 3, and 4.
- `BALANCE`: Global constants for unlocks (through Zone 100 Spire, Zone 100 / `1e65` Transcendence, and Zone 200 Omega Victory), multi-phase Rift wall curves, Overdrive dilation, and prestige reward formulas.

### `src/engine/state.mjs` & `src/engine/migrations.mjs`
- `createInitialState(now)`: Produces a fresh, serializable plain-JSON `v5` game state with 36-cell grid arrays (`cells` and `loadouts.{push,idle,harvest}`), `transcendence`, `collapse.autoEnabled.relics`, and `seenTutorials: {}`.
- `mergeWithDefaults(raw)`: Deep-merges any partial save object with current defaults.
- `migrateSaveState(raw)`: Runs ordered pure migrations (`MIGRATIONS[1]` through `MIGRATIONS[4]`):
  - `v1 -> v2`: Expands 3×3 (9-cell) grid to 5×5 (25-cell) backing array; initializes loadouts, sectors, incubators, and eternity.
  - `v2 -> v3`: Adds `grid.thermalFlux` for Thermal Tempering.
  - `v3 -> v4`: Expands 5×5 (25-cell) grid and loadouts to 6×6 (36-cell) backing arrays; initializes `transcendence` state, `milestones.transcendenceUnlocked`, and `collapse.autoEnabled.relics`.
  - `v4 -> v5`: Initializes `seenTutorials` and marks any already-unlocked milestones (`focus`, `rift`, `grid`, `collapse`, `incubators`, `convergence`, `eternity`, `transcendence`) as seen so returning players are not spammed with popups on upgrade.

### `src/engine/grid.mjs`
- `getGridDimension(state)`: Returns `3`, `4`, `5`, or `6` depending on purchased Grid Matrix expansions (`grid_expand_4`, `grid_expand_5`, `grid_expand_6`).
- `getThermalCap(dim)`: Safe Heat caps (`6`, `11`, `18`, `27`).
- `getMaxCopiesPerNode(state)`: Base `2`, expandable up to `5` via `hollow_circuit`, 4 Transcendences, and `cosmic_entropy`.
- `evaluateGrid(state, globalGridMult)`: Two-pass evaluator resolving Spatial Boss Hazards (`solar_flare`, `cryo_lock`, `phase_storm`), Zone Flux Anomalies, Echo Mirrors, orthogonal Amplifiers/Omega Relays/Omega Cores, Thermal Load & Tempering, **Parallel Timeline II** (background `idle` loadout at 35%/65%/80%), and **Parallel Timeline III** (background `harvest` loadout at 60% alongside both `push` and `idle`).

### `src/engine/incubators.mjs`
- Advances multi-hour growth timers (including offline catch-up), computes over-ripening yield up to `300%`, handles manual harvesting, tier upgrades, and Eternity Milestone 1 (`auto_harvest`).

### `src/engine/multipliers.mjs`
Pure read-only selectors:
- `computeMultipliers(state)`: Combines Focus, Resonance Grid (including Parallel Timelines II & III), Incubators, Relic upgrades, Collapse Perks, Completed Challenges/Trials, Convergence, Eternity, and Transcendence multipliers (`essenceMult`, `coreMult`, `horizonBreakerLvl`, etc.).
- `getMaxFocus`, `getAllocatedFocusTotal`, `getUnassignedFocus`, `getFocusChannelCost`.
- `isTierUnlocked`, `getTierCost`, `getTierBulkCost`, `getTierProduction`, `getClickAether`.

### `src/engine/rift.mjs`
- `getConstructCost`, `getConstructStats`, `getEnemyStats`, `getRelicUpgradeCost`.
- Player actions: `buildConstructs`, `setStance`, `setSector`, `buyRelicUpgrade`.
- `stepRiftCombat(state, dt, mults, callbacks)`: Runs combat swings, Relic Shard drops, overkill cell skips (up to 9 cells with Omega Surge), Zone Boss clears, Challenge/Trial completion detection, and squad respawn timers.

### `src/engine/prestige.mjs`
4-Layer Prestige domain module:
- Layer 1 (**Collapse**): `canCollapse`, `getCollapseReward`, `doCollapse`, `buyPerk`, `getPerkCost`, `startChallenge`, `abandonChallenge`.
- Layer 2 (**Convergence**): `canConverge`, `getConvergenceReward`, `doConverge`, `buyMetaUpgrade`, `getMetaUpgradeCost`.
- Layer 3 (**Eternity Horizon**): `canEternity`, `getEternityReward`, `doEternity`, `buyEternityUpgrade`, `getEternityUpgradeCost`, `hasEternityMilestone`.
- Layer 4 (**Cosmic Transcendence**): `canTranscend`, `getTranscendenceReward`, `doTranscend`, `buyTranscendenceUpgrade`, `getTranscendenceUpgradeCost`, `hasTranscendenceMilestone`.

### `src/engine/engine.mjs`
- `tick(state, dtSeconds)`: Efficiently sub-steps large `dt` intervals, running Overdrive dilation → Forge cascading production → Focus training → Temporal Incubators → Rift combat → Passive prestige streams → Unlock checks → Automations (Auto-Forge, Auto-Deploy, Smart Focus, Auto-Relic Upgrades).
- `applyOfflineProgress(state, now)`: Replays up to 7 days of offline progress and awards bonus Overdrive bank charge.
- Re-exports all public functions from `multipliers.mjs`, `rift.mjs`, `prestige.mjs`, `grid.mjs`, and `incubators.mjs`.

### `src/engine/save.mjs` & `src/engine/format.mjs`
- `encodeSave(state)` / `decodeSave(raw)`: Formats saves as `AF5:<fnv1a_checksum>:<base64url_json>` and automatically runs `migrateSaveState` on import.
- `saveToCookies(state, doc)` / `loadFromCookies(doc)` / `clearSavedData(doc)`: Splits encoded saves into 2,800-byte cookie chunks with `localStorage` fallback on `file://`.
- `formatNumber` & `formatDuration`: Standard, scientific, and engineering notation formatters.

### `src/ui/` & `src/wiki/`
- `src/ui/tooltip.mjs`: Singleton 0.5s delayed tooltip engine with `refreshTooltip()` for live in-place updates while hovered.
- `src/ui/renderers.mjs`: Persistent-DOM renderers for the consolidated 5-tab layout (`Forge & Focus`, `Rift` with `Expeditions`/`Incubators` sub-tabs, `Grid`, `Prestige` with `Collapse`/`Convergence`/`Eternity`/`Transcendence` sub-tabs, and `Stats`), progressive disclosure (showing unlocked + at most 2 next locked items via `.hidden`), Automation Status Strip, live Rift Combat Breakdown Modal, and responsive side-panel scaling down to `420px`.
- `src/ui/app.mjs`: Bootstraps from cookies, handles offline welcome-back modal, feature unlock tutorial modal (`#tutorial-modal` + `?` replay buttons persisted via `state.seenTutorials`), runs 20 FPS loop, Escape/backdrop modal closing, `1–5` tab hotkeys, Buy Max handlers, and autosaves every 10s.
- `src/wiki/wikiData.mjs` & `src/wiki/wikiApp.mjs`: Single-source, spoiler-free 10-Phase Codex with live tables and `BALANCE` thresholds imported directly from `config.mjs` and free phase peeking across Phases I–X.

---

## How to Extend Aetherforge Safely

- **Adding a new Forge Tier / Perk / Challenge / Grid Node / Upgrade**:
  1. Define it in `src/engine/config.mjs`.
  2. Wire any new multiplier into `src/engine/multipliers.mjs` (or `grid.mjs` / `rift.mjs` / `prestige.mjs`).
  3. If adding state fields, bump `SAVE_VERSION`, add a migration in `src/engine/migrations.mjs`, and default it in `src/engine/state.mjs`.
  4. Update `src/wiki/wikiData.mjs` (using `minPhase` tags) and `src/wiki/wikiApp.mjs` if new tables/phases are added.
  5. Add unit tests in `test/engine.test.mjs` and verify `node --test test/engine.test.mjs` + `node sim/simulate.mjs`.
- **Adding a new UI Panel**:
  1. Add the tab button and `<section class="tab-panel">` in `index.html`.
  2. Implement a **persistent-DOM** renderer in `src/ui/renderers.mjs` (no 50ms `.innerHTML` thrashing).
  3. Wire visibility in `renderTabs` and event delegation in `src/ui/app.mjs`.
