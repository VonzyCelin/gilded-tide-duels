// tests/districts-sim.js — headless checks for Gilded Tide v3
// "The Twelve Districts". Run: node tests/districts-sim.js
// Loads the real game scripts (cards/expansion/state/engine/ai, tiny
// window/localStorage stubs) and verifies:
//   1. counts: 112 cards, 12 rivals, 12 districts, 24 relics, unique ids,
//      every deck/district reference resolves, v1+v2 content untouched;
//   2. new keywords: Pierce spill, Thorns, Regen, Ward targeting, Echo;
//   3. new fx verbs: rally, siphon, mendall;
//   4. district rules (opening + turn-start) and v3 relic passives;
//   5. full simulated Trials duels vs every district rival finish.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const sandbox = {
  console,
  localStorage: { getItem: () => null, setItem: () => {} },
};
sandbox.window = sandbox;
vm.createContext(sandbox);
for (const file of ['cards.js', 'expansion.js', 'state.js', 'engine.js', 'ai.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, 'game/js', file), 'utf8'), sandbox, { filename: file });
}
const GT = sandbox.window.GT;
GT.POS = { enemyHero: { x: 0, y: 0 }, playerHero: { x: 0, y: 0 } };
GT.creaturePos = () => ({ x: 0, y: 0 });

let failures = 0;
function check(name, cond, extra) {
  console.log((cond ? 'PASS' : 'FAIL') + ' ' + name + (extra ? ' — ' + extra : ''));
  if (!cond) failures++;
}

// 1) Counts and integrity ---------------------------------------------------
check('112 cards', GT.CARDS.length === 112, GT.CARDS.length + ' cards');
check('12 rivals', GT.RIVALS.length === 12, GT.RIVALS.length + ' rivals');
check('12 districts', GT.DISTRICTS.length === 12);
check('24 relics', GT.RELICS.length === 24, GT.RELICS.length + ' relics');
check('COUNTS agree', GT.COUNTS.cards === 112 && GT.COUNTS.rivals === 12 &&
  GT.COUNTS.districts === 12 && GT.COUNTS.relics === 24);
check('unique card ids', new Set(GT.CARDS.map(c => c.id)).size === 112);
check('unique relic ids', new Set(GT.RELICS.map(r => r.id)).size === 24);
check('56 expansion cards, each with art archetype',
  GT.EXPANSION_CARDS.length === 56 && GT.EXPANSION_CARDS.every(c => c.art && c.expansion));
check('v2 legendaries still present',
  ['solar-drake', 'tidal-matriarch'].every(id => GT.CARD_BY_ID[id].rarity === 'legendary'));
check('every rival deck references real cards',
  GT.RIVALS.every(o => o.deck.every(id => GT.CARD_BY_ID[id])));
check('trials deck references real cards', GT.TRIALS_DECK.every(id => GT.CARD_BY_ID[id]));
check('every district rival index resolves',
  GT.DISTRICTS.every(d => GT.RIVALS[d.rival] && d.text && d.rule));
check('suit spread', ['ember', 'tide', 'thorn', 'star', 'court'].every(suit =>
  GT.CARDS.filter(c => c.suit === suit).length >= 16),
  ['ember', 'tide', 'thorn', 'star', 'court']
    .map(s => s + '=' + GT.CARDS.filter(c => c.suit === s).length).join(' '));

// Helper: fresh duel rigged for unit checks.
function rigged(opts) {
  const duel = GT.newDuel(Object.assign({
    seed: 4242, foe: GT.RIVALS[8], mode: 'trials',
    playerDeck: GT.TRIALS_DECK.slice(), playerRelics: [], playerHp: 32, difficulty: 3,
  }, opts || {}));
  duel.phase = 'play'; duel.active = 'player'; duel.turn = 5;
  duel.player.energy = 10; duel.player.maxEnergy = 10;
  if (!opts || !opts.keepHand) { duel.player.hand = []; duel.enemy.hand = []; }
  return duel;
}
function put(side, id, mods) {
  const c = GT.instantiate(id);
  c.sick = false; c.attacked = false;
  Object.assign(c, mods || {});
  side.board.push(c);
  return c;
}

// 2) New keywords -------------------------------------------------------------
{
  const duel = rigged();
  const lancer = put(duel.player, 'star-lancer');        // 5 ATK Pierce
  const pup = put(duel.enemy, 'slag-pup', { hp: 2 });    // dies, 3 spills
  const foeHp = duel.enemy.hp;
  GT.attack(duel, duel.player, lancer, pup);
  check('Pierce spills excess onto hero', duel.enemy.hp === foeHp - 3,
    'enemy ' + foeHp + ' -> ' + duel.enemy.hp);
}
{
  const duel = rigged();
  const hound = put(duel.player, 'ash-hound');           // 4/3
  const crab = put(duel.enemy, 'harbour-crab');          // 2/7 Thorns
  GT.attack(duel, duel.player, hound, crab);
  check('Thorns wounds attacker for 2 (+2 strike-back = dead hound)',
    !duel.player.board.includes(hound) && crab.hp === 3);
}
{
  const duel = rigged();
  const golem = put(duel.player, 'moss-golem', { hp: 4 }); // Regen, max 8
  GT.startTurn(duel, duel.player, false);
  check('Regen mends 2 at turn start', golem.hp === 6, 'hp=' + golem.hp);
}
{
  const duel = rigged();
  const eel = put(duel.enemy, 'mirror-eel');             // Ward
  const pup = put(duel.enemy, 'slag-pup');
  const targets = GT.legalTargets(duel, duel.player, 'enemy-creature');
  check('Ward cannot be chosen while another target lives',
    targets.includes(pup) && !targets.includes(eel));
  duel.enemy.board = [eel];
  check('Ward can be chosen when alone',
    GT.legalTargets(duel, duel.player, 'enemy-creature').includes(eel));
}
{
  const duel = rigged();
  const sprite = put(duel.player, 'pool-sprite');        // Echo
  GT.damageCreature(duel, duel.player, sprite, 99);
  check('Echo returns to hand on first death',
    duel.player.hand.some(c => c.id === 'pool-sprite') &&
    !duel.player.discard.includes('pool-sprite'));
  const back = duel.player.hand.find(c => c.id === 'pool-sprite');
  duel.player.hand = [];
  duel.player.board.push(back);
  GT.damageCreature(duel, duel.player, back, 99);
  check('Echo only fires once', duel.player.discard.includes('pool-sprite'));
}

// 3) New fx verbs ---------------------------------------------------------------
{
  const duel = rigged();
  const a = put(duel.player, 'slag-pup');
  const b = put(duel.player, 'briar-pup', { hp: 1 });
  duel.player.hand = [GT.instantiate('dawn-rally')];     // rally:1/1
  GT.playCard(duel, duel.player, duel.player.hand[0], null);
  check('Rally buffs whole board', a.buffAtk === 1 && b.hp === 2);
  duel.player.hand = [GT.instantiate('molten-edict')];   // siphon:3
  duel.player.hp = 20;
  const foeHp = duel.enemy.hp;
  GT.playCard(duel, duel.player, duel.player.hand[0], null);
  check('Siphon drains hero to hero',
    duel.enemy.hp === foeHp - 3 && duel.player.hp === 23);
  b.hp = 1;
  duel.player.energy = 10;
  duel.player.hand = [GT.instantiate('elder-stag')];     // mendall:3 arrival
  GT.playCard(duel, duel.player, duel.player.hand[0], null);
  check('Mendall mends friendly creatures', b.hp === 3, 'hp=' + b.hp);
}

// 4) District rules + relic passives ---------------------------------------------
{
  const duel = rigged();
  GT.applyDistrict(duel, GT.DISTRICTS[1]);               // Mirror Pools
  check('Mirror Pools: both heroes +6 Shield',
    duel.player.shield === 6 && duel.enemy.shield === 6);
}
{
  const duel = rigged();
  GT.applyDistrict(duel, GT.DISTRICTS[0]);               // Foundry: ember rain
  const hp = duel.player.hp;
  GT.startTurn(duel, duel.player, false);
  check('Ember Rain burns active hero for 1', duel.player.hp === hp - 1);
}
{
  const duel = rigged();
  GT.applyDistrict(duel, GT.DISTRICTS[8]);               // Kiln Yards +1 ATK
  const pup = put(duel.player, 'slag-pup');
  check('Kiln Yards grants +1 Attack', GT.effAtk(duel, duel.player, pup) === 3);
}
{
  const duel = rigged({ keepHand: true, playerRelics: ['relic-compass', 'relic-bulwark', 'relic-secondheart'] });
  check('Compass/Bulwark/Second Heart opening passives',
    duel.player.hand.length === 6 && duel.player.shield === 6 && duel.player.maxHp === 42,
    'hand=' + duel.player.hand.length + ' shield=' + duel.player.shield + ' maxHp=' + duel.player.maxHp);
}
{
  const duel = rigged({ playerRelics: ['relic-dawnbell', 'relic-emberheart', 'relic-mirror'] });
  duel.player.hp = 20;
  const foeHp = duel.enemy.hp;
  GT.startTurn(duel, duel.player, false);
  check('Dawn Bell + Ember Heart + Mirror Aegis turn passives',
    duel.player.hp === 22 && duel.enemy.hp === foeHp - 1 && duel.player.shield === 2);
}
{
  const duel = rigged({ playerRelics: ['relic-thornmail'] });
  const attacker = put(duel.enemy, 'ash-hound');
  const foeHp = duel.enemy.hp;
  GT.attack(duel, duel.enemy, attacker, null);
  check('Thornmail Crown bites back for 2', duel.enemy.hp === foeHp - 2);
}

// 5) Full simulated Trials duels ---------------------------------------------------
// Scripted greedy player vs the real AI, one duel per district, twice.
function simulate(districtIndex, seed) {
  const district = GT.DISTRICTS[districtIndex];
  const duel = GT.newDuel({
    seed, foe: GT.RIVALS[district.rival], mode: 'trials',
    playerDeck: GT.TRIALS_DECK.slice(),
    playerRelics: ['relic-forge', 'relic-dawnbell'], playerHp: 32,
    difficulty: GT.RIVALS[district.rival].skill,
  });
  GT.applyDistrict(duel, district);
  GT.beginDuel(duel);
  let guard = 0;
  while (!duel.over && guard++ < 400) {
    const P = duel.player;
    // Play every affordable card (target first legal enemy/friendly).
    let played = true;
    while (played && !duel.over) {
      played = false;
      for (const card of P.hand.slice()) {
        if (GT.canPlay(duel, P, card)) continue;
        const need = GT.targetNeed(card);
        const targets = need ? GT.legalTargets(duel, P, need) : [];
        if (need && !targets.length && card.def.type !== 'creature') continue;
        GT.playCard(duel, P, card, targets[0] || null);
        played = true;
        break;
      }
    }
    // Attack with everything ready: guards first, else hero.
    for (const c of P.board.slice()) {
      if (duel.over) break;
      if (!GT.canAttack(duel, P, c)) continue;
      const targets = GT.attackTargets(duel, P);
      const guards = targets.filter(t => t.kw.includes('Guard'));
      if (guards.length) GT.attack(duel, P, c, guards[0]);
      else if (GT.canHitHero(duel, P)) GT.attack(duel, P, c, null);
      else if (targets.length) GT.attack(duel, P, c, targets[0]);
    }
    if (duel.over) break;
    GT.endTurn(duel);                                    // to AI
    let aiGuard = 0;
    while (!duel.over && duel.active === 'enemy' && aiGuard++ < 60) {
      if (!GT.aiStep(duel)) break;
    }
    if (!duel.over && duel.active === 'enemy') GT.endTurn(duel);
  }
  return duel;
}
let finished = 0, playerWins = 0, districtNames = [];
for (let i = 0; i < 12; i++) {
  for (const seed of [1000 + i, 555000 + i]) {
    const duel = simulate(i, seed);
    if (duel.over) finished++;
    if (duel.winner === 'player') playerWins++;
    if (seed < 2000) districtNames.push(GT.DISTRICTS[i].name + ':' + (duel.winner || 'unfinished'));
  }
}
check('24 simulated Trials duels all finish', finished === 24, finished + '/24');
console.log('  district results: ' + districtNames.join(' · '));
console.log('  scripted player won ' + playerWins + '/24 (AI rivals are meant to bite)');

console.log(failures ? '\n' + failures + ' FAILURES' : '\nALL CHECKS PASS');
process.exit(failures ? 1 : 0);
