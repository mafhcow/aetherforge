/**
 * Single-source, spoiler-free, phase-gated Wiki knowledge base for Aetherforge.
 *
 * Design principle: NEVER duplicate articles per phase. Each topic is defined once
 * with ordered sections tagged by `minPhase` (1..10). Dynamic tables pull live data
 * directly from `src/engine/config.mjs` so balance values never drift out of sync.
 *
 * MAINTENANCE MANDATE: Whenever mechanics, nodes, sectors, tiers, challenges, or
 * strategies change, update this file alongside the code.
 */

import { BALANCE, SAVE_VERSION } from '../engine/config.mjs';
import { U2_BALANCE } from '../engine/u2Config.mjs';
import { formatNumber } from '../engine/format.mjs';

export const PHASES = [
  { id: 1, roman: 'I', name: 'The Ignition', summary: 'Condensing Aether, Conduits, Focus Channels & Rift Zones 1–4.' },
  { id: 2, roman: 'II', name: 'Resonance Circuit', summary: '3×3 Thermal Grid, Loadouts, Rift Sectors & Zones 4–10.' },
  { id: 3, roman: 'III', name: 'Singularity Collapse', summary: 'Collapse Perks, Automation, Temporal Incubators & Tier-1 Challenges.' },
  { id: 4, roman: 'IV', name: 'Temporal Convergence', summary: 'Chronons, 4×4 Grid Matrix IV, Parallel Timeline II & Void Loom.' },
  { id: 5, roman: 'V', name: 'Astral Sanctum', summary: 'Tier-2 Ascension Trials, Endgame Grid Nodes & Astral Loom.' },
  { id: 6, roman: 'VI', name: 'Eternity Horizon', summary: 'Eternity Essence, Milestones, 5×5 Grid Matrix V & T9–T10.' },
  { id: 7, roman: 'VII', name: 'The Singularity Spire', summary: 'Conquering Zone 100 & Unlocking Cosmic Transcendence.' },
  { id: 8, roman: 'VIII', name: 'Cosmic Transcendence', summary: 'Cosmic Cores, 6×6 Grid Matrix VI, Auto-Relics, T11–T12 & Cosmic Trials.' },
  { id: 9, roman: 'IX', name: 'Parallel Continuum', summary: 'Parallel Timeline III (Idle + Harvest active), Timeline Anchors & T13.' },
  { id: 10, roman: 'X', name: 'Omega Horizon', summary: 'T14 Omega Singularity, Omega Cores, Zone 200 Victory & Shattered Continuum Portal.' },
  { id: 11, roman: 'XI', universe: 2, name: 'Shattered Awakening', summary: 'Enter the Shattered Continuum: Astral Forge (A1–A8), Void Armaments, Chassis Evolutions & Astral Sentinel (Z1–14).' },
  { id: 12, roman: 'XII', universe: 2, name: 'Void Collapse', summary: 'Void Shards (Z15–44), Astral Matrix IV (4×4), Auto-Armaments & Tier-1 Shattered Trials.' },
  { id: 13, roman: 'XIII', universe: 2, name: 'Astral Fracture', summary: 'Astral Prisms (Z45–79), Void Wall Breaker, Sentinel Beacons, 5×5 Matrix V & Tier-2 Trials.' },
  { id: 14, roman: 'XIV', universe: 2, name: 'The Resonance Forge', summary: 'Astral Modulators (Z80–109), Phase Inverters, Void Bridges & Mk.IV Astral Titan.' },
  { id: 15, roman: 'XV', universe: 2, name: 'Singularity Reckoning', summary: 'Entropy Pearls (Z110–139), Astral Wall Breaker, 6×6 Matrix VI, Entropy Heart & Mk.V Sovereign.' },
  { id: 16, roman: 'XVI', universe: 2, name: 'Parallel Astral Circuits', summary: 'Passive Idle (50%) & Harvest (40%) Astral Circuits & Auto-Modulators (Z140–164).' },
  { id: 17, roman: 'XVII', universe: 2, name: 'The Entropy Crucible', summary: '7×7 Astral Matrix VII (49 cells), Thermal Dynamo, Singularity Lens, Auto-Pearls & Tier-3 Gauntlets (Z165–184).' },
  { id: 18, roman: 'XVIII', universe: 2, name: 'The True Omega', summary: 'A8 Omega Loom & Final Push through the Omega Wall to Astral Zone 200 Victory (Z185–200+).' },
];

export const WIKI_TOPICS = [
  {
    id: 'overview',
    title: 'Getting Started & Pacing',
    icon: '✦',
    minPhase: 1,
    sections: [
      {
        minPhase: 1,
        heading: 'Core Loop',
        body: `Aetherforge is a long-form idle incremental game built around brief hourly check-ins and rewarding overnight/work offline blocks. Begin by clicking <strong>Condense Aether</strong> to buy your first <strong>Spark Emitters (T1)</strong>, then unlock your <strong>Focus Pool</strong> (${formatNumber(BALANCE.focusUnlockAether)} Aether) and <strong>Rift Expeditions</strong> (${formatNumber(BALANCE.riftUnlockAether)} Aether).`,
        tips: [
          `Your game autosaves to browser cookies every 10 seconds with <strong>multi-tab save clash protection</strong> (if another tab has more progress, autosave pauses with a header warning so an older tab can never accidentally overwrite a newer save — click the warning to manually force-overwrite if intended). Use Save / Import to back up your <code>AF${SAVE_VERSION}:...</code> save code (older v1–v${SAVE_VERSION - 1} saves automatically migrate forward!).`,
          'Overdrive (◷) charges passively and faster while offline — activate it during active check-ins for a 3.5× speed burst.',
          'Hover any stat, upgrade, or button for 0.5s to view live-updating tooltips, or click the <strong>?</strong> button on any panel header to replay its Feature Guide.',
          'Navigate the 5 main tabs with keys <strong>1–5</strong> (<code>Rift</code> holds Expeditions &amp; Incubators; <code>Prestige</code> holds Collapse, Convergence, Eternity &amp; Transcendence sub-tabs).',
          'Open the <strong>Stats</strong> tab to inspect live <strong>Per-Layer Prestige Cycle Analytics Graphs</strong> — every unlocked Prestige layer tracks its own continuous cycle clock across lower-tier prestiges (with <code>◆</code> sub-prestige markers, a centered <code>Cycle Time</code> ↔ <code>Zones / # Collapses / # Fractures / # Eternities</code> X-axis toggle, 6 metrics, up to 20 archived cycles per layer in <code>localStorage</code> with 0 cookie overhead, and automatic <strong>Linear / Log</strong> Y-axis scaling).',
        ],
      },
      {
        minPhase: 2,
        heading: 'Hitting Your First Wall',
        body: 'Around Rift Zones 10–12, enemy HP ramps up sharply. This wall is intentional: tune your Resonance Grid, switch Rift Sectors or Stances, and clear Zone 10 to unlock your first major reset layer.',
      },
      {
        minPhase: 3,
        heading: 'Hourly Check-Ins & Overnight Play',
        body: 'From Phase III onward, Aetherforge opens into a deep long-form campaign across escalating Prestige layers. Before going to sleep or work, swap to a <strong>cool (Stable) Idle Grid Loadout</strong> and switch your Rift Sector to <strong>Relic Nebula</strong> to safely farm Shards and charge Overdrive while your Temporal Incubators mature.',
      },
      {
        minPhase: 6,
        heading: 'Late-Game Automation & Milestones',
        body: 'Eternity Milestones remove repetitive early-run chores: Incubators auto-harvest offline, half of your Collapse Perks survive Convergence, and Passive Singularity Stream feeds Shards and Chronons continuously every minute. You can also purchase <strong>Automation: Auto-Convergence</strong> (2 Eternity Essence) to auto-buy Convergence Meta-Upgrades up to a configurable Chronon budget %. Use the <strong>Automation Status Strip</strong> at the top of the screen to toggle any unlocked automation in one click.',
      },
      {
        minPhase: 8,
        heading: 'Transcendence & Endgame Pacing (Phases VIII–X)',
        body: 'Crossing Zone 100 unlocks <strong>Cosmic Transcendence</strong>, kicking off the final three Phases toward <strong>Zone 200 Omega Victory</strong>. Transcendence Milestones automate Relic Shard upgrades, preserve Eternity Milestones, and stream passive Eternity Essence every minute so you can focus on 6×6 circuit optimization, Tier-3 Cosmic Trials, and Parallel Timeline III.',
      },
    ],
  },
  {
    id: 'forge',
    title: 'Aether Conduits (Forge)',
    icon: '⚡',
    minPhase: 1,
    sections: [
      {
        minPhase: 1,
        heading: 'Cascading Generator Tiers',
        body: 'Each Conduit tier manufactures the tier directly below it (T2 weaves T1, T1 condenses Aether). Buying every <strong>10 units</strong> of a tier triggers a multiplicative <strong>Milestone Bonus</strong> (indicated by the progress bar beneath each row).',
        tips: [
          'Always prioritize buying the highest unlocked tier first — cascading growth compounds over time.',
          'Higher tiers scale smoothly with Forge multipliers and soft-cap milestone exponents past 100 bought for long-term stability.',
        ],
        tableType: 'tiers',
      },
    ],
  },
  {
    id: 'focus',
    title: 'Focus Channels & Echo Memory',
    icon: '◈',
    minPhase: 1,
    sections: [
      {
        minPhase: 1,
        heading: 'Continuous Channel Training',
        body: 'Allocate your Focus Pool across 4 continuous bars: <strong>Overclocking</strong> (Forge output), <strong>Refining</strong> (Construct combat power), <strong>Harmonizing</strong> (Forge cost divisor &amp; Grid boost), and <strong>Probing</strong> (Rift attack speed &amp; Relic Shard drops).',
        tips: [
          'Click <strong>Balance</strong> to split Focus evenly, or concentrate on Refining &amp; Probing when pushing a tough Zone Boss.',
        ],
      },
      {
        minPhase: 3,
        heading: 'Echo Memory Catch-Up',
        body: 'Your highest achieved level in each Focus Channel leaves a permanent <strong>Echo Imprint</strong>. After resetting, leveling up to your previous record runs <strong>4× faster</strong> (upgradeable further via the <em>Deep Imprint</em> perk).',
      },
    ],
  },
  {
    id: 'rift',
    title: 'Rift Expeditions, Sectors & Stances',
    icon: '⚔',
    minPhase: 1,
    sections: [
      {
        minPhase: 1,
        heading: 'Constructs, Zones & Relic Shards',
        body: 'Deploy Constructs with Aether to push through 15-cell Rift Zones. Cell 15 is a <strong>Zone Boss</strong> (3.6× HP, 1.8× ATK) that unlocks new Forge Tiers, Grid Nodes, and Prestige layers. Defeated enemies drop <strong>Relic Shards</strong> for run-long Forge, Combat, and Focus upgrades.',
        tips: [
          'Spend roughly 35%–45% of your Aether on Constructs while keeping the rest for Forge Conduits.',
          'Use <strong>Vanguard</strong> stance to blaze through easy zones, and switch to <strong>Bastion</strong> if your squad dies on a Boss.',
          'Click either the <strong>Construct Squad</strong> or <strong>Current Enemy</strong> card in Rift Expeditions to open the live <strong>Rift Combat Breakdown Modal</strong> showing every ATK, HP, Wall, and Loot multiplier.',
        ],
      },
      {
        minPhase: 2,
        heading: 'Branching Rift Sectors',
        body: 'Choose your expedition route at each check-in depending on whether you are actively pushing or going idle:',
        tableType: 'sectors',
        tips: [
          'Use <strong>Anomaly Breach</strong> when you heavily out-stat enemies to leap +2 Zones per Boss clear — note that Breach <strong>cannot skip over every-5th-Zone Big Bosses</strong> (Z5, Z10, Z15…) and will stop directly on them so you must defeat them.',
          'Switch to <strong>Relic Nebula</strong> before sleeping or working to safely farm 2.8× Relic Shards and +50% Overdrive charge without getting stuck.',
          'Switching to <strong>Relic Nebula</strong> applies <strong>immediately</strong> (spawning a fresh Relic Nebula enemy on the current cell so there is no HP-carryover exploit). Switching mid-zone to Core Corridor or Anomaly Breach queues the new route until your next Zone clear or squad respawn.',
          'Set <strong>Auto-Nebula at Zone X</strong> below the Rift Sectors bar to automatically enter Relic Nebula upon reaching your target farming Zone (persists across prestiges!).',
        ],
      },
    ],
  },
  {
    id: 'grid',
    title: 'Resonance Circuit Grid',
    icon: '⬡',
    minPhase: 2,
    sections: [
      {
        minPhase: 2,
        heading: 'Adjacency Synergies, Thermal Load, Boss Hazards & Tempering',
        body: 'Place unlocked Resonance Nodes onto your circuit board. Orthogonal neighbors interact — <strong>Harmonic Amplifiers</strong> boost all 4 orthogonal neighbors by +50%, and <strong>Echo Mirrors</strong> copy their strongest adjacent node. Every 5 Rift Zones, both a <strong>Zone Flux Anomaly</strong> (+40% on a rotating Row/Column/Diagonal) and a <strong>Spatial Boss Hazard</strong> affect your board: <em>Solar Flare</em> (+3 ambient Heat on Z5/20/35...), <em>Cryo Lock</em> (-3 Heat &amp; freezes the bottom row unless adjacent to a Coolant on Z10/25/40...), and <em>Phase Storm</em> (boosts Flux Surge to +90% on Z15/30/45...).',
        tips: [
          '<strong>Thermal Load &amp; Tempering</strong>: Each node adds Heat (+1 to +4) or Coolant (-1 to -3). Staying at or below Safe Heat grants <strong>+25% Focus &amp; Incubator Stability</strong>. Running <strong>Overheated</strong> grants <strong>+20% extra Forge &amp; Combat output per excess Heat</strong> AND generates <strong>Thermal Flux</strong>, which permanently tempers your entire Grid for the rest of the run (at the cost of Construct HP &amp; Focus speed while hot)!',
          'Save a cool <strong>Idle Loadout</strong> (Cryo Chronometers + Prisms) for sleep/work, and a hot <strong>Push Loadout</strong> (Amplifiers + Vanguard/Siphon) for active Boss pushes &amp; Tempering.',
          'Use the <strong>📋 Copy Blueprint</strong> buttons below, then click <strong>📥 Paste</strong> in the Resonance Grid loadout bar to apply any example circuit instantly!',
        ],
        circuits: [
          {
            id: 'p2_push',
            name: 'Overclocked Push Core',
            role: 'Push Loadout · 3×3',
            dim: 3,
            note: 'SA-optimized hot 3×3 Push circuit (Forge 19.32× · Combat 10.28× · Heat 12/6) for active Boss pushes and fast Thermal Flux Tempering. Dual Amplifiers supercharge Catalysts, Vanguard Cores & Siphons.',
            cells: [
              'prism', 'bastion_core', 'siphon',
              'catalyst', 'amplifier', 'catalyst',
              'amplifier', 'bastion_core', 'siphon',
            ],
          },
          {
            id: 'p2_idle',
            name: 'Overnight Stable Idle',
            role: 'Idle Loadout · 3×3',
            dim: 3,
            note: 'SA-optimized Stable (+25%, Heat 6/6) 3×3 Idle circuit (Focus 4.31× · Forge 7.34×) while Cryo Chronometers accelerate Focus Channels and charge Overdrive during sleep/work.',
            cells: [
              'prism', 'chronometer', 'siphon',
              'catalyst', 'amplifier', 'catalyst',
              'amplifier', 'chronometer', 'prism',
            ],
          },
        ],
        tableType: 'nodes',
      },
      {
        minPhase: 3,
        heading: 'Harvest Circuits & Singularity Lenses',
        body: 'Once you unlock <strong>Echo Mirrors</strong> (Z11) and <strong>Singularity Lenses</strong> (Z14, +45% Singularity Shards &amp; +60% Relic Shards), save a dedicated <strong>Harvest Loadout</strong>. Swap into it right before triggering <strong>Singularity Collapse</strong> to multiply your Shard payout, or run it while farming <strong>Relic Nebula</strong>.',
        circuits: [
          {
            id: 'p3_harvest',
            name: '3×3 Singularity & Relic Harvest',
            role: 'Harvest Loadout · 3×3',
            dim: 3,
            note: 'SA-optimized Harvest swap right before Collapse (4.65× Shards · Heat 10/6). Dual Amplifiers boost both Singularity Lenses while dual Echo Mirrors duplicate them.',
            cells: [
              'singularity_lens', 'amplifier', 'chronometer',
              'amplifier', 'mirror', 'prism',
              'mirror', 'singularity_lens', 'catalyst',
            ],
          },
        ],
      },
      {
        minPhase: 4,
        heading: '4×4 Expansion & Parallel Timeline II',
        body: 'Purchasing <strong>Grid Matrix IV</strong> with Chronons expands your board to 4×4 (16 cells, Thermal Cap 11). Even better: after your first Convergence, <strong>Parallel Timeline II</strong> passively runs your saved <strong>Idle Loadout</strong> in the background at <strong>35% efficiency</strong> while you use your Push or Harvest circuit!',
        tips: [
          'Always save a strong Coolant + Chronometer + Temporal Cryo-Nexus circuit into your <strong>Idle</strong> loadout slot so Parallel Timeline II feeds you Focus, Incubator speed, and Overdrive 24/7!',
        ],
        circuits: [
          {
            id: 'p4_push',
            name: '4×4 Thermal Push Matrix',
            role: 'Push Loadout · 4×4',
            dim: 4,
            note: 'SA-optimized high-heat 4×4 Push matrix (Forge 80.13× · Combat 170.20× · Heat 22/11) pairing Amplifiers with Quantum Cores, Rift Siphons, and dual Echo Mirrors to smash Zone 28–50 walls.',
            cells: [
              'quantum_core', 'mirror', 'amplifier', 'siphon',
              'mirror', 'amplifier', 'siphon', 'bastion_core',
              'bastion_core', 'quantum_core', 'catalyst', 'singularity_lens',
              'prism', 'catalyst', 'singularity_lens', null,
            ],
          },
          {
            id: 'p4_idle',
            name: '4×4 Parallel Timeline II Idle Engine',
            role: 'Idle Loadout · 4×4',
            dim: 4,
            note: 'SA-optimized Stable (+25%, Heat 11/11) Idle circuit for Parallel Timeline II (Focus 6.31× · Forge 18.19×) streaming Focus speed, Overdrive charge, and Forge output 24/7 (swap in Temporal Cryo-Nexuses at Z36+ for Incubator speed).',
            cells: [
              null, 'prism', 'catalyst', 'bastion_core',
              null, 'chronometer', 'amplifier', 'catalyst',
              'siphon', 'amplifier', 'mirror', 'prism',
              null, 'mirror', 'chronometer', 'siphon',
            ],
          },
          {
            id: 'p4_harvest',
            name: '4×4 Prestige & Relic Harvest Matrix',
            role: 'Harvest Loadout · 4×4',
            dim: 4,
            note: 'SA-optimized Stable (+25%, Heat 11/11) 4×4 Harvest circuit (Z14+ nodes · 4.65× Shards) pairing dual Amplifiers with Singularity Lenses and Echo Mirrors for Collapse/Convergence payouts and Relic Nebula farming.',
            cells: [
              null, 'prism', null, null,
              'bastion_core', 'singularity_lens', 'amplifier', 'catalyst',
              'chronometer', 'amplifier', 'mirror', 'chronometer',
              'bastion_core', 'mirror', 'singularity_lens', null,
            ],
          },
        ],
      },
      {
        minPhase: 5,
        heading: 'Phase V: Integrating Void Conduits (4×4 Push)',
        body: 'Clearing <strong>Zone 50</strong> unlocks <strong>Void Conduits</strong> (+250% Forge &amp; +150% Combat, +3 Heat). Place them orthogonally adjacent to <strong>Harmonic Amplifiers</strong> and skip Coolants on your Push board: once Overheat reaches +6, Construct HP is already at its 45% floor, so every additional +1 Heat is pure <strong>+20% Forge &amp; Combat</strong> plus faster Thermal Flux Tempering! (Keep your Temporal Cryo-Nexuses in your saved <strong>Idle Loadout</strong> for Parallel Timeline II instead.)',
        tips: [
          '<strong>Watch Echo Mirror Priority</strong>: Void Conduits rank above Quantum Cores and Rift Siphons in Echo Mirror priority. On deep pushes (Zone 50+), Quantum Cores (+22% × Zone Combat) and Rift Siphons (+16% × Zone Forge) outscale Void Conduit’s flat bonus — keep Echo Mirrors adjacent to Quantum Cores or Siphons rather than touching a Void Conduit!',
          'In the SA-optimized blueprint below, dual Amplifiers supercharge Void Conduits, Quantum Cores, and Rift Siphons while both Echo Mirrors duplicate Quantum Core & Amplifier synergy at Heat 22/11.',
        ],
        circuits: [
          {
            id: 'p5_push',
            name: '4×4 Void Conduit Push Matrix',
            role: 'Push Loadout · 4×4 (Z50+)',
            dim: 4,
            note: 'SA-optimized Z50–Z68 wall breaker (2 copies max per node · Forge 147.62× · Combat 293.98× · Heat 22/11). Pairs dual Amplifiers, Void Conduits, Quantum Cores & Echo Mirrors for massive Forge, Combat & Tempering.',
            cells: [
              'singularity_lens', 'mirror', 'quantum_core', 'singularity_lens',
              'void_conduit', 'amplifier', 'mirror', 'catalyst',
              'catalyst', 'siphon', 'amplifier', 'quantum_core',
              'void_conduit', 'chronometer', 'siphon', 'bastion_core',
            ],
          },
        ],
      },
      {
        minPhase: 6,
        heading: '5×5 Matrix V & Omega Relays',
        body: 'Unlocking <strong>Grid Matrix V</strong> expands the board to 5×5 (25 cells, Thermal Cap 18), and Eternity upgrades Parallel Timeline II to <strong>65% efficiency</strong>. Place <strong>Omega Relays</strong> (+85% neighbor boost, +40% Chronons) on interior intersections surrounded by Quantum Cores, Void Conduits, and Rift Siphons — keep Coolants in your Idle &amp; Harvest loadouts while your Push board rides high Overheat.',
        circuits: [
          {
            id: 'p6_push',
            name: '5×5 Omega Relay Spire Crusher',
            role: 'Push Loadout · 5×5',
            dim: 5,
            note: 'SA-optimized coolant-free 5×5 Push matrix (3 copies max via Hollow Circuit · Forge 1,106.7× · Combat 2,059.6× · Heat 52/18). Three Omega Relays + three Amplifiers supercharge Quantum Cores, Void Conduits & Siphons to crush the Zone 70–100 Spire.',
            cells: [
              'siphon', 'omega_relay', 'quantum_core', 'omega_relay', 'siphon',
              'amplifier', 'siphon', 'omega_relay', 'quantum_core', 'amplifier',
              'void_conduit', 'catalyst', 'mirror', 'amplifier', 'void_conduit',
              'bastion_core', 'void_conduit', 'quantum_core', 'mirror', 'singularity_lens',
              'singularity_lens', 'catalyst', 'mirror', 'catalyst', 'singularity_lens',
            ],
          },
          {
            id: 'p6_harvest',
            name: '5×5 Chronon & Essence Harvest Matrix',
            role: 'Harvest Loadout · 5×5',
            dim: 5,
            note: 'SA-optimized Stable (+25%, Heat 18/18) 5×5 Harvest circuit (Chronons 6.45× · Focus 6.63×) pairing 3 Omega Relays with Singularity Lenses, 3 Echo Mirrors, and Temporal Cryo-Nexuses — swap in before Collapse, Convergence, or Eternity!',
            cells: [
              'singularity_lens', 'omega_relay', 'mirror', 'mirror', 'singularity_lens',
              'amplifier', 'singularity_lens', 'omega_relay', 'mirror', 'omega_relay',
              null, 'amplifier', null, null, null,
              'temporal_nexus', 'temporal_nexus', 'chronometer', 'catalyst', 'chronometer',
              'temporal_nexus', null, 'chronometer', 'prism', 'catalyst',
            ],
          },
        ],
      },
      {
        minPhase: 8,
        heading: '6×6 Matrix VI & Ultra-Coolants',
        body: 'Unlocking <strong>Grid Matrix VI</strong> with Cosmic Cores expands your circuit to a colossal <strong>6×6 (36 cells, Thermal Cap 27)</strong>, while Transcendence upgrades Parallel Timeline II to <strong>80% efficiency</strong>. Combine <strong>Astral Prisms</strong> (Z112, +35% Forge &amp; Combat per Zone) on your hot Push board with <strong>Zero-Point Cryo</strong> (Z130, -3 Heat ultra-coolant, +100% Incubator &amp; +120% Focus speed) in your Stable Idle &amp; Harvest loadouts. Reaching 4 Transcendences and clearing <em>Cosmic Trial: Entropy</em> each grant +1 extra copy per Grid Node (up to 5 copies!).',
        circuits: [
          {
            id: 'p8_push',
            name: '6×6 Transcendent Cosmic Matrix',
            role: 'Push Loadout · 6×6',
            dim: 6,
            note: 'SA-optimized 6×6 Push juggernaut (up to 4 copies via 4 Transcendences or Cosmic Trial: Entropy; Z112+ nodes · Forge 10,735× · Combat 11,762× · Heat 65/27). Quad Omega Relays & Amplifiers supercharge Astral Prisms, Quantum Cores & Void Conduits across Zones 112–170.',
            cells: [
              'singularity_lens', 'catalyst', 'siphon', 'amplifier', 'quantum_core', 'singularity_lens',
              'singularity_lens', 'siphon', 'astral_prism', 'mirror', 'amplifier', 'void_conduit',
              'quantum_core', 'omega_relay', 'mirror', 'omega_relay', 'quantum_core', 'catalyst',
              'void_conduit', 'astral_prism', 'omega_relay', 'astral_prism', 'amplifier', 'siphon',
              'siphon', 'amplifier', 'mirror', 'omega_relay', 'quantum_core', 'void_conduit',
              'singularity_lens', 'chronometer', 'astral_prism', 'mirror', 'chronometer', 'void_conduit',
            ],
          },
        ],
      },
      {
        minPhase: 9,
        heading: 'Parallel Timeline III (Triple-Circuit Mastery)',
        body: 'Purchasing <strong>Parallel Timeline III</strong> (400 Cosmic Cores) lets your saved <strong>Harvest Loadout</strong> run passively at <strong>60% efficiency</strong> simultaneously alongside your active <strong>Push</strong> circuit AND your background <strong>Idle</strong> circuit (80%)! Fill your Harvest slot with <strong>Timeline Anchors</strong> (Z148, +65% Eternity Essence &amp; +50% Cosmic Cores), <strong>Omega Relays</strong>, and <strong>Singularity Lenses</strong> balanced by Zero-Point Cryo to stay Stable (+25%) while supercharging all four prestige currencies 24/7.',
        circuits: [
          {
            id: 'p9_harvest',
            name: '6×6 Parallel Timeline III Harvest Engine',
            role: 'Harvest Loadout · 6×6 (Z148+)',
            dim: 6,
            note: 'SA-optimized Stable (+25%, Heat 25/27) 6×6 Harvest engine (up to 4 copies, Z148+ nodes — no Phase X Omega Cores needed). Save into your Harvest slot for Parallel Timeline III to stream Chronons (7.10×), Essence (12.00×), Cores (9.46×), and Incubator speed (12.00×) 24/7!',
            cells: [
              'cosmic_cryo', 'amplifier', 'timeline_anchor', 'omega_relay', 'singularity_lens', 'chronometer',
              null, 'singularity_lens', 'omega_relay', 'mirror', 'omega_relay', 'timeline_anchor',
              'temporal_nexus', 'temporal_nexus', 'mirror', 'mirror', 'mirror', 'chronometer',
              'cosmic_cryo', 'amplifier', 'timeline_anchor', 'omega_relay', 'timeline_anchor', 'bastion_core',
              'bastion_core', 'singularity_lens', 'amplifier', 'singularity_lens', 'amplifier', 'cosmic_cryo',
              'temporal_nexus', null, 'cosmic_cryo', 'chronometer', 'temporal_nexus', 'chronometer',
            ],
          },
        ],
      },
      {
        minPhase: 10,
        heading: 'Omega Singularity Cores',
        body: 'Clearing Zone 172 unlocks the apex Grid Node: <strong>Omega Singularity Core</strong> (+4 Heat, +600% Forge, +450% Construct Power, and +110% orthogonal neighbor boost!). Anchor your 6×6 Push board around Omega Singularity Cores flanked by Echo Mirrors, Astral Prisms, and Zero-Point Cryo units to break through Zones 175–200.',
      },
    ],
  },
  {
    id: 'incubators',
    title: 'Temporal Incubators',
    icon: '🌱',
    minPhase: 3,
    sections: [
      {
        minPhase: 3,
        heading: 'Multi-Hour & Overnight Growth',
        body: 'Unlocked after clearing Zone 15, Temporal Incubators grow continuously over real and offline time (1h, 3h, 6h, and 12h cycles) and harvest into <strong>permanent multipliers</strong> that persist across all Collapses, Convergences, Eternities, and Transcendences.',
        tableType: 'incubators',
        tips: [
          'Incubators over-ripen up to <strong>300% maturity</strong> (up to 2.1× yield), so an 8–12 hour sleep block is never wasted.',
          'Invest spare Singularity Shards into Incubator Tiers early — higher tiers multiply every future harvest exponentially.',
        ],
      },
      {
        minPhase: 6,
        heading: 'Auto-Harvest Milestone',
        body: 'Completing your first <strong>Eternity</strong> permanently unlocks <strong>Auto-Harvest</strong>, automatically harvesting every Incubator at 100% maturity even while offline.',
      },
    ],
  },
  {
    id: 'collapse',
    title: 'Collapse, Perks & Challenges',
    icon: '◉',
    minPhase: 3,
    sections: [
      {
        minPhase: 3,
        heading: 'Singularity Collapse & Automation',
        body: `Clearing Zone ${BALANCE.collapseUnlockZone} unlocks <strong>Singularity Collapse</strong>, converting your run progress into <strong>Singularity Shards</strong>. Prioritize <strong>Aether Memory</strong>, <strong>Tempered Constructs</strong>, and the 3 <strong>Automation Perks</strong> (Auto-Forge, Auto-Deploy, Smart Focus) — automation persists permanently across every higher prestige layer!<br /><br /><strong>Singularity Shards Formula:</strong> <code>floor(max(1, zoneScore + aetherScore) × shardMult)</code>, where <code>zoneScore = 2.2 × ${BALANCE.collapseZoneWeight}^(maxZoneRun − ${BALANCE.collapseBaseZone})</code> and <code>aetherScore = max(0, log10(totalAetherRun) − 4.5) × 0.9</code>.`,
        tips: [
          '<strong>Zones Beat Aether Farming:</strong> Rift Zone scales <em>exponentially</em> (×1.44 per Zone), while Aether scales only <em>logarithmically</em>. Pushing even 1–2 extra Zones yields far more Singularity Shards than idling longer for extra Aether.',
          'Hover the <strong>Singularity Collapse</strong> button for 0.5s in-game to inspect your live step-by-step Shard breakdown.',
        ],
      },
      {
        minPhase: 3,
        heading: 'Rift Challenges, Ascension Trials & Cosmic Trials',
        body: 'Challenges impose special run constraints in exchange for permanent global multipliers. Attempt a Challenge once your all-time best Zone exceeds its Goal Zone by 2–5 zones.',
        tableType: 'challenges',
      },
    ],
  },
  {
    id: 'convergence',
    title: 'Temporal Convergence',
    icon: '⌛',
    minPhase: 4,
    sections: [
      {
        minPhase: 4,
        heading: 'Chronons & Meta-Upgrades',
        body: `Clearing Zone ${BALANCE.convergenceUnlockZone} and ${formatNumber(BALANCE.convergenceUnlockAether)} Aether unlocks <strong>Temporal Convergence</strong>, awarding <strong>Chronons</strong>. Your top early Chronon priorities are <strong>Chrono Mastery</strong>, <strong>Grid Matrix IV (4×4)</strong>, and <strong>Rift Piercer</strong> (which skips cells on 5× overkill to make early zones fly by).<br /><br /><strong>Chronons Formula:</strong> <code>floor(zonePart × aetherPart × chrononMult)</code>, where <code>zonePart = 1.15^(maxZoneRun − ${BALANCE.convergenceBaseZone})</code> and <code>aetherPart = max(1, log10(totalAetherRun) − 13) × 0.30</code>.`,
        tips: [
          'Convergence resets Collapse Perks, but keeps Automation, Challenges, unlocked Grid Nodes, and all harvested Incubator points.',
          '<strong>Automation: Auto-Perks</strong> (2 Chronons) automatically purchases the cheapest Collapse Perks costing up to your configured <strong>1–100% max-spend threshold</strong> (default 25%) so you can safely reserve Singularity Shards for Temporal Incubator upgrades — and it persists permanently across Eternity &amp; Transcendence!',
          '<strong>Zones Beat Aether Farming:</strong> <code>zonePart</code> grows exponentially (+15% per Zone) while <code>aetherPart</code> is logarithmic — pushing deeper Rift Zones multiplies your Chronon haul much faster than waiting on Aether.',
        ],
      },
    ],
  },
  {
    id: 'eternity',
    title: 'Eternity Horizon & The Spire',
    icon: '★',
    minPhase: 6,
    sections: [
      {
        minPhase: 6,
        heading: 'Eternity Essence & Milestones',
        body: `Clearing Zone ${BALANCE.eternityUnlockZone} and ${formatNumber(BALANCE.eternityUnlockAether)} Aether unlocks <strong>Eternity Horizon</strong>. Each Eternity grants <strong>Eternity Essence</strong> and progresses permanent <strong>Eternity Milestones</strong>.<br /><br /><strong>Eternity Essence Formula:</strong> <code>floor(zonePart × aetherPart × essenceMult)</code>, where <code>zonePart = 1.18^(maxZoneRun − ${BALANCE.eternityBaseZone})</code> and <code>aetherPart = max(1, log10(totalAetherRun) − 38) × 0.25</code>.`,
        tips: [
          '<strong>Automation: Auto-Convergence</strong> (2 Eternity Essence) automatically purchases the cheapest Convergence Meta-Upgrades costing up to your configured <strong>1–100% Chronon max-spend threshold</strong> (default 100%) — and it persists permanently through Transcendence!',
          '<strong>Zones Beat Aether Farming:</strong> Each additional Zone beyond Zone 60 multiplies Eternity Essence by <strong>1.18×</strong> exponentially, whereas Aether contributes only logarithmically.',
        ],
        tableType: 'milestones',
      },
      {
        minPhase: 7,
        heading: 'Conquering the Singularity Spire (Zone 100)',
        body: 'Zones 85–100 represent the climax of the Singularity Spire. Invest heavily in <strong>Spire Breaker</strong> (which directly weakens the late-game wall exponent), expand to the <strong>5×5 Grid</strong> with Omega Relays + Void Conduits + Quantum Cores, and let Auto-Harvested Incubators + Passive Singularity Stream compound across your check-ins to shatter Zone 100 and unlock <strong>Cosmic Transcendence</strong>!',
      },
    ],
  },
  {
    id: 'transcendence',
    title: 'Transcendence & Omega Horizon',
    icon: '✺',
    minPhase: 8,
    sections: [
      {
        minPhase: 8,
        heading: 'Cosmic Cores, Upgrades & Milestones',
        body: `Clearing Zone ${BALANCE.transcendenceUnlockZone} with <strong>${formatNumber(BALANCE.transcendenceUnlockAether)} Aether</strong> unlocks Prestige Layer 4: <strong>Cosmic Transcendence</strong>. Transcending resets Eternity Essence and Upgrades in exchange for <strong>Cosmic Cores</strong> and permanent <strong>Transcendence Milestones</strong> (keeping all Challenges, Automation, Grid Nodes, and Incubator harvests).<br /><br /><strong>Cosmic Cores Formula:</strong> <code>floor(zonePart × aetherPart × coreMult)</code>, where <code>zonePart = 1.131^(maxZoneRun − ${BALANCE.transcendenceBaseZone})</code> and <code>aetherPart = max(1, log10(totalAetherRun) − 62) × 0.25</code>.`,
        tableTypes: ['transcendence_milestones', 'transcendence_upgrades'],
        tips: [
          '<strong>Zones Beat Aether Farming:</strong> Pushing deeper Rift Zones scales Cosmic Cores exponentially (<code>1.131×</code> per Zone), while Aether scales logarithmically — prioritize <strong>Horizon Breaker</strong> and Push circuits to break through Zone walls before Transcending.',
          '<strong>Automation: Auto-Eternity</strong> (2 Cosmic Cores) automatically purchases the cheapest Eternity Upgrades costing up to your configured <strong>1–100% Eternity Essence max-spend threshold</strong> (default 100%) — toggleable anytime in the Automation Strip or Transcendence Upgrades card.',
          'Buy <strong>Grid Matrix VI (6×6)</strong> and <strong>Cosmic Ascendance</strong> early, then invest steadily in <strong>Horizon Breaker</strong> to soften the steep Zone 100+ Cosmic Wall.',
          'Once you reach <strong>1 Transcendence</strong>, toggle <strong>Auto-Relic Upgrades</strong> in the Automation Strip so Relic Shards automatically fuel Forge, Combat, and Focus every tick.',
        ],
      },
      {
        minPhase: 9,
        heading: 'Parallel Continuum (Zones 135–165)',
        body: 'Phase IX centers on saving 400 Cosmic Cores for <strong>Parallel Timeline III</strong>, unlocking the <strong>T13 Parallel Continuum</strong> conduit (Z145) and <strong>Timeline Anchor</strong> grid node (Z148), and conquering <strong>Cosmic Trial: Omega Gauntlet</strong> (Z162) for a massive 17× Construct Power, 10× Forge Output, and 3× Cosmic Cores reward.',
      },
      {
        minPhase: 10,
        heading: 'Omega Horizon (Zone 200 Victory & Endless Omega)',
        body: 'Zones 166–200 form the grand finale of the First Continuum. Unlock <strong>Omega Singularity (T14)</strong> and <strong>Omega Singularity Core</strong> nodes at Zone 172, stack <strong>Horizon Breaker</strong> and <strong>Omega Resonance</strong>, and run all three Grid Loadouts simultaneously via Parallel Timeline III to shatter <strong>Zone 200 Omega Victory</strong> — unlocking both <strong>Endless Omega</strong> and the one-way portal into <strong>The Shattered Continuum</strong>!',
      },
    ],
  },
  {
    id: 'u2_overview',
    title: 'The Shattered Continuum',
    icon: '🌌',
    minPhase: 11,
    sections: [
      {
        minPhase: 11,
        heading: 'Entering the Shattered Continuum & Astral Forge (A1–A8)',
        body: `Clearing First Continuum Zone 200 opens a <strong>one-way soft reset</strong> into <strong>The Shattered Continuum</strong> — an all-new endgame progression arc built around 25-cell Astral Rift Zones, <strong>Void Armaments</strong>, <strong>Chassis Evolutions</strong>, the permanent <strong>Astral Sentinel</strong> companion, a redesigned <strong>Two-Sided Thermal Circuit</strong>, and 3 new Prestige Layers. Your First Continuum conquest grants a permanent <strong>${U2_BALANCE.veteranEchoMult}× Veteran's Echo</strong> bonus.`,
        tips: [
          '<strong>Deep Runs Win Organically:</strong> The Shattered Continuum has zero artificial run-clock multipliers. Prestige currencies scale steeply with Rift Zone depth and super-linearly with <code>log10(Run Aether)</code>, so pushing deeper Zones with Armaments and Chassis Evolutions yields far more currency/hour than 15-minute reset spam.',
          'Shattered Continuum saves rank strictly above First Continuum saves in Multi-Tab Save Clash Protection so an old First Continuum tab can never accidentally overwrite your Shattered Continuum progress.',
        ],
        tableType: 'u2_tiers',
      },
    ],
  },
  {
    id: 'u2_progression',
    title: 'Armaments, Chassis & Sentinel',
    icon: '⚔',
    minPhase: 11,
    sections: [
      {
        minPhase: 11,
        heading: 'Void Armaments (4 Mid-Run Gear Slots)',
        body: 'Shattered Continuum Constructs forge 4 mid-run <strong>Void Armaments</strong> using both <strong>Run Aether</strong> and <strong>Void Dust</strong> dropped by Astral Rift enemies. Armament levels reset on prestige, giving every deep run an organic mid-run power curve. Once you unlock <strong>Automation: Auto-Armaments</strong> in Void Collapse, you can switch its priority mode between <strong>Balanced</strong> (cheapest), <strong>Offense</strong> (Astral Edge / Chrono Thrusters / Entropy Siphon), and <strong>Defense</strong> (Obsidian Aegis / Entropy Siphon) to counter tough Bosses!',
        tableType: 'u2_armaments',
      },
      {
        minPhase: 11,
        heading: 'Chassis Evolutions (Mk.I – Mk.V)',
        body: 'As your squad clears higher Rift Zones and accumulates <strong>Total Armament Levels</strong> within a run, your Constructs automatically evolve through 5 Chassis Marks with transformative combat mechanics:',
        tableType: 'u2_chassis',
      },
      {
        minPhase: 11,
        heading: 'The Astral Sentinel & Tactical Auras',
        body: `The Shattered Continuum replaces the First Continuum's Temporal Incubators with <strong>The Astral Sentinel</strong> — a permanent XP-leveling companion that persists across <em>all</em> Shattered prestiges! Your <strong>first Boss clear of each Zone per run</strong> grants <strong>Astral XP</strong> (<code>${U2_BALANCE.sentinelXpBase} × ${U2_BALANCE.sentinelXpZoneGrowth}^(Zone − ${U2_BALANCE.sentinelXpZoneBase}) × sentinelXpMult</code>; repeated Relic Nebula loops award Void Dust &amp; Relic Shards only, not Sentinel XP), and each level grants a multiplicative <strong>${U2_BALANCE.sentinelPowerPerLevel}× Forge &amp; Construct Power</strong> plus permanent milestone perks. Switch the Sentinel's <strong>Tactical Aura</strong> anytime to trade Attack for HP (or vice versa):`,
        tableTypes: ['u2_sentinel_stances', 'u2_sentinel_milestones'],
      },
      {
        minPhase: 11,
        heading: '4 Rotating Astral Boss Archetypes',
        body: 'Every Shattered Continuum Zone Boss (Cell 25) rotates through 4 distinct tactical archetypes by <code>Zone % 4</code>, making both Construct HP and Damage essential throughout Zones 1–200:',
        tableType: 'u2_boss_archetypes',
        tips: [
          'Counter <strong>Juggernauts</strong> with <strong>Vanguard</strong> Sentinel Aura + Offense Armaments; counter high-ATK <strong>Void Reapers</strong> and regenerating <strong>Entropy Leeches</strong> with <strong>Bastion</strong> Sentinel Aura, Obsidian Aegis, and a Supercooled Astral Circuit.',
          '<strong>Astral Wardens</strong> (every 4th Zone) drop <strong>2× Void Dust</strong> and <strong>2× Astral Sentinel XP</strong> — pushing past a Warden before prestiging pays huge permanent dividends!',
        ],
      },
      {
        minPhase: 14,
        heading: 'Astral Modulators (Phase XIV · Zone 80+)',
        body: 'Clearing Astral Zone 80 unlocks 4 mid-run <strong>Astral Modulators</strong> forged with <strong>Void Dust</strong> and <strong>Astral Prisms</strong>. Modulators shatter the Phase XIV Resonance Wall (Z80–109), persist across Void Collapse and Astral Fracture, and reset on Singularity Reckoning (automated via <strong>Auto-Modulators</strong> in Phase XVI!):',
        tableType: 'u2_modulators',
      },
    ],
  },
  {
    id: 'u2_grid',
    title: 'Astral Thermal Circuit',
    icon: '❖',
    minPhase: 11,
    sections: [
      {
        minPhase: 11,
        heading: 'Two-Sided Thermal Load & 16 Geometric Nodes',
        body: 'Unlike the First Continuum, the Shattered Continuum features a <strong>meaningful two-sided Thermal system</strong>: running <strong>Overheated (Net Heat &gt; 0)</strong> cuts BOTH Construct HP and Forge Output by <code>-12%</code> per Heat (floor <code>0.15×</code>), and reaching <strong>Net Heat ≥ +6</strong> triggers <strong>Thermal Throttling</strong> (halving all Phase Amplifiers, Diagonal Prisms, and Line Resonators!). Conversely, cooling to <strong>Net Heat ≤ −3</strong> activates <strong>Cryo-Superconductivity</strong> (<code>+15%</code> Circuit &amp; <code>+20%</code> HP at −3, scaling linearly to <strong>+30% Circuit &amp; +40% HP at −6</strong>).',
        tips: [
          '<strong>Cryo Sinks</strong> (<code>-2 Heat</code>) also chill each orthogonally adjacent node by <code>-1 Heat</code> (down to 0) — making Supercooled (<code>-6</code>) layouts dramatically stronger than blindly stacking Heat!',
          '<strong>Void Hermit</strong> gives <code>+140%</code> Construct Power &amp; <code>+80%</code> Forge ONLY with <strong>0 orthogonal neighbors</strong> — buff it diagonally with <strong>Diagonal Prisms</strong> or from afar with <strong>Line Resonators</strong> without breaking isolation!',
          'Copy any <code>AFG2:...</code> blueprint below and paste it directly into the Astral Circuit.',
        ],
        circuits: [
          {
            id: 'u2_p11_push',
            universe: 2,
            name: '3×3 SA Supercooled Push',
            role: 'Astral Push Loadout · 3×3',
            dim: 3,
            note: 'Simulated-Annealing optimized 3×3 starter Push (Forge 1.78× · ATK 2.30× · HP 4.40× · NetHeat -6 Supercooled). Three Cryo Sinks chill adjacent nodes to full Cryo-Superconductivity.',
            cells: [
              'cryo_sink', 'void_blade_node', 'cryo_sink',
              'aegis_lattice', 'aegis_lattice', 'void_blade_node',
              'aegis_lattice', 'cryo_sink', 'astral_conduit',
            ],
          },
        ],
        tableType: 'u2_nodes',
      },
      {
        minPhase: 12,
        heading: '4×4 Astral Matrix IV & Diagonal Hermit Synergies',
        body: 'Expanding to <strong>4×4 (16 cells)</strong> via Void Collapse unlocks room for <strong>Diagonal Prisms</strong> (Z18), <strong>Echo Prisms</strong> (Z24), and isolated <strong>Void Hermits</strong> (Z32) while maintaining full <code>-6</code> Cryo-Superconductivity.',
        circuits: [
          {
            id: 'u2_p12_push',
            universe: 2,
            name: '4×4 SA Supercooled Hermit Push',
            role: 'Astral Push Loadout · 4×4',
            dim: 4,
            note: 'SA-optimized 4×4 Push (Forge 4.17× · ATK 6.55× · HP 10.52× · Dust 2.58× · NetHeat -6 Supercooled). Carves an empty moat around dual isolated Void Hermits buffed diagonally by Diagonal Prisms.',
            cells: [
              'cryo_sink', 'dust_harvester', 'cryo_sink', 'cryo_sink',
              'aegis_lattice', 'cryo_sink', 'dust_harvester', 'cryo_sink',
              null, 'prism_splitter', null, 'prism_splitter',
              'void_hermit', null, 'void_hermit', null,
            ],
          },
        ],
      },
      {
        minPhase: 13,
        heading: '5×5 Astral Matrix V, Line Resonators & Sentinel Beacons',
        body: 'Astral Fracture unlocks <strong>5×5 (25 cells)</strong> and <strong>Sentinel Beacons</strong> (Z55, <code>-1 Heat</code>, <code>+35%</code> Astral Sentinel XP, <code>÷1.15</code> Armament costs). Pair <strong>Line Resonators</strong> (Z45, +18% to entire Row &amp; Column) with Cryo Sinks and Sentinel Beacons.',
        circuits: [
          {
            id: 'u2_p13_push',
            universe: 2,
            name: '5×5 SA Triple-Hermit & Sentinel Push',
            role: 'Astral Push Loadout · 5×5 (Sentinel Lv.5+)',
            dim: 5,
            note: 'SA-optimized 5×5 Push (Forge 7.04× · ATK 11.57× · HP 16.20× · Dust 2.78× · NetHeat -6 Supercooled). Three isolated Void Hermits sit inside diagonal Prism Splitter pockets backed by Sentinel Beacons & a Line Resonator.',
            cells: [
              'sentinel_beacon', 'cryo_sink', 'line_resonator', 'cryo_sink', 'sentinel_beacon',
              'cryo_sink', 'prism_splitter', null, 'prism_splitter', 'cryo_sink',
              'dust_harvester', null, 'void_hermit', null, 'sentinel_beacon',
              null, 'prism_splitter', null, 'prism_splitter', 'cryo_sink',
              'void_hermit', null, 'void_hermit', null, 'dust_harvester',
            ],
          },
        ],
      },
      {
        minPhase: 14,
        heading: 'Phase Inverters & Void Bridges (Phase XIV · Zone 80+)',
        body: 'Clearing Astral Zone 80 unlocks two advanced geometric Circuit Nodes: <strong>Phase Inverters</strong> (convert each orthogonally adjacent Cryo Sink into <code>+55%</code> Forge &amp; Combat, or absorb <code>-1</code> Heat from hot neighbors) and <strong>Void Bridges</strong> (relay <code>50%</code> of orthogonal amplifier buffs across opposite sides <code>L↔R</code> and <code>T↔B</code> — even across empty cells into an isolated Void Hermit!).',
        circuits: [
          {
            id: 'u2_p14_phase_inv_push',
            universe: 2,
            name: '5×5 SA Phase Inverter & Hermit Moat Push',
            role: 'Astral Push Loadout · 5×5 (Sentinel Lv.5+)',
            dim: 5,
            note: 'SA-optimized Phase XIV 5×5 Push (Forge 9.72× · ATK 13.15× · HP 18.42× · Dust 2.78× · NetHeat -6 Supercooled). Combines 3 isolated Void Hermits in diagonal Prism Splitter moats with 3 Cryo-fed Phase Inverters & 4 Sentinel Beacons.',
            cells: [
              'sentinel_beacon', 'sentinel_beacon', 'phase_inverter', 'sentinel_beacon', 'dust_harvester',
              'sentinel_beacon', 'prism_splitter', 'cryo_sink', 'prism_splitter', 'cryo_sink',
              'dust_harvester', 'cryo_sink', 'phase_inverter', 'cryo_sink', 'phase_inverter',
              null, 'prism_splitter', null, 'prism_splitter', null,
              'void_hermit', null, 'void_hermit', null, 'void_hermit',
            ],
          },
        ],
      },
      {
        minPhase: 15,
        heading: '6×6 Astral Matrix VI & Entropy Heart',
        body: 'Singularity Reckoning (Z110+) unlocks <strong>6×6 (36 cells)</strong> and the apex <strong>Entropy Heart</strong> (+4 Heat, +60% orthogonal amp, +35% all Shattered prestige currencies, +10% Construct ATK per adjacent Heat). Keep a Supercooled Push circuit for climbing, and swap into an <strong>Entropy Heart Prestige Circuit</strong> right before prestiging!',
        circuits: [
          {
            id: 'u2_p15_push',
            universe: 2,
            name: '6×6 SA Supercooled Push Matrix',
            role: 'Astral Push Loadout · 6×6 (Sentinel Lv.5+)',
            dim: 6,
            note: 'SA-optimized 6×6 Push (Forge 11.18× · ATK 15.59× · HP 21.83× · Dust 3.56× · NetHeat -6 Supercooled). Combines 3 isolated Void Hermits in diagonal Prism Splitter pockets, 3 Phase Inverters, 4 Sentinel Beacons, and Echo Prisms.',
            cells: [
              'cryo_sink', 'dust_harvester', 'sentinel_beacon', 'sentinel_beacon', 'dust_harvester', 'line_resonator',
              'phase_inverter', 'phase_amplifier', 'sentinel_beacon', 'dust_harvester', 'cryo_sink', 'echo_prism',
              'cryo_sink', 'prism_splitter', 'phase_amplifier', 'cryo_sink', 'prism_splitter', null,
              'sentinel_beacon', 'cryo_sink', 'phase_inverter', 'phase_inverter', null, 'void_hermit',
              null, 'prism_splitter', 'cryo_sink', 'cryo_sink', 'prism_splitter', null,
              'void_hermit', null, 'line_resonator', 'echo_prism', null, 'void_hermit',
            ],
          },
          {
            id: 'u2_p15_prestige',
            universe: 2,
            name: '6×6 SA Supercooled Entropy Heart Prestige',
            role: 'Harvest / Prestige Swap · 6×6 (Sentinel Lv.5+)',
            dim: 6,
            note: 'SA-optimized Supercooled Harvest / Prestige swap (6.08× all Shattered Prestige Currencies · Forge 4.90× · ATK 11.76× · HP 14.93× · NetHeat -6 Supercooled!). Swap in before Collapse, Fracture, or Reckoning — or run passively in Parallel Astral Circuits III.',
            cells: [
              'sentinel_beacon', null, 'void_hermit', null, 'void_hermit', null,
              'aegis_lattice', 'sentinel_beacon', null, 'prism_splitter', null, 'sentinel_beacon',
              'cryo_sink', 'phase_inverter', 'aegis_lattice', 'cryo_sink', 'echo_prism', 'sentinel_beacon',
              'line_resonator', 'cryo_sink', 'prism_splitter', 'echo_prism', 'entropy_heart', 'prism_splitter',
              null, 'line_resonator', 'cryo_sink', 'entropy_heart', 'echo_prism', 'cryo_sink',
              'aegis_lattice', 'cryo_sink', 'prism_splitter', 'cryo_sink', 'phase_amplifier', 'aegis_lattice',
            ],
          },
        ],
      },
      {
        minPhase: 16,
        heading: 'Parallel Astral Circuits (Phase XVI · Zone 140+)',
        body: 'Purchasing <strong>Parallel Astral Circuits II</strong> (<code>2e3</code> Entropy Pearls) passively runs your saved <strong>Idle Loadout</strong> at <strong>50%</strong> alongside your active Push circuit (and unlocks <strong>Auto-Modulators</strong>!). Upgrading to <strong>Parallel Astral Circuits III</strong> (<code>2e5</code> Pearls) adds your saved <strong>Harvest Loadout</strong> at <strong>40%</strong> simultaneously.',
      },
      {
        minPhase: 17,
        heading: '7×7 Astral Matrix VII, Thermal Dynamo & Singularity Lens',
        body: 'Phase XVII (Z165+) unlocks the colossal <strong>7×7 Astral Matrix (49 cells)</strong> alongside two masterwork nodes: <strong>Thermal Dynamo</strong> (<code>+25%</code> Forge &amp; Combat per point of <strong>total raw Heat</strong> generated before cooling, <em>ONLY IF Net Heat ≤ 0</em>!) and <strong>Singularity Lens</strong> (copies ALL 4 diagonal non-mirror neighbors at <code>35%</code> each). Balancing maximum raw Heat with Cryo Sinks while keeping Net Heat Supercooled is the ultimate Circuit puzzle!',
        circuits: [
          {
            id: 'u2_p17_push',
            universe: 2,
            name: '7×7 SA Thermal Dynamo Push Matrix',
            role: 'Astral Push Loadout · 7×7 (Sentinel Lv.5+)',
            dim: 7,
            note: 'SA-optimized 7×7 endgame Push (Forge 110.02× · ATK 110.80× · HP 156.03× · Dust 4.94× · Prestige 1.45× · NetHeat -6 Supercooled · RawHeat 37!). Pairs dual Thermal Dynamos, Entropy Heart, dual Singularity Lenses & Echo Prisms at massive Raw Heat while staying Supercooled.',
            cells: [
              null, null, null, 'dust_harvester', null, 'sentinel_beacon', 'dust_harvester',
              null, null, 'dust_harvester', 'cryo_sink', 'prism_splitter', 'echo_prism', 'cryo_sink',
              null, null, null, 'prism_splitter', 'cryo_sink', 'thermal_reactor', 'echo_prism',
              null, null, 'sentinel_beacon', null, 'singularity_mirror', 'entropy_heart', 'singularity_mirror',
              null, null, 'void_hermit', 'dust_harvester', 'cryo_sink', 'thermal_reactor', 'cryo_sink',
              null, 'aegis_lattice', 'cryo_sink', 'dust_harvester', 'prism_splitter', 'echo_prism', 'prism_splitter',
              'sentinel_beacon', null, 'aegis_lattice', 'sentinel_beacon', 'void_hermit', 'cryo_sink', 'void_hermit',
            ],
          },
          {
            id: 'u2_p17_prestige',
            universe: 2,
            name: '7×7 SA Supercooled Singularity Lens Prestige',
            role: 'Harvest / Prestige Swap · 7×7 (Sentinel Lv.5+)',
            dim: 7,
            note: 'SA-optimized Supercooled endgame Harvest / Prestige swap (5.80× all Shattered Prestige Currencies · Forge 45.40× · ATK 52.03× · HP 70.36× · NetHeat -6 Supercooled!). Flanks dual Entropy Hearts with Echo Prisms, Singularity Lens & Thermal Dynamos.',
            cells: [
              'void_hermit', null, 'sentinel_beacon', null, null, 'prism_splitter', null,
              null, null, null, null, 'echo_prism', 'entropy_heart', 'echo_prism',
              'sentinel_beacon', 'sentinel_beacon', null, 'prism_splitter', 'cryo_sink', 'entropy_heart', 'echo_prism',
              'sentinel_beacon', 'cryo_sink', 'thermal_reactor', 'cryo_sink', 'singularity_mirror', 'cryo_sink', 'prism_splitter',
              null, 'phase_inverter', null, 'prism_splitter', 'cryo_sink', 'thermal_reactor', 'cryo_sink',
              'aegis_lattice', 'cryo_sink', 'aegis_lattice', null, 'aegis_lattice', null, 'aegis_lattice',
              null, 'aegis_lattice', null, null, null, null, null,
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'u2_prestige',
    title: 'Void, Fracture & Reckoning',
    icon: '✺',
    minPhase: 12,
    sections: [
      {
        minPhase: 12,
        heading: 'Void Collapse (Zone 15+) & Shattered Trials',
        body: `Clearing Astral Zone ${U2_BALANCE.voidCollapseZone} unlocks <strong>Void Collapse</strong>, awarding <strong>Void Shards</strong> (<code>floor(${U2_BALANCE.voidCollapseZoneGrowth}^(Z − ${U2_BALANCE.voidCollapseBaseZone}) × (log10(RunAether) − 4)^1.8 × 0.12 × mult)</code>). Prioritize <strong>Automation: Auto-Armaments</strong> (12 Shards, permanent!) and <strong>Astral Matrix IV (4×4)</strong> (20 Shards).`,
        tableTypes: ['u2_void_upgrades', 'u2_void_milestones', 'u2_challenges'],
      },
      {
        minPhase: 13,
        heading: `Astral Fracture (Zone ${U2_BALANCE.astralFractureZone}+ & ${formatNumber(U2_BALANCE.astralFractureAether)} Aether)`,
        body: `Clearing Astral Zone ${U2_BALANCE.astralFractureZone} and <strong>${formatNumber(U2_BALANCE.astralFractureAether)} Astral Aether</strong> unlocks <strong>Astral Fracture</strong>, awarding <strong>Astral Prisms</strong> (<code>floor(${U2_BALANCE.astralFractureZoneGrowth}^(Z − ${U2_BALANCE.astralFractureBaseZone}) × (log10(RunAether) − 14)^1.9 × 0.08 × mult)</code>). Invest in <strong>Void Wall Breaker</strong>, <strong>Automation: Auto-Void Upgrades</strong>, and <strong>Astral Matrix V (5×5)</strong>.`,
        tableTypes: ['u2_prism_upgrades', 'u2_prism_milestones'],
      },
      {
        minPhase: 15,
        heading: `Singularity Reckoning (Zone ${U2_BALANCE.reckoningZone}+ & ${formatNumber(U2_BALANCE.reckoningAether)} Aether)`,
        body: `Clearing Astral Zone ${U2_BALANCE.reckoningZone} and <strong>${formatNumber(U2_BALANCE.reckoningAether)} Astral Aether</strong> unlocks <strong>Singularity Reckoning</strong>, awarding <strong>Entropy Pearls</strong> (<code>floor(${U2_BALANCE.reckoningZoneGrowth}^(Z − ${U2_BALANCE.reckoningBaseZone}) × (log10(RunAether) − 40)^2.0 × 0.06 × mult)</code>). Unlock <strong>Astral Wall Breaker</strong>, <strong>Automation: Auto-Prisms</strong>, <strong>Singularity Mastery</strong>, <strong>Astral Matrix VI (6×6)</strong>, and in Phases XVI–XVII: <strong>Parallel Astral Circuits II &amp; III</strong> (with <strong>Auto-Modulators</strong>), <strong>Astral Matrix VII (7×7)</strong>, and <strong>Automation: Auto-Pearls</strong>.`,
        tableTypes: ['u2_pearl_upgrades', 'u2_pearl_milestones'],
      },
      {
        minPhase: 18,
        heading: 'The True Omega (Zones 185–200)',
        body: 'Zones 185–200 form the grand climax of the Shattered Continuum. Unlock <strong>A8 Omega Loom</strong> (Z165), conquer <strong>Cosmic Trial: Astral Gauntlet</strong> (Z175), push your <strong>Astral Sentinel</strong> past Lv.12+, and combine <strong>Mk.V Void Sovereign</strong> + <strong>Astral Wall Breaker</strong> + <strong>Parallel Astral Circuits III</strong> + a Supercooled <strong>7×7 Thermal Dynamo</strong> circuit to shatter <strong>Astral Zone 200: The True Omega</strong>!',
      },
    ],
  },
];
