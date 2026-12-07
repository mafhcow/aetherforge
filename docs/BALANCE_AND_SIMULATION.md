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
