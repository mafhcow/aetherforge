/**
 * Feature Unlock Tutorials for Aetherforge (First Continuum & The Shattered Continuum).
 * Shown once on first unlock (persisted via state.seenTutorials) and
 * replayable anytime via the `?` guide button in each panel header.
 */

export const TUTORIALS = {
  focus: {
    id: 'focus',
    icon: '◈',
    title: 'Focus Channels Unlocked',
    subtitle: 'Continuous Multiplier Training & Echo Memory',
    wikiPhase: 1,
    summary:
      'Your Focus Pool lets you continuously train 4 permanent-for-run multiplier channels: Overclocking (Forge), Refining (Constructs), Harmonizing (Cost Divisor & Grid), and Probing (Rift Speed & Relics).',
    tips: [
      'Click + / +5 or press B to balance Focus evenly across all 4 channels.',
      'Reallocate Focus freely anytime — shift more into Overclocking when building Conduits or Refining when pushing Rift Bosses.',
      'Your highest level ever reached leaves an Echo Imprint, making re-leveling 4×+ faster after Prestige!',
    ],
  },
  rift: {
    id: 'rift',
    icon: '⚔',
    title: 'Rift Expeditions Unlocked',
    subtitle: 'Construct Combat, Sectors, Stances & Relics',
    wikiPhase: 1,
    summary:
      'Deploy Aether Constructs to battle through 15-cell Rift Zones. Defeating Zone Bosses unlocks new Forge Tiers, Resonance Grid Nodes, and higher Prestige layers.',
    tips: [
      'Spend dropped Relic Shards on run-long Forge, Combat, and Focus enhancements (use Max or Buy All Max for speed).',
      'Swap Squad Stances (Vanguard for speed, Bastion for tough Bosses, Scavenger for Shards) and Rift Sectors (Relic Nebula for safe farming, Anomaly Breach for +2 Zone skips).',
      'Click either the Construct Squad or Enemy card anytime to inspect the live step-by-step Combat Breakdown.',
    ],
  },
  grid: {
    id: 'grid',
    icon: '⬡',
    title: 'Resonance Circuit Grid Unlocked',
    subtitle: 'Spatial Synergies, Thermal Load & Loadouts',
    wikiPhase: 2,
    summary:
      'Place unlocked Resonance Nodes onto your circuit grid to multiply Forge output, Construct power, Focus speed, and Prestige yields. Orthogonal neighbors synergize!',
    tips: [
      'Place Harmonic Amplifiers (◈) adjacent to your strongest nodes and Echo Mirrors (⬡) next to high-value nodes to copy them.',
      'Watch your Thermal Load: staying Stable (≤ Safe Heat) gives +25% Focus & Incubator speed (great for offline/sleep), while Overheating boosts active power AND permanently tempers the Grid for the run.',
      'Save Push, Idle, and Harvest Loadouts for one-click swaps (Idle & Harvest also run passively once Parallel Timelines unlock!).',
    ],
  },
  collapse: {
    id: 'collapse',
    icon: '✦',
    title: 'Singularity Collapse Unlocked',
    subtitle: 'Prestige Layer 1 — Shards, Perks, Automation & Challenges',
    wikiPhase: 3,
    summary:
      'Reset your current run (Aether, Conduits, Focus levels, and Rift Zone) to harvest Singularity Shards for permanent Perks, persistent Automation, and Rift Challenges.',
    tips: [
      'Prioritize Automation Perks (Auto-Forge, Auto-Deploy, Smart Focus) early — they persist forever, even across Convergence, Eternity, and Transcendence!',
      'Once unlocked, toggle any automation ON/OFF in one click from the Automation Status Strip below the Goal Banner.',
      'Run Rift Challenges once you have a few Collapses to earn permanent global multipliers.',
    ],
  },
  incubators: {
    id: 'incubators',
    icon: '◷',
    title: 'Temporal Incubators Unlocked',
    subtitle: 'Permanent Real-Time & Overnight Growth',
    wikiPhase: 3,
    summary:
      'Temporal Incubators grow continuously in real time — including while offline or asleep! Harvested incubator points are permanent across every Prestige layer.',
    tips: [
      'Waiting past 100% maturity overcharges an Incubator up to 300% (2.1× yield), so long overnight or work breaks are never wasted.',
      'Upgrade Incubator Tiers with Singularity Shards to scale their harvest yield.',
      'Eternity Milestone 1 enables automatic harvesting at 100% maturity — even offline!',
    ],
  },
  convergence: {
    id: 'convergence',
    icon: '✺',
    title: 'Temporal Convergence Unlocked',
    subtitle: 'Prestige Layer 2 — Chronons, 4×4 Grid & Parallel Timeline II',
    wikiPhase: 4,
    summary:
      'Ascend beyond Singularity Collapse to earn Chronons. Resets Collapse Perks (while keeping Automation, Challenges, and Incubator points) to unlock transformative Meta-Upgrades.',
    tips: [
      'Unlock Grid Matrix IV (4×4) early to expand your Resonance Circuit from 9 to 16 cells.',
      'Save a thermally stable Idle Loadout — Convergence unlocks Parallel Timeline II, running your Idle circuit passively alongside Push!',
      'Invest in Chrono Mastery and Rift Piercer to break through the Zone 25+ mid-game wall.',
    ],
  },
  eternity: {
    id: 'eternity',
    icon: '☀',
    title: 'Eternity Horizon Unlocked',
    subtitle: 'Prestige Layer 3 — Eternity Essence, 5×5 Grid & Milestones',
    wikiPhase: 6,
    summary:
      'Transcend Convergence to harvest Eternity Essence and unlock permanent Eternity Milestones based on your total Eternity count.',
    tips: [
      'Your first Eternity unlocks Auto-Harvest Incubators; 2, 4, and 8 Eternities unlock Eternal Perks, Passive Singularity Stream, and Spire Surge.',
      'Unlock Grid Matrix V (5×5, 25 cells) and level Spire Breaker to shatter the enemy walls leading up to the Zone 100 Singularity Spire.',
      'Eternity also upgrades Parallel Timeline II weight to 65%!',
    ],
  },
  transcendence: {
    id: 'transcendence',
    icon: '🌌',
    title: 'Cosmic Transcendence Unlocked',
    subtitle: 'Prestige Layer 4 — Cosmic Cores, 6×6 Grid & Parallel Timeline III',
    wikiPhase: 8,
    summary:
      'The ultimate Prestige layer beyond Zone 100! Harvest Cosmic Cores to expand to a colossal 6×6 Grid Matrix VI, unlock Parallel Timeline III, and conquer the Zone 200 Omega Horizon.',
    tips: [
      'Your first Transcendence unlocks Auto-Relic Upgrades (toggleable in the Automation Status Strip).',
      'Unlock Grid Matrix VI (6×6, 36 cells) and Parallel Timeline III to run BOTH your saved Idle AND Harvest loadouts passively alongside Push!',
      'Complete Tier-3 Cosmic Trials and level Horizon Breaker to shatter the Zone 100+ and Zone 165+ walls on your road to Zone 200.',
    ],
  },
  u2_sentinel: {
    id: 'u2_sentinel',
    icon: '★',
    title: 'The Astral Sentinel',
    subtitle: 'Permanent Boss-XP Companion & Tactical Auras',
    wikiPhase: 12,
    summary:
      'Your Astral Sentinel is a permanent companion that gains Astral XP on the first Boss clear of each Zone per run — scaling steeply with Zone depth and persisting through Void Collapse, Astral Fracture, and Singularity Reckoning.',
    tips: [
      'Each Sentinel level permanently multiplies Astral Forge output, Construct ATK, and Construct HP, and unlocks milestone perks along the way.',
      'Swap Tactical Auras (Balanced, Vanguard, or Bastion) directly from Rift Expeditions or the Astral Sentinel tab to counter rotating Zone Boss archetypes.',
      'Push to fresh Zone Boss clears rather than repeating Relic Nebula loops when farming Sentinel XP — Astral Warden bosses grant 2× XP on first clear!',
    ],
  },
  u2_fracture: {
    id: 'u2_fracture',
    icon: '◇',
    title: 'Astral Fracture Unlocked',
    subtitle: 'Shattered Prestige Layer 2 — Astral Prisms & 5×5 Matrix',
    wikiPhase: 13,
    summary:
      'Fracture the Shattered Continuum after clearing Astral Zone 45 and gathering 1e19 Aether to harvest permanent Astral Prisms. Resets Void Collapse upgrades while keeping Automation, Grid expansions, Trials, and your Astral Sentinel.',
    tips: [
      'Prioritize Void Wall Breaker to weaken the steep Zone 45+ enemy wall, and expand your Astral Circuit to a 5×5 Matrix (25 cells).',
      'Astral Fracture also unlocks Auto-Void Upgrades (with a configurable max-spend % budget) so Void Collapse rebuilds hands-free.',
      'Pair Astral Prism Ascendance with Fracture Milestones to accelerate Sentinel XP and prepare for the Zone 80 Resonance Wall.',
    ],
  },
  u2_modulators: {
    id: 'u2_modulators',
    icon: '✦',
    title: 'Astral Modulators Unlocked',
    subtitle: 'Phase XIV Resonance Amplifiers (Astral Zone 80+)',
    wikiPhase: 14,
    summary:
      'Clearing Astral Zone 80 unlocks 4 high-tier Astral Modulators forged from Void Dust and Astral Prisms. Modulators persist across Void Collapse and Astral Fracture, resetting only on Singularity Reckoning.',
    tips: [
      'Level Strike Modulator and Bulwark Modulator together — their average level directly weakens the Phase XIV Resonance Wall (Zones 80–109) enemy HP & ATK!',
      'Invest in Flux Modulator for exponential Astral Forge & Void Dust gains, and Resonant Modulator to boost both your Astral Circuit and Sentinel XP.',
      'Find Astral Modulators at the bottom of the Rift Expeditions tab — hover any Modulator card to inspect its live formula and next-level gain.',
    ],
  },
  u2_reckoning: {
    id: 'u2_reckoning',
    icon: '✺',
    title: 'Singularity Reckoning Unlocked',
    subtitle: 'Shattered Prestige Layer 3 — Entropy Pearls, 6×6 & 7×7 Matrices',
    wikiPhase: 15,
    summary:
      'The apex Prestige layer of the Shattered Continuum! Clear Astral Zone 110 and gather 1e46 Aether to harvest Entropy Pearls, resetting Void Collapse, Astral Fracture, and Astral Modulators while keeping Automation, Grid expansions, Trials, and your Astral Sentinel.',
    tips: [
      'Unlock Astral Wall Breaker to shatter the late-game walls beyond Zone 110, and expand your Astral Circuit to the 6×6 and 7×7 Matrices.',
      'Unlock Parallel Astral Circuits II & III to run your saved Idle and Harvest loadouts passively alongside Push, plus Auto-Prisms, Auto-Modulators, and Auto-Pearls.',
      'Conquer the final Resonance Walls and Shattered Trials on your ascent to Astral Zone 200: The True Omega!',
    ],
  },
  u3_exile: {
    id: 'u3_exile',
    icon: '♛',
    title: 'Welcome to The Sovereign Expanse',
    subtitle: '300 Zones · 12 Named Super-Bosses · Per-Zone Banked Echoes',
    wikiPhase: 19,
    summary:
      'You have crossed the Sovereign Gate! Battle through 300 Zones across 8 Phases, forging 14 Sovereign Tiers, 5 Armaments, Mk.I–Mk.V Chassis Evolutions, and leveling your permanent Sovereign Warden.',
    tips: [
      'Every 25th Zone houses a Named Super-Boss with unique multi-effect mechanics and permanent first-clear unlocks (Conduit expansions, Astrolabe rings, Matrix tiers, and Multi-Zone Overkill).',
      'Sovereign Echoes are banked immediately on every Zone Boss clear from Zone 15 onward — wear your Echo Harvest layout during dedicated Echo runs!',
      'Swap Sovereign Warden Disciplines (Executioner, Aegis-Bearer, Harvester) anytime to counter the 6 rotating Boss Archetypes.',
    ],
  },
  u3_grid: {
    id: 'u3_grid',
    icon: '⬡',
    title: '3-Regime Sovereign Circuit',
    subtitle: 'Cryo (-18..-3) · Temperate (-2..+2) · Pyro (+3..+18) & 16 Complex Nodes',
    wikiPhase: 19,
    summary:
      'Your Sovereign Circuit features 3 distinct thermal regimes: Cryo (-3..-18) for Idle/Farm (Forge, Dust, Warden XP, HP), Temperate (-2..+2, peaking at 0) for peak Echo Harvest (+65% Echoes + balanced stats), and Pyro (+3..+18) for Push Combat (+85% ATK, +40% AtkSpd, +35% Super-Boss, +Overkill at the cost of Echoes)!',
    tips: [
      'Engineer exact 0 Heat (|H| <= 2) for your Echo Harvest loadout — Temperate is the strongest regime for banking Sovereign Echoes!',
      'Push Pyro (+18, or +21 with Warden Lv.20) to shatter walls and Super-Bosses, and stay below Meltdown (+19 / +22) which halves Forge & Combat.',
      'Save all 3 distinct Loadouts (Push, Farm/Idle, and Echo Harvest) and export/import layouts with AFG3 blueprint codes.',
    ],
  },
  u3_conduit: {
    id: 'u3_conduit',
    icon: '◈',
    title: 'Harmonic Prism Conduit Unlocked',
    subtitle: 'Snaking Beam Chamber & Permanent Harmonic Cores (Zone 30+)',
    wikiPhase: 20,
    summary:
      'Route a luminous beam through the snaking chamber to distill Lumens continuously — even offline with 100% exact parity! Spend Distilled Lumens on permanent Harmonic Core multipliers.',
    tips: [
      'Place Lumen Extractors early along the path, Corner Refractors on bend cells (↱), and a Resonance Sink on the terminal cell (◎).',
      'Keep Chamber Heat <= 0 with Cryo Chillers (-4 base Heat plus -1 per 2 tile levels) — every +1 excess Heat applies an uncapped 0.75^Heat (-25%) throttle!',
      'Mix all 7 tile types (including Prism Catalysts for distinct-tile bonuses) and defeat the Z50, Z125, and Z200 Super-Bosses to expand from 4×3 to 6×5!',
    ],
  },
  u3_astrolabe: {
    id: 'u3_astrolabe',
    icon: '☉',
    title: 'The Stellar Astrolabe Unlocked',
    subtitle: 'Concentric Orbital Clockwork & Celestial Crowns (Zone 65+)',
    wikiPhase: 21,
    summary:
      'Configure concentric orbital rings, distinct discrete gear ratios, and unique Celestial Bodies to trigger dynamic transit 0° Syzygy, 120° Trine, and 180° Opposition alignment pulses — generating Stellar Harmonics for permanent Celestial Crowns.',
    tips: [
      'Dynamic Transit: alignment pulses only fire between rings on DIFFERENT gear ratios (co-moving rings locked on the same gear never pass each other!).',
      'Each Celestial Body is unique (max 1 copy across all rings) — avoid aligning Solar Core and Lunar Prism at 0° on the same step, which triggers Eclipse Interference!',
      'Defeat the Zone 75, 150, and 225 Super-Bosses to unlock Rings 4, 5, and 6!',
    ],
  },
  u3_ascension: {
    id: 'u3_ascension',
    icon: '✦',
    title: 'Sovereign Ascension Unlocked',
    subtitle: 'Per-Zone Banked Echoes, Progressive Perks & 8 Sovereign Trials',
    wikiPhase: 19,
    summary:
      'Ascend to claim your banked Sovereign Echoes and invest them in 36 deep Sovereign Perks! Far-future Perks reveal progressively as you defeat Super-Bosses, complete Sovereign Trials, and level your minigames.',
    tips: [
      'Alternate between Cryo Echo Harvest runs (to bank huge Sovereign Echoes) and Pyro Push runs (to conquer Super-Bosses and unlock new Perks).',
      'Prioritize timely Automation Perks (Auto-Forge, Auto-Armaments, Auto-Chassis, Auto-Loadout, Auto-Perks) as they reveal.',
      'Conquer all 8 Sovereign Trials for massive permanent Forge, Combat, Echo, and Minigame multipliers!',
    ],
  },
  first_u4: {
    id: 'first_u4',
    icon: '⚔',
    title: 'The Axiom Citadel Expeditions',
    subtitle: 'Square 6×6 / 8×8 Zone Grids, Row-Clear Rewards & Lethal Bosses',
    wikiPhase: 27,
    summary:
      'Every standard Zone is a 6×6 grid (36 cells) and every 20th Zone is an 8×8 Super-Boss Citadel (64 cells). Clearing each row grants a deterministic Row-Clear Reward — either a resource Cache (scaled by Row-Clear Cache multipliers; Axiom Cache capped at 4×) or a fixed in-run stat upgrade.',
    tips: [
      'Axiom Shards bank automatically on every Zone Boss clear from Zone 10 onward.',
      'Overkill spills strictly within the current zone up to your Overkill Ceiling (+5% of Best Zone per Super-Boss, capped at 50%); Overkill Cells (+1 each, max 5) come solely from Citadel Trials.',
      'Swap Axiom Warden Disciplines (Vanguard Marshal, Iron Bulwark, Axiom Scholar) anytime to counter the 6 rotating Lethal Boss Archetypes.',
    ],
  },
  u4_grid: {
    id: 'u4_grid',
    icon: '⬡',
    title: 'Axiom Circuit Grid',
    subtitle: 'Cryo (H < 0) · Temperate (H = 0) · Pyro (H > 0) & 15 Spatial Nodes',
    wikiPhase: 27,
    summary:
      'Arrange spatial generators and amplifiers across your 4×4–7×7 Axiom Circuit. Negative Heat (Cryo, badge at ≤ −4) boosts Dust, Forge & HP; exact Temperate (H = 0) grants +50% Axiom Shards & +25% Row-Clear Caches; positive Heat (Pyro, badge at ≥ +4, capped at +18) boosts ATK & Forge.',
    tips: [
      'Stay below the Meltdown threshold (+19, or +22 at Warden Lv.20) — Meltdown multiplies all Circuit outputs by 0.25× (floored at 0.25×).',
      'Place Perimeter Anchors on the outer rim and Thermal Inverters below positive-Heat nodes to tune exact H = 0 Harvest grids.',
      'Save Push, Farm, and Harvest loadouts and share layouts via AFG4 blueprint codes.',
    ],
  },
  u4_manifold: {
    id: 'u4_manifold',
    icon: '⚙',
    title: 'The Flux Manifold',
    subtitle: 'Directed Pipe Routing from Source (6,6) → South (7,6) to 10 Fixed Sinks',
    wikiPhase: 27,
    summary:
      'Route directed Aether flow out of the single South exit of the Central Source (6,6) into fixed Sinks. Pipes have zero levelling — you earn deterministic pipe stock from Zone progress, Super-Bosses, and Trials.',
    tips: [
      'Press R to rotate pipes 90° CW. Unconnected output ports leak flow, and directed cycles are blocked.',
      'Defeat the Zone 20, 60, 120, and 180 Super-Bosses to expand the Manifold from 5×5 up to 13×13 (all 10 Sinks).',
      'Save up to 3 Manifold Blueprints or share layouts with AFM4 blueprint codes.',
    ],
  },
  u4_vault: {
    id: 'u4_vault',
    icon: '⬢',
    title: 'The Tessellation Vault',
    subtitle: 'Polyomino Packing, Floor Sockets & Passive Vault Essence',
    wikiPhase: 28,
    summary:
      'Pack rotation-only Polyomino Plates into your chamfered octagonal Vault to maximize Geometric Score and passive Vault Essence/hr (100% exact offline parity). Spend Essence on Chamber Expansions and Zone-capped Vault Blessings.',
    tips: [
      'Solar Sockets grant +50% to the covering plate; covering a Bridge Socket grants +20% aura to all plates orthogonally adjacent to that covering plate; Crown Sockets grant +100% to 5-cell plates.',
      'Press R to rotate plates 90° CW and hover placed plates to inspect live synergy links and score breakdowns.',
      'Save up to 3 Vault Blueprints or share layouts with AFV4 blueprint codes.',
    ],
  },
  u4_realignment: {
    id: 'u4_realignment',
    icon: '⟐',
    title: 'Axiom Realignment & Citadel Trials',
    subtitle: 'Banked Axiom Shards, 36 Linear Perks & 5 Overkill Trials',
    wikiPhase: 27,
    summary:
      'Realign to claim your banked Axiom Shards and invest in 36 progressive linear Axiom Perks. Conquer all 5 Citadel Trials to unlock up to 5 Overkill Cells, bonus Manifold pipes, and permanent Combat/Shard multipliers.',
    tips: [
      'Axiom Shards bank immediately when you clear each Zone Boss from Zone 10 onward.',
      'New Perks unlock progressively as you advance Zones and defeat Named Super-Bosses.',
      'Entering a Trial automatically claims any banked Axiom Shards before resetting your run.',
    ],
  },
};
