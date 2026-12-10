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
  { id: 10, roman: 'X', name: 'Omega Horizon', summary: 'T14 Omega Singularity, Omega Cores, Zone 200 Victory & Endless Omega.' },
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
        ],
      },
      {
        minPhase: 2,
        heading: 'Hitting Your First Wall',
        body: 'Around Rift Zones 10–12, enemy HP ramps up sharply. This wall is intentional: tune your Resonance Grid, switch Rift Sectors or Stances, and push to Zone 10 to unlock your first major reset layer.',
      },
      {
        minPhase: 3,
        heading: 'Hourly Check-Ins & Overnight Play',
        body: 'From Phase III onward, Aetherforge transitions into a multi-week, 3-month journey across 10 Phases. Before going to sleep or work, swap to a <strong>cool (Stable) Idle Grid Loadout</strong> and switch your Rift Sector to <strong>Relic Nebula</strong> to safely farm Shards and charge Overdrive while your Temporal Incubators mature.',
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
          'Switching Sectors mid-zone queues the new route until your next Zone clear or squad respawn (preventing mid-fight HP or free-skip exploits). Queuing <strong>Relic Nebula</strong> mid-zone keeps you on the current Zone at Cell 1 after the Boss dies instead of advancing past it.',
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
        body: 'Place unlocked Resonance Nodes onto your circuit board. Orthogonal neighbors interact — <strong>Harmonic Amplifiers</strong> boost all 4 orthogonal neighbors by +50%, and <strong>Echo Mirrors</strong> copy their strongest adjacent node. Every 5 Rift Zones, both a <strong>Zone Flux Anomaly</strong> (+40% on a rotating Row/Column/Diagonal) and a <strong>Spatial Boss Hazard</strong> affect your board: <em>Solar Flare</em> (+3 ambient Heat on Z5/20/35...), <em>Cryo Lock</em> (-3 Heat &amp; freezes the bottom row unless adjacent to a Coolant on Z10/25/40...), and <em>Phase Storm</em> (doubles Flux Surge to +90% on Z15/30/45...).',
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
            note: 'Hot Amplifier + Catalyst + Vanguard/Siphon circuit for active Boss pushes and fast Thermal Flux Tempering. Both Amplifiers boost 3 neighbors each.',
            cells: [
              'catalyst', 'amplifier', 'catalyst',
              'bastion_core', 'siphon', 'bastion_core',
              'prism', 'amplifier', 'siphon',
            ],
          },
          {
            id: 'p2_idle',
            name: 'Overnight Stable Idle',
            role: 'Idle Loadout · 3×3',
            dim: 3,
            note: 'Stays safely under Thermal Cap (+25% Stability bonus) while Cryo Chronometers accelerate Focus Channels and charge Overdrive during sleep/work.',
            cells: [
              'chronometer', 'amplifier', 'chronometer',
              'prism', 'catalyst', 'prism',
              'bastion_core', null, 'catalyst',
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
            note: 'Swap into this right before Collapse (runs +2 Overheat for maximum 4.06× Shards & 5.08× Relic Loot). Dual Amplifiers boost both Singularity Lenses while two Echo Mirrors duplicate them.',
            cells: [
              'mirror', 'singularity_lens', 'amplifier',
              'chronometer', 'amplifier', 'singularity_lens',
              'prism', 'chronometer', 'mirror',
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
            note: 'Coolant-free high-heat 4×4 matrix pairing Amplifiers with Quantum Cores, Rift Siphons, and dual Echo Mirrors (both copying Quantum Core) at +11 Overheat to smash Zone 28–50 walls.',
            cells: [
              'mirror', 'quantum_core', 'amplifier', 'siphon',
              'siphon', 'amplifier', 'quantum_core', 'mirror',
              'bastion_core', 'catalyst', 'singularity_lens', 'bastion_core',
              'catalyst', 'singularity_lens', 'prism', 'prism',
            ],
          },
          {
            id: 'p4_idle',
            name: '4×4 Parallel Timeline II Idle Engine',
            role: 'Idle Loadout · 4×4',
            dim: 4,
            note: 'Save this cool, Stable (+25%) circuit into your Idle loadout slot so Parallel Timeline II streams Focus speed (5.56×), Overdrive charge (+1.03s/s), and Forge output 24/7. Both Echo Mirrors copy Amplifier-boosted Cryo Chronometers (swap in Temporal Cryo-Nexuses at Z36+ for Incubator speed).',
            cells: [
              'mirror', 'chronometer', 'amplifier', 'prism',
              'prism', 'amplifier', 'chronometer', 'mirror',
              'catalyst', 'siphon', 'catalyst', null,
              'bastion_core', 'siphon', null, null,
            ],
          },
          {
            id: 'p4_harvest',
            name: '4×4 Prestige & Relic Harvest Matrix',
            role: 'Harvest Loadout · 4×4',
            dim: 4,
            note: 'Stable (+25%) 4×4 Harvest circuit (Z14+ nodes) pairing dual Amplifiers with Singularity Lenses and Echo Mirrors (4.31× Shards & 5.41× Relic Loot) for Collapse/Convergence payouts and Relic Nebula farming.',
            cells: [
              'chronometer', 'singularity_lens', 'mirror', 'chronometer',
              'prism', 'amplifier', 'amplifier', 'prism',
              'catalyst', 'mirror', 'singularity_lens', 'bastion_core',
              'catalyst', null, null, null,
            ],
          },
        ],
      },
      {
        minPhase: 5,
        heading: 'Phase V: Integrating Void Conduits (4×4 Push)',
        body: 'At <strong>Zone 50</strong> you unlock <strong>Void Conduits</strong> (+250% Forge &amp; +150% Combat, +3 Heat). Place them orthogonally adjacent to <strong>Harmonic Amplifiers</strong> and skip Coolants on your Push board: once Overheat reaches +6, Construct HP is already at its 45% floor, so every additional +1 Heat is pure <strong>+20% Forge &amp; Combat</strong> plus faster Thermal Flux Tempering! (Keep your Temporal Cryo-Nexuses in your saved <strong>Idle Loadout</strong> for Parallel Timeline II instead.)',
        tips: [
          '<strong>Watch Echo Mirror Priority</strong>: Void Conduits rank above Quantum Cores and Rift Siphons in Echo Mirror priority. On deep pushes (Zone 50+), Quantum Cores (+22% × Zone Combat) and Rift Siphons (+16% × Zone Forge) outscale Void Conduit’s flat bonus — keep Echo Mirrors adjacent to Quantum Cores or Siphons rather than touching a Void Conduit!',
          'In the Coolant-free blueprint below, both Quantum Cores sit between dual Amplifiers (+100% boost), both Void Conduits get +50% Amplifier boosts, and the two Echo Mirrors copy Quantum Core (top-left) and Rift Siphon (mid-right) while riding +17 Overheat.',
        ],
        circuits: [
          {
            id: 'p5_push',
            name: '4×4 Void Conduit Push Matrix',
            role: 'Push Loadout · 4×4 (Z50+)',
            dim: 4,
            note: 'Coolant-free Z50–Z68 wall breaker (2 copies max per node). Dual Amplifiers supercharge both Quantum Cores (+100%) and both Void Conduits (+50%), Echo Mirrors copy Quantum Core & Rift Siphon, and +17 Overheat maximizes Forge, Combat & Tempering.',
            cells: [
              'mirror', 'quantum_core', 'amplifier', 'void_conduit',
              'siphon', 'amplifier', 'quantum_core', 'singularity_lens',
              'bastion_core', 'void_conduit', 'siphon', 'mirror',
              'catalyst', 'singularity_lens', 'bastion_core', 'catalyst',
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
            note: 'Coolant-free 5×5 Push matrix (3 copies max via Hollow Circuit). Three Omega Relays + three Amplifiers supercharge Quantum Cores, Void Conduits & Siphons while Echo Mirrors copy zone-scaling Quantum Cores & Siphon (not Void Conduits) to crush the Zone 70–100 Spire.',
            cells: [
              'mirror', 'quantum_core', 'omega_relay', 'void_conduit', 'catalyst',
              'siphon', 'omega_relay', 'quantum_core', 'amplifier', 'void_conduit',
              'quantum_core', 'amplifier', 'omega_relay', 'siphon', 'siphon',
              'mirror', 'catalyst', 'void_conduit', 'amplifier', 'mirror',
              'bastion_core', 'singularity_lens', 'singularity_lens', 'singularity_lens', 'bastion_core',
            ],
          },
          {
            id: 'p6_harvest',
            name: '5×5 Chronon & Essence Harvest Matrix',
            role: 'Harvest Loadout · 5×5',
            dim: 5,
            note: 'Stable 5×5 Harvest circuit pairing 3 Omega Relays (+40% Chronons & +85% neighbor boost) with Singularity Lenses, 3 Echo Mirrors, and coolants — swap in before Collapse, Convergence, or Eternity!',
            cells: [
              'mirror', 'singularity_lens', 'omega_relay', 'singularity_lens', 'mirror',
              'chronometer', 'omega_relay', 'singularity_lens', 'omega_relay', 'chronometer',
              'prism', 'amplifier', 'mirror', 'amplifier', 'prism',
              'temporal_nexus', 'chronometer', 'prism', 'temporal_nexus', 'temporal_nexus',
              'catalyst', null, 'amplifier', null, 'catalyst',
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
            note: 'Coolant-free 6×6 Push juggernaut (uses up to 4 copies via 4 Transcendences or Cosmic Trial: Entropy; Z112+ nodes). Quad Omega Relays supercharge Astral Prisms & Void Conduits while all 4 Echo Mirrors copy Astral Prisms at +45 Overheat across Zones 112–170.',
            cells: [
              'mirror', 'astral_prism', 'omega_relay', 'astral_prism', 'mirror', 'quantum_core',
              'astral_prism', 'omega_relay', 'void_conduit', 'omega_relay', 'astral_prism', 'mirror',
              'mirror', 'void_conduit', 'quantum_core', 'quantum_core', 'omega_relay', 'quantum_core',
              'void_conduit', 'amplifier', 'siphon', 'siphon', 'amplifier', 'void_conduit',
              'siphon', 'singularity_lens', 'amplifier', 'amplifier', 'singularity_lens', 'siphon',
              'bastion_core', 'bastion_core', 'singularity_lens', 'singularity_lens', 'bastion_core', 'bastion_core',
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
            note: 'Stable (+25%, 20/27 Heat) 6×6 Harvest engine (up to 4 copies, Z148+ nodes — no Phase X Omega Cores needed). Save into your Harvest slot for Parallel Timeline III to stream all 4 prestige currencies (8.45× Shards, 4.33× Chronons, 11.47× Essence, 9.06× Cores) plus 10.93× Relic Loot & 9.85× Incubator speed 24/7!',
            cells: [
              'mirror', 'timeline_anchor', 'omega_relay', 'timeline_anchor', 'mirror', 'cosmic_cryo',
              'omega_relay', 'omega_relay', 'singularity_lens', 'singularity_lens', 'omega_relay', 'temporal_nexus',
              'timeline_anchor', 'amplifier', 'mirror', 'amplifier', 'timeline_anchor', 'cosmic_cryo',
              'mirror', 'singularity_lens', 'amplifier', 'singularity_lens', 'amplifier', 'temporal_nexus',
              'cosmic_cryo', 'temporal_nexus', 'chronometer', 'chronometer', 'temporal_nexus', 'cosmic_cryo',
              'prism', 'chronometer', 'prism', 'prism', 'chronometer', 'prism',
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
        body: 'Unlocked at Zone 15, Temporal Incubators grow continuously over real and offline time (1h, 3h, 6h, and 12h cycles) and harvest into <strong>permanent multipliers</strong> that persist across all Collapses, Convergences, Eternities, and Transcendences.',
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
        body: `Reaching Zone ${BALANCE.convergenceUnlockZone} and ${formatNumber(BALANCE.convergenceUnlockAether)} Aether unlocks <strong>Temporal Convergence</strong>, awarding <strong>Chronons</strong>. Your top early Chronon priorities are <strong>Chrono Mastery</strong>, <strong>Grid Matrix IV (4×4)</strong>, and <strong>Rift Piercer</strong> (which skips cells on 5× overkill to make early zones fly by).<br /><br /><strong>Chronons Formula:</strong> <code>floor(zonePart × aetherPart × chrononMult)</code>, where <code>zonePart = 1.15^(maxZoneRun − ${BALANCE.convergenceBaseZone})</code> and <code>aetherPart = max(1, log10(totalAetherRun) − 13) × 0.30</code>.`,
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
        body: `Reaching Zone ${BALANCE.eternityUnlockZone} and ${formatNumber(BALANCE.eternityUnlockAether)} Aether unlocks <strong>Eternity Horizon</strong>. Each Eternity grants <strong>Eternity Essence</strong> and progresses permanent <strong>Eternity Milestones</strong>.<br /><br /><strong>Eternity Essence Formula:</strong> <code>floor(zonePart × aetherPart × essenceMult)</code>, where <code>zonePart = 1.18^(maxZoneRun − ${BALANCE.eternityBaseZone})</code> and <code>aetherPart = max(1, log10(totalAetherRun) − 38) × 0.25</code>.`,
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
        body: 'Zones 166–200 form the grand finale of Aetherforge. Unlock <strong>Omega Singularity (T14)</strong> and <strong>Omega Singularity Core</strong> nodes at Zone 172, stack <strong>Horizon Breaker</strong> and <strong>Omega Resonance</strong>, and run all three Grid Loadouts simultaneously via Parallel Timeline III to shatter <strong>Zone 200 Omega Victory</strong> and enter <strong>Endless Omega</strong> mode!',
      },
    ],
  },
];
