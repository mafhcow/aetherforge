---
name: aetherforge-dev
description: >-
  Topline development guide, architecture rules, and balance-testing workflow for Aetherforge.
  Activate whenever adding features, refactoring modules, tuning game balance, fixing bugs,
  or updating documentation in the Aetherforge incremental game repository.
---

# Aetherforge Development Skill

Use this skill as the authoritative engineering runbook for developing and evolving **Aetherforge** (10-Phase ~3-Month Edition, Save Schema `v5`). As the project grows and expectations evolve, agents are encouraged to update this skill and `docs/` alongside code changes so documentation never drifts from reality.

---

## 1. Non-Negotiable Architecture Rules

1. **Zero-Dependency Native ES Modules**: Keep the project runnable directly in Node 20+ and modern browsers (`type="module"`) without requiring a bundler, unless the user explicitly chooses to introduce a build pipeline.
2. **Strict Engine / UI Boundary**:
   - `src/engine/` must remain **pure, deterministic, and DOM-free**. Never reference `window`, `document`, `setInterval`, `Date.now()` inside `tick()`, or `Math.random()` inside engine simulation logic.
   - Only `src/engine/save.mjs` touches `document.cookie` / `localStorage`, and it must accept an injectable `doc` parameter for Node unit tests.
   - `src/ui/renderers.mjs` must only **read** state and update DOM; state mutations happen exclusively via engine action functions called from `src/ui/app.mjs`.
3. **Persistent-DOM Rendering & Progressive Disclosure**:
   - NEVER overwrite interactive button containers with `.innerHTML` on the 50ms (`20 FPS`) tick loop — doing so breaks human clicks, 200ms holds, and live tooltips. Create elements once and patch text/classes/attributes in place.
   - Keep far-future locked items uncluttered using `.hidden` progressive disclosure (show all unlocked items + at most the next 2 locked items) and maintain responsive side-panel support down to `420px` width.
   - Tooltips (`src/ui/tooltip.mjs`) use a `500ms` (`0.5s`) hover delay and call `refreshTooltip()` each render tick so visible tooltips stay live without flickering.
4. **Single Source of Truth for Balance**:
   - All numeric constants, cost curves, unlock thresholds, tiers, perks, grid nodes, incubators, challenges, and prestige upgrades live in `src/engine/config.mjs`.
   - Never duplicate cost/multiplier formulas in UI code — always import selectors from `src/engine/engine.mjs` (or `multipliers.mjs` / `rift.mjs` / `prestige.mjs`).
5. **Strict Forward-Only Save Compatibility (NON-NEGOTIABLE)**:
   - **Updates MUST NEVER break pre-existing player saves** (cookie saves or exported strings from any earlier version).
   - Whenever adding or restructuring state fields:
     1. Increment `SAVE_VERSION` in `src/engine/config.mjs` (currently `5`).
     2. Add an ordered migration step in `src/engine/migrations.mjs` (`MIGRATIONS[prevVer]`).
     3. Update BOTH `createInitialState()` and `mergeWithDefaults()` in `src/engine/state.mjs`.
     4. Preserve frozen legacy save fixture tests (`v1`, `v2`, `v3`, `v4`) in `test/engine.test.mjs` verifying migration & ticking.
   - Keep cookie autosaving chunked (`af_save_0`, `af_save_1`, ...) under 4 KB per cookie, and preserve `AF<ver>:<checksum>:<base64url>` validation in `src/engine/save.mjs`.
6. **Mandatory Wiki Maintenance (`src/wiki/wikiData.mjs`)**:
   - The in-game Codex Wiki (`wiki.html`) is **single-source and phase-gated** across **Phases I–X** via `minPhase` tags on topics and sections (plus dynamic reference tables pulled directly from `config.mjs`), with free peeking across all 10 phases.
   - **NEVER duplicate articles per phase.** Always add or update `minPhase`-tagged sections inside `src/wiki/wikiData.mjs`.
   - **MUST KEEP UP TO DATE**: Every feature, mechanic, balance shift, or strategy change MUST include a corresponding update to `src/wiki/wikiData.mjs` so the player-facing Wiki never goes stale.
7. **Branch, Merge & Push Rule (NON-NEGOTIABLE)**:
   - Perform all future development on `dev` or feature branches — keep `main` clean as the deployed GitHub Pages branch.
   - **NEVER merge into `main` or push to `origin` unless the user explicitly asks to merge or push.**
8. **Version & CHANGELOG Rule**:
   - Maintain `GAME_VERSION` in `src/engine/config.mjs` in sync with `"version"` in `package.json` (displayed in both the Game header and Wiki header).
   - Maintain `CHANGELOG.md` in Keep a Changelog format: log ongoing work under `[Unreleased]`, and bump `GAME_VERSION`, `package.json`, and a dated release section in `CHANGELOG.md` whenever cutting a release.

---

## 2. Module Map (Where Code Belongs)

- `src/engine/config.mjs` — Tunable balance data (`SAVE_VERSION = 5`), 14 tiers (`T1`–`T14`), 4 focus channels, 3 rift sectors, 16 grid nodes, 4 incubators, perks, 9 challenges/trials, and Convergence / Eternity / Transcendence upgrades & milestones.
- `src/engine/state.mjs` — `v5` state shape (36-cell grids & loadouts, `transcendence`, `autoEnabled.relics`, `seenTutorials`), factory, deep-clone, and defaults merger.
- `src/engine/migrations.mjs` — Ordered forward-only save migrations (`v1 → v2` 3×3→5×5 + loadouts/eternity, `v2 → v3` Thermal Flux, `v3 → v4` 5×5→6×6 + Transcendence + Auto-Relics, `v4 → v5` `seenTutorials` backfill from unlocked milestones).
- `src/engine/grid.mjs` — Dynamic 3×3 / 4×4 / 5×5 / 6×6 Resonance Grid with Thermal Load & Tempering, Spatial Boss Hazards, Zone Flux Anomalies, Echo Mirrors, Loadouts, Parallel Timeline II (Idle at 35%/65%/80%), and Parallel Timeline III (Harvest at 60% alongside Push & Idle).
- `src/engine/incubators.mjs` — Multi-hour/overnight Temporal Incubators (over-ripening up to 300% & Eternity auto-harvest).
- `src/engine/multipliers.mjs` — Pure read-only derivation of all multipliers (`forgeMult`, `combatMult`, `essenceMult`, `coreMult`, `horizonBreakerLvl`, etc.), focus capacities, and Forge math.
- `src/engine/rift.mjs` — Rift combat, branching Rift Sectors (`core`, `nebula`, `breach`), Construct stats, multi-phase walls (Z9, Z25, Z68, Z100 Cosmic, Z165 Omega), Stances, and Relic Shard upgrades.
- `src/engine/prestige.mjs` — 4 Prestige layers: Collapse, Convergence, Eternity Horizon (+ Milestones), and Cosmic Transcendence (+ Milestones & Auto-Relics), plus 9 Challenges/Trials.
- `src/engine/engine.mjs` — `tick()`, `applyOfflineProgress()` (up to 7 days), Forge/Focus/Grid/Loadout/Overdrive actions, and public re-exports.
- `src/engine/save.mjs` — Checksummed `AF5:...` export/import encoding and chunked cookie persistence.
- `src/ui/tooltip.mjs` — 0.5s delayed singleton tooltip with live `refreshTooltip()`.
- `src/ui/renderers.mjs` — Persistent-DOM panel renderers (consolidated 5-tab layout + Rift/Prestige sub-tabs), progressive disclosure (unlocked + next 2 locked), Automation Status Strip, Buy Max controls, and live Rift Combat Breakdown Modal.
- `src/ui/app.mjs` — App bootstrap, 20 FPS loop, cookie autosave timer, feature unlock tutorial modal (`#tutorial-modal` + `?` replay buttons), Escape/backdrop modal logic, `1–5` tab hotkeys, event delegation.
- `src/wiki/wikiData.mjs` & `src/wiki/wikiApp.mjs` — Single-source 10-Phase Codex Wiki with free phase peeking and live `config.mjs` tables & thresholds.
- `sim/simulate.mjs` — 100-day Human-Schedule simulator (active first 20m → hourly check-ins 16h/day + 8h sleep) asserting calm early onboarding, Zone 200 Omega Victory between Day 70–96, every phase ≤ 14 days, and 0 NaN/Infinity anomalies.
- `test/engine.test.mjs` — Deterministic unit tests including frozen `v1`/`v2`/`v3`/`v4 → v5` legacy save fixtures.

For full details, see `docs/ARCHITECTURE.md` and `docs/BALANCE_AND_SIMULATION.md`.

---

## 3. Standard Development & Verification Workflow

Every non-trivial change MUST follow this loop before finishing:

1. **Design & Scope**: Identify which domain module owns the logic (`config`, `multipliers`, `rift`, `prestige`, `grid`, `incubators`, `migrations`, `engine`, `ui`, or `wiki`). Avoid bloating `engine.mjs` or `app.mjs` — extract a new focused module if a domain grows past ~300 lines.
2. **Implement**:
   - Update `config.mjs`, `state.mjs`, and `migrations.mjs` first if adding new content or state fields.
   - Implement pure engine logic and export any needed selectors from `engine.mjs`.
   - Wire persistent-DOM UI rendering in `renderers.mjs` and event handling in `app.mjs`.
   - Update `src/wiki/wikiData.mjs` / `src/wiki/wikiApp.mjs` in the same change.
3. **Run Unit Tests**:
   ```bash
   node --test test/engine.test.mjs
   ```
   Add new test cases for every new mechanic, edge case, or migration step.
4. **Run 100-Day Balance & Pacing Simulation**:
   ```bash
   node sim/simulate.mjs
   ```
   - Verify **zero `NaN`/`Infinity` anomalies**.
   - Verify Zone 200 Omega Victory lands in the **Day 70–96 (~3-month)** window and **every individual phase is ≤ 14 days**.
   - If you added a major new mechanic or phase, update the bot strategy and assertions in `sim/simulate.mjs` so it exercises the new content!
5. **Visual / Browser Sanity Check** (for UI / Wiki changes):
   - Serve via `node server.mjs` (`http://127.0.0.1:4173`) and verify live rendering, persistent-DOM click holds, tooltips, cookie persistence, and Wiki phase peeking.
6. **Keep Docs & This Skill Current**:
   - Update `docs/ARCHITECTURE.md`, `docs/BALANCE_AND_SIMULATION.md`, `README.md`, or this `SKILL.md` whenever module boundaries, prestige layers, or pacing targets change.

---

## 4. Common Pitfalls to Avoid

- **Cascading Generator `Infinity` Explosions**: Never apply full `forgeMult` equally to all cascading tiers (`T1..T14`), and ensure higher tiers have steeper `costScale` than their per-10 `milestoneMult` gain. Always verify with a full 100-day `sim/simulate.mjs` run.
- **50ms `.innerHTML` Thrashing**: Never rebuild interactive button containers via `.innerHTML` inside the tick loop; use persistent DOM nodes.
- **Stale UI Numbers**: Never hardcode multiplier previews in `renderers.mjs`; always call `computeMultipliers(state)` and engine cost/reward helpers.
- **Breaking Cookie Limits**: Never store the entire save in a single unchunked cookie; always route through `saveToCookies()` in `src/engine/save.mjs`.
- **Breaking Old Saves**: Never assume a newly added field exists on a loaded save; always bump `SAVE_VERSION`, add a migration in `migrations.mjs`, and default it in `mergeWithDefaults()`.
