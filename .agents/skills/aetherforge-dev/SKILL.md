---
name: aetherforge-dev
description: >-
  Topline development guide, architecture rules, tooltip-integrity guardrails, and balance-testing
  workflow for Aetherforge. Activate whenever adding features, refactoring modules, tuning game
  balance, fixing bugs, or updating documentation in the Aetherforge incremental game repository.
---

# Aetherforge Development Skill

Use this skill as the authoritative engineering runbook for developing and evolving **Aetherforge** (18-Phase Dual-Continuum Edition: Phases I–X **First Continuum** + Phases XI–XVIII **The Shattered Continuum**, Save Schema `v6`). As the project grows and expectations evolve, agents are encouraged to update this skill and `docs/` alongside code changes so documentation never drifts from reality.

---

## 1. Non-Negotiable Architecture Rules

1. **Zero-Dependency Native ES Modules**: Keep the project runnable directly in Node 20+ and modern browsers (`type="module"`) without requiring a bundler, unless the user explicitly chooses to introduce a build pipeline.
2. **Strict Engine / UI Boundary**:
   - `src/engine/` must remain **pure, deterministic, and DOM-free**. Never reference `window`, `document`, `setInterval`, `Date.now()` inside `tick()`, or `Math.random()` inside engine simulation logic.
   - Only `src/engine/save.mjs` touches `document.cookie` / `localStorage`, and `src/engine/telemetry.mjs` persists per-layer analytics exclusively to `localStorage` (**0 cookie bytes**); both must accept injectable storage/document parameters for Node unit tests.
   - `src/ui/renderers.mjs` and `src/ui/u2Renderers.mjs` must only **read** state and update DOM; state mutations happen exclusively via engine action functions called from `src/ui/app.mjs`.
3. **Persistent-DOM Rendering, Zero-Jitter Layout & Progressive Disclosure**:
   - NEVER overwrite interactive button containers with `.innerHTML` on the 50ms (`20 FPS`) tick loop — doing so breaks human clicks, 200ms holds, and live tooltips. Create elements once and patch text/classes/attributes in place.
   - **Zero-Jitter Layout Stabilization**: Reserve stable vertical heights (`min-height` and `.slot-empty` with `visibility: hidden; pointer-events: none` instead of `display: none` toggling) for Rift Enemy/Boss headers, Shattered Continuum Boss archetype previews, First Continuum Spatial Boss Hazard banners in both Rift and Grid, Rift combat/respawn notices, and Grid thermal status bars so elements below never jump (`Δ0px`) during combat or zone transitions.
   - Apply `font-variant-numeric: tabular-nums` to all live-ticking numeric counters (header resources, rates, HP bars, respawn timers, ATK/DPS readouts, tier production) to eliminate horizontal micro-jitter.
   - Keep far-future locked items uncluttered using `.hidden` progressive disclosure (show all unlocked items + at most the next 2 locked items) and maintain responsive side-panel support with **0 horizontal overflow** down to `480×800`.
   - Tooltips (`src/ui/tooltip.mjs`) use a `500ms` (`0.5s`) hover delay and call `refreshTooltip()` each render tick so visible tooltips stay live without flickering.
4. **Single Source of Truth for Balance**:
   - All numeric constants, cost curves, unlock thresholds, tiers, perks, grid nodes, incubators, armaments, modulators, sentinel milestones, challenges, and prestige upgrades live in `src/engine/config.mjs` (First Continuum) and `src/engine/u2Config.mjs` (Shattered Continuum).
   - Never duplicate cost, wall, or multiplier formulas in UI code — always import selectors and breakdown objects from `src/engine/engine.mjs`, `multipliers.mjs`, `rift.mjs`, `prestige.mjs`, `u2Engine.mjs`, and `u2Grid.mjs`.
5. **Tooltip & Copy Integrity Rule (NON-NEGOTIABLE)**:
   - **Derive, Never Hardcode**: UI tooltips and modals MUST derive balance numbers, bonus percentages, and item lists from shared engine/config constants and selectors (e.g., `computeMultipliers()`, `computeU2Multipliers().breakdown`, `getU2EnemyStats().walls`, `U2_AUTO_ARMAMENT_MODES`, `VOID_HERMIT_ISOLATED_BONUS`) instead of hardcoding values that drift on balance edits.
   - **Co-Located Updates**: Whenever a mechanic, formula, softcap, cap, unlock condition, or reset rule changes in `src/engine/`, update its config `desc`, UI tooltips (`index.html`, `src/ui/renderers.mjs`, `src/ui/u2Renderers.mjs`, `src/ui/tutorials.mjs`), and Codex Wiki (`src/wiki/wikiData.mjs`) in the **same change**.
   - **`"Clear Zone X"` vs `"Reach Zone X"` Precision**: Match wording strictly to the underlying condition in code — use `"Clear Zone X"` for `maxZoneRun >= X` / `maxZoneAll >= X` / `zone > X` checks, and reserve `"Reach Zone X"` strictly for arrival checks (`zone >= X`, e.g., Auto-Nebula).
   - **Concise Surface, Formula-Rich Hover (No Qualitative-Only Hover Rule)**: Keep primary labels/cards clean and scannable, but **NEVER leave a scaling perk, upgrade, or armament with a qualitative-only hover tooltip** (especially any using qualitative verbs like `weakens`, `flattens`, `reduces`, or `mitigates` — or a bare `Cost:` line!). Every scaling item (`maxLevel > 1`) MUST display its exact engine-derived formula (including step, cap/floor, and wall/cost-scale reduction) and a live **`Now → Next`** preview on hover (`dataset.tipFormula`, `0.5s` delay), enforced by automated hover-formula assertions in `test/ui.test.mjs`.
   - **Zero Internal/Meta Copy**: Player-facing strings (engine `desc`, UI tooltips, tutorials, and Codex Wiki) MUST NEVER contain internal shorthand (`U1`, `U2`, `U3`, `Universe I/II/III`) or real-world time-horizon labels (`90-day`, `3-month`, `three-month`, `multi-week`). Always use in-flavor naming: **First Continuum**, **The Shattered Continuum**, and **The Sovereign Expanse**.
   - **Automated Guardrail Tests**: Keep the Tooltip & Copy Guardrail tests in `test/engine.test.mjs` and the live Hover-Formula Guardrail assertions in `test/ui.test.mjs` passing on every change (zero banned internal/meta terms, zero `undefined`/`NaN`/`[object Object]`, valid ID cross-references, non-empty `desc` on every config entry, and live `→` / formula detail on every visible scaling perk).
6. **Strict Forward-Only Save Compatibility (NON-NEGOTIABLE)**:
   - **Updates MUST NEVER break pre-existing player saves** (cookie saves or exported strings from any earlier version).
   - Whenever adding or restructuring state fields:
     1. Increment `SAVE_VERSION` in `src/engine/config.mjs` (currently `6`).
     2. Add an ordered migration step in `src/engine/migrations.mjs` (`MIGRATIONS[prevVer]`).
     3. Update BOTH `createInitialState()` and `mergeWithDefaults()` in `src/engine/state.mjs`.
     4. Preserve frozen legacy save fixture tests (`v1`, `v2`, `v3`, `v4`, `v5 → v6`) in `test/engine.test.mjs` verifying migration & ticking.
   - Keep cookie autosaving chunked (`af_save_0`, `af_save_1`, ...) under 4 KB per cookie, keep heavy analytics/telemetry history in `localStorage` only (`telemetry.mjs`), and preserve `AF<ver>:<checksum>:<base64url>` validation in `src/engine/save.mjs`.
7. **Mandatory Wiki Maintenance (`src/wiki/wikiData.mjs`)**:
   - The in-game Codex Wiki (`wiki.html`) is **single-source and phase-gated** across **Phases I–XVIII** (`I–X` First Continuum + `XI–XVIII` Shattered Continuum) via `minPhase` tags on topics and sections (plus dynamic reference tables pulled directly from `config.mjs` and `u2Config.mjs`), with free peeking across all 18 phases.
   - **NEVER duplicate articles per phase.** Always add or update `minPhase`-tagged sections inside `src/wiki/wikiData.mjs`.
   - **MUST KEEP UP TO DATE**: Every feature, mechanic, balance shift, or strategy change MUST include a corresponding update to `src/wiki/wikiData.mjs` so the player-facing Wiki never goes stale.
8. **Branch, Merge & Push Rule (NON-NEGOTIABLE)**:
   - Perform all development on `dev` or feature branches — keep `main` clean as the deployed GitHub Pages branch.
   - **NEVER merge into `main` or push to `origin` unless the user explicitly asks to merge or push.**
9. **Version, Cache-Busting Importmap & CHANGELOG Release Checklist**:
   - Maintain `GAME_VERSION` in `src/engine/config.mjs` in sync with `"version"` in `package.json` (displayed in both the Game header and Wiki header).
   - Maintain `CHANGELOG.md` in Keep a Changelog format: log ongoing work under `## [Unreleased]`, and cut a dated release section whenever bumping the version.
   - **Importmap Cache-Busting (`?v=`)**: Whenever cutting a release, bump the `?v=<version>` query strings across **every** `<script type="importmap">` entry (and CSS/script links) in **both `index.html` and `wiki.html`** — including `telemetry.mjs`, `u2Config.mjs`, `u2Engine.mjs`, `u2Grid.mjs`, `u2Renderers.mjs`, `tutorials.mjs`, etc. — so GitHub Pages browsers never mix cached and new ESM modules.
10. **Principled Simulation & Grid-Optimization Invariants**:
   - **Activity Period Is the Sole Constraint**: In `sim/u2_sim.mjs` and `sim/u3_sim.mjs`, the player's check-in cadence (`intervalHrs`: `5m`, `10m`, `15m`, `30m`, `Std 2h`, `Idle 4h`) is the only behavioral constraint; everything else (prestige timing, currency allocation, Modulator pairing, Parallel Circuit loadouts, Rift sector/stance, Trials, automation sliders) is optimized to finish as fast as possible.
   - **Zero Arbitrary Wall-Clock Floors + Cadence-Invariant Climb-Knee Guards**: Keep `minVoidHrs = minFractureHrs = minReckonHrs = intervalHrs` (never add artificial `1h`/`3h` floors), and guard gain-threshold spike resets / Trial entries with sustained rate rollover (`curRatePerHr <= 0.85 * peakRatePerHr`) OR fixed-chunk slowdown (`lastChunkZones <= 1` in a constant `300s` chunk) so active climbs never cut themselves short and high-frequency sampling never causes transient-spike spam resets.
   - **Structural Multi-Cell SA + Coordinate-Descent Polish**: Optimize Astral & Sovereign Circuits with `void_hermit`/`void_monolith` moat carving, 2-cell joint moves, Row/Column swaps, thermal-balance moves, explicit empty-cell (`-`) exploration, deterministic post-SA coordinate-descent + pairwise-swap polish, and optimal Parallel Astral Circuits II/III Push loadout slotting.
   - **Mandatory 6-Profile Monotonicity Gate**: Total completion time MUST satisfy `Active 5m <= Active 10m <= Active 15m <= Active 30m <= Std 2h <= Idle 4h` (with 0 `NaN`/`Infinity` anomalies). **Any cadence inversion signals a bot heuristic bug to diagnose and fix before tuning engine balance!**
11. **Cross-Continuum Parity & Adapter Contract (NON-NEGOTIABLE)**:
   - **Adapter Dispatch Only (`src/ui/continuumAdapters.mjs`)**: All shared Continuum actions in `src/ui/app.mjs` (Forge condense/buy/buy-all, Rift construct/stance/sector/Auto-Nebula/Overdrive, Grid cells/place/swap/clear/loadouts/blueprints/synergy, Challenges/Trials, Panel Renderers, and Tab Hotkeys) MUST dispatch through `getContinuumAdapter(state)` / `CONTINUUM_ADAPTERS[state.universe]` — **NEVER** use scattered `isU2() ? u2Fn : u1Fn` fallthrough ternaries that silently break when a new Continuum is added. `getContinuumAdapter(state)` throws loudly if `state.universe` is unknown or any `ADAPTER_REQUIRED_KEYS` method is missing.
   - **Shared Parameterized UI Contract (`test/ui.test.mjs`)**: Every Continuum (`[U1, U2, U3]`) MUST pass the shared parameterized UI parity contract loop in `test/ui.test.mjs` verifying identical baseline ergonomics across all Continua.
12. **Adversarial Invariant & Exploit-Probe Testing (NON-NEGOTIABLE)**:
   - Every new mechanic, upgrade board, preset codec, stance/loadout swap, or prestige/reward loop MUST include adversarial exploit-probe tests in `test/engine.test.mjs` verifying:
     1. **Resource Conservation & Anti-Arbitrage**: Deterministic fuzz sequences of place / upgrade / overwrite / swap / clear / preset-import MUST conserve exact spent currency (`startingCurrency - currentCurrency === exactSumOfBoardUpgradeCosts`, zero `totalEarned` inflation, zero cheap-to-expensive upgrade transfer).
     2. **HP & Enemy-HP Clamping Across All Swaps**: Every Stance, Warden/Sentinel Discipline, Grid/Loadout, or Rift Sector swap MUST enforce `0 <= constructHp <= maxHp` immediately and refresh enemy HP on immediate sector swaps (preventing HP-overflow or 1-HP loot cheesing).
     3. **Preset-Import & Trial Sanitization**: Blueprint/preset imports (`AFG1:`/`AFG2:`/`AFG3:`/`AFC3:`/`AFA3:`) and loadout loads MUST reject locked nodes/rings, duplicate unique bodies, copy-cap overflows, out-of-bounds dimensions, and active Trial dimension/equipment/Overdrive/Discipline restrictions.
     4. **Anti-Double-Claim & Unlock Enforcement**: Re-clearing zones (e.g. in `Relic Nebula`) MUST never double-bank per-zone prestige currencies or double-award first-clear Boss XP; locked Perks/Upgrades MUST reject direct purchase calls; prestige resets MUST clear run state cleanly with zero double-claim.

### Pre-Release Cross-Continuum Parity Checklist
Before cutting any release or adding a new Continuum/tab, verify all 8 items across **First Continuum**, **Shattered Continuum**, and **The Sovereign Expanse**:
- [ ] **Forge**: Milestone progress bars (`.tier-milestone-bar .tier-milestone-fill`), next-locked preview, `.tier-prod` readouts, and Buy-All (`M` hotkey + button).
- [ ] **Rift**: Auto-Nebula target zone (`#auto-nebula-row`), Combat Breakdown modal (`.breakdown-row`, Drops/XP/Mechanics, 0 NaN), and Armaments Buy All Max (where applicable).
- [ ] **Grid & Minigame Boards**: Drag-and-drop cell↔cell swap, cell→empty move, palette→cell drop, right-click clear, Clear button, and synergy/flow SVG traces.
- [ ] **Automation Strip**: Independent toggles (e.g., `Auto-Forge` separate from `Auto-Deploy`) with accurate live state badges.
- [ ] **Prestige Modals**: Confirmation dialog (`requestPrestige()`) with exact Rewards, Resets, Keeps, Trial-abort warnings, Cancel safety, and Confirm execution.
- [ ] **Hotkeys**: Tab switching (`1–5` in U1/U2, `1–7` in U3), `M` (Buy All), `O` (Overdrive), `Space` (Condense Aether), `Escape` (close modal).
- [ ] **Tooltips & Copy**: 0 `undefined`/`NaN`/`[object Object]`, 0 banned internal/meta terms, 0 unstyled default-white buttons.
- [ ] **Responsive & Runtime Health**: `0px` horizontal overflow at `480×800`, 26-Phase Wiki (`39` blueprints, 0 Meltdowns), and `0` console/page/HTTP errors.

---

## 2. Module Map (Where Code Belongs)

### Core Engine (`src/engine/`)
- `src/engine/config.mjs` — First Continuum balance data (`SAVE_VERSION = 6`, `GAME_VERSION`), 14 tiers (`T1`–`T14`), 4 focus channels, 3 rift sectors, 16 grid nodes, 4 incubators, perks, 9 challenges/trials, and Convergence / Eternity / Transcendence upgrades & milestones.
- `src/engine/u2Config.mjs` — Shattered Continuum (Phases XI–XVIII) balance data: 8 Astral Tiers (`A1`–`A8`), 4 Void Armaments (`U2_ARMAMENTS`), `U2_AUTO_ARMAMENT_MODES`, 5 Chassis Evolutions (`Mk.I`–`Mk.V`), Astral Sentinel aura stances & milestones, 4 rotating Boss archetypes, 4 Astral Modulators (`U2_MODULATORS`), 16 geometric Astral Circuit nodes (`U2_GRID_NODES`, `VOID_HERMIT_ISOLATED_BONUS`), Void Collapse / Astral Fracture / Singularity Reckoning upgrades & milestones, 7 Walls (`Z15`–`Z200`), and Cosmic Trials.
- `src/engine/state.mjs` — `v6` dual-continuum state shape (First Continuum 36-cell grids + `u2` Shattered Continuum 49-cell grids, loadouts, armaments, modulators, sentinel, prestiges, `activeUniverse`, `seenTutorials`), factory, deep-clone, and defaults merger.
- `src/engine/migrations.mjs` — Ordered forward-only save migrations (`v1 → v2` 3×3→5×5 + loadouts/eternity, `v2 → v3` Thermal Flux, `v3 → v4` 5×5→6×6 + Transcendence + Auto-Relics, `v4 → v5` `seenTutorials` backfill, `v5 → v6` Shattered Continuum `u2` sub-state initialization).
- `src/engine/grid.mjs` — First Continuum dynamic 3×3 / 4×4 / 5×5 / 6×6 Resonance Grid with Thermal Load & Tempering, Spatial Boss Hazards, Zone Flux Anomalies, Echo Mirrors, `AFG1:` blueprints, Loadouts, and Parallel Timelines II & III.
- `src/engine/u2Grid.mjs` — Shattered Continuum 3×3 through 7×7 Astral Thermal Circuit with two-sided Thermal Load (Overheat penalty + Thermal Throttling at `Heat >= +6` vs Cryo-Superconductivity at `Heat <= -3` to `-6`), 16 geometric nodes (Cryo Sinks, Void Hermits, Diagonal Prisms, Line Resonators, Phase Inverters, Void Bridges, Sentinel Beacons, Entropy Hearts), `AFG2:` blueprints, and Parallel Astral Circuits II & III.
- `src/engine/incubators.mjs` — First Continuum multi-hour/overnight Temporal Incubators (over-ripening up to 300% & Eternity auto-harvest).
- `src/engine/multipliers.mjs` — Pure read-only derivation of First Continuum multipliers (`forgeMult`, `combatMult`, `essenceMult`, `coreMult`, etc.), focus capacities, and Forge math.
- `src/engine/rift.mjs` — First Continuum Rift combat, branching Rift Sectors (`core`, `nebula` instant swap, `breach`), Construct stats, multi-phase walls (Z9, Z25, Z68, Z100, Z165), Stances, and Relic Shard upgrades.
- `src/engine/prestige.mjs` — First Continuum 4 Prestige layers (Collapse, Convergence, Eternity Horizon, Cosmic Transcendence) and 9 Challenges/Trials.
- `src/engine/u2Engine.mjs` — Shattered Continuum tick, Forge, Construct scaling (including post-45 scaling), wall-coupled Enemy HP & ATK scaling (`enemyAtkHpRatio`), 4 rotating Boss archetypes, Void Armaments & Auto-Armaments, Astral Modulators & Auto-Modulators, Astral Sentinel (first-Boss-clear XP gating), Void Collapse / Astral Fracture / Singularity Reckoning prestiges, and `computeU2Multipliers(state)` / `getU2EnemyStats(state)` breakdowns.
- `src/engine/telemetry.mjs` — Unified Per-Layer Prestige Cycle Analytics (`localStorage`-only, 0 cookie bytes): tracks continuous `cycleSec`, `subCount`, `◆` sub-prestige markers, and up to 20 archived cycles per Prestige layer across both Continua.
- `src/engine/format.mjs` — Shared number, duration, and rate formatting helpers.
- `src/engine/engine.mjs` — Unified `tick()` dispatcher, `applyOfflineProgress()` (up to 7 days), Forge/Focus/Grid/Loadout/Overdrive actions, continuum switching, and public re-exports.
- `src/engine/save.mjs` — Checksummed `AF6:...` export/import encoding and chunked cookie persistence.

### UI & Codex Wiki (`src/ui/`, `src/wiki/`)
- `src/ui/tooltip.mjs` — 0.5s delayed singleton tooltip with live `refreshTooltip()`.
- `src/ui/tutorials.mjs` — Feature unlock tutorial definitions & replayable `?` modal content.
- `src/ui/renderers.mjs` — First Continuum persistent-DOM renderers, unified Stats/Analytics SVG Graphs (`Cycle Time` ↔ `Zones / # Prestiges`, `Linear / Log`), grouped 2-column `ATK | HP` Combat Breakdown Modal, progressive disclosure, Automation Status Strip, and Zero-Jitter layout slots.
- `src/ui/u2Renderers.mjs` — Shattered Continuum persistent-DOM renderers (Forge, Astral Rift, Armaments, Modulators, Sentinel, Astral Circuit, Prestiges, Trials, Combat Breakdown) deriving tooltips & numbers directly from `u2Config.mjs` / `u2Engine.mjs` / `u2Grid.mjs`.
- `src/ui/u3Renderers.mjs` — Sovereign Expanse persistent-DOM renderers (14 Forge Tiers, Rift & 12 Super-Bosses, Sovereign Warden, 3-Regime Thermal Circuit, Harmonic Prism Conduit, Stellar Astrolabe live SVG clockwork, Sovereign Ascension & Perks, Combat Breakdown).
- `src/ui/continuumAdapters.mjs` — Single-source `CONTINUUM_ADAPTERS` registry (`1`, `2`, `3`), `ADAPTER_REQUIRED_KEYS`, and fail-loud `getContinuumAdapter(state)` unifying all shared Continuum actions, renderers, and hotkeys (zero `isU2() ? u2 : u1` fallthroughs).
- `src/ui/app.mjs` — App bootstrap, 20 FPS loop, cookie autosave timer, tutorial modal, Escape/backdrop modal logic, `1–7` tab hotkeys, `M`/`O`/`Space` hotkeys, drag-and-drop & event delegation dispatching through `getContinuumAdapter(state)`.
- `src/wiki/wikiData.mjs` & `src/wiki/wikiApp.mjs` — Single-source 26-Phase Codex Wiki (`I–XXVI`) with free phase peeking, live `config.mjs` / `u2Config.mjs` / `u3Config.mjs` tables, and interactive visual `AFG1:` / `AFG2:` / `AFG3:` / `AFC3:` / `AFA3:` blueprint cards.

### Simulation & Testing (`sim/`, `test/`)
- `sim/simulate.mjs` — First Continuum 100-day Human-Schedule simulator (active first 20m → hourly check-ins 16h/day + 8h sleep) asserting calm early onboarding, Zone 200 Omega Victory between Day 70–96, every phase ≤ 14 days, and 0 NaN/Infinity anomalies.
- `sim/u2_sim.mjs` — Shattered Continuum 6-profile multi-cadence benchmark (`5m`, `10m`, `15m`, `30m`, `Std 2h`, `Idle 4h`) verifying Phases XI–XVIII progression through Astral Zone 200, strict monotonicity, every `Std 2h` phase ≤ 14 days, and 0 NaN/Infinity anomalies.
- `sim/u3_sim.mjs` — Sovereign Expanse 6-profile high-level simulator verifying Phases XIX–XXVI (`Z1–300`), 3-Regime Thermal Polarity, 7/7 Conduit diversity, Dynamic-Transit Unique-Body Astrolabe, Anti-Swap Invariant (`r = 1.08`), strict monotonicity, every `Std 2h` phase ≤ 14 days, and 0 NaN/Infinity anomalies.
- `test/engine.test.mjs` — Deterministic engine unit tests including frozen `v1`–`v6 → v7` legacy save fixtures, all 3 Continua mechanics, and automated Tooltip & Copy Guardrail tests.
- `test/ui.test.mjs` — **Mandatory Automated Browser UI Interaction & Regression Suite** (`npm run test:ui` / `node --test test/ui.test.mjs`) spinning up an ephemeral local HTTP server + headless Chromium/CDP to verify real user interactions across **all 3 Continua**: Grid drag-and-drop/swap & right-click clear, Harmonic Prism Conduit drag-and-drop/swap (preserving tile levels), Stellar Astrolabe controls, Prestige Confirmation modals, Combat Breakdown modals, hotkeys (`1–7`, `M`, `O`, `Space`), `wiki.html` 26-phase/39-blueprint rendering, 0 unstyled buttons, 0 tooltip regressions, 0 horizontal overflow at `480×800`, and 0 console/page/HTTP errors.

For full details, see `docs/ARCHITECTURE.md` and `docs/BALANCE_AND_SIMULATION.md`.

---

## 3. Standard Development & Verification Workflow

Every non-trivial change MUST follow this loop before finishing:

1. **Design & Scope**: Identify which domain module owns the logic (`config`, `u2Config`, `multipliers`, `rift`, `prestige`, `grid`, `u2Grid`, `incubators`, `u2Engine`, `telemetry`, `migrations`, `engine`, `ui`, or `wiki`). Avoid bloating `engine.mjs` or `app.mjs` — extract a focused module if a domain grows past ~300 lines.
2. **Implement (Co-Located)**:
   - Update `config.mjs` / `u2Config.mjs`, `state.mjs`, and `migrations.mjs` first if adding new content or state fields.
   - Implement pure engine logic and export any shared constants/selectors needed by UI tooltips.
   - Wire persistent-DOM, zero-jitter UI rendering in `renderers.mjs` / `u2Renderers.mjs` and event handling in `app.mjs`.
   - Update `src/wiki/wikiData.mjs` / `src/wiki/wikiApp.mjs` and `CHANGELOG.md` `[Unreleased]` in the same change.
3. **Run Unit, Guardrail & Automated Browser UI Tests (MANDATORY BEFORE EVERY RELEASE)**:
   ```powershell
   node --test test/engine.test.mjs
   node --test test/ui.test.mjs
   ```
   (Or run both together via `npm run test:all`.)
   - Add new engine tests in `test/engine.test.mjs` for every new mechanic, edge case, tooltip constant, or migration step.
   - Add new browser interaction tests in `test/ui.test.mjs` whenever adding or modifying UI controls, drag-and-drop/swap handlers, modals, hotkeys, or Continuum-specific tabs so interactive regressions are caught automatically before release.
4. **Run Balance & Pacing Simulations** (whenever touching balance or progression):
   ```powershell
   node sim/simulate.mjs
   node sim/u2_sim.mjs
   node sim/u3_sim.mjs
   ```
   - Verify **zero `NaN`/`Infinity` anomalies**.
   - First Continuum: Zone 200 Omega Victory lands in Day 70–96 and every phase ≤ 14 days.
   - Shattered Continuum & Sovereign Expanse: Clear Zone 200 / Zone 300 cleanly across all 6 cadences (`5m`, `10m`, `15m`, `30m`, `Std 2h`, `Idle 4h`) with **100% strict monotonicity** (`5m <= 10m <= 15m <= 30m <= Std 2h <= Idle 4h`) and every individual phase ≤ `14.0 days` on `Std 2h`. Any monotonicity inversion must be fixed in the sim heuristic before tuning engine balance.
5. **Visual / Browser Sanity Check** (for major visual / layout changes beyond `test/ui.test.mjs`):
   - Serve via `node server.mjs` (`http://127.0.0.1:4173`) and visually inspect live rendering, `Δ0px` layout stability across Boss/Hazard transitions, persistent-DOM click holds, live tooltips, and cookie + `localStorage` persistence.
6. **Keep Docs & This Skill Current**:
   - Update `docs/ARCHITECTURE.md`, `docs/BALANCE_AND_SIMULATION.md`, `README.md`, or this `SKILL.md` whenever module boundaries, prestige layers, or pacing targets change.

---

## 4. Common Pitfalls to Avoid

- **Hardcoded UI Tooltips**: Never hardcode balance numbers, bonus percentages, or armament lists in `renderers.mjs` / `u2Renderers.mjs`; derive them from `config.mjs` / `u2Config.mjs` constants and engine selectors so tooltips cannot drift.
- **Layout Jitter (`display: none` Toggling)**: Never toggle `.hidden` (`display: none`) on transient Rift/Grid banners (Boss hazards, Boss archetype previews, respawn notices) inside an active Continuum — reserve height with `.slot-empty` (`visibility: hidden`) and fixed `min-height`.
- **Cascading Generator `Infinity` Explosions**: Never apply full `forgeMult` equally to all cascading tiers, and ensure higher tiers have steeper `costScale` than their per-10 `milestoneMult` gain. Always verify with `sim/simulate.mjs` and `sim/u2_sim.mjs`.
- **50ms `.innerHTML` Thrashing**: Never rebuild interactive button containers via `.innerHTML` inside the tick loop; use persistent DOM nodes.
- **Breaking Cookie Limits**: Never store telemetry/analytics history in cookies (keep `telemetry.mjs` `localStorage`-only), and always route saves through chunked `saveToCookies()` in `src/engine/save.mjs`.
- **Stale Importmap Cache-Busters**: Never cut a release without bumping `?v=` across all `<script type="importmap">` entries in both `index.html` and `wiki.html`.
- **Breaking Old Saves**: Never assume a newly added field exists on a loaded save; always bump `SAVE_VERSION`, add a migration in `migrations.mjs`, default it in `mergeWithDefaults()`, and keep frozen legacy fixture tests green.
