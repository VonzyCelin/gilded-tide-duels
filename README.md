# gilded-tide-duels

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/VonzyCelin/gilded-tide-duels/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/VonzyCelin/gilded-tide-duels/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Gilded Tide — Duels of the Sunken Court.** A complete card-duelling game in the browser: 48 original cards across four suits (Ember 🔥 aggression & burn, Tide 🌊 draw & freeze, Thorn 🌿 guard & venom, Star ✦ shield & lifedrain, plus Court intrigue), an 8-duelist campaign ladder ending in an enraging boss, Quick Duel at three difficulties, a 15-pick Draft mode, a Daily Duel seed, a full Codex, and a Hall of Duels that records your victories **and** your defeats. Mulligans, targeting, Guard/Swift/Venom/Lifedrain/Shield/Splash/Freeze keywords, fatigue, relics, a gold shop, combat animations with floating damage numbers, and fully synthesized WebAudio — no images, no libraries, no network. Every card, portrait and the drowned throne-room table itself is painted procedurally on canvas.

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
- **Keys:** **Space/Enter** end turn · **Tab** cycle targets/attackers · **H** help · **M** mute. Mouse and keyboard both fully supported, and every control is labelled on screen.
- **Modes:** Campaign (ladder, stars, gold, card/relic rewards, shop, boss phase), Quick Duel (any rival, 3 difficulties), Draft (pick 1 of 3, fifteen times, then duel), Daily Duel (same seed for everyone today), Codex (all 48 cards, filter by suit), Hall of Duels (win + loss record and lifetime stats). Progress saves in `localStorage`.
- **Win & loss screens:** every duel ends on a full VICTORY 🏆 or DEFEAT 💀 overlay with the rival's parting line, duel stats and rewards; the Hall of Duels keeps the latest victory and defeat panels side by side (see `screenshots/4-results.jpg`).
- **Deterministic:** `?seed=N` replays a shuffle; `?shot=cover|title|draft|results` stages the exact states in `screenshots/` as real renders.

## Source outline

- `game/js/cards.js` — the 48-card pool, four suits, keyword glossary, 8 campaign opponents with themed decks and taunts, 8 relics, starter/quick decks
- `game/js/state.js` — seeded RNG, versioned localStorage save, duel construction, opening hands, draw/fatigue, relic auras
- `game/js/engine.js` — turn/energy structure, playing cards, the `fx` effect-script interpreter, combat with simultaneous damage, keywords, boss enrage, victory checks
- `game/js/ai.js` — opposing duelist: lethal check, curve play, removal/trade evaluation, Guard respect, difficulty-scaled mistakes
- `game/js/audio.js` — synthesized WebAudio effects, fanfares and underwater ambience, mute
- `game/js/render.js` — procedural painting: sunken-court table, card frames/art per suit, hero portraits, buttons, energy pips, banners, particles/floating text
- `game/js/duel.js` — the duel screen: both heroes/hands/boards, combat log, targeting glows, mulligan, victory/defeat overlay
- `game/js/screens.js` — title, campaign ladder, quick-duel setup, draft with mana curve, codex, how-to-play, reward choice, shop, Hall of Duels
- `game/js/main.js` — screen flow, mouse/keyboard input, AI turn timer, rewards/draft logic, `?shot=` staging
- `main.ts` — copies `game/` and `screenshots/` to the output and writes `dossier.json` via the vendored make.fun library
- `serve.ts` — tiny static server for local play

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
