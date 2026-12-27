# Balance & Pacing Simulation Guide (10-Phase 3-Month Edition)

Aetherforge is balanced for a **realistic long-form idle player**: fairly active during the first ~20 minutes of onboarding, then checking in for a few minutes roughly **once per hour during 16 waking hours/day**, with **8-hour overnight sleep/work blocks** of zero input.

The headless simulator (`sim/simulate.mjs`) executes the **exact same engine** (`src/engine/`) across **100 simulated days (~3.3 months)** in under 5 seconds to guarantee healthy pacing, satisfying multi-day walls, zero individual phase lasting longer than **14 days (2 weeks)**, and zero `NaN`/`Infinity` overflows.

---

## 10-Phase 3-Month Progression Roadmap

Verified on the 100-day Human-Schedule simulator (`node sim/simulate.mjs`, 19/19 assertions PASS):

| Phase | Name | Verified Sim Completion | Phase Duration | Signature Mechanics & Walls |
| :--- | :--- | :--- | :--- | :--- |
| **Phase I** | **The Ignition** | `7m 27s` | `0.01 d` | Condense Aether, `T1` (`11s`), Focus Pool (`1m 11s`, 380 Aether), Rift Expeditions (`3m 38s`, 15K Aether), Zones 1–4. |
| **Phase II** | **Resonance Circuit** | `18m 50s` | `0.01 d` | 3×3 Thermal Resonance Grid (Z4), Loadouts, Rift Sectors, Wall #1 (Z10–12) → **Collapse #1**. |
| **Phase III** | **Singularity Collapse** | `Day 2, 07h 00m` | `1.28 d` | Perks, Automation, `T5–T6`, **Temporal Incubators** (`5h 33m`, 1h–12h cycles), Tier-1 Challenges → **Convergence #1**. |
| **Phase IV** | **Temporal Convergence** | `Day 6, 14h 30m` | `4.31 d` | **Chronons**, **4×4 Grid Matrix IV**, **Parallel Timeline II** (background Idle loadout), `T7` Void Loom → Z60. |
| **Phase V** | **Astral Sanctum** | `Day 18, 07h 00m` | `11.69 d` | Tier-2 Ascension Trials (*Hollow Circuit*, *Shattered Time*, *Singularity Debt*), `T8` Astral Loom, Endgame Nodes → **Eternity #1** (Z68). |
| **Phase VI** | **Eternity Horizon** | `Day 30, 03h 30m` | `11.85 d` | **Prestige Layer 3 (Eternity)**, **Eternity Milestones** (Auto-Harvest, Keep Perks, Passive Prestige Stream, Spire Surge), **5×5 Grid**, `T9–T10` → Z95. |
| **Phase VII** | **The Singularity Spire** | `Day 40, 13h 00m` | `10.40 d` | Spire climb through Zones 95–100 powered by 5×5 Omega Relay circuits & Spire Breaker → **Zone 100 Spire Victory** & **Transcendence #1**. |
| **Phase VIII** | **Cosmic Transcendence** | `Day 54, 00h 30m` | `13.48 d` | **Prestige Layer 4 (Transcendence)**, **Cosmic Cores**, **6×6 Grid Matrix VI (36 cells)**, **Auto-Relic Upgrades**, `T11–T12`, Astral Prism & Zero-Point Cryo, Tier-3 Cosmic Trials (*Entropy*, *Void Eclipse*) → Z135. |
| **Phase IX** | **Parallel Continuum** | `Day 64, 01h 30m` | `10.04 d` | **Parallel Timeline III** (runs BOTH saved Idle + Harvest loadouts passively alongside Push!), `T13` Parallel Continuum, Timeline Anchors, *Omega Gauntlet* (Z162) → Z166. |
| **Phase X** | **Omega Horizon** | `Day 75, 05h 00m` | `11.15 d` | `T14` Omega Singularity, **Omega Singularity Core** (+4 Heat apex node), **Horizon Breaker**, **Zone 200 Omega Victory** + **Endless Omega** (reaches Z205 by Day 100)! |

> **Pacing Invariant**: Every single phase lasts **≤ 14 days** (max observed phase duration is `13.48 days`), and total completion (Zone 200 Omega Victory) lands cleanly inside the **Day 70 – Day 96 (~3-month)** target window (`Day 75.21`). Early onboarding is deliberately calm so Focus (~1.2m), Rift (~3.6m), Grid (~7.5m), and Collapse (~19m) introduce one system at a time.

---

## Key Mathematical Safeguards

1. **100-Day Float64 Stability (`T1`–`T14`)**:
   - Tier 0 (`T1`) receives full `forgeMult`; higher cascading tiers (`T2`–`T14`) scale with a damped `forgeMult` exponent, and per-10 milestone bonuses soft-cap smoothly past 100 bought. This keeps 100-day Endless Omega Aether well below `1.8e308` with zero `NaN` or `Infinity` anomalies.
2. **Multi-Phase Engineered Walls & Breakers**:
   - Distinct enemy HP wall inflections at **Z9**, **Z25**, **Z68**, **Z100** (Cosmic Wall), and **Z165** (Omega Wall) prevent runaway zone skipping.
   - **Spire Breaker** (Eternity) and **Horizon Breaker** (Transcendence) progressively tame post-Z25 and post-Z100 wall exponents so prestige investments feel tangibly transformative.
3. **Dynamic Spatial Tradeoffs (Thermal Load, Tempering & Boss Hazards)**:
   - Grid Nodes generate Heat (`+1` to `+4`) or Coolant (`-1` to `-3`). Safe Heat caps scale with Grid size (`6`, `11`, `18`, `27`).
   - Staying cool grants `+25%` Focus & Incubator stability; overheating grants `+20%` extra Forge & Combat output per excess Heat AND generates **Thermal Flux** (permanent run-long Grid Tempering) at the cost of Construct HP & Focus speed.
   - Every 5th Zone triggers a rotating **Zone Flux Anomaly** (`+40%`) and **Spatial Boss Hazard** (*Solar Flare*, *Cryo Lock*, *Phase Storm*).
4. **Idle-First Overnight Mechanics**:
   - **Temporal Incubators** over-ripen up to `300%`, and auto-harvest offline once Eternity Milestone 1 is reached.
   - **Relic Nebula** sector farms `2.8×` Relic Shards & `+50%` Overdrive while away.
   - **Parallel Timeline II** (Convergence/Eternity/Transcendence: `35%`/`65%`/`80%` Idle loadout) and **Parallel Timeline III** (Phase IX: `+60%` Harvest loadout simultaneously) reward building all three Grid Loadouts.

---

## Running the 100-Day Simulator

```bash
node sim/simulate.mjs
```

The simulator uses fast adaptive time-stepping (`dt = 1s` for the first 25 minutes, `dt = 60s` for the rest of Day 1, and `dt = 1800s` for Days 2–100) so 100 full simulated days execute in under 5 seconds and assert all 19 pacing, early-onboarding, duration (`≤ 14d/phase`), and numeric-stability gates.

---

## The Shattered Continuum (Phases XI–XVIII · 6-Profile Real-Engine Multi-Cadence Arc)

Unlocked via a one-way soft reset after clearing First Continuum Zone 200, **The Shattered Continuum** (Phases XI–XVIII) is calibrated by driving the **exact production engine** (`src/engine/u2Engine.mjs`, `u2Grid.mjs`, `u2Config.mjs` — zero duplicated simulation math!) with **wall-coupled Enemy ATK scaling** across **6 apples-to-apples check-in cadences** (`5m`, `10m`, `15m`, `30m`, `Std 2h`, `Idle 4h`) using identical `300s` engine chunking and Structural Multi-Cell Simulated Annealing (`node sim/u2_sim.mjs`, 0 `NaN`/`Infinity`):

### Principled Simulation & Grid-Optimization Process

Our simulation audit established four non-negotiable engineering principles for `sim/u2_sim.mjs` (and any future simulator):

1. **Activity Period Is the Sole Constraint**:
   - The player's check-in cadence (`intervalHrs`: `5m`, `10m`, `15m`, `30m`, `2h`, `4h`) is the **only** behavioral constraint modeled by the simulator.
   - Every other decision — prestige reset timing, currency allocation, Modulator pairing, Parallel Astral Circuit loadouts, Rift sector/stance switching, Trial entry, and automation budget sliders — is a free parameter optimized to finish as fast as possible.
2. **Zero Arbitrary Wall-Clock Floors + Cadence-Invariant Climb-Knee Guards**:
   - Never impose arbitrary wall-clock prestige floors (e.g. `1h`/`3h` minimums): keep `minVoidHrs = minFractureHrs = minReckonHrs = intervalHrs` so active runs can reset as soon as they stall.
   - Guard gain-threshold spike resets and Trial entries with a **cadence-invariant climb-knee check** (`rolledOver || slowedDown`):
     - `rolledOver`: sustained wall-clock prestige rate has rolled over (`curRatePerHr <= 0.85 * peakRatePerHr`).
     - `slowedDown`: `lastChunkZones <= 1` measured inside a fixed `300s` engine chunk (100% invariant across `5m`..`4h`).
   - This prevents both premature mid-climb resets (never cutting short a run still pushing `>= 2` zones per 5m) and high-frequency transient-spike spam resets.
3. **Structural Multi-Cell SA + Coordinate-Descent Polish (`optimizeU2Grid`)**:
   - Upgraded search budget: `10–12` restarts × `2,800–4,000` iterations (cached per `(dim, unlocked, objective, challenge, bonusCopies)`), plus `extraDeep` (`24` restarts × `9,000` iters) for offline Codex Wiki blueprint audits.
   - Diverse initializations: polished greedy, dense random, sparse moat-friendly random, and explicit isolated `void_hermit` + empty moat + diagonal `prism_splitter` seeds.
   - **6 Structural Multi-Cell Moves**: (1) Pairwise swap, (2) Single-cell mutate with 20% explicit empty-cell (`-`) exploration, (3) 2-cell joint adjacent/diagonal move, (4) **Atomic Hermit-moat carving** (place/relocate `void_hermit` + clear all 4 orthogonal neighbors + optional diagonal `prism_splitter`), (5) Full Row/Column swap (realigns `line_resonator` beams), and (6) Thermal-balance joint move (`cryo_sink`/`sentinel_beacon` + paired mutation).
   - **Deterministic Post-SA Polish (`polishU2Grid`)**: Exhaustive single-cell coordinate descent (including `-`) and pairwise swaps until local convergence, paired with optimal Parallel Astral Circuits II/III Push loadout slotting.
4. **Mandatory 6-Profile Monotonicity & Health Invariant**:
   - Total Zone 200 completion time MUST satisfy strict cadence monotonicity:
     `Active 5m <= Active 10m <= Active 15m <= Active 30m <= Std 2h <= Idle 4h`
   - **Any monotonicity inversion signals a bot heuristic bug** (e.g., premature resets, noisy rate sampling, or Trial aborts) that MUST be diagnosed and fixed *before* tuning engine balance!

### Verified 6-Profile Progression Table (Post-Rebalance, Phases XV–XVIII Tuned)

| Phase | Name | Active 5m | Active 10m | Active 15m | Active 30m | Std (2h) | Idle (4h) | Signature Mechanics & Walls |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| **Phase XI** | **Shattered Awakening** (Z1–14) | `0.05 d` | `0.05 d` | `0.06 d` | `0.10 d` | `0.50 d` | `0.67 d` | 25-cell Zones, `A1–A3` Astral Forge, 4 Void Armaments, Mk.I–II Chassis, Astral Sentinel + Tactical Auras, 4 Rotating Boss Archetypes. |
| **Phase XII** | **Void Collapse** (Z15–44) | `2.55 d` | `2.82 d` | `3.92 d` | `3.88 d` | `12.00 d` | `17.66 d` | Void Shards (Z15+), Auto-Armaments (`Balanced`/`Offense`/`Defense`), 4×4 Matrix IV, Diagonal Prisms, Void Hermit, Tier-1 Trials. |
| **Phase XIII** | **Astral Fracture** (Z45–79) | `1.73 d` | `1.98 d` | `1.96 d` | `2.58 d` | `5.92 d` | `16.84 d` | Astral Prisms (Z45+), Void Wall Breaker, Sentinel Beacons, Auto-Void Upgrades, 5×5 Matrix V, Tier-2 Trials. |
| **Phase XIV** | **The Resonance Forge** (Z80–109) | `1.07 d` | `1.30 d` | `1.47 d` | `2.13 d` | `3.66 d` | `5.66 d` | **Astral Modulators** (4 mid-run Dust+Prism slots), **Phase Inverters**, **Void Bridges**, Mk.IV Astral Titan. |
| **Phase XV** | **Singularity Reckoning** (Z110–139) | `2.54 d` | `2.96 d` | `2.81 d` | `3.27 d` | `9.59 d` | `10.34 d` | Entropy Pearls (Z110+), Astral Wall Breaker, 6×6 Matrix VI, Entropy Heart, Auto-Prisms, Mk.V Void Sovereign, Wall 4 (`Z110+`). |
| **Phase XVI** | **Parallel Astral Circuits** (Z140–164) | `3.42 d` | `3.38 d` | `3.24 d` | `2.94 d` | `10.25 d` | `10.83 d` | **Parallel Astral Circuits II & III** (passive Idle @ 50% & Harvest @ 40%), **Auto-Modulators**, Wall 5 (`Z140+`). |
| **Phase XVII** | **The Entropy Crucible** (Z165–184) | `3.32 d` | `3.12 d` | `3.14 d` | `3.73 d` | `9.33 d` | `10.17 d` | **7×7 Astral Matrix VII (49 cells)**, **Thermal Dynamo**, **Singularity Lens**, **Auto-Pearls**, Wall 6 (`Z165+`), Tier-3 Gauntlets. |
| **Phase XVIII** | **The True Omega** (Z185–200) | `1.68 d` | `2.13 d` | `1.90 d` | `1.95 d` | `11.17 d` | `11.50 d` | `A8` Omega Loom, Sentinel Lv.32+, final push through Wall 7 (`Z185+`) to **Astral Zone 200: The True Omega**! |
| **TOTAL** | **Zone 200 Completion** | **`16.36 d`** | **`17.74 d`** | **`18.50 d`** | **`20.58 d`** | **`62.42 d`** | **`83.67 d`** | **100% strictly monotonic** (`16.36 < 17.74 < 18.50 < 20.58 < 62.42 < 83.67 d`), every `Std (2h)` phase `<= 12.00 d`, Phases XV–XVIII combined `40.34 d`, 0 anomalies, 7×7 SA/Naive spread `3.44×`. |

**Verified Shattered Continuum Safeguards**:
- **Zero-Duplication Real-Engine Parity**: `sim/u2_sim.mjs` imports and drives `tickU2`, `evaluateU2Grid`, `computeU2Multipliers`, and all real prestige/upgrade/challenge functions directly — eliminating simulator-vs-production drift.
- **Wall-Coupled Enemy ATK Proportionality**: Enemy ATK shares the exact same HP wall product (`earlyArmor * w1..w7`) with late-game ramps at Z110+ and Z165+, keeping Construct HP, Obsidian Aegis, Bulwark Modulators, and Bastion Auras genuinely relevant through Z200.
- **Monotonic Multi-Cadence Health Gate**: All 6 profiles (`5m`, `10m`, `15m`, `30m`, `Std 2h`, `Idle 4h`) must clear Zone 200 with zero `NaN`/`Infinity` anomalies, strictly monotonic total completion times, and every individual phase ≤ `14.0 days` on `Std (2h)`.

---

## The Sovereign Expanse (Phases XIX–XXVI · 6-Profile Real-Engine Multi-Cadence Arc)

Unlocked via a one-way **Sovereign Gate** after clearing Shattered Continuum Zone 200, **The Sovereign Expanse** (Phases XIX–XXVI, Zones 1–300) is calibrated by driving the **exact production engine** (`src/engine/u3Engine.mjs`, `u3Grid.mjs`, `u3Conduit.mjs`, `u3Astrolabe.mjs`, `u3Config.mjs`) with a high-level principled bot (`node sim/u3_sim.mjs`, 0 `NaN`/`Infinity`) featuring:
- **3-Regime Thermal Polarity & Structural SA Grid Optimizer**: Actively uses all three distinct thermal regimes — **Pyro (`+3..+18`/`+21`)** for Push (`+85%` ATK, `+40%` AtkSpd, `+35%` Super-Boss dmg, `+1` Overkill/6°; `-45%` Echoes, `-25%` Dust), **Temperate (`|H| ≤ 2`, peaking at `H = 0`)** for Echo Harvest (`+65%` Echoes, `+25%` ATK/HP, `+20%` Forge/Dust), and **Cryo (`-3..-18`)** for Idle/Farm (`+85%` Forge & Dust, `+65%` Warden XP, `+55%` HP; `-20%` ATK).
- **Dedicated Diverse Minigame Solvers**:
  - *Harmonic Prism Conduit* (`4×3 → 6×5`): Uncapped exponential overheating (`0.75^netHeat`, `-25%`/excess Heat), Chiller scaling, and additive `catalyst` stacking — achieving **7/7 distinct tile diversity** at every chamber size (`netHeat <= 0`).
  - *The Stellar Astrolabe* (`3 → 6` rings): Dynamic transit requirement (`r1.step !== r2.step`) and unique Celestial Bodies (max 1 copy/planet) — showcasing all 5 gear ratios, 5–6 unique planets, and Syzygy + Trine + Opposition pulses with `0` Eclipses.
- **Alternating Strategic Runs, Cryo-Idle Nebula Bursts & Anti-Swap Verification**: Alternates dedicated Temperate (`H = 0`) Echo Harvest runs, Pyro Push runs, and short Cryo Relic Nebula Dust bursts (saving `-157.9h` of wall-fighting / `~2–3 real days` on `Active 5m`). With `echoZoneGrowth = 1.08`, wearing Temperate Harvest across `Z15–50` earns **`5.76×`** more Sovereign Echoes than final-zone swapping alone (final-zone share `7.91%`).

### Verified 6-Profile Progression Table (Phases XIX–XXVI, Zones 1–300)

| Phase | Name | Active 5m | Active 10m | Active 15m | Active 30m | **Std (2h)** | Idle (4h) | Std MeanRun |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Phase XIX** | **Sovereign Awakening** (Z1–30) | `0.81 d` | `0.64 d` | `1.77 d` | `1.40 d` | **`5.17 d`** | `9.00 d` | `11.00h (10)` |
| **Phase XX** | **The Prism Conduit** (Z31–65) | `2.17 d` | `2.72 d` | `3.15 d` | `4.04 d` | **`7.33 d`** | `14.67 d` | `5.74h (31)` |
| **Phase XXI** | **The Stellar Astrolabe** (Z66–105) | `1.26 d` | `1.48 d` | `1.73 d` | `2.62 d` | **`6.83 d`** | `8.66 d` | `5.40h (30)` |
| **Phase XXII** | **Harmonic Convergence** (Z106–150) | `1.99 d` | `1.86 d` | `2.36 d` | `3.92 d` | **`8.42 d`** | `14.00 d` | `5.49h (35)` |
| **Phase XXIII** | **Celestial Crucible** (Z151–195) | `1.70 d` | `1.65 d` | `1.98 d` | `3.17 d` | **`6.92 d`** | `11.00 d` | `5.79h (28)` |
| **Phase XXIV** | **Sovereign Dominion** (Z196–240) | `1.73 d` | `1.97 d` | `2.39 d` | `3.25 d` | **`7.08 d`** | `12.17 d` | `6.22h (27)` |
| **Phase XXV** | **Astral Zenith** (Z241–275) | `2.08 d` | `2.03 d` | `2.47 d` | `2.91 d` | **`7.75 d`** | `11.33 d` | `5.11h (36)` |
| **Phase XXVI** | **The Sovereign Crown** (Z276–300) | `1.02 d` | `1.64 d` | `1.12 d` | `2.04 d` | **`5.42 d`** | `10.00 d` | `4.47h (34)` |
| **TOTAL** | **Zone 300 Completion** | **`12.76 d`** | **`13.99 d`** | **`16.97 d`** | **`23.35 d`** | **`54.92 d`** | **`90.83 d`** | `239 Asc` |

- **All 4 Simulator Gates PASS**: Anti-Swap Invariant (`5.76×`), 0 `NaN`/`Infinity` across all 6 profiles, **100% strict monotonicity** (`12.76d < 13.99d < 16.97d < 23.35d < 54.92d < 90.83d`), every `Std (2h)` phase `≤ 8.42d` (Total `54.92d`, 239 Ascensions), genuine Construct survival pressure (`enemyAtkHpRatio = 0.0045`) across all 6 Boss Archetypes & Super-Bosses, full Multi-Zone Overkill cascading (crediting Echoes & Warden XP per cleared zone), and `Momentum Leap` capped at `50%` of Highest Zone.

---

## The Axiom Citadel (Phases XXVII–XXXIV · Pure Linear 6-Profile Multi-Cadence Arc)

Accessible freely from Day 1 via the 4-Continuum Switcher (`I · First`, `II · Shattered`, `III · Sovereign`, `IV · Axiom`), **The Axiom Citadel** (Phases XXVII–XXXIV, Zones 1–240) is built on a **strict linear multiplier economy** (`1 + k × lv`, zero wall-breakers, `1.60/s` attack speed cap, `50%` Overkill Zone Ceiling, Challenge-only Overkill Cells max `5`, zero Anomaly Breach / zero Zone Skipping, `Peak Aether < 1e45 << 1e100`) verified across all 6 check-in cadences (`node sim/u4_sim.mjs`, 0 `NaN`/`Infinity`):

| Phase | Name | Active 5m | Active 10m | Active 15m | Active 30m | **Std (2h)** | Idle (4h) | 5m MeanRun | Std MeanRun |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Phase XXVII** | **The Axiom Threshold** (Z1–25) | `0.38 d` | `0.33 d` | `0.46 d` | `1.17 d` | **`2.67 d`** | `13.00 d` | `78m (6)` | `11.50h (8)` |
| **Phase XXVIII** | **The Tessellation Vault** (Z26–55) | `1.88 d` | `3.55 d` | `5.21 d` | `5.02 d` | **`17.75 d`** | `59.83 d` | `107m (41)` | `20.40h (25)` |
| **Phase XXIX** | **Harmonic Conduits** (Z56–85) | `10.16 d` | `10.75 d` | `10.67 d` | `15.81 d` | **`27.33 d`** | `17.34 d` | `91m (160)` | `8.36h (73)` |
| **Phase XXX** | **The Lethal Bastion** (Z86–120) | `22.98 d` | `22.94 d` | `24.20 d` | `31.58 d` | **`59.92 d`** | `100.00 d` | `108m (289)` | `7.17h (189)` |
| **Phase XXXI** | **Manifold Nexus** (Z121–155) | `3.31 d` | `3.53 d` | `3.41 d` | `3.98 d` | **`8.08 d`** | `11.66 d` | `152m (42)` | `9.23h (26)` |
| **Phase XXXII** | **Grand Tessellation** (Z156–190) | `10.42 d` | `10.61 d` | `10.56 d` | `13.59 d` | **`27.17 d`** | `40.84 d` | `117m (112)` | `8.17h (71)` |
| **Phase XXXIII** | **Citadel Ascendant** (Z191–220) | `1.93 d` | `1.93 d` | `2.08 d` | `2.91 d` | **`5.91 d`** | `8.83 d` | `105m (28)` | `6.95h (21)` |
| **Phase XXXIV** | **The Axiom Crown** (Z221–240) | `2.92 d` | `3.17 d` | `3.02 d` | `3.07 d` | **`7.84 d`** | `10.67 d` | `118m (47)` | `9.57h (23)` |
| **TOTAL** | **Zone 240 Completion** | **`53.98 d`** | **`56.81 d`** | **`59.61 d`** | **`77.13 d`** | **`156.67 d`** | **`262.17 d`** | `730 Realigns` | `441 Realigns` |

- **All 6 Profiles Strictly Monotonic (`0` Anomalies, `5/5` Challenges, Vault Stage 4, All 4 Sim Gates PASS)**: `53.98d (5m) < 56.81d (10m) < 59.61d (15m) < 77.13d (30m) < 156.67d (Std 2h) < 262.17d (Idle 4h)` (`Peak Aether 1.89e39 – 3.82e46 << 1e100`) using upgraded constraint-aware `solveU4Grid` (`10×1,000` SA + 1-cell & 2-cell swap polish, shared `GLOBAL_GRID_CACHE`) and coprime Row-Clear Reward stride `(zone * 7 + row * 4) % 9`.
- **Zone-Scaled Boss & Super-Boss HP Ramps**: Regular Bosses scale `bossHpZoneGrowth = 1.0185` past Z25 (`5.5× → ~283×` base; total vs Cell-1 Mob: Z21 `11.3×`, Z101 `51.9×`, Z201 `285.7×`, Z239 `651.5×`) and Super-Bosses scale `superBossHpZoneGrowth = 1.0312` past Z40 (`12× → ~8,392×` base; total vs Cell-1 Mob: Z20 `34.0×`, Z100 `244.0×`, Z200 `5,901×`, Z240 `21,609×`), keeping late-game Bosses genuine multi-hit lethal fights without nerfing `boss_lance`, `boss_tactics`, or `barrier_breaker`.
- **Deep Spatial Puzzle Solver Benchmarks (`sim/u4_solvers.mjs`)**:
  - **Tessellation Vault (`BigInt` Branch-and-Bound LNS)**: Stage 1 `19/21 (90.5%)`, Stage 2 `32/32 (100.0%)`, Stage 3 `45/45 (100.0%)`, Stage 4 `57–59/60 (95.0–98.3%)`.
  - **Flux Manifold (`13×13` Strictly Directional Single-South-Exit Zero-Leak Lattice)**: Central Source `(6,6)` emits `F_0 = 1.0` strictly South into `(7,6)`, with 19 strictly directional gentle-compounding pipes (`×1.05–×1.25`, `inPorts` → `outPorts`, evaluated via Kahn's topological sort with cycle blocking & open-port leakage), 10 sparse pillars, and 10 Sinks scattered across NW/NE/SW/SE quadrants (calibrated caps `0.9 → 1.0 → 1.4 → 2.0 → 2.8`); Ring 2–6 zero-leak Shared-Spine + Split-Merge solutions pack **`13 → 23 → 60 → 94 → 132` pipes** (`65.0% → 57.5% → 88.2% → 90.4% → 89.2%` board density, `0` inventory violations, `0` dangling/leaked ports, `0` cycles, **`83.4% → 54.0% → 86.6% → 93.3% → 95.9%` avg fill** with zero runaway over-cap, `+961%` Sink bonus on `13×13`).

---

## Optimization Rigor & Mandatory Manual Wiki Audit Standard (NON-NEGOTIABLE)

To prevent weak or defective puzzle solutions from silently distorting balance simulations or shipping in the Codex Wiki, **all current and future spatial optimization work** (Grids, Flux Manifolds, Tessellation Vaults, Prism Conduits, Stellar Astrolabes, and future minigames) MUST follow these rules:

### 1. Solver Engineering Standards
1. **Enforce Hard Structural Constraints Up Front**: Never permit structurally invalid placements in seeding, SA moves, or polish (e.g., off-rim `perimeter_anchor`, row-0 `thermal_inverter`, out-of-ring Manifold pipes, overlapping/locked Vault plates, co-moving Astrolabe gears).
2. **Penalize Dead / Zero-Contribution Elements & Break Ties Cleanly**:
   - Every link-dependent amplifier/inverter with `0` outgoing links, every dangling pipe port, and every zero-contribution piece MUST carry a strict score penalty (`-1e-3`) so polish removes or relocates it rather than leaving zero-delta leftovers on the board.
   - Add small secondary stat tie-breakers (`1e-4` scale) so spare slots boost useful secondary multipliers without distorting the primary objective.
3. **Multi-Cell Moves + Two-Stage Deterministic Polish**:
   - Never rely on 1-cell SA alone. Include 2-cell swaps, 2-cell simultaneous mutations (essential for traversing exact-heat `H=0` Temperate manifolds), exhaustive 1-cell coordinate-descent polish, and exhaustive 2-cell swap polish.
4. **Never Starve Sim Budgets — Use Cross-Profile Memoization**:
   - Do not cut simulator solver budgets down to toy values (e.g. `2×220`) to save runtime. Instead, memoize solves across profiles (`GLOBAL_GRID_CACHE`, `GLOBAL_MANIFOLD_CACHE`) and run production-grade budgets (`>= 10` restarts × `>= 1,000` steps) so simulated balance reflects strong player layouts.
5. **1:1 Engine Context Parity**:
   - Pass the exact same inputs into solver evaluations as `compute*Multipliers()` uses (e.g. `baseSinkBonusSum`, not `totalSinkBonusSum`).

### 2. Mandatory Manual Agent Audit for ALL Final Wiki Solutions
**NEVER paste raw solver output directly into `src/wiki/wikiData.mjs`.** Every final Wiki blueprint (Grid, Manifold, Vault, Conduit, Astrolabe, etc.) MUST be **manually audited by the agent** before shipping:

1. **2D Board / Topology Inspection**: Print the full 2D grid/board and visually inspect every positional piece (rim-only nodes on rim, inverters south of a real target, pipes forming a clean directed flow with zero cycles/leaks, polyominoes snugly packed onto sockets).
2. **Zero-Defect Verification**: Confirm `0` dead link-dependent nodes, `0` locked nodes/pieces for the blueprint's target zone/phase, `0` copy-cap/inventory violations, `0` Meltdowns, `0` Manifold cycles or open-port leaks, and `0` Astrolabe Eclipses.
3. **Production-Engine Stat Sync**: Run the final blueprint string through the real production evaluator (`evaluateU*Grid`, `evaluateU4Manifold`, `evaluateU4Vault`, etc.) and verify that the Wiki's `note` text matches the exact computed multipliers and that `blueprint` matches `cells` 1:1.
4. **Local-Optimality Sanity Check**: Confirm no obvious 1-cell move or 1-swap improves the board (e.g., relocating an unused amplifier to an open rim slot).
5. **Automated Test Gate (`test/engine.test.mjs`)**: Run `npm run test:all` and ensure the automated Wiki Blueprint Quality Gate passes with `0` defects.

