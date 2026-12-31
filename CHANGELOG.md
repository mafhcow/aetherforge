# Changelog

All notable changes to **Aetherforge** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [4.3.1] - 2026-12-30

### Fixed
- **Shared Cross-Continuum Combat & Grid Primitives (`src/engine/combatLoop.mjs`, `src/engine/gridShared.mjs`, `engine.mjs`, `rift.mjs`, `grid.mjs`, `u2–u4`, `index.html`, `wiki.html`, `test/engine.test.mjs`)**: Extracted shared `runSubstepped()`, `consumeRespawnTimer()`, `consumeAttackSwings()`, `clampConstructHp()`, `applyStanceChange()`, `applySectorChange()`, `applyAutoNebulaZone()`, and `computeOfflineWindow()` into `combatLoop.mjs`, plus square-grid remapping, swapping, loadout saving, and blueprint encoding into `gridShared.mjs` across all 4 Continua — fixing U3/U4's `400`-swing offline throttling and respawn early-return bugs, normalizing `elapsedSec` across all offline reports, and adding parameterized `[U1, U2, U3, U4]` parity & unit tests.

## [4.3.0] - 2026-12-30

### Fixed
- **Mobile Background & Screen-Off Time Advancement (`src/ui/app.mjs`, `test/engine.test.mjs`, `test/ui.test.mjs`)**: Replaced the `1.0s`-clamped `performance.now()` tick loop with wall-clock `Date.now()` catch-up (`advanceToNow()`) synced to `state.lastTickAt`, paused background interval ticking while `document.hidden`, and wired `visibilitychange`, `pagehide`, `pageshow`, and `focus` handlers so switching tabs or locking a phone advances time accurately (seamless `tick()` catch-up under `60s` without interrupting Overdrive, and full `applyOfflineProgress()` + welcome-back modal at `>= 60s`), with backwards clock-skew protection and automated engine/browser tests.

## [4.2.1] - 2026-12-27

### Changed
- **Top 5 Ranked Smart Perk Hints (`src/engine/u4Engine.mjs`, `src/ui/u4Renderers.mjs`, `styles.css`)**: Upgraded Smart Hints to highlight the Top 5 highest-ROI Axiom Perks (`#1` primary emerald/amber glow + `#2–#5` subtle alternative badges) so players always have clear alternatives if they choose to skip `#1`.
- **Smart ROI Auto-Perks & Auto-Vault (`src/engine/u4Engine.mjs`, `src/engine/u4Config.mjs`, `src/ui/u4Renderers.mjs`, `sim/u4_sim.mjs`)**: Upgraded `Auto-Axiom Perks` and `Auto-Vault Blessings` to use the shared smart ROI + lookahead-saving recommenders instead of naive cheapest-buy — holding Shards for higher-ROI perks (within your `%` budget) and holding Vault Essence for higher-ROI blessings or zone-unlocked Vault Stage expansions, with updated perk and header pill tooltips.

## [4.2.0] - 2026-12-27

### Added
- **Axiom Perks Smart Hints Toggle (`src/engine/u4Engine.mjs`, `src/ui/u4Renderers.mjs`, `index.html`, `styles.css`)**: Added an opt-in `Smart Hints: OFF` toggle next to `Show Maxed` on the Axiom Perks panel that highlights the highest-ROI next perk to buy now (`★ Recommended` / `★ Quick Buy`, green) or save Shards toward (`★ Save (XX%)` / `★ Save Target`, amber) using the same marginal log-ROI + lookahead-saving model as the simulator (including exact Flux Manifold→Grid/Armament/Vault compounding and hard-cap awareness).
- **Persistent Perk Filter Toggles (`src/engine/state.mjs`, `src/ui/app.mjs`, `src/ui/continuumAdapters.mjs`)**: Persisted `Show Maxed` (U3 & U4) and `Smart Hints` (U4, default `OFF`) inside `state.settings` with immediate save on toggle so they retain across page refreshes and save/load cycles.

### Changed
- **Post-Z120 Axiom Citadel Rebalance (`src/engine/u4Config.mjs`, `src/engine/u4Engine.mjs`)**: Kept Z1–Z120 100% untouched while rebalancing Z121–Z240 enemy scaling (`1.38/1.32` across Z121–220, `1.205/1.165` across Z221–240) and post-Z120 perk costs (`vault_mastery`, `axiom_conduit_amp`, `grid_expand_7_u4`, `sovereign_theorem`, `crown_resonance`, `axiom_apotheosis`) so Phases XXXI–XXXIV replicate Phase XXX's pacing under optimal perk & Vault prioritization (`61.0d` Active 5m, `76.8d` Active 30m, `149.4d` Std 2h, `231.5d` Idle 4h; all 4 sim gates PASS).
- **Upgraded U4 Simulator (`sim/u4_sim.mjs`)**: Replaced naive cheapest-buy perk and Vault Blessing loops with shared marginal log-ROI + lookahead-saving buyers (including saving Vault Essence for zone-unlocked Vault Stage Expansions).

## [4.1.2] - 2026-12-27

### Added
- **Part 4 Tutorials & Help Replay Buttons (`src/ui/tutorials.mjs`, `src/ui/app.mjs`, `index.html`)**: Added dedicated Axiom Citadel guides (`first_u4`, `u4_grid`, `u4_manifold`, `u4_vault`, `u4_realignment`), wired `?` tutorial replay buttons onto Axiom Realignment, The Flux Manifold, and The Tessellation Vault, and routed U4 tab triggers cleanly.

### Fixed
- **Part 4 Tooltip & Copy Audit (`src/engine/u4Config.mjs`, `u4Engine.mjs`, `u4Vault.mjs`, `src/ui/u4Renderers.mjs`, `src/ui/app.mjs`, `index.html`)**: Audited and corrected inaccurate or underspecified tooltips across all Axiom Citadel systems with zero game-engine balance changes — including Row-Clear Cache vs. fixed stat upgrade wording, the `0.25×` Circuit reward dampening factor, `4×` Axiom Cache cap notes, `0.25×` Meltdown floor, `50%` Barrier cap, Super-Boss total HP/ATK multipliers and perk unlocks, Armament `armEff` scaling, Warden Power (`0.30`), Overdrive (`2.0×`) & hotkey hints (`1–7`, `R`), capped Aegis Sink `Mit`/`Ward` readout, live `Momentum Tube` streak multiplier and unpowered pipe fallback, Manifold outer-ring Super-Boss unlock milestones, and Vault Bridge/Cross Aura reasons & covering-plate socket rules.
- **Cross-Continuum Shared-DOM Leak Fixes (`src/ui/renderers.mjs`, `u2Renderers.mjs`, `u3Renderers.mjs`, `u4Renderers.mjs`, `src/ui/app.mjs`)**: Prevented Axiom Citadel UI state (`#btn-overdrive.disabled`, `#cb-loot-title`, `#u3-thermal-gauge` tooltip, `#u3-loadout-bar` titles, `#chal-confirm-reset-note`, and shared blueprint modal copy) from leaking when switching back to earlier continua.

## [4.1.1] - 2026-12-27

### Added
- **Warden / Sentinel XP Per-Reset Analytics Graph (`src/engine/telemetry.mjs`, `u2Engine.mjs`, `u3Engine.mjs`, `u4Engine.mjs`, `src/ui/renderers.mjs`)**: Added per-reset XP telemetry (`xp_u2`, `xp_u3`, `xp_u4`) and a `Warden XP` (`Sentinel XP` in U2) metric tab on the Stats page with full `Cycle Time` / `Zones` X-axis support and KPI pills. In U2, cycles archive and reset on any prestige (Void Collapse, Astral Fracture, or Singularity Reckoning).
- **Unified Y-Axis `Per Hr` / `Cumulative` Toggle (`index.html`, `styles.css`, `src/ui/app.mjs`, `src/ui/renderers.mjs`)**: Collapsed separate `Prestige / Hr` and `Cumulative Prestige` buttons into a single `Prestige` metric plus a shared `Y-Axis: Per Hr | Cumulative` toggle inside the chart frame for both Prestige and Warden/Sentinel XP.
- **Part 4 Combat Breakdown: Enemy Stat & Base Loot Breakdown (`src/engine/u4Engine.mjs`, `src/ui/u4Renderers.mjs`)**: Populated the Enemy HP/ATK scaling breakdown table (Base Zone/Cell, Cell/Boss/Super-Boss multipliers, Axiom Barrier, Citadel Boss Modifiers, and Challenge effects) and added `Base Zone Dust` and `Base Zone Shards` rows to the Loot & Drops section.

### Fixed
- **Part 4 Combat Breakdown & Telemetry Fixes (`src/engine/engine.mjs`, `src/ui/u4Renderers.mjs`)**: Fixed `bossDmgMult` / `barrierDmgMult` property references in the U4 Construct Breakdown modal and fixed `getCycleMetricForLayer` in `engine.mjs` so U4 resolves `axiom_shards` metadata and `u4.runTime` instead of falling back to U1.

## [4.1.0] - 2026-12-27

### Added
- **Optimization Rigor & Mandatory Manual Wiki Audit Standard (`docs/ARCHITECTURE.md`, `docs/BALANCE_AND_SIMULATION.md`)**: Documented non-negotiable solver engineering rules (structural placement constraints, dead-node penalties, multi-cell SA + 2-stage deterministic polish, cross-profile memoized sim budgets) and mandatory manual agent auditing for all final Codex Wiki blueprints.
- **Automated U4 Wiki Blueprint Quality Gate (`test/engine.test.mjs`)**: Added permanent CI assertions verifying all U4 Wiki grids have 0 off-rim Perimeter Anchors, 0 row-0 Thermal Inverters, 0 dead link-dependent nodes, 0 copy-cap violations, 0 Meltdowns, and exact `AFG4` string/array sync.

### Changed
- **Upgraded Axiom Circuit Grid Solver (`sim/u4_solvers.mjs`, `sim/u4_sim.mjs`)**: Enforced rim-only `perimeter_anchor` and `r > 0` `thermal_inverter` placement constraints, added dead-node penalties and secondary stat tie-breakers, added 2-cell simultaneous SA mutations and deterministic 2-cell swap polish, and increased `sim/u4_sim.mjs` grid solver budget from `2×220` to `10×1,000` with a shared `GLOBAL_GRID_CACHE` (reducing 6-profile expected Z240 times by ~27–31%: `53.98d < 56.81d < 59.61d < 77.13d < 156.67d < 262.17d`).
- **Audited Part 4 Codex Wiki Grids (`src/wiki/wikiData.mjs`)**: Replaced `u4_z120_harvest` (`4.79× → 6.19×` Shards, fixing off-rim dead anchor), `u4_z210_push` (`10.22× → 14.92×` ATK), and `u4_z210_harvest` (`6.54× → 8.61×` Shards) with manually audited 0-dead-node blueprints.

### Fixed
- **Long-Session Memory & Allocation Optimization (`src/engine/u4Manifold.mjs`, `u4Vault.mjs`, `u4Grid.mjs`, `src/ui/app.mjs`, `tooltip.mjs`, `u2Renderers.mjs`, `u3Renderers.mjs`, `u4Renderers.mjs`)**:
  - Added single-entry memoization to `evaluateU4Manifold`, `evaluateU4Vault`, and `evaluateU4Grid` to eliminate 100Hz `Float64Array`/`Map`/`Set` allocation churn (6× faster U4 20k-tick benchmark: `763.6ms → 126.8ms`).
  - Eliminated 20Hz `.innerHTML` detached DOM/SVG node churn across U3/U4 `stats-grid`, U3 Astrolabe SVG (converted to persistent SVG nodes), U3/U4 Super-Boss banners, and U2 `u2-chassis-active`.
  - Fixed a 20Hz `saveClash` decode/parse loop in `performSave()` via `lastSaveAttemptAt`, skipped `renderAll()` while `document.hidden` is true, and capped concurrent toast nodes to 6.

## [4.0.7] - 2026-12-19

### Changed
- **Part 4 Coprime Row-Clear Reward Stride (`src/engine/u4Engine.mjs`)**: Updated deterministic Row-Clear Reward rotation to `(zone * 7 + row * 4) % 9`, guaranteeing 6 distinct rewards per `6×6` standard zone and 8 distinct rewards per `8×8` Super-Boss Citadel with evenly rotating Axiom Caches (verified across all 6 `sim/u4_sim.mjs` check-in cadences: `74.15d < 82.18d < 85.20d < 109.44d < 224.58d < 366.83d`, Peak Aether `8.82e38..4.65e45`, synced in `docs/BALANCE_AND_SIMULATION.md`).

### Fixed
- **Part 4 Relic Nebula Tooltip Clarity (`src/ui/u4Renderers.mjs`)**: Clarified on the Part 4 Relic Nebula sector button hover tooltip that Relic Nebula does not grant Row-Clear Rewards.

## [4.0.6] - 2026-12-19

### Fixed
- **Part 4 Rift Combat Breakdown Modal (`src/ui/u4Renderers.mjs`)**: Fixed `renderU4CombatBreakdown()` to populate all 4 `#combat-breakdown-modal` sections (`#cb-construct-rows` paired `SOURCE | ATK | HP`, `#cb-speed-rows` Attack Speed / Crit / Mitigation / Ward / Overkill, `#cb-enemy-rows` Enemy & Boss traits, and `#cb-loot-rows` Void Dust / Axiom Shard / Warden XP / Row-Clear drop breakdowns), with permanent 4-Continuum (`[U1, U2, U3, U4]`) assertions in `test/ui.test.mjs`.

## [4.0.5] - 2026-12-19

### Fixed
- **Part 4 Axiom Warden Subtab Visibility & Power Readout (`src/ui/u4Renderers.mjs`)**: Restored `#rift-subtabs` visibility in `renderU4Tabs()` so players can switch to **⟐ Axiom Warden** cleanly, and fixed 3 `mults.warden.base` display references (`#u4-warden-power-badge`, Forge Overview, and Stats) that previously read `powerBase` (`0.00×`).
- **Part 4 Overkill Ceiling & Cells Hover Tooltip (`src/ui/u4Renderers.mjs`)**: Attached a live formula hover tooltip to `#u4-overkill-readout` showing `Ceiling = floor(min(50%, 5% × SB) × BestZone)` and `Cells: X/5`, with permanent browser assertions for `#rift-subtabs`, Axiom Warden power, and `#u4-overkill-readout` in `test/ui.test.mjs`.

## [4.0.4] - 2026-12-18

### Added
- **Bespoke SVG Favicon (`favicon.svg`)**: Added a crisp `64×64` high-contrast Aether crystal & orbital forge ring vector favicon linked in both `index.html` and `wiki.html`.

## [4.0.3] - 2026-12-18

### Changed
- **Part 4 Boss & Super-Boss HP Zone-Scaling (`src/engine/u4Config.mjs`, `src/engine/u4Engine.mjs`)**: Added smooth deterministic zone-scaled Boss (`bossHpZoneGrowth: 1.0185` past Z25: `5.5× → ~283×` base) and Super-Boss (`superBossHpZoneGrowth: 1.0312` past Z40: `12× → ~8,392×` base) HP ramps while keeping all anti-boss perks (`boss_lance`, `boss_tactics`, `barrier_breaker`) untouched so late-game Boss and Super-Boss encounters remain genuine multi-hit lethal fights, with synced Codex Wiki (`src/wiki/wikiData.mjs`) and 6-profile simulation benchmarks (`docs/BALANCE_AND_SIMULATION.md`, `sim/u4_sim.mjs`).

## [4.0.2] - 2026-12-18

### Fixed
- **Parts 1–4 DOM/CSS Parity & Part 4 UI Polish**:
  - Matched Part 4 Forge `.tier-row` layout identically to Parts 1–3, added 10 colored `symbol` icons to `U4_ARMAMENTS` (`src/engine/u4Config.mjs`, `src/ui/u4Renderers.mjs`), restored full Auto-Armament priority labels, and aligned `#u4-auto-perk-pct-status` badge formatting (`<= X%` / `Paused`).
  - Fixed `#u2-boss-archetype-badge` non-boss hover tooltip in Part 4, surfaced the next upcoming locked Citadel Trial row with muted dashed `.upgrade-row.locked` styling (`styles.css`), and locked down 4-Continuum `.tier-row` & colored Armament symbol parity in `test/ui.test.mjs`.

## [4.0.1] - 2026-12-18

### Fixed
- **Flux Manifold Click-to-Replace Different Pipe**: Clicking a placed pipe on `#u4-manifold-grid` while a **different** pipe type is selected in the inventory now replaces it directly (returning the previous pipe cleanly to inventory) instead of rotating the old pipe, while clicking with the **same** pipe selected (or none/0 available) continues to rotate the placed pipe `90°` (`src/ui/app.mjs`, covered by permanent browser regression test in `test/ui.test.mjs`).

## [4.0.0] - 2026-12-18

### Added
- **Part 4 — The Axiom Citadel (Phases XXVII–XXXIV, Zones 1–240)**: Accessible freely from Day 1 via the 4-Continuum Switcher (`IV · Axiom`, zero save-version break — stays `AF7:`), introducing:
  - **Pure Linear Economy & Square Zone Grids**: Strict linear `1 + k × lv` scaling across 36 progressive **Axiom Perks** (zero wall-breakers), 10 Linear Armaments, 6 Linear Chassis (`Mk.I–Mk.VI`), 10 Forge Tiers (`X1–X10`, `1.08×` per 25), `6×6` standard / `8×8` Super-Boss square zone grids with deterministic **Row-Clear Rewards**, `1.60/s` Attack Speed hard cap, `50%` Overkill Zone Ceiling (`C = 0.05 × SuperBosses`), 5 **Axiom Challenges** (sole source of Overkill Cells, max `5`), zero Anomaly Breach / zero Zone Skipping, and 6 lethal Boss Archetypes + 12 Named Super-Bosses (`Z20..Z240`).
  - **Two Pure Spatial Minigames**: **The Flux Manifold** (`13×13` expanding concentric pipe-routing board from `(6,6)` Source to 10 Sinks across 16 pipe types with zero pipe/sink levelling, `AFM4:` blueprints) and **The Tessellation Vault** (chamfered octagonal `21 → 60`-cell rotation-only polyomino packing canvas with Floor Sockets, 18 Plates, edge synergies, linear Vault Blessings, and `AFV4:` blueprints).
  - **Axiom Circuit Grid & 34-Phase Codex Wiki (`I–XXXIV`)**: 3-Regime Thermal Polarity (`4×4 → 7×7`, 15 spatial nodes, `AFG4:` blueprints), expanded the Codex Wiki to **34 Phases** (with auto-phase detection for Phases 27–34, 15 live `u4Config.mjs` reference tables, and 21 solver-verified `AFG4:` / `AFM4:` / `AFV4:` blueprints), and verified 6-profile pacing (`61.02d < 63.14d < 68.70d < 84.90d < 154.75d < 247.17d`, 0 anomalies, `Peak Aether < 1e45`).

### Fixed
- **Symmetric Sovereign Circuit Thermal Gauge**: Made the Part 3 Thermal Gauge range symmetric (`[-halfSpan, +halfSpan]` where `halfSpan = max(|thermalMin|, meltdownLimit + 2)`) in `src/ui/u3Renderers.mjs` so `0 Heat`, `.u3-tg-center`, and `#u3-tg-marker` align dead-center at `50.0%` while preserving symmetric Cryo/Pyro positioning and Meltdown red-zone visibility.

## [3.3.1] - 2026-12-17

### Fixed
- **Sovereign Perks Live `Now → Next` & Exact Hover Formulas (All 26 Scaling Perks)**: Added live, engine-derived hover-detail formulas and `Now → Next` previews across all 26 scaling Sovereign Perks (`maxLevel > 1`) in `src/ui/u3Renderers.mjs` — including **Expanse Breakers I–IV** (`U3_BALANCE.walls` per-band base reductions + floors + Construct Power), **Armament Mastery** (`−0.005/lv` cost-scale reduction, cap `−0.060`, floors `1.14×`/`1.12×` + `1.45^lv` Power), **Sovereign Genesis** (`10^(4+2×lv)` start Aether), **Prism/Orbital Cadence** (`1.25×` speed cap), and every Forge/Combat/Echo/Dust/Overkill/Thermal/Circuit perk.
- **Codex Wiki Initial Phase Detection (The Sovereign Expanse)**: Fixed `detectPhaseFromState()` in `src/wiki/wikiApp.mjs` (and `#btn-wiki` URL phase propagation) so opening `wiki.html` while in The Sovereign Expanse accurately computes Phases `19–26` (`XIX–XXVI`) from `u3.rift.maxZoneAll` via `U3_PHASES` instead of falling back to First Continuum Phase I.

## [3.3.0] - 2026-12-17

### Added
- **Free Independent 3-Continuum Switcher (`I · First`, `II · Shattered`, `III · Sovereign`)**: Added a compact header Continuum Switcher (`#continuum-switcher`) allowing players to switch freely between all 3 Continua from Day 1 with zero cross-part gates or lockouts. Each Continuum progresses independently (only the active Continuum ticks and receives offline progress while the other two remain 100% frozen), stored together in `localStorage` & manual `AF7:` exports while keeping `document.cookie` compact (`activeOnly: true`) with zero false Save Clashes.

## [3.2.0] - 2026-12-17

### Added
- **Harmonic Prism Conduit Tile Upgrade Gain & Per-Tile `Now → Next` Hover Tooltip**: Hovering the Conduit **Upgrade** button (`#btn-u3-conduit-upgrade`) now shows exact per-tile scaling (`Now → Next` for all 7 Conduit tiles), evaluates `evaluateU3Conduit()` at `Lv + 1` to preview the live `Chamber Output` gain (`Now → Next`, `+Lumens/hr`, `+%`, and any Chamber Heat change), and displays the Lumens cost before spending.

### Fixed
- **Zero-Dependency `BigNum` Support for Sovereign Expanse Aether & Forge Tiers (`src/engine/bignum.mjs`)**: Eliminated the `1e300` IEEE-754 Aether overflow wall in late-game Sovereign Expanse runs by migrating Sovereign Aether (`aether`, `totalAetherRun`, `totalAetherAll`) and Forge Tier `amount` values to a lightweight `{ m, e }` `BigNum` representation with native `standard`/`scientific`/`engineering` formatting past `1e308`, O(1) geometric-series `bnCalcMaxAffordable`, and seamless `AF7:` save compatibility (zero rebalancing, zero save-version break).
- **Sovereign Circuit & Harmonic Prism Conduit Expansion Coordinate Remapping**:
  - `buyU3Perk()` (`src/engine/u3Engine.mjs`) now remaps both `u3.grid.cells` and all saved loadouts (`push`, `farm`, `harvest`) via `remapU3GridCells()` whenever the Sovereign Circuit expands (`4×4 → 5×5 → 6×6 → 7×7`), preserving exact `(row, col)` coordinates instead of shifting nodes diagonally.
  - `creditU3ZoneClear()` (`src/engine/u3Engine.mjs`) + `remapU3ConduitCells()` (`src/engine/u3Conduit.mjs`) now preserve exact `(row, col)` positions for both `u3.conduit.cells` and `u3.conduit.levels` whenever a Super-Boss clear (`sb_050`, `sb_125`, `sb_200`) expands the Harmonic Prism Conduit chamber (`4×3 → 5×4 → 6×4 → 6×5`).
- **Grid Cell Power Half-Up Rounding**: Fixed IEEE-754 half-down display rounding on `.grid-cell-power` (`(pwr + 1e-9).toFixed(1)`) across all 3 Continua so exact `.x5` multipliers such as `1.45×` (`+45%` Center Nexus) display cleanly as `×1.5` instead of `×1.4`.

## [3.1.3] - 2026-12-16

### Added
- **Expedition Panel Sovereign Warden Discipline Switcher**: Added a compact **Sovereign Warden Discipline** selector (`Executioner`, `Aegis-Bearer`, `Harvester`) directly inside The Sovereign Expanse Rift Expeditions panel (matching the Shattered Continuum's Astral Sentinel Aura switcher), with live active highlight, `Mk.I Crucible` trial disabled state, and config-derived hover tooltips.

### Fixed
- **Sovereign Expanse Progressive Disclosure, Currency Labels & Armament Hover Formulas (`src/ui/u3Renderers.mjs`)**:
  - Capped visible locked nodes in the Sovereign Circuit `#node-palette` to **at most 2** (matching First & Shattered Continua progressive disclosure) and ordered `U3_GRID_NODES` strictly by `unlockZone` (`corner_anchor` Z5 before `thermal_valve` Z10, locked by a permanent guardrail across all 3 Continua).
  - Explicitly labeled **`Aether`** on the Construct Chassis upgrade button, locked Chassis row badges, and hover tooltips (plus disabled state during `Mk.I Crucible`), and explicitly labeled **`Lumens`** on Conduit Tile upgrade & Harmonic Core buy buttons.
  - Added exact engine-derived hover-only formulas + live `Now → Next` readouts to all 5 Sovereign Armaments (including **Sovereign Aegis** `(lv / (lv + 25)) × 45%` + Warden Lv.35 `+10%` mitigation, **Chrono Thrusters** asymptotic Attack Speed & Crit, **Dust Siphon** Armor Shred cap, **Sovereign Edge**, and **Echo Capacitor**) as well as Celestial Crown `Now → Next` hover tooltips.

## [3.1.2] - 2026-12-16

### Added
- **Live Per-Cell Effective Heat Badges (All 3 Continua)**: Added color-coded `.grid-cell-heat` corner readouts (`+N` warm amber, `-N` cool cyan, `0` muted) inside every placed `.grid-cell` across the First Continuum, Shattered Continuum, and Sovereign Expanse, driven directly by engine-computed `cellHeats` (post-modifier effective heat including Cryo Sink chilling, Phase Inverter extra heat, and Polarity Inverter sign flips).

### Fixed
- **Unified Cross-Continuum Grid Board & Summary Module (`src/ui/gridShared.mjs`)**: Extracted shared persistent-DOM helpers (`buildResonanceGridBoard`, `renderGridSummaryBoxes`) used across all 3 Continua (`renderers.mjs`, `u2Renderers.mjs`, `u3Renderers.mjs`), fixing The Sovereign Expanse's `7×7` Sovereign Circuit width (`.resonance-grid-wrap.dim-7` expanding cleanly to `580px` instead of `380px`), switching `.occupied` → `.filled` with live `.grid-cell-power` badges from `evaluateU3Grid().cellMults`, unifying `#grid-summary` into persistent `.stat-box` cards (eliminating 50ms tick `.innerHTML` thrashing), and syncing the `#grid-palette-sub` expansion subtitle per Continuum (`6×6` in First Continuum, `7×7` in Shattered Continuum & Sovereign Expanse).

## [3.1.1] - 2026-12-16

### Fixed
- **Zero-Jitter Layout Stabilization (All 3 Continua)**: Eliminated vertical & horizontal UI layout shifts during Rift combat, Boss/Super-Boss transitions, and fast-ticking resource updates by locking fixed heights / single-line ellipsis on `.u3-superboss-banner` (54px + 2-line clamp + hover tooltip), `.rift-hazard-banner` (36px), `.u2-boss-arch-row` / `.u2-arch-badge` (24px), `.combat-arena` (`minmax(0, 1fr) auto minmax(0, 1fr)` + `.combatant { min-width: 0 }`), `.hp-text`, `#rift-zone-sub`, `#auto-nebula-status`, header `.res-val`/`.res-rate`/`.save-badge`/`.btn-overdrive` (`tabular-nums` + `nowrap`), Grid `.u3-tg-effects` (34px), Conduit `.u3-conduit-selected-bar` (46px), and Astrolabe `#u3-ast-eclipse-badge` (switched from `.hidden` to `.slot-empty` visibility), enforced by permanent `Δ0px` Zero-Jitter Pixel-Shift Test #6 in `test/ui.test.mjs`.
- **Multi-Zone Overkill Cascade & Momentum Leap 50% Cap (The Sovereign Expanse)**: Fixed `stepU3Combat()` in `src/engine/u3Engine.mjs` so Multi-Zone Overkill now cascades across up to `1 + multiZoneOverkillCap` consecutive zones on a single massive strike (crediting Sovereign Echoes & Sovereign Warden XP for every cleared zone and halting cleanly before uncleared Super-Bosses or `autoNebulaZone`), and capped `Momentum Leap` (`zone_skip_1`) zone skipping at `50%` of Highest Zone (`Math.floor(maxZoneAll / 2)`) so fast early climbs never forfeit upper-half Sovereign Echoes or Warden Boss XP.

## [3.1.0] - 2026-12-15

### Fixed
- **Construct HP Overflow Exploit (The Sovereign Expanse)**: Clamped `u3.rift.constructHp` immediately to `cStats.maxHp` inside `setU3Stance()`, `setU3WardenDiscipline()`, and `stepU3Combat()` so spawning in `Aegis-Bearer` + `Bastion` and swapping to `Executioner` + `Vanguard` (or swapping Grid Loadouts) no longer retains overflowed Max HP.
- **Harmonic Prism Conduit Tile-Overwrite Level Exploit**: Overwriting or clearing an upgraded Conduit tile (via `placeU3ConduitTile()` or `importU3ConduitPreset()`) now refunds 100% of spent Lumens (`getU3ConduitTileRefund()`, without inflating `totalLumens`) and resets the new tile to Lv.1, preventing cheap-tile-to-expensive-tile level smuggling while preserving levels on `swapU3ConduitCells()`.
- **Adversarial Exploit-Probe Hardening**:
  - `importU3AstrolabePreset()` now clears duplicate Celestial Bodies from untouched outer rings when importing a smaller preset and rejects imports before Zone 65 unlock.
  - `importU3ConduitPreset()` now rejects imports before Zone 30 unlock.
  - `upgradeU3Chassis()` now blocks Aether spending during `t_minimal_chassis` (`Mk.I Crucible`) so neither manual clicks nor `Auto-Chassis` waste Aether while Chassis is locked at Mk.I.

### Changed
- **Cross-Continuum Adapter Registry (`CONTINUUM_ADAPTERS`) & Parameterized UI Parity Contract**: Replaced scattered `isU3() ? ... : isU2() ? ... : ...` shared-action ternaries in `src/ui/app.mjs` with a fail-loud `CONTINUUM_ADAPTERS` registry (`src/ui/continuumAdapters.mjs`, wired into `index.html` & `wiki.html` importmaps), routed Sovereign Trials through the Challenge confirmation modal, unified the automated browser UI suite (`test/ui.test.mjs`) into a shared parameterized `[U1, U2, U3]` parity contract, added adversarial exploit-probe & invariant unit tests (`Tests #56–#62`), and codified **Rule 11 (Cross-Continuum Parity & Adapter Contract)** + **Rule 12 (Adversarial Invariant & Exploit-Probe Testing)** in `.agents/skills/aetherforge-dev/SKILL.md`.

## [3.0.2] - 2026-12-15

### Added
- **Cross-Continuum UI & Automation Parity (The Sovereign Expanse)**:
  - Added independent **Auto-Deploy** toggle pill (`autoDeploy`) alongside **Auto-Forge** (`autoForge`) in the Automation Status strip (both unlocked by the `Auto-Forge` Sovereign Perk, allowing players to pause Construct deployment independently of Forge Tier purchasing).
  - Added **Buy All Max** (`#btn-u3-arm-buy-all` via `buyAllU3ArmamentsMax()`) to Sovereign Armaments and wired per-Armament `Max` buttons to `buyU3ArmamentMax()`.
  - Added **Auto-Nebula Target Zone** support (`setU3AutoNebulaZone()`, `#auto-nebula-row`) in The Sovereign Expanse Rift panel (persists across Ascensions, with blur-safe input sync and live status badge).

### Fixed
- **Sovereign Forge & Shared UI Control Parity**:
  - Restored milestone progress bars (`.tier-milestone-bar` / `.tier-milestone-fill`), inline production readouts (`.tier-prod`), next-2 locked tier progressive preview (`Clear Sovereign Zone X`), `#buy-mode-group` active chip synchronization, `Buy Max (+N)` button formatting, and `#btn-buy-all` disabled state in `renderU3Forge()`.
  - Synced `#btn-grid-clear` disabled state when the Sovereign Circuit is empty, synced `#stats-notation-group` active chip highlight in `renderU3Stats()`, hid the redundant single-pill `#prestige-subtabs` bar in The Sovereign Expanse, and enriched Sovereign Rift Sector tooltips with Zone Skip & Overdrive multipliers.

## [3.0.1] - 2026-12-15

### Added
- **Phase XV 7×7 Pre-Dynamo Shattered Continuum Wiki Blueprints**: Added two solver-optimized `AFG2:7:...` Codex Wiki blueprints (`u2_p15_7x7_push` and `u2_p15_7x7_prestige`) tailored for players who unlock the 7×7 Astral Matrix before reaching Thermal Dynamo (`Z160`).
- **Automated Browser UI Interaction & Regression Suite (`test/ui.test.mjs`)**: Added a persistent, self-contained headless Chromium/CDP UI test suite (`npm run test:ui` / `npm run test:all`) exercising real user interactions across all 3 Continua — Grid drag-and-drop/swap & right-click clear, Harmonic Prism Conduit drag-and-drop/swap (preserving tile levels), Stellar Astrolabe ring controls, Prestige Confirmation modals, Combat Breakdown modals, hotkeys (`1–7`, `M`, `O`, `Space`), 26-phase Codex Wiki blueprints, tooltip integrity, and `480×800` responsive 0-overflow gates.

### Fixed
- **Sovereign Circuit & Harmonic Prism Conduit Drag-and-Drop / Cell Swap**: Fixed Sovereign Circuit Grid `dragstart` in `src/ui/app.mjs` missing `isU3()` (restoring drag-to-move/swap on `4×4–7×7` Sovereign Circuits), added `swapU3ConduitCells()` + full drag-and-drop, tile-level-preserving cell swap, and right-click clear support to the **Harmonic Prism Conduit** chamber, and enabled `M`/`O`/`Space`/`1–7` hotkeys in The Sovereign Expanse.

## [3.0.0] - 2026-12-15

### Added
- **Enriched Combat Breakdown Modal (All 3 Continua)**: Added engine-derived Drop, Boss XP, and Active Boss Mechanics breakdown sections (`getRelicDropBreakdown`, `getU2DropBreakdown`, `getU3DropBreakdown`) to the Combat Breakdown modal across the First Continuum (Relic Shards), Shattered Continuum (Void Dust, first-clear Astral Sentinel XP, Boss Archetype mechanics & Mitigation), and The Sovereign Expanse (Sovereign Dust, per-zone Banked Echoes, first-clear Sovereign Warden XP, Boss/Super-Boss Armor/Thorns/Regen/Ramp, Mitigation & Overkill threshold) with zero duplicated UI math.
- **Part 3 — The Sovereign Expanse (Phases XIX–XXVI, Zones 1–300)**: Unlocked via a one-way **Sovereign Gate** after clearing Shattered Continuum Zone 200 (forward-only Save Schema `v6 → v7` migration), introducing:
  - **Single Deep Prestige Layer (*Sovereign Ascension*) & Per-Zone Banked Echoes**: Bank Sovereign Echoes on every Zone Boss clear (`r = 1.08`, making dedicated Temperate Echo Harvest runs ~5.8× stronger than final-zone loadout swapping), backed by 36 progressive-disclosure **Sovereign Perks** and 8 **Sovereign Trials**.
  - **3-Regime Thermal Resonance Circuit (`4×4 → 7×7`)**: Distinct **Pyro (`+3..+18`/`+21`)** Push, **Temperate (`|H| ≤ 2`, peaking at `H = 0`)** Echo Harvest (`+65%` Echoes), and **Cryo (`-3..-18`)** Idle/Farm (`+85%` Forge & Dust, `+65%` Warden XP, `+55%` HP) regimes (+Meltdown guard), 16 complex spatial nodes, 3 loadouts (`Push`, `Farm`, `Harvest`) with Auto-Loadout Swap, and `AFG3:` blueprints.
  - **6 Coprime Boss Archetypes, 12 Named Super-Bosses (`Z25..Z300`), Overkill & Sovereign Warden**: 14 Sovereign Forge Tiers (`S1–S14`), 5 Sovereign Armaments (`Balanced`/`Offense`/`Defense`/`Echo`), Chassis `Mk.I–Mk.V`, Overkill & Multi-Zone Overkill, and the permanent **Sovereign Warden** (3 swappable Disciplines + 8 Milestone Traits).
  - **Two Persistent Interactive Minigames**: **Harmonic Prism Conduit** (`Z30+`, `4×3 → 6×5` snaking optical chamber, uncapped exponential `0.75^Heat` thermal management, 7/7 diverse tiles, 5 Harmonic Cores, `AFC3:` presets) and **The Stellar Astrolabe** (`Z65+`, animated SVG `3 → 6`-ring orbital clockwork with dynamic-transit alignments & unique Celestial Bodies, 5 Celestial Crowns, `AFA3:` presets).
  - **Codex Wiki Expansion (26 Phases, `I–XXVI`) & 6-Profile Simulator (`sim/u3_sim.mjs`)**: Expanded the spoiler-gated Codex Wiki with 5 Sovereign Expanse guides, 14 live `u3Config.mjs` reference tables, and 20 `extraDeep` solver-optimized `AFG3:` / `AFC3:` / `AFA3:` blueprints with one-click Copy Blueprint buttons, calibrated with genuine Construct survival pressure (`enemyAtkHpRatio = 0.0045` across all 6 Boss Archetypes & Super-Bosses) and a Thorns-aware / ATK-aware high-level bot (`76.42d` on Standard 2h, `19.67d–116.50d` strictly monotonic across all 6 cadences, every `Std 2h` phase `≤ 13.58d`, 0 anomalies).

## [2.4.1] - 2026-12-14

### Fixed
- **Shattered Continuum Prestige Confirmation Modals**: Routed **Void Collapse** (`#btn-u2-void`), **Astral Fracture** (`#btn-u2-fracture`), and **Singularity Reckoning** (`#btn-u2-reckoning`) through `#prestige-confirm-modal` via `requestPrestige()`/`executePrestige()` with exact per-layer rewards, **Resets**, **Keeps**, active Shattered Trial abort warnings, saved Harvest Loadout tips, and per-layer skip-confirmation / `confirmPrestige` support matching the First Continuum.
- **Shattered Continuum Retained Milestone Badges**: Void Milestones and Fracture Milestones kept active by a higher prestige layer now display **`ACTIVE (Fracture)`** or **`ACTIVE (Reckoning)`** when the current layer's count is below the milestone threshold (matching the First Continuum's `ACTIVE (Transcendence)` badge clarity).

## [2.4.0] - 2026-12-14

### Changed
- **Surgical Shattered Continuum Endgame Rebalance (Phases XV–XVIII, Z110–Z200)**: Rebalanced Walls 4–7 (`Z110–Z200`), Entropy Pearl reward scaling (`(log10(RunAether) − 55)^1.5 × 0.005`), and Pearl upgrade `costScale` curves in `src/engine/u2Config.mjs` and `src/engine/u2Engine.mjs` (and synced Singularity Reckoning hover tooltips and Codex Wiki formulas) so Phases XV–XVIII deliver a rich `40.34-day` endgame arc on Standard 2h check-ins (`9.59d / 10.25d / 9.33d / 11.17d`, Total `62.42d`, strictly monotonic `16.36d–83.67d` across all 6 cadences, every `Std 2h` phase `≤ 12.00d`, 0 anomalies) while keeping Phases XI–XIV (`Z1–Z109`) and the First Continuum 100% untouched.
- **Principled Simulation & Grid-Optimization Workflow**: Upgraded `sim/u2_sim.mjs` and documented the principled real-engine simulation and structural SA grid-optimization standards in `docs/BALANCE_AND_SIMULATION.md` and `.agents/skills/aetherforge-dev/SKILL.md`.

## [2.3.3] - 2026-12-13

### Added
- **Shattered Continuum Unlock Tutorials & Guide Buttons**: Added in-flavor unlock tutorial modals (`state.seenTutorials`, max 1 modal at a time) and `?` replay guide buttons for **The Astral Sentinel** (`u2_sentinel`), **Astral Fracture** (`u2_fracture`), **Astral Modulators** (`u2_modulators`), and **Singularity Reckoning** (`u2_reckoning`).

### Fixed
- **Astral Modulators 2×2 Card UI & Unstyled Button Audit**: Audited all button classes across the app, replaced the missing/unstyled `btn-transcend-up` class on Astral Modulator Buy buttons with a styled dark-violet `.btn-mod-buy` button, and upgraded **Astral Modulators** (`#u2-modulators-card`) from sparse full-width strips to a responsive 2×2 card grid featuring live active multiplier badges, Z80 Wall reduction indicators, level pills, progress bars, `tabular-nums` alignment, and zero-jitter persistent-DOM updates.

## [2.3.2] - 2026-12-13

### Changed
- **Upgraded Codex Wiki Circuit Blueprints & Structural SA Grid Optimizer**: Upgraded the Shattered Continuum Simulated Annealing optimizer (`sim/u2_sim.mjs`) with multi-cell structural moves (atomic Void Hermit moat carving, 2-cell joint moves, Row/Column swaps, explicit empty-cell exploration, and greedy coordinate-descent polish) and upgraded 18 of 19 Codex Wiki example blueprints (`11` First Continuum `AFG1:` + `7` Shattered Continuum `AFG2:`, including `+68%` to `+141%` gains on Shattered Continuum Push/Prestige layouts and `+277%` on Phase VI Harvest) with zero game balance changes.

## [2.3.1] - 2026-12-13

### Added
- **Deploy Construct Hover Tooltips**: Added live 0.5s hover tooltips on **Deploy Construct (+1)** and **Deploy Max** in both Continua explaining the super-linear `n × (1 + 0.02 × n)` squad synergy formula and showing exact `Now → Next` Squad count, ATK, HP, and Aether cost.

### Fixed
- **Redesigned Combat Breakdown Modal**: Fixed unstyled Shattered Continuum Combat Breakdown rows and upgraded both Continua to a grouped, scannable 2-column `ATK | HP` layout backed directly by `computeU2Multipliers(state).breakdown` and `getU2EnemyStats(state).walls` (showing every active Base, Mid-Run, Permanent/Prestige, Stance/Aura, Mitigation, and Enemy Wall factor with zero duplicated math).
- **Zero-Jitter Layout Stabilization**: Reserved stable vertical heights for Rift Enemy/Boss headers, Shattered Continuum Boss archetype previews, First Continuum Spatial Boss Hazard banners in both Rift and Grid, Rift combat/respawn notices, and Grid thermal status bars, plus enabled `font-variant-numeric: tabular-nums` on live-ticking numeric counters to eliminate vertical and horizontal UI jitter during combat and zone transitions.
- **Comprehensive Tooltip & Description Audit**: Audited and aligned all First Continuum, Shattered Continuum, and Codex Wiki tooltips/descriptions with live engine math (zero balance changes) — fixing Auto-Armament Priority tooltips, `void_hermit` placed-cell stats (`+140% ATK & HP, +80% Forge`), `#auto-nebula-row` instant-swap wording, Loadout/Blueprint `AFG1`/`AFG2` & Parallel III tooltips, Wall Breaker / Modulator HP & ATK wall-scaling copy, `prism_splitter` throttling and `phase_inverter` (`+4 total` Heat) notes, `prism_start_boost` Astral Fracture Void Shard wording, `brittle_chassis` Mk.III Reactive Barrier details, `phase_storm` `+90%` wording, and adding missing Shattered Continuum hover tooltips on Auto-Nebula, Construct/Enemy cards, and Auto-Budget rows, backed by single-source config constants and automated tooltip guardrail tests.

## [2.3.0] - 2026-12-12

### Changed
- **Endgame Shattered Continuum Pacing (Phases XVI–XVIII, Walls 5–7)**: Surgically tuned Walls 5–7 (`Z140+`, `Z165+`, `Z185+`) in `src/engine/u2Config.mjs` so Phases XVI–XVIII provide a rich, multi-week endgame arc (`~29.4 days` on Standard 2h check-ins, `~22–28.5 days` on Active 5m–30m, every phase ≤ 13 days, 0 NaN/Infinity) while leaving Phases XI–XV (`Z1–139`), all Prestige upgrade costs, and the First Continuum 100% untouched. Also generalized `sim/u2_sim.mjs` into an apples-to-apples 6-profile multi-cadence benchmark (`5m`, `10m`, `15m`, `30m`, `Std 2h`, `Idle 4h`).

## [2.2.0] - 2026-12-12

### Added
- **Unified Per-Layer Prestige Cycle Analytics**: Upgraded the Stats Analytics engine and SVG Graphs so every Prestige layer (`Shards`, `Chronons`, `Essence`, `Cores` / `Void Shards`, `Astral Prisms`, `Entropy Pearls`) tracks its own continuous cycle clock (`cycleSec`) and sub-prestige counter (`subCount`) across lower-tier prestiges, featuring `◆` diamond sub-prestige markers, a centered `Cycle Time` ↔ `Zones / # Collapses / # Fractures / # Eternities` X-axis toggle, up to 20 archived cycles per layer (`localStorage`-only, 0 cookie bytes), and dynamic `Linear / Log` Y-axis scaling.

## [2.1.2] - 2026-12-11

### Changed
- **Wall-Coupled Shattered Continuum Enemy ATK Scaling**: Coupled Shattered Continuum Enemy ATK directly to the HP wall product (`enemyAtkHpRatio = 0.0005` × `earlyArmor * w1..w7` × `2.5×` at Z110+ × `2.5×` at Z165+) in `src/engine/u2Engine.mjs` (and updated the Combat Breakdown modal to match), keeping Construct HP, Obsidian Aegis, Bulwark Modulators, and Bastion Auras meaningfully relevant through Astral Zone 200 without altering First Continuum or HP wall constants.

## [2.1.1] - 2026-12-11

### Added
- **Instant Stats Graph Hover Crosshair & Exact-Value Callout**: Hovering or scrubbing across the Stats Analytics SVG graph now snaps instantaneously (zero delay) to the nearest data point with vertical/horizontal crosshairs, a glowing point ring, and an edge-aware floating callout showing the Run label, Zone, elapsed time, and exact formatted value.

## [2.1.0] - 2026-12-11

### Added
- **Per-Zone Multi-Run Analytics Graphs (Stats Tab)**: Added an AutoTrimps-inspired per-zone telemetry engine (`src/engine/telemetry.mjs`, persisted in `localStorage` only with 0 bytes in cookies/export codes) and interactive SVG Graphs in the Stats tab tracking all unlocked Prestige layers simultaneously per Zone (`Shards`/`Chronons`/`Essence`/`Cores` or `Void Shards`/`Astral Prisms`/`Entropy Pearls`) with free layer switching, comparing the Current Run against Previous, Best, or Last 5 archived prestiges (up to 20 past runs × 250 zones) across 6 per-zone metrics (`Prestige/hr`, `Prestige`, `Time/Zone`, `Cum. Time`, `Run Aether`, `Dust/Relics`) with automatic `Linear / Log` Y-axis scaling and manual overrides.

### Changed
- **Real-Engine Shattered Continuum Balance Re-Calibration**: Refactored `sim/u2_sim.mjs` to drive the real production engine directly (zero duplicated simulation logic) and re-calibrated Shattered Continuum wall bands and upgrade cost scaling in `src/engine/u2Config.mjs` so hardcore optimal play reaches Astral Zone 200 cleanly in ~81 days with every phase ≤ 14 days (closing a simulator-vs-production divergence), backed by new exploit-probe invariant and live-vs-offline parity tests.

### Fixed
- **Astral Sentinel XP Relic Nebula Loophole**: Gated Astral Sentinel XP in both live combat and offline fast-forward to the **first Boss clear of each Zone per run** (`clearedZone > maxZoneRun`), so repeated Relic Nebula Boss loops award Void Dust and Relic Shards only (matching the balanced progression model) while first-time Zone Boss clears still grant full Sentinel XP (including Astral Warden `2×`).

## [2.0.3] - 2026-12-11

### Fixed
- **"Clear Zone X" vs "Reach Zone X" Copy Clarity**: Audited all Engine descriptions, UI unlock/requirement/goal labels, and Wiki guides so every `maxZoneRun` / `maxZoneAll` check explicitly states **Clear Zone X** (defeating Zone X's Boss), reserving "reach Zone X" strictly for arrival-based mechanics like Auto-Nebula.

## [2.0.2] - 2026-12-10

### Added
- **Detailed Formula Hover Tooltips (`Now → Next`)**: Enriched 0.5s hover tooltips across both the First Continuum and Shattered Continuum (Void Armaments including Obsidian Aegis mitigation & Chrono Thrusters asymptotic speed, Chassis Evolutions Mk.II–Mk.V, Tactical Zone Mastery, Astral Modulators + Wall 3 reduction, Astral Sentinel XP/power curves, Two-Sided Thermal Load & complex Grid Nodes, and compound First Continuum Perks/Prestige upgrades) with exact formulas and live `Now → Next` values while keeping inline card descriptions concise.

## [2.0.1] - 2026-12-10

### Changed
- **In-Flavor Copy Polish**: Removed meta real-world time-horizon references (e.g., `90-day`, `3-month`, `multi-week`) from player-facing UI, tooltips, tutorials, engine descriptions, and Wiki copy in favor of clean in-flavor phrasing.

### Fixed
- **In-Game Changelog Viewer**: Filtered out placeholder `_No unreleased changes yet._` bullets so empty `Unreleased` sections are hidden cleanly in the Changelog modal.

## [2.0.0] - 2026-12-10

### Added
- **The Shattered Continuum (Phases XI–XVIII, ~80–90-Day Endgame Expansion, every phase ≤ 14 days)**:
  - **One-Way Portal & `v5 → v6` Save Migration**: Clearing First Continuum Zone 200 (`omegaCleared`) unlocks the one-way soft reset into **The Shattered Continuum** (keeping core Automation toggles, First Continuum Legacy Chronicle, and a permanent `1.25×` Veteran's Echo), with `SAVE_VERSION = 6` (`v5 → v6` migration leaving all First Continuum saves untouched) and cross-continuum Multi-Tab Save Clash Protection (`tier 5–8`).
  - **Astral Forge (`A1–A8`) & Progression Systems**: 4 mid-run **Void Armaments** (forged from Run Aether + Void Dust, with selectable `Balanced`/`Offense`/`Defense` Auto-Armament priority once unlocked), 4 Phase XIV **Astral Modulators** (Dust + Prisms, automated via Auto-Modulators in Phase XVI), 5 **Chassis Evolutions** (`Mk.I Vanguard` → `Mk.V Void Sovereign`), **The Astral Sentinel** (permanent Boss-XP companion with `1.35^lv` power, 6 milestones, and selectable `Balanced`/`Vanguard`/`Bastion` Tactical Auras), and **4 Rotating Astral Boss Archetypes** (`Juggernaut`, `Void Reaper`, `Entropy Leech`, `Astral Warden`).
  - **Two-Sided Astral Thermal Circuit (`3×3 → 7×7`, `AFG2:...`)**: 16 geometric/thermal nodes (`Cryo Sink`, `Diagonal Prism`, `Line Resonator`, `Void Hermit`, `Sentinel Beacon`, `Phase Inverter`, `Void Bridge`, `Entropy Heart`, `Thermal Dynamo`, `Singularity Lens`), Overheat penalties + Thermal Throttling (`Net Heat >= +6`), Cryo-Superconductivity (`Net Heat <= -3`), **Parallel Astral Circuits II & III** (passive Idle @ 50% & Harvest @ 40%), and 9-type SVG synergy beams.
  - **3 Shattered Prestige Layers & 8 Shattered Trials**: **Void Collapse** (`Z15`, Void Shards, Auto-Armaments, 4×4 Matrix), **Astral Fracture** (`Z45`, Astral Prisms, Void Wall Breaker, Auto-Void Upgrades, 5×5 Matrix), and **Singularity Reckoning** (`Z110`, Entropy Pearls, Astral Wall Breaker, Auto-Prisms, Auto-Modulators, Auto-Pearls, 6×6 & 7×7 Matrices) culminating in **Astral Zone 200: The True Omega** (~87 days under hardcore Simulated Annealing optimal play, every phase ≤ 14 days via `sim/u2_sim.mjs`).
  - **Spoiler-Free Phases XI–XVIII Codex Wiki**: Extended `wiki.html` to 18 Phases with live `u2Config.mjs` reference tables and 8 Simulated-Annealing-optimized visual `AFG2:...` Astral Circuit examples (`3×3` through `7×7` Push & Prestige Swaps, strictly spoiler-gated for First Continuum players).
  - **Save Compaction, Offline O(1) Fast-Forward & Importmap Cache-Busting**: Compacted Shattered Continuum saves (`8.7 KB` / 4 chunks maxed), added O(1) Relic Nebula offline fast-forward (24h in 3ms), and added native `<script type="importmap">` versioned ES-module cache-busting to `index.html` and `wiki.html`.
- **In-Game Changelog Viewer**: Clicking the version badge in the top-left header now opens a game-styled Changelog modal that fetches and renders `CHANGELOG.md` live (automatically themed for both the First Continuum and Shattered Continuum).
- **Detailed Wall-Breaker Hover Tooltips**: Expanded the 0.5s hover tooltips on **Spire Breaker** (Eternity) and **Horizon Breaker** (Transcendence) to display exact per-Zone HP wall scaling bases (`Now → Next`, floors, and current Construct Power multiplier) while keeping card descriptions concise.

### Changed
- **Instant Relic Nebula Switching**: Switching to **Relic Nebula** now applies immediately in both the First Continuum and Shattered Continuum (spawning a fresh full-HP Relic Nebula enemy on the current cell), while mid-fight swaps to Core Corridor or Anomaly Breach continue to queue until the next Zone clear or squad respawn.

### Fixed
- **Tooltip & Upgrade Description Accuracy Audit**: Corrected 11 formula/wording discrepancies across `config.mjs` and `renderers.mjs` — `omega_resonance` (`1.45×` Cosmic Cores/lv), `eternal_ascendance` (`4.25×` Construct Power/lv), `spire_breaker` (`6.8×` Construct Power/lv), `keep_eternity` (`+1,000` Singularity Shards), `spire_surge` / `omega_surge` overkill skip wording, Parallel Timeline III badge (`@ 60%`), Combat Breakdown `omega_gauntlet` (`17×`), Spatial Boss Hazard coolant node names (`Cryo Chronometer`, `Temporal Cryo-Nexus`, `Zero-Point Cryo`), Thermal Load range (`+1..+4` / `-1..-3`), Parallel Timeline II (`80%` on Transcendence), and Automation perks Transcendence persistence wording.

## [1.11.1] - 2026-12-10

### Fixed
- **Cookie vs `localStorage` Save Sync & Reload Recovery**: Fixed `saveToCookies(state, {})` misinterpreting an empty options object as a `document` argument and skipping `document.cookie` writes, and updated `readStoredSave()` to reconcile both `document.cookie` and `localStorage` so loading/reloading always selects the most progressed / newest save and re-syncs cookies cleanly.

## [1.11.0] - 2026-12-10

### Added
- **Automation: Auto-Eternity (Transcendence)**: Added a cheap `Automation: Auto-Eternity` Transcendence Upgrade (`2` Cosmic Cores) that automatically purchases the cheapest Eternity Upgrades up to a configurable `1–100%` Eternity Essence max-spend threshold (default `100%`), complete with an Automation Status Strip toggle, inline Transcendence toggle chip, and blur-safe Eternity budget `%` control.

### Fixed
- **Transcendence Card Alignment & Milestone Badge Wrapping**: Aligned the Cosmic Transcendence hero CTA button & requirement text cleanly with the card layout, and prevented prestige count/milestone header pills (such as `1 Transcendences`) from wrapping onto two lines.
- **Eternity Milestones Display on Transcendence #2+ (`keep_eternity`)**: Fixed Eternity Milestones displaying as inactive (`0/N`) after Transcendence #2+ when `keep_eternity` is unlocked, and audited `eternity.count` checks across the engine and UI to use `hasEternityMilestone()`.

## [1.10.1] - 2026-12-09

### Changed
- **Optimistic Concurrency Control for Multi-Tab Save Protection**: Upgraded `save.mjs` with monotonic `_saveSeq` + per-tab `_saveTabId` session tracking alongside cascading progress checks, deterministically catching concurrent edits from another tab even when lifetime currencies are float-identical (e.g., `1e100` Aether or Grid-only layout edits) with zero single-tab false positives.

## [1.10.0] - 2026-12-09

### Added
- **Multi-Tab Save Clash Protection**: Automatically compares lifetime progress via cascading tiebreakers (Cosmic Cores → Eternity Essence → Chronons → Singularity Shards → `maxZoneAll` → Lifetime Aether) before writing autosaves, rejecting regressions from older tabs and showing a clickable `⚠ Save Clash` warning in the top-right Save indicator (with exact deciding metric in the tooltip and clash modal) to reload or manually force-overwrite.

### Removed
- **Obsolete Singularity Spire Victory Banner**: Removed the outdated `#spire-victory-banner` ("Endless Spire scaling is now unlocked!") from the Eternity sub-tab now that Zone 100 transitions into Cosmic Transcendence (Phases VIII–X) and Zone 200 Omega Victory (`#omega-victory-banner`).

## [1.9.0] - 2026-12-09

### Added
- **Automation: Auto-Convergence (Eternity)**: Added a cheap `Automation: Auto-Convergence` Eternity Upgrade (`2` Eternity Essence, persists through Transcendence) that automatically purchases the cheapest Convergence Meta-Upgrades up to a configurable `1–100%` Chronon max-spend threshold (default `100%`), complete with an Automation Status Strip toggle and inline Convergence budget `%` control.

### Fixed
- **Resonance Grid Coordinate-Preserving Expansion**: Expanding the Resonance Grid (`3×3 → 4×4`, `4×4 → 5×5`, `5×5 → 6×6`) now preserves every node's `(row, col)` position in the top-left of the expanded board (across both the active circuit and saved Loadouts, leaving newly added right columns and bottom rows empty) and remaps smaller legacy presets cleanly without altering existing save files.

## [1.8.0] - 2026-12-08

### Added
- **Resonance Circuit Synergy Visualizer**: Added directional SVG circuit beams (purple Amplifier/Omega Relay arrows, silver Echo Mirror copy arrows, cyan Cryo Lock thaw beams), hover-focus cell highlighting with floating delta tags (`+50% AMP`, `+85% OMEGA`, `COPIED`, `THAWED`, `+25% SYN`), and a `Traces: Subtle / Hover` toggle.
- **Resonance Grid Drag-and-Drop**: Drag filled Grid cells onto empty slots to move them or onto occupied slots to swap positions (plus drag unlocked nodes directly from the palette onto cells).

## [1.7.1] - 2026-12-08

### Changed
- **Wiki Resonance Circuit Blueprint Audit & Optimization**: Rebuilt and verified all suggested Wiki circuit blueprints in `src/wiki/wikiData.mjs` against `evaluateGrid()`:
  - **`p4_push` (4×4 Push)**: Removed wasted Coolant past the +6 Overheat HP floor and pointed both Echo Mirrors at `quantum_core` (`+24%` Combat to `153.7×` at Z30).
  - **`p4_idle` (4×4 Idle)**: Filled unused cells while staying Stable (`11/11` Heat) with both Echo Mirrors copying Amplifier-boosted Cryo Chronometers (`+40%` Focus to `5.56×`, `+58%` Overdrive to `1.03s/s`, `+91%` Forge).
  - **`p4_harvest` (4×4 Harvest)**: Tightened Amplifier/Lens/Mirror synergy using Z14+ nodes only (no Z36 `temporal_nexus` gate) while staying Stable (`11/11` Heat) and beating `p3_harvest` (`4.31×` Shards, `5.41×` Loot).
  - **`p6_push` (5×5 Push)**: Removed 4 wasted Coolants and pointed all 3 Echo Mirrors at zone-scaling `quantum_core` / `siphon` instead of flat `void_conduit` (`767.0×` Forge / `1,414.4×` Combat at Z75 — `+207%` Forge, `+134%` Combat).
  - **`p8_push` (6×6 Push)**: Removed 8 wasted Coolants and aimed all 4 Echo Mirrors at `astral_prism` (`7,967.1×` Forge / `8,384.0×` Combat at Z120 — `+296%` Forge, `+274%` Combat).
  - **`p9_harvest` (6×6 Harvest, moved from Phase VIII → Phase IX)**: Removed Phase X Z172 `omega_core`, moved to `minPhase: 9` alongside Parallel Timeline III & Z148 Timeline Anchors, balanced to Stable (`20/27` Heat), and redirected all 4 Echo Mirrors to `timeline_anchor` / `singularity_lens` (`8.45×` Shards, `4.33×` Chronons, `11.47×` Essence, `9.06×` Cores, `10.93×` Loot, `9.85×` Incubators).
  - **`p3_harvest` (3×3 Harvest)**: Clarified note that it runs `+2` Overheat for maximum Collapse Shard burst (`4.06×` Shards / `5.08×` Loot).

### Fixed
- **GitHub Pages Deployment Workflow**: Split `.github/workflows/pages.yml` into GitHub's official two-job `build` → `deploy` pipeline so `deploy-pages@v4` runs reliably in its own job after artifact upload.

## [1.7.0] - 2026-12-08

### Changed
- **Optimized Phase V Void Conduit Push Circuit (`p5_push`)**: Refined the `minPhase: 5` **4×4 Void Conduit Push Matrix** Wiki blueprint (`AFG1:...`) to achieve 190.3× Forge Output and 324.1× Construct Combat at Zone 52.

## [1.6.0] - 2026-12-08

### Added
- **Wiki Phase V Void Conduit Circuit**: Added a `minPhase: 5` **4×4 Void Conduit Push Matrix** blueprint (`AFG1:...` copyable) and Echo Mirror priority guide in `src/wiki/wikiData.mjs` bridging Zones 50–68 before Eternity.

### Fixed
- **Offline Rift Combat Swing Parity**: Raised the per-step swing cap in `stepRiftCombat()` (`400 → 20,000`), added O(1) fast-forwarding for 1-shot Relic Nebula loops, and preserved remaining sub-step time after squad respawns so long offline/sleep blocks at high Probing attack speeds match online Rift combat and Relic Shard farming 1:1.
- **Prestige Panel Unlock Copy**: Updated stale hardcoded unlock requirements in `index.html` for Temporal Convergence (`Zone 24 & 1e14` → `Zone 25 & 1e15`) and Eternity Horizon (`Zone 65` → `Zone 68`, and reworded `"Transcend at..."` to `"Enter Eternity at..."` to avoid confusion with Cosmic Transcendence).

## [1.5.0] - 2026-12-07

### Added
- **Automation: Auto-Perks (Convergence)**: Added a permanent `Automation: Auto-Perks` Convergence Meta-Upgrade (2 Chronons, persists through Eternity & Transcendence) that automatically buys the cheapest Collapse Perks up to a configurable `1–100%` max-spend threshold (default `25%`), complete with an Automation Status Strip toggle and inline threshold control so players can reserve Singularity Shards for Temporal Incubator upgrades.
- **Prestige Confirmation Modal**: Added a confirmation modal for all 4 Prestige layers (Collapse, Convergence, Eternity, Transcendence) showing live rewards, what resets vs. persists, active Challenge abort warnings, saved Harvest Loadout tips, and an optional per-layer "Don't ask again" toggle (resettable in Stats → Settings).

### Changed
- **Anomaly Breach Big Boss Stop**: Anomaly Breach (`+2` Zone skips) can no longer skip over every-5th-Zone Big Bosses (`Z5`, `Z10`, `Z15`…) — it now lands directly on the Big Boss zone and documents this rule in the Rift Sector tooltip and Wiki.
- **Currency-Matched Upgrade Buttons**: Consistently color-coded all upgrade buttons by currency (Aether cyan, Relic Shards amber, Singularity Shards purple, Chronons rose, Eternity Essence gold, Cosmic Cores indigo) with uniform dimmed `:disabled` states.

### Fixed
- **Incubator Upgrade & Ghost Button Affordability States**: Fixed `.btn-ghost:disabled` styling and gave Temporal Incubator upgrade buttons a clear purple affordable highlight vs. dimmed unaffordable state.
- **Unified Button Disabled & No-Op States**: Unified `:disabled` and `:hover:not(:disabled)` styling across all buttons, and disabled idle no-op action buttons (`Buy All`, `Harvest All Ready`, `Balance`, `Clear`, `Clear Grid`, and `Overdrive` when empty or Challenge-locked).

## [1.4.0] - 2026-12-07

### Added
- **Rift Spatial Boss Hazard Banner**: Added a color-coded **Spatial Boss Hazard** banner (with 0.5s hover tooltip) and Zone Boss title badge directly on the Rift Expeditions tab for every 5th Zone (`Solar Flare`, `Cryo Lock`, `Phase Storm`).
- **Wiki Suggested Harvest Loadouts**: Added 4 phase-gated visual Harvest circuit diagrams with one-click `AFG1:...` Copy Blueprint buttons across Phase III (3×3 Singularity & Relic Harvest), Phase IV (4×4 Prestige & Relic Harvest Matrix), Phase VI (5×5 Chronon & Essence Harvest Matrix), and Phase VIII (6×6 Parallel Timeline III Harvest Engine).

## [1.3.1] - 2026-12-07

### Fixed
- **Anomaly Breach Skipped-Zone Credit**: Fixed Anomaly Breach `+2` Zone skips not crediting the bypassed zone toward `maxZoneRun` / `maxZoneAll`, Collapse/Prestige unlocks, Challenge goals, and Grid Node unlocks (e.g., leaping Zone 9 → 11 now immediately credits Zone 10 and unlocks Collapse).
- **Auto-Nebula `Set` Button Input Race**: Fixed clicking `Set` on Auto-Nebula clearing the typed Zone input on blur during the 50ms render tick before `click` fired, which caused it to always turn Auto-Nebula off.

## [1.3.0] - 2026-12-07

### Added
- **Focus Channel Level-Up ETA**: Added live level-up ETA alongside the completion percentage on all Focus Channels (accounting for Focus speed, Echo Memory catch-up, and active Overdrive).
- **Auto-Nebula at Zone X**: Added a persistent `Auto-Nebula at Zone` setting in Rift Expeditions that automatically switches to Relic Nebula upon reaching your target Zone (persists across prestiges).

### Changed
- **Seamless Relic Nebula Queueing**: Queuing Relic Nebula mid-zone now activates at Cell 1 of the *same* Zone after clearing its Boss instead of advancing past your intended farming Zone.

## [1.2.0] - 2026-12-07

### Added
- **Live Prestige Reward Formula Tooltips & Wiki Formulas**: Added live 0.5s hover tooltips on all 4 Prestige triggers (Collapse, Convergence, Eternity, Transcendence — even while locked) showing step-by-step Zone/Aether/Multiplier calculations, plus phase-gated Prestige reward formulas and strategy guidance in the Codex Wiki.
- **Challenge Start Confirmation Modal**: Added a confirmation warning modal before entering any Challenge or Cosmic Trial detailing the run reset and exact Singularity Shard impact.

### Changed
- **Abbreviated Number Precision**: Improved precision for abbreviated numbers (`>= 1,000`) across Relic Shards, Prestige currencies, and costs (`2.16K` / `2.16e3` instead of `2K` / `2e3`).

### Fixed
- **Rift Sector Mid-Fight Queueing**: Switching Rift Sectors mid-zone now queues the route until the next Zone clear or squad respawn (with a `(Next)` queued indicator in the UI), preventing mid-fight enemy HP or free-skip exploits.

## [1.1.0] - 2026-12-07

### Added
- **Shareable Resonance Circuit Blueprints (`AFG1:...`)**: Added `encodeGridBlueprint` / `importGridBlueprint` in the engine plus **Copy Circuit** and **Paste Circuit** controls in the Resonance Grid loadout bar to share and apply circuit layouts cleanly (automatically skipping locked nodes or excess copies).
- **Visual Example Resonance Circuits in Wiki**: Added phase-gated visual mini-grid diagrams with one-click **Copy Blueprint** buttons across Phases II (3×3 Push & Idle), IV (4×4 Push & Parallel Timeline II Idle), VI (5×5 Omega Relay Spire Crusher), and VIII (6×6 Transcendent Cosmic Matrix) in the Codex Wiki.

## [1.0.0] - 2026-12-07

Initial public release of **Aetherforge — 10-Phase (~3-Month) Incremental Stellar Engine** (Save Schema `v5`).

### Added
- **Cascading Aether Forge (Tiers T1–T14)**: 14 generator tiers from *Spark Emitter* (`T1`) to *Omega Singularity* (`T14`), with per-10 milestone multipliers, bulk buy (`×1`, `×10`, `Max`, `Buy All`), and manual Aether condensation.
- **Focus Allocation Channels**: 4 continuous NGU-style training bars (*Overclocking*, *Refining*, *Harmonizing*, *Probing*) with Focus Echo Memory catch-up after prestige.
- **Rift Expeditions & Combat**: Zone progression through Zone 200 (*Omega Horizon*), 4 Squad Stances (*Balanced*, *Vanguard*, *Bastion*, *Scavenger*), 3 branching Rift Sectors (*Core Corridor*, *Relic Nebula*, *Anomaly Breach*), Relic Shard upgrades, overkill cell-skipping, and a live Rift Combat Breakdown modal.
- **Spatial Resonance Grid (3×3 → 6×6)**: 16 unlockable Resonance Nodes with orthogonal adjacency synergies, Echo Mirrors, Thermal Load & Tempering, Spatial Boss Hazards, Zone Flux Anomalies, saved Loadouts (`Push`, `Idle`, `Harvest`), and Parallel Timelines II & III.
- **Temporal Incubators**: 4 multi-hour/overnight growth chambers (*Chrono Sapling*, *Vanguard Chrysalis*, *Focus Lotus*, *Singularity Bloom*) with up to 300% over-ripening and Eternity auto-harvesting.
- **4 Prestige Layers & 9 Challenges/Trials**:
  - *Singularity Collapse* (Singularity Shards, Perks, Automation unlocks, 3 Tier-1 Challenges)
  - *Temporal Convergence* (Chronons, Meta-Upgrades, 4×4 Grid, 3 Tier-2 Ascension Trials)
  - *Eternity Horizon* (Eternity Essence, 5×5 Grid, Milestones, Zone 100 Singularity Spire)
  - *Cosmic Transcendence* (Cosmic Cores, 6×6 Grid, Parallel Timeline III, 3 Tier-3 Cosmic Trials, Zone 200 Omega Horizon)
- **Temporal Overdrive & Offline Progress**: Up to 7 days of deterministic offline replay plus banked 3.5× Overdrive dilation.
- **Forward-Only Save System (`v5`)**: Chunked browser cookie autosaving (with `localStorage` fallback), checksummed `AF5:` import/export strings, double-confirmed save wipe, and automated `v1 → v2 → v3 → v4 → v5` migrations.
- **Spoiler-Free Codex Wiki (`wiki.html`)**: Single-source 10-Phase guide with free phase peeking and live balance tables read directly from `config.mjs`.
- **UI, UX & Accessibility**: Persistent-DOM 20 FPS rendering, 0.5s delayed live tooltips, feature unlock tutorial modal with `?` replay buttons, progressive disclosure, keyboard shortcuts (`1–5`, `Space`, `M`, `B`, `O`, `Esc`), and responsive side-panel support down to `420px`.
- **Automated Verification**: Deterministic Node unit test suite (`test/engine.test.mjs`) and 100-day human-schedule balance simulator (`sim/simulate.mjs`).
- **GitHub Pages Deployment**: Static ES-module deployment workflow (`.github/workflows/pages.yml`) and `.nojekyll`.

[Unreleased]: https://github.com/mafhcow/aetherforge/compare/v4.1.1...HEAD
[4.1.1]: https://github.com/mafhcow/aetherforge/compare/v4.1.0...v4.1.1
[4.1.0]: https://github.com/mafhcow/aetherforge/compare/v4.0.7...v4.1.0
[4.0.7]: https://github.com/mafhcow/aetherforge/compare/v4.0.6...v4.0.7
[4.0.6]: https://github.com/mafhcow/aetherforge/compare/v4.0.5...v4.0.6
[4.0.5]: https://github.com/mafhcow/aetherforge/compare/v4.0.4...v4.0.5
[4.0.4]: https://github.com/mafhcow/aetherforge/compare/v4.0.3...v4.0.4
[4.0.3]: https://github.com/mafhcow/aetherforge/compare/v4.0.2...v4.0.3
[4.0.2]: https://github.com/mafhcow/aetherforge/compare/v4.0.1...v4.0.2
[4.0.1]: https://github.com/mafhcow/aetherforge/compare/v4.0.0...v4.0.1
[4.0.0]: https://github.com/mafhcow/aetherforge/compare/v3.3.1...v4.0.0
[3.3.1]: https://github.com/mafhcow/aetherforge/compare/v3.3.0...v3.3.1
[3.3.0]: https://github.com/mafhcow/aetherforge/compare/v3.2.0...v3.3.0
[3.2.0]: https://github.com/mafhcow/aetherforge/compare/v3.1.3...v3.2.0
[3.1.3]: https://github.com/mafhcow/aetherforge/compare/v3.1.2...v3.1.3
[3.1.2]: https://github.com/mafhcow/aetherforge/compare/v3.1.1...v3.1.2
[3.1.1]: https://github.com/mafhcow/aetherforge/compare/v3.1.0...v3.1.1
[3.1.0]: https://github.com/mafhcow/aetherforge/compare/v3.0.2...v3.1.0
[3.0.2]: https://github.com/mafhcow/aetherforge/compare/v3.0.1...v3.0.2
[3.0.1]: https://github.com/mafhcow/aetherforge/compare/v3.0.0...v3.0.1
[3.0.0]: https://github.com/mafhcow/aetherforge/compare/v2.4.1...v3.0.0
[2.4.1]: https://github.com/mafhcow/aetherforge/compare/v2.4.0...v2.4.1
[2.4.0]: https://github.com/mafhcow/aetherforge/compare/v2.3.3...v2.4.0
[2.3.3]: https://github.com/mafhcow/aetherforge/compare/v2.3.2...v2.3.3
[2.3.2]: https://github.com/mafhcow/aetherforge/compare/v2.3.1...v2.3.2
[2.3.1]: https://github.com/mafhcow/aetherforge/compare/v2.3.0...v2.3.1
[2.3.0]: https://github.com/mafhcow/aetherforge/compare/v2.2.0...v2.3.0
[2.2.0]: https://github.com/mafhcow/aetherforge/compare/v2.1.2...v2.2.0
[2.1.2]: https://github.com/mafhcow/aetherforge/compare/v2.1.1...v2.1.2
[2.1.1]: https://github.com/mafhcow/aetherforge/compare/v2.1.0...v2.1.1
[2.1.0]: https://github.com/mafhcow/aetherforge/compare/v2.0.3...v2.1.0
[2.0.3]: https://github.com/mafhcow/aetherforge/compare/v2.0.2...v2.0.3
[2.0.2]: https://github.com/mafhcow/aetherforge/compare/v2.0.1...v2.0.2
[2.0.1]: https://github.com/mafhcow/aetherforge/compare/v2.0.0...v2.0.1
[2.0.0]: https://github.com/mafhcow/aetherforge/compare/v1.11.1...v2.0.0
[1.11.1]: https://github.com/mafhcow/aetherforge/compare/v1.11.0...v1.11.1
[1.11.0]: https://github.com/mafhcow/aetherforge/compare/v1.10.1...v1.11.0
[1.10.1]: https://github.com/mafhcow/aetherforge/compare/v1.10.0...v1.10.1
[1.10.0]: https://github.com/mafhcow/aetherforge/compare/v1.9.0...v1.10.0
[1.9.0]: https://github.com/mafhcow/aetherforge/compare/v1.8.0...v1.9.0
[1.8.0]: https://github.com/mafhcow/aetherforge/compare/v1.7.1...v1.8.0
[1.7.1]: https://github.com/mafhcow/aetherforge/compare/v1.7.0...v1.7.1
[1.7.0]: https://github.com/mafhcow/aetherforge/compare/v1.6.0...v1.7.0
[1.6.0]: https://github.com/mafhcow/aetherforge/compare/v1.5.0...v1.6.0
[1.5.0]: https://github.com/mafhcow/aetherforge/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/mafhcow/aetherforge/compare/v1.3.1...v1.4.0
[1.3.1]: https://github.com/mafhcow/aetherforge/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/mafhcow/aetherforge/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/mafhcow/aetherforge/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/mafhcow/aetherforge/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/mafhcow/aetherforge/releases/tag/v1.0.0
