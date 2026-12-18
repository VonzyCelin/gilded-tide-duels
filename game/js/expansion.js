// expansion.js — v3 "The Twelve Districts": the Sunken Court opens its
// gates. This file is a strict superset layer over cards.js: nothing from
// v1/v2 is removed or changed, everything here is added.
//
//   +56 cards (112 total) across Ember/Tide/Thorn/Star/Court, each with
//     its own procedural artwork (see art2.js) and five new keywords:
//       Pierce  excess attack damage spills onto the enemy hero
//       Thorns  attackers wound themselves for 2 on this creature
//       Regen   mends 2 Health at the start of its owner's turn
//       Ward    cannot be chosen by enemy spells while another target lives
//       Echo    the first time it dies, it returns to its owner's hand
//   +4 Trial rivals (12 rivals total) who hold the outer districts.
//   +12 Districts for the new Ascension Trials mode: each district is a
//     named arena with a real rule that bends the duel (see applyDistrict
//     and the district hooks in engine.js/state.js), guarded by one rival.
//   +16 relics (24 total) for the shop / reward pool, each with a working
//     passive implemented in engine.js/state.js.
//   New fx verbs interpreted by engine.js: rally:A/H (all your creatures
//   gain +A/+H), siphon:N (drain N from the enemy hero, heal yourself),
//   mendall:N (mend every friendly creature for N).
'use strict';
var GT = window.GT;

// id, name, suit, type, cost, atk, hp, keywords, fx, rarity, art, text, flavour
function X(id, name, suit, type, cost, atk, hp, kw, fx, rarity, art, text, flavour) {
  return { id, name, suit, type, cost, atk: atk || 0, hp: hp || 0, kw: kw || [],
           fx: fx || '', rarity, art, expansion: 'districts', text, flavour: flavour || '' };
}

GT.EXPANSION_CARDS = [
  // ---- Ember: the Foundry District (Pierce + burn) ----------------------
  X('slag-pup', 'Slag Pup', 'ember', 'creature', 1, 2, 2, [], '', 'common', 'beast',
    'A very good boy. A very hot boy.', 'Fetch is cancelled. The stick is ash.'),
  X('furnace-sprite', 'Furnace Sprite', 'ember', 'creature', 2, 3, 2, ['Pierce'], '', 'common', 'imp',
    'Pierce — excess damage spills onto the enemy hero.', 'It aims through you, not at you.'),
  X('ember-lancer', 'Ember Lancer', 'ember', 'creature', 3, 4, 3, ['Swift', 'Pierce'], '', 'rare', 'knight',
    'Swift, Pierce.', 'Her lance arrives before her shadow does.'),
  X('cinder-bishop', 'Cinder Bishop', 'ember', 'creature', 4, 3, 6, ['Guard'], 'dmg:2:hero', 'rare', 'bishop',
    'Guard. Arrival: deal 2 damage to the enemy hero.', 'His sermons are short and flammable.'),
  X('magma-hydra', 'Magma Hydra', 'ember', 'creature', 6, 6, 6, ['Splash', 'Pierce'], '', 'epic', 'hydra',
    'Splash, Pierce.', 'Cut off one head and two file complaints.'),
  X('ashen-duchess', 'Ashen Duchess', 'ember', 'creature', 7, 7, 7, ['Pierce', 'Lifedrain'], 'dmg:3:all-enemy', 'legendary', 'duchess',
    'Pierce, Lifedrain. Arrival: deal 3 damage to all enemy creatures.', 'She inherited the fire. She improved it.'),
  X('foundry-foreman', 'Foundry Foreman', 'ember', 'creature', 4, 4, 5, [], 'rally:1/0', 'rare', 'golem',
    'Arrival: your creatures gain +1/+0. (Rally!)', 'Breaks are over. Forever.'),
  X('spark-swarm', 'Spark Swarm', 'ember', 'creature', 3, 2, 2, ['Swift'], 'summon:ember-sprite', 'common', 'swarm',
    'Swift. Arrival: summon an Ember Sprite.', 'One spark is a nuisance. A swarm is a policy.'),
  X('backdraft', 'Backdraft', 'ember', 'spell', 3, 0, 0, [], 'dmg:3:target', 'common', 'flame',
    'Deal 3 damage to a creature.', 'Opening doors is a contact sport here.'),
  X('court-ignition', 'Court Ignition', 'ember', 'spell', 5, 0, 0, [], 'dmg:2:all-enemy+draw:1', 'rare', 'flame',
    'Deal 2 damage to all enemy creatures. Draw a card.', 'The chandeliers applaud. With fire.'),
  X('molten-edict', 'Molten Edict', 'ember', 'spell', 4, 0, 0, [], 'siphon:3', 'rare', 'scroll',
    'Drain 3 Life from the enemy hero; heal yourself for 3.', 'Signed in lava. It cools into law.'),
  X('forge-heart', 'Forge Heart', 'ember', 'relic', 3, 0, 0, [], 'relic:forge', 'rare', 'heart',
    'Relic: your Swift creatures have +1 Attack.', 'It beats at 1,200 degrees.'),

  // ---- Tide: the Mirror Pools (Ward + Echo + control) -------------------
  X('pool-sprite', 'Pool Sprite', 'tide', 'creature', 1, 1, 3, ['Echo'], '', 'common', 'sprite',
    'Echo — the first time it dies, it returns to your hand.', 'Splash it and it splashes back.'),
  X('mirror-eel', 'Mirror Eel', 'tide', 'creature', 2, 3, 3, ['Ward'], '', 'common', 'eel',
    'Ward — enemy spells cannot choose it while another target lives.', 'Spells see only themselves in it.'),
  X('harbour-crab', 'Harbour Crab', 'tide', 'creature', 3, 2, 7, ['Guard', 'Thorns'], '', 'common', 'crab',
    'Guard, Thorns — attackers wound themselves for 2.', 'The harbour toll is paid in fingers.'),
  X('tide-oracle', 'Tide Oracle', 'tide', 'creature', 4, 3, 5, ['Ward'], 'draw:2', 'rare', 'oracle',
    'Ward. Arrival: draw 2 cards.', 'She answers questions you have not asked yet.'),
  X('drowned-choir', 'Drowned Choir', 'tide', 'creature', 5, 4, 6, ['Echo', 'Lifedrain'], 'heal:3', 'rare', 'choir',
    'Echo, Lifedrain. Arrival: heal your hero for 3.', 'They sing the court to sleep. Permanently, sometimes.'),
  X('abyssal-judge', 'Abyssal Judge', 'tide', 'creature', 7, 6, 9, ['Guard', 'Ward'], 'freeze', 'epic', 'judge',
    'Guard, Ward. Arrival: Freeze an enemy creature.', 'Verdict: cold. Sentence: colder.'),
  X('mother-of-pearls', 'Mother of Pearls', 'tide', 'creature', 8, 7, 10, ['Guard', 'Regen'], 'draw:2+shield:4', 'legendary', 'matriarch',
    'Guard, Regen. Arrival: draw 2 cards; your hero gains 4 Shield.', 'Every pearl in the court is her child. She counts them.'),
  X('reef-lancer', 'Reef Lancer', 'tide', 'creature', 4, 5, 4, ['Pierce'], '', 'rare', 'knight',
    'Pierce.', 'A coral lance, a current for a horse.'),
  X('riptide', 'Riptide', 'tide', 'spell', 4, 0, 0, [], 'bounce+draw:1', 'rare', 'wave',
    'Return an enemy creature to its owner’s hand. Draw a card.', 'The sea repossesses.'),
  X('still-water', 'Still Water', 'tide', 'spell', 2, 0, 0, [], 'shield:5+draw:1', 'common', 'wave',
    'Your hero gains 5 Shield. Draw a card.', 'Calm is just armour you cannot see.'),
  X('drown-the-court', 'Drown the Court', 'tide', 'spell', 7, 0, 0, [], 'dmg:3:all+draw:2', 'epic', 'wave',
    'Deal 3 damage to ALL creatures. Draw 2 cards.', 'Again. Slower this time.'),
  X('compass-rose', 'Compass Rose', 'tide', 'relic', 3, 0, 0, [], 'relic:compass', 'rare', 'compass',
    'Relic: start each duel with two extra cards.', 'North is wherever the treasure is.'),

  // ---- Thorn: the Thornwild (Thorns + Regen + growth) --------------------
  X('briar-pup', 'Briar Pup', 'thorn', 'creature', 1, 2, 2, ['Thorns'], '', 'common', 'beast',
    'Thorns — attackers wound themselves for 2.', 'Petting is a duel here.'),
  X('moss-golem', 'Moss Golem', 'thorn', 'creature', 3, 2, 8, ['Guard', 'Regen'], '', 'common', 'golem',
    'Guard, Regen — mends 2 each of your turns.', 'It naps standing up. For decades.'),
  X('rose-duelist', 'Rose Duelist', 'thorn', 'creature', 3, 4, 4, ['Venom'], '', 'rare', 'duelist',
    'Venom.', 'She fences with a stem. The thorns do the work.'),
  X('thorn-matriarch', 'Thorn Matriarch', 'thorn', 'creature', 5, 4, 7, ['Guard', 'Thorns'], 'summon:thorn-sprout', 'rare', 'matriarch',
    'Guard, Thorns. Arrival: summon a Thorn Sprout.', 'Grandmother of the whole hedge.'),
  X('elder-stag', 'Elder Stag of Thorns', 'thorn', 'creature', 6, 6, 8, ['Regen', 'Guard'], 'mendall:3', 'epic', 'stag',
    'Guard, Regen. Arrival: mend every friendly creature for 3.', 'Its antlers hold a whole season.'),
  X('queen-of-hedges', 'Queen of Hedges', 'thorn', 'creature', 9, 8, 11, ['Guard', 'Thorns', 'Lifedrain'], 'rally:1/1', 'legendary', 'duchess',
    'Guard, Thorns, Lifedrain. Arrival: your creatures gain +1/+1.', 'The maze bows when she passes.'),
  X('spore-shaman', 'Spore Shaman', 'thorn', 'creature', 4, 3, 5, ['Echo'], 'heal:4', 'rare', 'shaman',
    'Echo. Arrival: heal your hero for 4.', 'Death is just a change of address.'),
  X('venom-bloom', 'Venom Bloom', 'thorn', 'creature', 2, 2, 3, ['Venom', 'Thorns'], '', 'common', 'plant',
    'Venom, Thorns.', 'Do not smell the flowers.'),
  X('overgrow', 'Overgrow', 'thorn', 'spell', 3, 0, 0, [], 'rally:0/2', 'common', 'plant',
    'Your creatures gain +0/+2. (Rally!)', 'The garden wins by growing.'),
  X('thorn-cage', 'Thorn Cage', 'thorn', 'spell', 4, 0, 0, [], 'dmg:4:target+heal:2', 'rare', 'plant',
    'Deal 4 damage to a creature. Heal your hero for 2.', 'A bouquet with a lock.'),
  X('heartwood-blessing', 'Heartwood Blessing', 'thorn', 'spell', 5, 0, 0, [], 'buff:4/4', 'rare', 'tree',
    'Give a friendly creature +4/+4.', 'The oldest tree in the court approves of you.'),
  X('thornmail-crown', 'Thornmail Crown', 'thorn', 'relic', 3, 0, 0, [], 'relic:thornmail', 'rare', 'crown',
    'Relic: when your hero is struck, the enemy hero takes 2.', 'Heavy is the head, sharper is the crown.'),

  // ---- Star: the Dawn Steps (Shield + Pierce + radiance) -----------------
  X('dawn-sprite', 'Dawn Sprite', 'star', 'creature', 1, 2, 2, ['Shield'], '', 'common', 'sprite',
    'Shield — ignores the first wound.', 'First light, first into the fight.'),
  X('star-lancer', 'Star Lancer', 'star', 'creature', 4, 5, 4, ['Swift', 'Pierce'], '', 'rare', 'knight',
    'Swift, Pierce.', 'He charges at the speed of sunrise.'),
  X('eclipse-knight', 'Eclipse Knight', 'star', 'creature', 5, 5, 6, ['Shield', 'Ward'], '', 'rare', 'knight',
    'Shield, Ward.', 'Half in shadow, wholly unbothered.'),
  X('dawn-bishop', 'Dawn Bishop', 'star', 'creature', 4, 3, 6, ['Guard'], 'heal:4', 'common', 'bishop',
    'Guard. Arrival: heal your hero for 4.', 'Matins, then masonry.'),
  X('comet-herald', 'Comet Herald', 'star', 'creature', 6, 6, 5, ['Swift', 'Splash'], 'dmg:2:hero', 'epic', 'herald',
    'Swift, Splash. Arrival: deal 2 damage to the enemy hero.', 'The announcement arrives with impact.'),
  X('seraph-of-embers', 'Seraph of Embers', 'star', 'creature', 9, 9, 9, ['Shield', 'Lifedrain', 'Pierce'], 'heal:5', 'legendary', 'seraph',
    'Shield, Lifedrain, Pierce. Arrival: heal your hero for 5.', 'Even the dawn learned to burn.'),
  X('lantern-keeper', 'Lantern Keeper', 'star', 'creature', 3, 2, 5, ['Regen'], 'shield:3', 'common', 'keeper',
    'Regen. Arrival: your hero gains 3 Shield.', 'Every light in the court is her round.'),
  X('gilded-archer', 'Gilded Archer', 'star', 'creature', 3, 4, 3, ['Pierce'], 'dmg:1:target', 'rare', 'archer',
    'Pierce. Arrival: deal 1 damage to a creature.', 'Golden arrows, court prices.'),
  X('solar-flare', 'Solar Flare', 'star', 'spell', 4, 0, 0, [], 'dmg:3:all-enemy', 'rare', 'star',
    'Deal 3 damage to all enemy creatures.', 'The sun, briefly, is a weapon.'),
  X('dawn-rally', 'Dawn Rally', 'star', 'spell', 4, 0, 0, [], 'rally:1/1', 'rare', 'star',
    'Your creatures gain +1/+1. (Rally!)', 'Stand up. The light is watching.'),
  X('starfall-decree', 'Starfall Decree', 'star', 'spell', 6, 0, 0, [], 'destroy+shield:4', 'epic', 'star',
    'Destroy a creature. Your hero gains 4 Shield.', 'Judgment, with a safety net.'),
  X('dawn-bell', 'Dawn Bell', 'star', 'relic', 3, 0, 0, [], 'relic:dawnbell', 'rare', 'bell',
    'Relic: heal your hero for 2 at the start of your turn.', 'It rings the court awake. Underwater. Somehow.'),

  // ---- Court: the Gilded Arcade (intrigue + Echo) ------------------------
  X('arcade-broker', 'Arcade Broker', 'court', 'creature', 2, 2, 3, ['Echo'], 'draw:1', 'common', 'broker',
    'Echo. Arrival: draw a card.', 'Every deal in the arcade pays him twice.'),
  X('mask-duelist', 'Mask Duelist', 'court', 'creature', 4, 5, 5, ['Ward'], '', 'rare', 'duelist',
    'Ward.', 'Nobody knows her face. Everybody knows her record.'),
  X('vault-golem', 'Vault Golem', 'court', 'creature', 6, 4, 10, ['Guard', 'Thorns'], '', 'epic', 'golem',
    'Guard, Thorns.', 'The treasury grew legs and opinions.'),
  X('grand-arbiter', 'Grand Arbiter', 'court', 'creature', 8, 7, 9, ['Guard', 'Ward'], 'discard:1+draw:2', 'legendary', 'judge',
    'Guard, Ward. Arrival: enemy discards a card; draw 2.', 'His gavel is the loudest sound in the deep.'),
  X('gilded-herald', 'Gilded Herald', 'court', 'creature', 3, 3, 4, ['Swift'], 'energy:1', 'rare', 'herald',
    'Swift. Arrival: gain 1 Energy this turn.', 'Announcements at a gallop.'),
  X('court-alchemist', 'Court Alchemist', 'court', 'creature', 4, 3, 5, [], 'siphon:2', 'rare', 'alchemist',
    'Arrival: drain 2 Life from the enemy hero; heal yourself for 2.', 'Turns lead into gold and rivals into patients.'),
  X('second-mask', 'The Second Mask', 'court', 'spell', 3, 0, 0, [], 'draw:2+energy:1', 'rare', 'mask',
    'Draw 2 cards. Gain 1 Energy this turn.', 'Everyone at court wears two.'),
  X('gilded-verdict', 'Gilded Verdict', 'court', 'spell', 5, 0, 0, [], 'destroy', 'epic', 'scroll',
    'Destroy a creature.', 'Appeals are heard at the bottom of the sea.'),
];

// ---- 4 Trial rivals (12 rivals total with the campaign ladder) ----------
// They hold the outer districts and duel with expansion decks built around
// the new keywords. `face` reuses the portrait painter's archetypes.
GT.TRIAL_RIVALS = [
  { id: 'forge-mother', name: 'Forge-Mother Ilsa', title: 'Keeper of the Foundry', suit: 'ember', hp: 32, skill: 3,
    hue: '#ff7a3c', face: 'queen', taunt: 'Mind the sparks, challenger. They mind you.',
    winLine: 'Hah! The forge respects you.', loseLine: 'Back to the slag heap with you.',
    deck: ['slag-pup','slag-pup','furnace-sprite','furnace-sprite','ember-lancer','ember-lancer','spark-swarm','cinder-bishop','foundry-foreman','foundry-foreman','backdraft','backdraft','molten-edict','magma-hydra','kiln-golem','pyre-knight','forge-heart','court-ignition','ashen-duchess','solar-drake','firestorm'] },
  { id: 'mirror-warden', name: 'Warden of Mirrors', title: 'Guardian of the Mirror Pools', suit: 'tide', hp: 34, skill: 3,
    hue: '#38b6e8', face: 'seraph', taunt: 'Which of us is the reflection? Duel and see.',
    winLine: 'The mirrors… applaud you.', loseLine: 'You fought yourself. And lost.',
    deck: ['pool-sprite','pool-sprite','mirror-eel','mirror-eel','harbour-crab','harbour-crab','tide-oracle','tide-oracle','reef-lancer','drowned-choir','still-water','still-water','riptide','abyssal-judge','coral-golem','pearl-oracle','compass-rose','drown-the-court','mother-of-pearls','tidal-matriarch','undertow'] },
  { id: 'hedge-witch', name: 'Mother Hedgewick', title: 'Witch of the Thornwild', suit: 'thorn', hp: 36, skill: 4,
    hue: '#5fce62', face: 'elder', taunt: 'Come in, dear. The hedge is hungry.',
    winLine: 'Ooh, a sharp one. The hedge likes you.', loseLine: 'Compost, dear. Lovely compost.',
    deck: ['briar-pup','briar-pup','moss-golem','moss-golem','rose-duelist','rose-duelist','venom-bloom','thorn-matriarch','spore-shaman','overgrow','overgrow','thorn-cage','elder-stag','grove-keeper','venom-dancer','thornmail-crown','heartwood-blessing','queen-of-hedges','rose-queen','regrowth','elder-treant'] },
  { id: 'dawn-arbiter', name: 'Arbiter of Dawn', title: 'Voice of the Dawn Steps', suit: 'star', hp: 38, skill: 4, boss: true,
    hue: '#ffd94d', face: 'king', taunt: 'The dawn has weighed you. Now prove it wrong.',
    winLine: 'The light… bows to a new champion.', loseLine: 'Judged. Found wanting. Dismissed.',
    deck: ['dawn-sprite','dawn-sprite','lantern-keeper','dawn-bishop','gilded-archer','star-lancer','star-lancer','eclipse-knight','eclipse-knight','dawn-rally','solar-flare','comet-herald','gilded-sentinel','oracle-of-eclipses','dawn-bell','starfall-decree','grand-arbiter','seraph-of-embers','seraph','cometfall-salvo','fallen-star'] },
];

// All twelve rivals: the 8 campaign duelists plus the 4 Trial rivals.
GT.RIVALS = GT.OPPONENTS.concat(GT.TRIAL_RIVALS);

// ---- 12 Districts of the Sunken Court (Ascension Trials arenas) ---------
// Each district pairs one rival with a rule. `rule` is enforced by hooks in
// engine.js (turn-start effects, effAtk) and by GT.applyDistrict below
// (opening modifiers). Rules are symmetric or favour the challenger only
// where the text says so — the rival's Life total is the real difficulty.
GT.DISTRICTS = [
  { id: 'foundry', name: 'The Foundry', suit: 'ember', rival: 8, rule: 'ember-rain',
    text: 'Ember Rain: the active hero takes 1 damage at turn start.' },
  { id: 'mirror-pools', name: 'The Mirror Pools', suit: 'tide', rival: 9, rule: 'mirror',
    text: 'Still Reflections: both heroes start with 6 Shield.' },
  { id: 'thornwild', name: 'The Thornwild', suit: 'thorn', rival: 10, rule: 'thornwild',
    text: 'Wild Growth: your Guard creatures have +0/+3.' },
  { id: 'dawn-steps', name: 'The Dawn Steps', suit: 'star', rival: 11, rule: 'dawn',
    text: 'First Light: the active hero heals 1 at turn start.' },
  { id: 'gilded-arcade', name: 'The Gilded Arcade', suit: 'court', rival: 5, rule: 'arcade',
    text: 'High Stakes: both duelists draw an extra card each turn.' },
  { id: 'sunken-market', name: 'The Sunken Market', suit: 'court', rival: 1, rule: 'market',
    text: 'Opening Bell: you start with +1 Energy crystal.' },
  { id: 'coral-cathedral', name: 'The Coral Cathedral', suit: 'tide', rival: 4, rule: 'cathedral',
    text: 'Sanctuary: your hero starts with +6 Life and 4 Shield.' },
  { id: 'rose-gardens', name: 'The Rose Gardens', suit: 'thorn', rival: 6, rule: 'gardens',
    text: 'Regrowth: your creatures mend 1 at your turn start.' },
  { id: 'kiln-yards', name: 'The Kiln Yards', suit: 'ember', rival: 2, rule: 'kiln',
    text: 'Hot Iron: your creatures have +1 Attack.' },
  { id: 'star-observatory', name: 'The Star Observatory', suit: 'star', rival: 3, rule: 'observatory',
    text: 'Clear Skies: you start with two extra cards.' },
  { id: 'drowned-library', name: 'The Drowned Library', suit: 'tide', rival: 7, rule: 'library',
    text: 'Deep Reading: draw an extra card at your turn start.' },
  { id: 'throne-approach', name: 'The Throne Approach', suit: 'court', rival: 11, rule: 'throne',
    text: 'The Long Climb: the rival starts at +8 Life; you start with 8 Shield.' },
];

// Apply a district's opening modifiers to a fresh duel (turn-start rules
// are handled in engine.js via duel.districtRule).
GT.applyDistrict = function (duel, district) {
  duel.district = district;
  duel.districtRule = district.rule;
  const P = duel.player, E = duel.enemy;
  if (district.rule === 'mirror') { P.shield += 6; E.shield += 6; }
  if (district.rule === 'market') { P.maxEnergy += 1; }
  if (district.rule === 'cathedral') { P.hp += 6; P.maxHp += 6; P.shield += 4; }
  if (district.rule === 'observatory') { GT.drawCard(duel, P, true); GT.drawCard(duel, P, true); }
  if (district.rule === 'throne') { E.hp += 8; E.maxHp += 8; P.shield += 8; }
  if (district.rule === 'kiln') P.districtAtk = 1;
  if (district.rule === 'thornwild') P.districtGuardHp = 3;
  GT.log(duel, '🏛️', district.name + ' — ' + district.text);
};

// ---- 16 new relics (24 total) --------------------------------------------
// Every passive is wired into engine.js/state.js by id; see the relic hooks
// in damageHero, startTurn, effAtk/effMaxHp and newDuel.
GT.EXPANSION_RELICS = [
  { id: 'relic-forge', name: 'Forge Heart', suit: 'ember', price: 85, text: 'Your Swift creatures have +1 Attack.', icon: '🔥' },
  { id: 'relic-compass', name: 'Compass Rose', suit: 'tide', price: 80, text: 'Start each duel with two extra cards.', icon: '🧭' },
  { id: 'relic-thornmail', name: 'Thornmail Crown', suit: 'thorn', price: 90, text: 'When your hero is struck, the enemy hero takes 2.', icon: '👑' },
  { id: 'relic-dawnbell', name: 'Dawn Bell', suit: 'star', price: 85, text: 'Heal your hero for 2 at the start of your turn.', icon: '🔔' },
  { id: 'relic-banner', name: 'War Banner', suit: 'court', price: 95, text: 'Your creatures have +1 Attack while you control 3+.', icon: '🚩' },
  { id: 'relic-coralplate', name: 'Coral Plate', suit: 'tide', price: 75, text: 'Your creatures have +0/+1.', icon: '🪸' },
  { id: 'relic-bulwark', name: 'Pearl Bulwark', suit: 'tide', price: 70, text: 'Start each duel with 6 Shield.', icon: '🦪' },
  { id: 'relic-secondheart', name: 'Second Heart', suit: 'court', price: 95, text: '+10 maximum Life in every duel.', icon: '💖' },
  { id: 'relic-venomvial', name: 'Venom Vial', suit: 'thorn', price: 100, text: 'Your creatures have Venom when they attack.', icon: '🧪' },
  { id: 'relic-mirror', name: 'Mirror Aegis', suit: 'star', price: 90, text: 'Gain 2 Shield at the start of your turn.', icon: '🪞' },
  { id: 'relic-ledger', name: 'Tide Ledger', suit: 'tide', price: 95, text: 'Draw an extra card each turn (stacks).', icon: '📒' },
  { id: 'relic-emberheart', name: 'Ember Heart', suit: 'ember', price: 90, text: 'The enemy hero takes 1 at your turn start.', icon: '❤️‍🔥' },
  { id: 'relic-treasury', name: 'Sunken Treasury', suit: 'court', price: 85, text: 'Gain +1 Energy each turn.', icon: '🏦' },
  { id: 'relic-guardian', name: 'Guardian’s Oath', suit: 'star', price: 80, text: 'Your Guard creatures have +0/+3.', icon: '⚜️' },
  { id: 'relic-abacus', name: 'Gilded Abacus', suit: 'court', price: 65, text: 'Win 50% more gold from duels.', icon: '🧮' },
  { id: 'relic-choirbell', name: 'Choir Bell', suit: 'tide', price: 80, text: 'Your creatures mend 1 at your turn start.', icon: '🎐' },
];

// ---- register everything into the live pools ------------------------------
for (const c of GT.EXPANSION_CARDS) { GT.CARDS.push(c); GT.CARD_BY_ID[c.id] = c; }
for (const r of GT.EXPANSION_RELICS) GT.RELICS.push(r);
GT.KEYWORDS.push(
  ['Pierce', 'Excess attack damage spills onto the enemy hero.'],
  ['Thorns', 'Attackers wound themselves for 2 on this creature.'],
  ['Regen', 'Mends 2 Health at the start of its owner’s turn.'],
  ['Ward', 'Enemy spells cannot choose it while another target lives.'],
  ['Echo', 'The first time it dies, it returns to its owner’s hand.'],
  ['Rally', 'A spell or arrival that strengthens all your creatures at once.'],
  ['Districts', 'Ascension Trials: 12 arenas, each with a rule that bends the duel.'],
);

// A 30-card Trials deck mixing v2 Resonance anchors with expansion cards,
// so the new mode shows off the whole 112-card pool.
GT.TRIALS_DECK = [
  'ember-sprite','furnace-sprite','ember-lancer','pyre-knight','solar-drake',
  'pool-sprite','mirror-eel','harbour-crab','tide-oracle','tidal-matriarch',
  'briar-pup','moss-golem','rose-duelist','grove-keeper','queen-of-hedges',
  'dawn-sprite','star-lancer','eclipse-knight','dawn-rally','seraph-of-embers',
  'arcade-broker','mask-duelist','gilded-herald','second-mask','grand-arbiter',
  'backdraft','still-water','overgrow','forge-heart','compass-rose',
];

// Headline counts, shown on the title screen and in the README. Computed,
// never hand-typed, so the advertising can never drift from the truth.
GT.COUNTS = {
  cards: GT.CARDS.length,
  rivals: GT.RIVALS.length,
  districts: GT.DISTRICTS.length,
  relics: GT.RELICS.length,
};
