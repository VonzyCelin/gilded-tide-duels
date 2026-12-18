// tests/resonance-sim.js — headless checks for Gilded Tide v2.
// Run: node tests/resonance-sim.js
// Loads the real game scripts (no DOM: only cards/state/engine/ai, with
// tiny window/localStorage stubs) and verifies:
//   1. the card pool is 56 with the 8 v2 cards incl. 2 new legendaries;
//   2. Resonance chains trigger per suit, Court is wild, chains reset;
//   3. the 3-of-a-suit board aura grants +1 Attack;
//   4. full AI-vs-scripted-player duels finish without crashing, with
//      Resonance firing in real games.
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
for (const file of ['cards.js', 'state.js', 'engine.js', 'ai.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, 'game/js', file), 'utf8'), sandbox, { filename: file });
}
const GT = sandbox.window.GT;
// Engine floaters/bursts need board geometry normally from render.js.
GT.POS = { enemyHero: { x: 0, y: 0 }, playerHero: { x: 0, y: 0 } };
GT.creaturePos = () => ({ x: 0, y: 0 });

let failures = 0;
function check(name, cond, extra) {
  console.log((cond ? 'PASS' : 'FAIL') + ' ' + name + (extra ? ' — ' + extra : ''));
  if (!cond) failures++;
}

// 1) Pool shape ------------------------------------------------------------
check('card pool is 56', GT.CARDS.length === 56, GT.CARDS.length + ' cards');
const v2 = ['kiln-golem', 'solar-drake', 'moonpool-mirror', 'tidal-matriarch',
  'stag-of-the-hollow', 'oracle-of-eclipses', 'cometfall-salvo', 'masquerade'];
check('all 8 v2 cards present', v2.every(id => GT.CARD_BY_ID[id]));
check('2 new legendaries', ['solar-drake', 'tidal-matriarch']
  .every(id => GT.CARD_BY_ID[id].rarity === 'legendary'));
check('every opponent deck references real cards',
  GT.OPPONENTS.every(o => o.deck.every(id => GT.CARD_BY_ID[id])));
check('quick deck references real cards', GT.QUICK_DECK.every(id => GT.CARD_BY_ID[id]));

// Helper: a fresh duel with rigged hands/energy for unit checks.
function riggedDuel(handIds, energy) {
  const duel = GT.newDuel({
    seed: 777, foe: GT.OPPONENTS[6], mode: 'quick',
    playerDeck: GT.QUICK_DECK.slice(), playerRelics: [], playerHp: 30, difficulty: 2,
  });
  duel.phase = 'play'; duel.active = 'player'; duel.turn = 5;
  const P = duel.player, E = duel.enemy;
  P.hand = handIds.map(id => GT.instantiate(id));
  P.energy = energy; P.maxEnergy = 10;
  E.hp = 30; E.maxHp = 30;
  return duel;
}
function play(duel, id, target) {
  const card = duel.player.hand.find(c => c.id === id);
  const err = GT.playCard(duel, duel.player, card, target || null);
  if (err) throw new Error('play ' + id + ': ' + err);
  return card;
}

// 2) Resonance chains --------------------------------------------------------
// Ember II burns the enemy hero for 1; the creature arrives +1/+1.
let duel = riggedDuel(['ember-sprite', 'cinder-imp'], 10);
play(duel, 'ember-sprite');
const hpBefore = duel.enemy.hp;
const imp = play(duel, 'cinder-imp'); // arrival dmg 1 + resonance 1
check('Ember Resonance II burns hero', duel.enemy.hp === hpBefore - 2,
  'enemy hp ' + hpBefore + ' -> ' + duel.enemy.hp);
check('resonant creature arrives +1/+1', imp.buffAtk === 1 && imp.buffHp === 1);
check('chain tracked', duel.player.resonance.suit === 'ember' && duel.player.resonance.count === 2);

// Ember III burns for 2.
duel = riggedDuel(['ember-sprite', 'ash-hound', 'spark-bolt'], 10);
duel.enemy.board.push(GT.instantiate('thorn-sprout'));
play(duel, 'ember-sprite');
play(duel, 'ash-hound');
const hp3 = duel.enemy.hp;
play(duel, 'spark-bolt', duel.enemy.board[0]);
check('Ember Resonance III burns for 2', duel.enemy.hp === hp3 - 2,
  'enemy hp ' + hp3 + ' -> ' + duel.enemy.hp);

// Tide II draws; Star II shields; Thorn II heals.
duel = riggedDuel(['reef-scout', 'tidecaller'], 10);
duel.enemy.board.push(GT.instantiate('briar-wolf'));
play(duel, 'reef-scout'); // draw 1
const handBefore = duel.player.hand.length;
play(duel, 'tidecaller', duel.enemy.board[0]);
check('Tide Resonance II draws a card', duel.player.hand.length === handBefore,
  'hand ' + handBefore + ' -> ' + duel.player.hand.length + ' (played 1, drew 1)');

duel = riggedDuel(['star-acolyte', 'dawn-lancer'], 10);
play(duel, 'star-acolyte');
play(duel, 'dawn-lancer');
check('Star Resonance II grants 3 Shield', duel.player.shield === 3, 'shield=' + duel.player.shield);

duel = riggedDuel(['thorn-sprout', 'briar-wolf'], 10);
duel.player.hp = 20;
play(duel, 'thorn-sprout');
play(duel, 'briar-wolf');
check('Thorn Resonance II heals 2', duel.player.hp === 22, 'hp=' + duel.player.hp);

// Court is wild: continues a chain; alone it starts nothing.
duel = riggedDuel(['ember-sprite', 'court-spy'], 10);
play(duel, 'ember-sprite');
const hpW = duel.enemy.hp;
play(duel, 'court-spy');
check('Court card echoes the chain (Ember burn)', duel.enemy.hp === hpW - 1);
duel = riggedDuel(['court-spy', 'gilded-duelist'], 10);
play(duel, 'court-spy');
play(duel, 'gilded-duelist');
check('Court-first starts no chain', duel.player.resonance.count === 0);

// Switching suit restarts the chain; chain resets next turn.
duel = riggedDuel(['ember-sprite', 'reef-scout'], 10);
play(duel, 'ember-sprite');
play(duel, 'reef-scout');
check('suit switch restarts chain',
  duel.player.resonance.suit === 'tide' && duel.player.resonance.count === 1);
GT.endTurn(duel); // enemy turn
GT.aiTakeTurn(duel); // back to player: chain must be reset
check('chain resets on your next turn', duel.player.resonance.count === 0);

// 3) Board aura ---------------------------------------------------------------
duel = riggedDuel([], 0);
const P = duel.player;
P.board = ['thorn-sprout', 'briar-wolf'].map(id => GT.instantiate(id));
check('no aura with 2 of a suit', GT.effAtk(duel, P, P.board[1]) === P.board[1].atk);
P.board.push(GT.instantiate('grove-keeper'));
check('aura +1 ATK with 3 of a suit', GT.effAtk(duel, P, P.board[1]) === P.board[1].atk + 1);
check('resonantSuits reports thorn', GT.resonantSuits(P).includes('thorn'));

// 4) Full duels: scripted player (greedy, resonance-aware) vs real AI -------
function scriptedPlayerTurn(duel) {
  const side = duel.player;
  let guard = 0;
  while (!duel.over && guard++ < 30) {
    const playable = side.hand.filter(c => !GT.canPlay(duel, side, c));
    if (!playable.length) break;
    // Prefer continuing a Resonance chain, else play the priciest card.
    playable.sort((a, b) =>
      (GT.wouldResonate(side, b) - GT.wouldResonate(side, a)) || (b.def.cost - a.def.cost));
    const card = playable[0];
    const need = GT.targetNeed(card);
    const targets = need ? GT.legalTargets(duel, side, need) : [];
    if (need && !targets.length && card.def.type !== 'creature') break;
    GT.playCard(duel, side, card, targets[0] || null);
  }
  for (const c of side.board.slice()) {
    if (duel.over) break;
    if (!GT.canAttack(duel, side, c)) continue;
    const targets = GT.attackTargets(duel, side);
    GT.attack(duel, side, c, GT.canHitHero(duel, side) ? null : targets[0]);
  }
}

let finished = 0, totalResonance = 0, playerWins = 0, maxTurns = 0;
for (let seed = 1; seed <= 24; seed++) {
  const foe = GT.OPPONENTS[seed % GT.OPPONENTS.length];
  const d = GT.newDuel({
    seed: seed * 31337, foe, mode: 'quick',
    playerDeck: GT.QUICK_DECK.slice(), playerRelics: [], playerHp: 30,
    difficulty: foe.skill,
  });
  GT.beginDuel(d);
  let guard = 0;
  while (!d.over && guard++ < 80) {
    scriptedPlayerTurn(d);
    if (d.over) break;
    GT.endTurn(d);
    GT.aiTakeTurn(d);
  }
  if (d.over) finished++;
  if (d.winner === 'player') playerWins++;
  totalResonance += d.stats.resonance + d.enemy.resonance.triggers;
  maxTurns = Math.max(maxTurns, d.turn);
}
check('24 simulated duels all finish', finished === 24, finished + '/24 finished, longest ' + maxTurns + ' turns');
check('Resonance fires in real duels', totalResonance >= 24,
  totalResonance + ' triggers across 24 duels');
console.log('INFO player won ' + playerWins + '/24 scripted duels (balance smoke signal only)');

console.log(failures ? '\n' + failures + ' FAILURE(S)' : '\nALL CHECKS PASSED');
process.exit(failures ? 1 : 0);
