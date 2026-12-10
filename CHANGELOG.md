# Changelog

All notable changes to **Aetherforge** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

- _No unreleased changes yet._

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

[Unreleased]: https://github.com/mafhcow/aetherforge/compare/v1.11.1...HEAD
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
