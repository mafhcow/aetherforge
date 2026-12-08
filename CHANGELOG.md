# Changelog

All notable changes to **Aetherforge** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

- _No unreleased changes yet._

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

[Unreleased]: https://github.com/mafhcow/aetherforge/compare/v1.7.0...HEAD
[1.7.0]: https://github.com/mafhcow/aetherforge/compare/v1.6.0...v1.7.0
[1.6.0]: https://github.com/mafhcow/aetherforge/compare/v1.5.0...v1.6.0
[1.5.0]: https://github.com/mafhcow/aetherforge/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/mafhcow/aetherforge/compare/v1.3.1...v1.4.0
[1.3.1]: https://github.com/mafhcow/aetherforge/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/mafhcow/aetherforge/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/mafhcow/aetherforge/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/mafhcow/aetherforge/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/mafhcow/aetherforge/releases/tag/v1.0.0
