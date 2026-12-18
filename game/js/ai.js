// ai.js — the opposing duelist. It plays on curve, removes threats, trades
// favourably, respects Guard, checks for lethal, and makes mistakes scaled
// by difficulty (0 = gentle, 4 = the Usurper King).
'use strict';
var GT = window.GT;

// Rough value of a creature on the board, for trade/removal decisions.
GT.creatureValue = function (duel, side, c) {
  let v = GT.effAtk(duel, side, c) * 1.6 + c.hp * 1.1 + c.def.cost;
  if (c.kw.includes('Guard')) v += 2.5;
  if (c.kw.includes('Venom')) v += 3;
  if (c.kw.includes('Lifedrain')) v += 2;
  if (c.kw.includes('Shield') && c.shieldUp) v += 2;
  if (c.kw.includes('Splash')) v += 1.5;
  if (c.kw.includes('Pierce')) v += 2;
  if (c.kw.includes('Thorns')) v += 2;
  if (c.kw.includes('Ward')) v += 2;
  if (c.kw.includes('Echo')) v += 1.5;
  if (c.kw.includes('Regen')) v += 1.5;
  if (c.frozen) v -= 2;
  return v;
};

// Score a candidate play; higher is better. Difficulty adds noise and, at
// low levels, a real chance to simply not see the best line.
function scorePlay(duel, side, card, target, difficulty) {
  const foe = GT.other(duel, side);
  let s = card.def.cost * 2;                       // prefer spending energy
  if (card.def.type === 'creature') {
    s += card.def.atk * 1.4 + card.def.hp;
    if (card.kw.includes('Guard') && side.hp < 14) s += 6;
    if (card.kw.includes('Swift')) s += 2;
    if (target) s += Math.min(GT.creatureValue(duel, foe, target), 8); // arrival damage value
  } else if (card.def.fx.includes('destroy')) {
    s += target ? GT.creatureValue(duel, foe, target) * 1.2 : 0;
  } else if (/dmg:\d+:all/.test(card.def.fx)) {
    const n = parseInt(card.def.fx.match(/dmg:(\d+)/)[1], 10);
    const kills = foe.board.filter(c => c.hp <= n).length;
    const ownLoss = side.board.filter(c => c.hp <= n).length;
    s += kills * 7 - ownLoss * 6 + foe.board.length * 2;
    if (foe.board.length < 2) s -= 12;             // don't waste the storm
  } else if (/dmg:\d+:target/.test(card.def.fx)) {
    const n = parseInt(card.def.fx.match(/dmg:(\d+)/)[1], 10);
    if (target) {
      s += target.hp <= n ? GT.creatureValue(duel, foe, target) + 4 : n * 1.2;
      if (target.kw.includes('Guard')) s += 3;
    }
  } else if (card.def.fx.includes('heal')) {
    s += side.hp < side.maxHp - 6 ? 9 : -8;        // only heal when hurt
  } else if (card.def.fx.includes('draw')) s += 7;
  else if (card.def.fx.startsWith('buff') && target) s += 6 + GT.effAtk(duel, side, target);
  else if (card.def.fx.includes('bounce') && target) s += GT.creatureValue(duel, foe, target);
  else if (card.def.type === 'relic') s += 8;
  else s += 4;
  // Resonance awareness: the AI hears the court's music too. Continuing a
  // same-suit chain is worth real value (the bonus fires immediately), a
  // Court card is a useful wild echo, and a creature that completes a
  // 3-of-a-suit board aura lifts the whole row's Attack.
  const chain = side.resonance;
  if (chain && chain.count >= 1 && card.def.suit === chain.suit) {
    s += chain.count >= 2 ? 11 : 7;
  } else if (chain && chain.count >= 1 && card.def.suit === 'court') {
    s += 4;
  } else if (chain && chain.count === 0) {
    // Starting a chain the hand can continue next is quietly good.
    const partners = side.hand.filter(c => c !== card && c.def.suit === card.def.suit).length;
    if (partners > 0 && card.def.suit !== 'court') s += 2.5;
  }
  if (card.def.type === 'creature') {
    const counts = GT.boardSuitCounts(side);
    if (counts[card.def.suit] === 2) s += 6;       // completes the aura
    else if (counts[card.def.suit] >= 3) s += 3;   // joins a resonant row
  }
  // Noise: weaker duelists misjudge more.
  s += (duel.rng() - 0.5) * (10 - difficulty * 2);
  return s;
}

function chooseTarget(duel, side, card) {
  const need = GT.targetNeed(card);
  if (!need) return null;
  const targets = GT.legalTargets(duel, side, need);
  if (!targets.length) return null;
  const foe = GT.other(duel, side);
  if (need === 'friendly-creature') {
    return targets.slice().sort((a, b) => GT.creatureValue(duel, side, b) - GT.creatureValue(duel, side, a))[0];
  }
  // Enemy targets: most valuable creature we can actually kill, else biggest.
  const dmg = /dmg:(\d+):target/.exec(card.def.fx);
  const n = dmg ? parseInt(dmg[1], 10) : 99;
  const killable = targets.filter(c => c.hp <= n || card.def.fx.includes('destroy') || card.def.fx.includes('bounce'));
  const pool = killable.length ? killable : targets;
  return pool.slice().sort((a, b) => GT.creatureValue(duel, foe, b) - GT.creatureValue(duel, foe, a))[0];
}

// One AI decision step. Returns a description, or null when it should pass.
// The main loop calls this on a timer so the player can watch each action.
GT.aiStep = function (duel) {
  const side = duel.enemy, foe = duel.player;
  const difficulty = duel.difficulty;
  if (duel.over || duel.active !== 'enemy') return null;

  // 1) Lethal check: can ready attackers finish the hero through no Guard?
  const ready = side.board.filter(c => GT.canAttack(duel, side, c));
  if (GT.canHitHero(duel, side) && difficulty >= 1) {
    const total = ready.reduce((sum, c) => sum + GT.effAtk(duel, side, c), 0);
    if (total >= foe.hp + foe.shield && ready.length) {
      const attacker = ready[0];
      GT.attack(duel, side, attacker, null);
      return attacker.def.name + ' goes for the kill!';
    }
  }

  // 2) Play the best-scoring affordable card.
  const playable = side.hand.filter(c => !GT.canPlay(duel, side, c));
  let best = null;
  for (const card of playable) {
    const target = chooseTarget(duel, side, card);
    const need = GT.targetNeed(card);
    if (need && !target && card.def.type !== 'creature') continue;
    const score = scorePlay(duel, side, card, target, difficulty);
    if (!best || score > best.score) best = { card, target, score };
  }
  if (best && best.score > 0) {
    // Gentle duelists sometimes hold a card back for no reason.
    if (difficulty === 0 && duel.rng() < 0.25 && side.hand.length > 1) { /* skip play */ }
    else {
      GT.playCard(duel, side, best.card, best.target);
      return 'Played ' + best.card.def.name;
    }
  }

  // 3) Attack with the best trade, or go face when the way is clear.
  const attackers = side.board.filter(c => GT.canAttack(duel, side, c));
  if (attackers.length) {
    const targets = GT.attackTargets(duel, side);
    let bestAttack = null;
    for (const attacker of attackers) {
      const atk = GT.effAtk(duel, side, attacker);
      // Face is always an option when no Guard stands.
      if (GT.canHitHero(duel, side)) {
        let s = atk * 1.5 + (foe.hp < 12 ? 6 : 0);
        if (attacker.kw.includes('Lifedrain') && side.hp < 16) s += 4;
        if (!bestAttack || s > bestAttack.score) bestAttack = { attacker, target: null, score: s };
      }
      for (const target of targets) {
        const kills = atk >= target.hp || attacker.kw.includes('Venom');
        const dies = GT.effAtk(duel, foe, target) + (target.kw.includes('Thorns') ? 2 : 0) >= attacker.hp || target.kw.includes('Venom');
        let s = 0;
        if (kills) s += GT.creatureValue(duel, foe, target) + 3;
        else s += atk * 0.8;
        if (dies) s -= GT.creatureValue(duel, side, attacker) * (difficulty >= 2 ? 1 : 0.55);
        if (target.kw.includes('Guard')) s += 4;    // clearing the wall matters
        s += (duel.rng() - 0.5) * (8 - difficulty * 1.6);
        if (!bestAttack || s > bestAttack.score) bestAttack = { attacker, target, score: s };
      }
    }
    if (bestAttack && bestAttack.score > -2) {
      GT.attack(duel, side, bestAttack.attacker, bestAttack.target);
      return bestAttack.attacker.def.name + ' attacks';
    }
    // Even a bad trade beats passing with ready attackers at high skill.
    if (difficulty >= 3 && bestAttack) {
      GT.attack(duel, side, bestAttack.attacker, bestAttack.target);
      return bestAttack.attacker.def.name + ' attacks';
    }
  }
  return null; // pass the turn
};

// Run the whole AI turn instantly (used by tests / fast-forward).
GT.aiTakeTurn = function (duel) {
  let guard = 0;
  while (!duel.over && duel.active === 'enemy' && guard++ < 40) {
    if (!GT.aiStep(duel)) break;
  }
  if (!duel.over) GT.endTurn(duel);
};
