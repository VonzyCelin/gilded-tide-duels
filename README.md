# gilded-tide-duels

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/VonzyCelin/gilded-tide-duels/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/VonzyCelin/gilded-tide-duels/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Gilded Tide — Duels of the Sunken Court.** A complete card-duelling game in the browser: **112 original cards, 12 rivals, 12 districts, 24 relics.** Four suits plus Court intrigue (Ember 🔥 aggression & burn, Tide 🌊 draw & freeze, Thorn 🌿 guard & venom, Star ✦ shield & lifedrain, Court 👑), an 8-duelist campaign ladder ending in an enraging boss, the new **Ascension Trials** across 12 rule-bending districts, Quick Duel at three difficulties, a 15-pick Draft mode, a Daily Duel seed, a full Codex, and a Hall of Duels that records your victories **and** your defeats. Mulligans, targeting, Guard/Swift/Venom/Lifedrain/Shield/Splash/Freeze plus new **Pierce/Thorns/Regen/Ward/Echo** keywords, fatigue, relics, a gold shop, combat animations with floating damage numbers, and fully synthesized WebAudio — no images, no libraries, no network. Every one of the 112 cards has its own hand-drawn procedural artwork (phoenix, leviathan, magma hydra, mirror eel, harbour crab, queen of hedges, grand arbiter…), and every portrait and the drowned throne-room table itself is painted procedurally on canvas.

**🏛️ The Twelve Districts (new in v3):** Ascension Trials open the whole court — the Foundry (Ember Rain burns the active hero), Mirror Pools (both heroes shielded), Thornwild (your Guards grow), Dawn Steps (healing light), Gilded Arcade (extra draws), Sunken Market, Coral Cathedral, Rose Gardens, Kiln Yards, Star Observatory, Drowned Library and the Throne Approach — each guarded by one of 12 rivals, including four new Trial bosses (Forge-Mother Ilsa, Warden of Mirrors, Mother Hedgewick, Arbiter of Dawn) duelling with expansion decks. 56 new cards double the pool to 112 with five new keywords — **Pierce** (excess damage spills onto the hero), **Thorns**, **Regen**, **Ward** (untargetable by spells), **Echo** (returns to hand on first death) — plus Rally/Siphon/Mend effects and 16 new relics (24 total, every passive wired into the engine).

**♪ Resonance (v2):** play 2+ cards of the same suit in one turn to trigger a suit bonus — Ember burns the enemy hero, Tide draws, Thorn heals/grows your team, Star shields — with a stronger third-card tier, creatures arriving +1/+1, Court cards echoing any chain as wild, and a +1 Attack aura for 3+ creatures of one suit on board. A live Resonance meter, suit-bonus guide, glowing trigger cards and ♪ board rings make every chain readable at a glance, and the AI plays for Resonance too. Eight new cards (incl. legendaries Solar Drake of Ashes and Tidal Matriarch) anchor the new suit-deep decks.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or just open `game/index.html` in a desktop browser. `node main.ts` writes the make.fun hand-in (`game/`, `screenshots/`, `dossier.json`) to `/output` (or `$MAKEFUN_OUTPUT_DIR`).

## How to play

- **Goal:** reduce the enemy hero's ♥ Life to 0. You gain an ⚡ Energy crystal each turn (up to 10) and refill fully; cards cost the number in their blue gem.
- **Play:** click a glowing hand card (or press **1–8**). Creatures join your board (max 5), spells strike at once, relics empower you all duel. Targeted cards glow their legal targets — click one, **Esc** cancels.
- **Attack:** click a **READY** creature, then a glowing enemy or the enemy hero. Creatures strike back; 🛡️ **Guard** creatures must be attacked first. New creatures wait a turn unless **Swift**; ❄ **Frozen** creatures skip an attack.
- **♪ Resonance:** chaining same-suit cards in one turn triggers suit bonuses (see above); cards that would trigger glow with a ♪ badge, and the meter on the left tracks both chains. Draft and build one suit deep!
- **Keys:** **Space/Enter** end turn · **Tab** cycle targets/attackers · **H** help · **M** mute. Mouse and keyboard both fully supported, and every control is labelled on screen.
- **Modes:** Campaign (8-duelist ladder, stars, gold, card/relic rewards, 24-relic shop, boss phase), Ascension Trials (12 districts with arena rules vs 12 rivals, 30-card Trials deck + earned relics), Quick Duel (any rival, 3 difficulties), Draft (pick 1 of 3, fifteen times, then duel), Daily Duel (same seed for everyone today), Codex (all 112 cards, filter by suit), Hall of Duels (win + loss record and lifetime stats). Progress saves in `localStorage`.
- **Win & loss screens:** every duel ends on a full VICTORY 🏆 or DEFEAT 💀 overlay with the rival's parting line, duel stats and rewards; the Hall of Duels keeps the latest victory and defeat panels side by side (see `screenshots/4-results.jpg`).
- **Deterministic:** `?seed=N` replays a shuffle; `?shot=cover|title|draft|results` stages the exact states in `screenshots/` as real renders.

## Source outline

- `game/js/cards.js` — the original 56-card pool (incl. 8 v2 Resonance Court cards), four suits, keyword glossary, 8 campaign opponents with themed decks and taunts, 8 relics, starter/quick decks
- `game/js/expansion.js` — v3 layer: +56 cards (112 total), 4 Trial rivals (12 total), 12 districts with arena rules, +16 relics (24 total), new keyword glossary, Trials deck, computed headline counts
- `game/js/art2.js` — distinct procedural artwork for the 56 expansion cards (archetype painters seeded per card: hydra, eel, crab, choir, arbiter…)
- `game/js/state.js` — seeded RNG, versioned localStorage save, duel construction, opening hands, draw/fatigue, relic auras, Resonance board-aura helpers
- `game/js/engine.js` — turn/energy structure, playing cards, the `fx` effect-script interpreter, ♪ Resonance chains, combat with simultaneous damage, keywords, boss enrage, victory checks
- `game/js/ai.js` — opposing duelist: lethal check, curve play, Resonance-aware play scoring, removal/trade evaluation, Guard respect, difficulty-scaled mistakes
- `game/js/audio.js` — synthesized WebAudio effects, fanfares and underwater ambience, mute
- `game/js/render.js` — procedural painting: sunken-court table, card frames/rarity borders, hero portraits, buttons, energy pips, banners, particles/floating text
- `game/js/duel.js` — the duel screen: both heroes/hands/boards, Resonance meter + suit guide, combat log, targeting glows, mulligan, victory/defeat overlay
- `game/js/screens.js` — title, campaign ladder, quick-duel setup, draft with mana curve + suit counts, codex, how-to-play, reward choice, shop, Hall of Duels
- `game/js/main.js` — screen flow, mouse/keyboard input, AI turn timer, rewards/draft logic, `?shot=` staging
- `game/js/art.js` — distinct hand-drawn vector artwork for every one of the 56 cards (creature motifs, spell scenes, relic icons, rarity auras)
- `tests/resonance-sim.js` — headless node checks: Resonance chains/aura, simulated duels (`node tests/resonance-sim.js`)
- `tests/districts-sim.js` — v3 checks: 112/12/12/24 counts, Pierce/Thorns/Regen/Ward/Echo, rally/siphon/mendall, district rules, relic passives, 24 simulated Trials duels (`node tests/districts-sim.js`)
- `main.ts` — copies `game/` and `screenshots/` to the output and writes `dossier.json` via the vendored make.fun library
- `serve.ts` — tiny static server for local play

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
