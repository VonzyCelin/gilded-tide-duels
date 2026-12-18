// state.js — seeded randomness, the persistent campaign save, and the
// construction of a fresh duel (heroes, decks, hands, mulligan).
'use strict';
var GT = window.GT;

// ---- deterministic RNG (mulberry32) ------------------------------------
// Every duel is seeded: ?seed=N replays the same shuffle, the Daily Duel
// derives its seed from the date, and screenshot staging is fully fixed.
GT.makeRng = function (seed) {
  let a = (seed >>> 0) || 1;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
GT.hashSeed = function (text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
};
GT.shuffle = function (arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  }
  return arr;
};
GT.pick = function (arr, rng) { return arr[Math.floor(rng() * arr.length)]; };

// ---- persistent save (localStorage, versioned) --------------------------
const SAVE_KEY = 'gilded-tide-save-v1';
GT.defaultSave = function () {
  return {
    campaign: { unlocked: 0, stars: {}, deck: GT.STARTER_DECK.slice(), relics: [], gold: 60, hpBonus: 0 },
    stats: { wins: 0, losses: 0, duels: 0, bestStreak: 0, streak: 0, damageDealt: 0, cardsPlayed: 0 },
    history: [],          // last results for the Hall of Duels {won, foe, turns, hpLeft, when}
    muted: false,
    seenHelp: false,
  };
};
GT.loadSave = function () {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return GT.defaultSave();
    const data = JSON.parse(raw);
    const base = GT.defaultSave();
    // Shallow-merge each section so older saves keep working.
    for (const k of Object.keys(base)) {
      if (data[k] && typeof data[k] === 'object' && !Array.isArray(data[k])) Object.assign(base[k], data[k]);
      else if (data[k] !== undefined) base[k] = data[k];
    }
    if (!Array.isArray(base.campaign.deck) || base.campaign.deck.length < 10) base.campaign.deck = GT.STARTER_DECK.slice();
    base.campaign.deck = base.campaign.deck.filter(id => GT.CARD_BY_ID[id]);
    return base;
  } catch (e) { return GT.defaultSave(); }
};
GT.storeSave = function (save) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* private mode */ }
};

// ---- duel construction ---------------------------------------------------
// A "side" is one duelist: hero life/shield, energy crystals, deck, hand,
// board (creatures in play), discard, relics and fatigue counter.
let uidCounter = 1;
GT.instantiate = function (cardId) {
  const def = GT.CARD_BY_ID[cardId];
  return {
    uid: uidCounter++, id: def.id, def,
    atk: def.atk, hp: def.hp, maxHp: def.hp,
    kw: def.kw.slice(), shieldUp: def.kw.includes('Shield'),
    frozen: false, sick: true, attacked: false, buffAtk: 0, buffHp: 0,
  };
};

GT.makeSide = function (opts) {
  return {
    name: opts.name, title: opts.title || '', suit: opts.suit || 'court',
    face: opts.face || 'page', hue: opts.hue || '#ffd94d', isAI: !!opts.isAI,
    hp: opts.hp, maxHp: opts.hp, shield: 0,
    energy: 0, maxEnergy: 0, bonusEnergy: 0,
    deck: opts.deck.slice(), hand: [], board: [], discard: [],
    relics: (opts.relics || []).slice(), fatigue: 0,
    bossPhase: 0, taunt: opts.taunt || '',
    // Resonance chain for the current turn: {suit, count} — playing a
    // second (then third) card of the same suit in one turn triggers the
    // suit bonus in engine.js. Court cards are wild and keep the chain.
    resonance: { suit: null, count: 0, triggers: 0 },
  };
};

// Build a duel. opts: {seed, foe (opponent def), playerDeck, playerRelics,
// playerHp, difficulty 0..2, mode 'campaign'|'quick'|'draft'|'daily'}
GT.newDuel = function (opts) {
  const rng = GT.makeRng(opts.seed);
  const foe = opts.foe;
  const player = GT.makeSide({
    name: 'You — Challenger', title: 'Duelist of the Four Suits', suit: 'court',
    face: 'challenger', hue: '#ffd94d', hp: opts.playerHp || 30,
    deck: GT.shuffle(opts.playerDeck.slice(), rng), relics: opts.playerRelics || [],
  });
  const enemy = GT.makeSide({
    name: foe.name, title: foe.title, suit: foe.suit, face: foe.face, hue: foe.hue,
    hp: foe.hp, deck: GT.shuffle(foe.deck.slice(), rng), isAI: true, taunt: foe.taunt,
  });
  // Relic passives that shape the opening.
  if (player.relics.includes('relic-heart')) { player.hp += 6; player.maxHp += 6; }
  if (player.relics.includes('relic-secondheart')) { player.hp += 10; player.maxHp += 10; }
  if (player.relics.includes('relic-bulwark')) player.shield += 6;
  const duel = {
    seed: opts.seed, rng, mode: opts.mode || 'quick', foe,
    difficulty: opts.difficulty ?? foe.skill ?? 1,
    player, enemy, turn: 0, active: 'player', phase: 'mulligan',
    log: [], floaters: [], particles: [], shake: 0, banner: null,
    selected: null,        // {kind:'hand'|'board', uid}
    targeting: null,       // {cardUid, fx, need:'enemy-creature'|'any-creature'|'friendly'}
    hoverUid: null, aiBusy: false, over: false, winner: null,
    stats: { damageDealt: 0, cardsPlayed: 0, creaturesSlain: 0, resonance: 0 },
    startedAt: Date.now(),
  };
  GT.log(duel, '⚔️', foe.name + ' accepts your challenge!');
  GT.log(duel, '🃏', 'Mulligan: click cards to replace, then Begin.');
  // Opening hands: player 4 (+1 with Oracle's Lens), enemy 4.
  const opening = 4 + (player.relics.includes('relic-lens') ? 1 : 0)
    + (player.relics.includes('relic-compass') ? 2 : 0);
  for (let i = 0; i < opening; i++) GT.drawCard(duel, player, true);
  for (let i = 0; i < 4; i++) GT.drawCard(duel, enemy, true);
  return duel;
};

GT.log = function (duel, icon, text) {
  duel.log.push({ icon, text });
  if (duel.log.length > 40) duel.log.shift();
};

// Draw with hand limit (8) and fatigue when the deck runs dry.
GT.drawCard = function (duel, side, silent) {
  if (side.deck.length === 0) {
    side.fatigue += 1;
    GT.damageHero(duel, side, side.fatigue, 'fatigue');
    GT.log(duel, '💀', side.name.split(' —')[0] + ' suffers ' + side.fatigue + ' Fatigue!');
    return null;
  }
  const id = side.deck.pop();
  if (side.hand.length >= 8) {
    side.discard.push(id);
    if (!silent) GT.log(duel, '🔥', side.name.split(' —')[0] + ' burns a card (hand full).');
    return null;
  }
  const card = GT.instantiate(id);
  side.hand.push(card);
  return card;
};

GT.other = function (duel, side) { return side === duel.player ? duel.enemy : duel.player; };
GT.sideOf = function (duel, key) { return key === 'player' ? duel.player : duel.enemy; };

// ---- Resonance: board suit counts + aura --------------------------------
// Three or more creatures of one suit on your board resonate together:
// each of them has +1 Attack (shown with a ♪ ring on the duel screen).
GT.boardSuitCounts = function (side) {
  const counts = { ember: 0, tide: 0, thorn: 0, star: 0, court: 0 };
  for (const c of side.board) counts[c.def.suit]++;
  return counts;
};
GT.resonantSuits = function (side) {
  const counts = GT.boardSuitCounts(side);
  return Object.keys(counts).filter(suit => counts[suit] >= 3);
};
GT.isResonant = function (side, creature) {
  return GT.boardSuitCounts(side)[creature.def.suit] >= 3;
};
// Would playing this card continue the side's current Resonance chain?
GT.wouldResonate = function (side, card) {
  const chain = side.resonance;
  if (!chain || chain.count === 0) return false;
  return card.def.suit === 'court' || card.def.suit === chain.suit;
};

// Effective attack including relic auras (Crown of Cinders +1) and the
// Resonance board aura (+1 for a suit with 3+ creatures on board).
GT.effAtk = function (duel, side, creature) {
  let atk = creature.atk + creature.buffAtk;
  if (side.relics.includes('relic-ember') || side.relics.includes('ember-crown')) atk += 1;
  if (side.relics.includes('relic-forge') && creature.kw.includes('Swift')) atk += 1;
  if (side.relics.includes('relic-banner') && side.board.length >= 3) atk += 1;
  if (side.districtAtk) atk += side.districtAtk; // Kiln Yards district
  if (GT.isResonant(side, creature)) atk += 1;
  return Math.max(0, atk);
};
GT.effMaxHp = function (side, creature) {
  let hp = creature.maxHp + creature.buffHp;
  if (side.relics.includes('relic-thorn') || side.relics.includes('briar-circlet')) hp += 2;
  if (side.relics.includes('relic-coralplate')) hp += 1;
  if (side.relics.includes('relic-guardian') && creature.kw.includes('Guard')) hp += 3;
  if (side.districtGuardHp && creature.kw.includes('Guard')) hp += side.districtGuardHp; // Thornwild
  return hp;
};
