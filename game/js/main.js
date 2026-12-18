// main.js — game state, screen flow, input (mouse + keyboard), the AI turn
// timer, rewards/shop/draft logic, and deterministic ?shot= staging used
// for the entry screenshots (real renders of real game states).
'use strict';
var GT = window.GT;

const params = new URLSearchParams(location.search);
const G = {
  canvas: null, ctx: null, screen: 'title', save: GT.loadSave(),
  duel: null, buttons: [], mouse: { x: -99, y: -99 },
  mulligan: new Set(), helpOpen: false, recorded: false,
  quickFoe: 2, quickDiff: 1, codexFilter: 'all', codexPage: 0,
  draft: null, reward: null, pendingReward: null, lastSetup: null,
  aiTimer: 0, shotMode: params.get('shot') || null,
  dailySeedLabel: new Date().toISOString().slice(0, 10),
};
window.GT_GAME = G;
GT.audio.setMuted(G.save.muted);

function persist() { GT.storeSave(G.save); }
function go(screen) { G.screen = screen; GT.audio.play('click'); }

// ---- duel setup ---------------------------------------------------------------
function startDuel(setup) {
  G.lastSetup = setup;
  G.duel = GT.newDuel(setup);
  G.mulligan = new Set();
  G.recorded = false;
  G.pendingReward = null;
  G.screen = 'duel';
  GT.audio.startAmbience();
  GT.audio.play('turn');
}
function campaignSetup(index) {
  const foe = GT.OPPONENTS[index];
  return {
    seed: (Date.now() % 1000000000) + index * 7919, foe, mode: 'campaign',
    playerDeck: G.save.campaign.deck.slice(), playerRelics: G.save.campaign.relics.slice(),
    playerHp: 30 + (G.save.campaign.hpBonus || 0), difficulty: foe.skill, campaignIndex: index,
  };
}
// Ascension Trials: duel a district's rival under that district's rule,
// with the 30-card Trials deck and the campaign's earned relics.
function startTrial(index) {
  const district = GT.DISTRICTS[index];
  const foe = GT.RIVALS[district.rival];
  startDuel({
    seed: (Date.now() % 1000000000) + index * 104729, foe, mode: 'trials',
    playerDeck: GT.TRIALS_DECK.slice(), playerRelics: G.save.campaign.relics.slice(),
    playerHp: 32, difficulty: foe.skill, districtIndex: index,
  });
  GT.applyDistrict(G.duel, district);
}
function quickSetup() {
  const foe = GT.OPPONENTS[G.quickFoe];
  return {
    seed: Date.now() % 1000000000, foe, mode: 'quick',
    playerDeck: GT.QUICK_DECK.slice(), playerRelics: [], playerHp: 30,
    difficulty: [0, 2, 4][G.quickDiff],
  };
}

// Record a finished duel exactly once: stats, Hall history, campaign unlock.
function recordResult() {
  const duel = G.duel, won = duel.winner === 'player';
  const save = G.save;
  save.stats.duels++;
  if (won) { save.stats.wins++; save.stats.streak++; save.stats.bestStreak = Math.max(save.stats.bestStreak, save.stats.streak); }
  else { save.stats.losses++; save.stats.streak = 0; }
  save.stats.damageDealt += duel.stats.damageDealt;
  save.stats.cardsPlayed += duel.stats.cardsPlayed;
  save.history.unshift({
    won, foe: duel.foe.name, turns: duel.turn, damage: duel.stats.damageDealt,
    hpLeft: Math.max(0, duel.player.hp), when: new Date().toLocaleDateString(),
  });
  save.history = save.history.slice(0, 12);

  let gold = 0, star = 0;
  if (won && duel.mode === 'campaign') {
    const idx = G.lastSetup.campaignIndex;
    gold = 40 + idx * 12;
    star = duel.player.hp >= 20 ? 3 : duel.player.hp >= 10 ? 2 : 1;
    save.campaign.stars[duel.foe.id] = Math.max(save.campaign.stars[duel.foe.id] || 0, star);
    if (idx >= save.campaign.unlocked && idx < 7) save.campaign.unlocked = idx + 1;
  } else if (won && duel.mode === 'trials') {
    gold = 60;
    save.trialsWon = save.trialsWon || [];
    if (duel.district && !save.trialsWon.includes(duel.district.id)) save.trialsWon.push(duel.district.id);
  } else if (won) gold = 25;
  if (save.campaign.relics.includes('relic-abacus')) gold = Math.round(gold * 1.5);
  save.campaign.gold += gold;
  G.pendingReward = { gold, star };
  persist();
}

function buildReward() {
  const rng = GT.makeRng((Date.now() % 1000000000) ^ 0x9e3779b9);
  const pool = GT.CARDS.filter(c => c.rarity !== 'common');
  const choices = [];
  const used = new Set();
  while (choices.length < 2) {
    const card = GT.pick(pool, rng);
    if (!used.has(card.id)) { used.add(card.id); choices.push({ kind: 'card', id: card.id }); }
  }
  const unowned = GT.RELICS.filter(r => !G.save.campaign.relics.includes(r.id));
  if (unowned.length && rng() < 0.75) {
    const relic = GT.pick(unowned, rng);
    choices.push({ kind: 'relic', id: relic.id, name: relic.name, icon: relic.icon, text: relic.text });
  } else {
    choices.push({ kind: 'gold', name: 'Vault of Spoils', icon: '🪙', text: 'Take 60 gold to spend in the Court Shop.' });
  }
  GT.shuffle(choices, rng);
  G.reward = {
    choices,
    headline: 'You defeated ' + G.duel.foe.name + '! Choose one reward — cards join your campaign deck.',
  };
  G.screen = 'reward';
}

// ---- draft ----------------------------------------------------------------------
function startDraft() {
  G.draft = { picked: [], choices: draftChoices(0), seed: Date.now() % 1000000000 };
  G.screen = 'draft';
}
function draftChoices(pickIndex) {
  const rng = GT.makeRng((G.draft ? G.draft.seed : 12345) + pickIndex * 104729);
  // Rarity-weighted: mostly common/rare, sometimes epic, rarely legendary.
  const weighted = [];
  for (const c of GT.CARDS) {
    const w = c.rarity === 'common' ? 5 : c.rarity === 'rare' ? 3 : c.rarity === 'epic' ? 2 : 1;
    for (let i = 0; i < w; i++) weighted.push(c.id);
  }
  const choices = [];
  while (choices.length < 3) {
    const id = GT.pick(weighted, rng);
    if (!choices.includes(id)) choices.push(id);
  }
  return choices;
}
function draftPick(i) {
  const draft = G.draft;
  draft.picked.push(draft.choices[i]);
  GT.audio.play('draft');
  if (draft.picked.length >= 15) {
    const foe = GT.OPPONENTS[Math.min(G.save.campaign.unlocked, 7)];
    startDuel({
      seed: draft.seed + 555, foe, mode: 'draft',
      playerDeck: draft.picked.concat(['treasure-vault', 'court-spy', 'thorn-sprout', 'reef-scout', 'star-acolyte']),
      playerRelics: G.save.campaign.relics.slice(), playerHp: 30, difficulty: foe.skill,
    });
    GT.log(G.duel, '🎲', 'Your drafted deck (15 picks + 5 court basics) faces ' + foe.name + '!');
    G.draft = null;
  } else {
    draft.choices = draftChoices(draft.picked.length);
  }
}

// ---- actions ----------------------------------------------------------------------
const ACTIONS = {
  'goto-title': () => { G.duel = null; go('title'); },
  'goto-campaign': () => go('campaign'),
  'goto-quick': () => go('quick'),
  'goto-codex': () => go('codex'),
  'goto-hall': () => go('hall'),
  'goto-shop': () => go('shop'),
  'goto-trials': () => go('trials'),
  'trial-duel': (i) => startTrial(i),
  'goto-draft': () => { startDraft(); GT.audio.play('draft'); },
  'goto-daily': () => {
    const seed = GT.hashSeed('gilded-tide-' + G.dailySeedLabel);
    const foe = GT.OPPONENTS[seed % GT.OPPONENTS.length];
    startDuel({ seed, foe, mode: 'daily', playerDeck: GT.QUICK_DECK.slice(), playerRelics: [], playerHp: 30, difficulty: 2 });
    GT.log(G.duel, '🌅', 'Daily Duel ' + G.dailySeedLabel + ' — same shuffle for every duelist today.');
  },
  'campaign-duel': (i) => startDuel(campaignSetup(i)),
  'quick-foe': (i) => { G.quickFoe = i; GT.audio.play('select'); },
  'quick-diff': (i) => { G.quickDiff = i; GT.audio.play('select'); },
  'start-quick': () => startDuel(quickSetup()),
  'draft-pick': (i) => draftPick(i),
  'codex-filter': (id) => { G.codexFilter = id; G.codexPage = 0; GT.audio.play('select'); },
  'codex-prev': () => { G.codexPage = Math.max(0, G.codexPage - 1); GT.audio.play('click'); },
  'codex-next': () => { G.codexPage++; GT.audio.play('click'); },
  'open-help': () => { G.helpOpen = true; GT.audio.play('click'); },
  'close-help': () => { G.helpOpen = false; GT.audio.play('click'); },
  'toggle-mute': () => {
    G.save.muted = !G.save.muted;
    GT.audio.setMuted(G.save.muted);
    persist();
    if (!G.save.muted) GT.audio.play('click');
  },
  'shop-buy': (id) => {
    const relic = GT.RELICS.find(r => r.id === id);
    if (G.save.campaign.gold >= relic.price && !G.save.campaign.relics.includes(id)) {
      G.save.campaign.gold -= relic.price;
      G.save.campaign.relics.push(id);
      persist(); GT.audio.play('coin');
    } else GT.audio.play('error');
  },
  'shop-heal': () => {
    if (G.save.campaign.gold >= 40) {
      G.save.campaign.gold -= 40;
      G.save.campaign.hpBonus = Math.min(12, (G.save.campaign.hpBonus || 0) + 6);
      persist(); GT.audio.play('coin');
    } else GT.audio.play('error');
  },
  'reward-pick': (i) => {
    const choice = G.reward.choices[i];
    if (choice.kind === 'card') G.save.campaign.deck.push(choice.id);
    else if (choice.kind === 'relic') G.save.campaign.relics.push(choice.id);
    else G.save.campaign.gold += 60;
    persist(); GT.audio.play('coin');
    G.reward = null;
    go('campaign');
  },
  'duel-menu': () => { G.duel = null; go('title'); },
  'begin-duel': () => beginFromMulligan(),
  'end-turn': () => {
    const duel = G.duel;
    if (duel && duel.active === 'player' && duel.phase === 'play' && !duel.over) {
      GT.endTurn(duel);
      GT.audio.play('turn');
      G.aiTimer = 0;
    }
  },
  'duel-continue': () => {
    if (G.duel.winner === 'player') buildReward();
    else startDuel(G.lastSetup);   // retry the same duel
  },
  'hand-card': (uid) => handCardClicked(uid),
  'board-card': (uid) => boardCardClicked(uid, true),
  'enemy-card': (uid) => boardCardClicked(uid, false),
  'attack-hero': () => {
    const duel = G.duel;
    if (!duel || !duel.selected || duel.selected.kind !== 'board') return;
    const attacker = duel.player.board.find(c => c.uid === duel.selected.uid);
    if (attacker && GT.canAttack(duel, duel.player, attacker) && GT.canHitHero(duel, duel.player)) {
      duel.selected = null;
      GT.attack(duel, duel.player, attacker, null);
    }
  },
};

function beginFromMulligan() {
  const duel = G.duel;
  if (!duel || duel.phase !== 'mulligan') return;
  const P = duel.player;
  const replaced = P.hand.filter(c => G.mulligan.has(c.uid));
  P.hand = P.hand.filter(c => !G.mulligan.has(c.uid));
  for (const c of replaced) P.deck.push(c.id);
  GT.shuffle(P.deck, duel.rng);
  for (let i = 0; i < replaced.length; i++) GT.drawCard(duel, P, true);
  if (replaced.length) GT.log(duel, '🃏', 'You mulligan ' + replaced.length + ' card' + (replaced.length > 1 ? 's' : '') + '.');
  G.mulligan = new Set();
  GT.beginDuel(duel);
  GT.audio.play('turn');
}

function handCardClicked(uid) {
  const duel = G.duel;
  if (!duel) return;
  if (duel.phase === 'mulligan') {
    G.mulligan.has(uid) ? G.mulligan.delete(uid) : G.mulligan.add(uid);
    GT.audio.play('select');
    return;
  }
  if (duel.active !== 'player' || duel.over) return;
  const card = duel.player.hand.find(c => c.uid === uid);
  if (!card) return;
  const err = GT.canPlay(duel, duel.player, card);
  if (err) {
    GT.floater(duel, 665, 500, '⚠ ' + err, '#ffb02e', true);
    GT.audio.play('error');
    return;
  }
  const need = GT.targetNeed(card);
  const targets = need ? GT.legalTargets(duel, duel.player, need) : [];
  if (need && targets.length && !(card.def.type === 'creature' && need === 'enemy-creature' && false)) {
    duel.targeting = { cardUid: uid, name: card.def.name, targets };
    duel.selected = { kind: 'hand', uid };
    GT.audio.play('select');
    return;
  }
  duel.selected = null; duel.targeting = null;
  GT.playCard(duel, duel.player, card, null);
}

function boardCardClicked(uid, friendly) {
  const duel = G.duel;
  if (!duel || duel.phase !== 'play' || duel.active !== 'player' || duel.over) return;
  const P = duel.player, E = duel.enemy;
  const creature = (friendly ? P.board : E.board).find(c => c.uid === uid);
  if (!creature) return;

  // Resolving a targeted card?
  if (duel.targeting) {
    if (duel.targeting.targets.includes(creature)) {
      const card = P.hand.find(c => c.uid === duel.targeting.cardUid);
      duel.targeting = null; duel.selected = null;
      if (card) GT.playCard(duel, P, card, creature);
    } else {
      GT.floater(duel, 665, 500, '⚠ Not a legal target', '#ffb02e', true);
      GT.audio.play('error');
    }
    return;
  }
  if (friendly) {
    if (GT.canAttack(duel, P, creature)) {
      duel.selected = { kind: 'board', uid };
      GT.audio.play('select');
    } else {
      const why = creature.frozen ? '❄ Frozen — skips this attack' : creature.sick ? '💤 Summoning sickness — ready next turn' : creature.attacked ? 'Already attacked this turn' : 'Cannot attack';
      const pos = GT.creaturePos(duel, P, creature);
      GT.floater(duel, pos.x, pos.y - 84, why, '#ffb02e');
      GT.audio.play('error');
    }
    return;
  }
  // Enemy creature: attack it with the selected attacker.
  if (duel.selected && duel.selected.kind === 'board') {
    const attacker = P.board.find(c => c.uid === duel.selected.uid);
    if (!attacker) { duel.selected = null; return; }
    if (!GT.attackTargets(duel, P).includes(creature)) {
      const pos = GT.creaturePos(duel, E, creature);
      GT.floater(duel, pos.x, pos.y - 84, '🛡️ Guard must be attacked first!', '#ffb02e', true);
      GT.audio.play('error');
      return;
    }
    duel.selected = null;
    GT.attack(duel, P, attacker, creature);
  } else {
    // Inspect: float the card's rules.
    const pos = GT.creaturePos(duel, E, creature);
    GT.floater(duel, pos.x, pos.y - 84, creature.def.name + ' — ' + creature.def.text, '#eaf6ff');
    GT.audio.play('click');
  }
}

// ---- input ----------------------------------------------------------------------
function canvasPos(event) {
  const rect = G.canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * GT.W / rect.width,
    y: (event.clientY - rect.top) * GT.H / rect.height,
  };
}
function onClick(event) {
  GT.audio.unlock();
  const pos = canvasPos(event);
  G.mouse = pos;
  // Topmost (last registered) button wins.
  for (let i = G.buttons.length - 1; i >= 0; i--) {
    const b = G.buttons[i];
    if (pos.x >= b.x && pos.x <= b.x + b.w && pos.y >= b.y && pos.y <= b.y + b.h) {
      if (G.helpOpen && b.action !== 'close-help') return;
      const fn = ACTIONS[b.action];
      if (fn) fn(b.data);
      return;
    }
  }
  // Clicking empty table cancels selection/targeting.
  if (G.duel && G.screen === 'duel') { G.duel.selected = null; G.duel.targeting = null; }
}
function onKey(event) {
  const key = event.key;
  GT.audio.unlock();
  if (key === 'm' || key === 'M') { ACTIONS['toggle-mute'](); return; }
  if (key === 'h' || key === 'H') { G.helpOpen = !G.helpOpen; return; }
  if (G.helpOpen) { if (key === 'Escape' || key === 'Enter') G.helpOpen = false; return; }
  if (G.screen !== 'duel' || !G.duel) {
    if (key === 'Escape' && G.screen !== 'title') go('title');
    return;
  }
  const duel = G.duel;
  if (key === 'Escape') { duel.selected = null; duel.targeting = null; return; }
  if (key === ' ' || key === 'Enter') {
    event.preventDefault();
    if (duel.phase === 'mulligan') beginFromMulligan();
    else if (duel.over) ACTIONS['duel-continue']();
    else ACTIONS['end-turn']();
    return;
  }
  if (/^[1-8]$/.test(key)) {
    const card = duel.player.hand[parseInt(key, 10) - 1];
    if (card) handCardClicked(card.uid);
    return;
  }
  if (key === 'Tab') {
    event.preventDefault();
    // Cycle through legal targets / ready attackers.
    if (duel.targeting && duel.targeting.targets.length) {
      const first = duel.targeting.targets.shift();
      duel.targeting.targets.push(first);
      const pos = GT.creaturePos(duel, duel.enemy.board.includes(first) ? duel.enemy : duel.player, first);
      GT.floater(duel, pos.x, pos.y - 84, '🎯 ' + first.def.name, '#ffe97a', true);
    } else {
      const ready = duel.player.board.filter(c => GT.canAttack(duel, duel.player, c));
      if (ready.length) {
        const cur = ready.findIndex(c => duel.selected && c.uid === duel.selected.uid);
        const next = ready[(cur + 1) % ready.length];
        duel.selected = { kind: 'board', uid: next.uid };
        GT.audio.play('select');
      }
    }
  }
}

// ---- deterministic screenshot staging (?shot=cover|title|draft|results) -----------
function stageShot(name) {
  // A rich, believable save so every screen shows its depth.
  G.save.campaign.unlocked = 5;
  G.save.campaign.gold = 145;
  G.save.campaign.relics = ['relic-ember', 'relic-tide'];
  G.save.campaign.stars = { pip: 3, marisol: 3, bramble: 2, oriel: 2, vesk: 1 };
  G.save.stats = { wins: 14, losses: 5, duels: 19, bestStreak: 6, streak: 3, damageDealt: 486, cardsPlayed: 231 };
  G.save.history = [
    { won: true, foe: 'Captain Vesk', turns: 9, damage: 34, hpLeft: 17, when: '12/18/2026' },
    { won: false, foe: 'The Sunken Jester', turns: 11, damage: 22, hpLeft: 0, when: '12/17/2026' },
  ];

  if (name === 'title') { G.screen = 'title'; return; }
  if (name === 'results') { G.screen = 'hall'; return; }
  if (name === 'trials') { G.save.trialsWon = ['foundry', 'mirror-pools', 'kiln-yards']; G.screen = 'trials'; return; }
  if (name === 'draft') {
    G.draft = {
      seed: 424242,
      picked: ['ember-sprite', 'furnace-sprite', 'ember-lancer', 'pyre-knight', 'pool-sprite', 'kindle', 'backdraft'],
      choices: ['ashen-duchess', 'mother-of-pearls', 'queen-of-hedges'],
    };
    G.screen = 'draft';
    return;
  }
  // cover: a mid-duel money shot against the Rose Queen, turn 6.
  const foe = GT.OPPONENTS[6];
  const duel = GT.newDuel({
    seed: 20261218, foe, mode: 'campaign',
    playerDeck: GT.QUICK_DECK.slice(), playerRelics: ['relic-ember', 'relic-tide'],
    playerHp: 30, difficulty: 3, campaignIndex: 6,
  });
  duel.phase = 'play'; duel.turn = 6; duel.active = 'player';
  const P = duel.player, E = duel.enemy;
  P.hp = 24; P.shield = 4; P.energy = 6; P.maxEnergy = 8;
  E.hp = 17; E.energy = 5; E.maxEnergy = 8;
  const put = (side, id, mods) => {
    const c = GT.instantiate(id);
    c.sick = false; c.attacked = false;
    Object.assign(c, mods || {});
    side.board.push(c);
    return c;
  };
  // Ascension Trial in the Rose Gardens district (rule bends the duel).
  GT.applyDistrict(duel, GT.DISTRICTS[7]);
  // Enemy board: four Thorn creatures — their ♪ board aura (+1 ATK) is live.
  put(E, 'grove-keeper');                       // Guard — the legal TARGET
  put(E, 'venom-dancer', { hp: 2 });
  put(E, 'elder-treant', { hp: 7 });
  put(E, 'thorn-matriarch', { hp: 6 });         // v3 Thorns matriarch
  // Player board: Ember pair (chain in progress) + Pierce lancer + stag.
  put(P, 'pyre-knight');
  put(P, 'ashen-duchess', { hp: 6 });           // v3 legendary, Pierce+Lifedrain
  const attacker = put(P, 'star-lancer');       // selected, ready, Swift+Pierce
  put(P, 'stag-of-the-hollow', { hp: 5 });      // v2 epic
  // Hand: v3 legendaries + a Kindle that would trigger Ember Resonance
  // III right now (♪ badge + suit glow).
  P.hand = ['mother-of-pearls', 'frost-lance', 'queen-of-hedges', 'kindle', 'cometfall-salvo', 'grand-arbiter']
    .map(id => GT.instantiate(id));
  E.hand = ['rose-queen', 'thorn-volley', 'regrowth', 'wild-growth', 'briar-circlet']
    .map(id => GT.instantiate(id));
  duel.revealedEnemyCard = 'rose-queen';
  P.deck = P.deck.slice(0, 11); P.discard = ['spark-bolt', 'ember-sprite', 'court-spy'];
  E.deck = E.deck.slice(0, 13); E.discard = ['thorn-sprout', 'briar-wolf'];
  duel.selected = { kind: 'board', uid: attacker.uid };
  // Resonance state: two Ember cards already played this turn (Pyre Knight
  // + Solar Drake), so the meter shows 🔥🔥 and Kindle glows as the trigger.
  P.resonance = { suit: 'ember', count: 2, triggers: 2 };
  E.resonance = { suit: 'thorn', count: 1, triggers: 1 };
  duel.stats.resonance = 2;
  duel.log = [
    { icon: '🏛️', text: 'Trial: The Rose Gardens — your creatures mend 1/turn.' },
    { icon: '🌿', text: 'Rose Queen plays Thorn Matriarch (5⚡), summons a Sprout.' },
    { icon: '🔥', text: 'You play Pyre Knight (4⚡) — 2 to Venom Dancer.' },
    { icon: '👑', text: 'Ashen Duchess arrives! 3 to all her creatures.' },
    { icon: '♪', text: 'RESONANCE II 🔥 Ember — deals 1 damage to the Rose Queen!' },
    { icon: '♥', text: 'Rose Queen at 17 Life. Her Thorn board resonates +1 ATK!' },
    { icon: '▶', text: 'Your turn — Star Lancer (Pierce!) ready; Kindle triggers Resonance III!' },
  ];
  duel.banner = { title: 'YOUR TURN', sub: '🏛️ Rose Gardens · Turn 6 · Energy 6/8 · ♪ Resonance ×2 · Pierce ready ⚔', t: 0.6 };
  G.duel = duel;
  G.screen = 'duel';
}

// ---- main loop ----------------------------------------------------------------------
let lastTime = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
  lastTime = now;
  const ctx = G.ctx;
  G.buttons = [];

  ctx.save();
  if (G.duel && G.duel.shake > 0) {
    const s = G.duel.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    G.duel.shake = Math.max(0, G.duel.shake - dt * 26);
  }
  GT.drawBackdrop(ctx, now, G.screen === 'title' ? 'title' : 'duel');
  if (G.screen === 'title') GT.drawTitle(G, now);
  else if (G.screen === 'campaign') GT.drawCampaign(G, now);
  else if (G.screen === 'quick') GT.drawQuick(G);
  else if (G.screen === 'draft') GT.drawDraft(G);
  else if (G.screen === 'codex') GT.drawCodex(G);
  else if (G.screen === 'reward') GT.drawReward(G);
  else if (G.screen === 'shop') GT.drawShop(G);
  else if (G.screen === 'trials') GT.drawTrials(G);
  else if (G.screen === 'hall') GT.drawHall(G);
  else if (G.screen === 'duel' && G.duel) GT.drawDuel(G, now);
  if (G.screen === 'duel') GT.drawEffects(G, G.shotMode ? 0 : dt);
  ctx.restore();

  if (G.helpOpen) GT.drawHelp(G);

  // AI takes its turn one visible action at a time.
  const duel = G.duel;
  if (!G.shotMode && G.screen === 'duel' && duel && duel.phase === 'play' && !duel.over && duel.active === 'enemy') {
    G.aiTimer += dt;
    if (G.aiTimer > 0.85) {
      G.aiTimer = 0;
      const acted = GT.aiStep(duel);
      if (!acted && !duel.over) { GT.endTurn(duel); GT.audio.play('turn'); }
    }
  }
  if (!G.shotMode && duel && duel.over && !G.recorded) {
    G.recorded = true;
    recordResult();
  }
  requestAnimationFrame(frame);
}

function boot() {
  G.canvas = document.getElementById('game');
  G.ctx = G.canvas.getContext('2d');
  G.canvas.addEventListener('click', onClick);
  G.canvas.addEventListener('mousemove', (e) => { G.mouse = canvasPos(e); });
  window.addEventListener('keydown', onKey);
  const seedParam = params.get('seed');
  if (G.shotMode) { if (document.body) document.body.classList.add('shot'); stageShot(G.shotMode); }
  else if (seedParam) {
    const seed = parseInt(seedParam, 10) || GT.hashSeed(seedParam);
    startDuel({ seed, foe: GT.OPPONENTS[seed % 8], mode: 'quick', playerDeck: GT.QUICK_DECK.slice(), playerRelics: [], playerHp: 30, difficulty: 2 });
  }
  requestAnimationFrame(frame);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
