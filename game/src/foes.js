// foes.js — enemies, their telegraphed move patterns, encounter tables
// and the strange events of the Hollow Spire.
//
// A move is one intent the player sees a turn ahead:
//   { kind:'attack', dmg, hits }        { kind:'block', n }
//   { kind:'buff', strength }           { kind:'debuff', status, n }
//   { kind:'attackDebuff', dmg, status, n }
//   { kind:'charge' }                   (does nothing, next hit is huge)

const F = (id, name, art, hue, hp, moves) => ({ id, name, art, hue, hp, moves });

export const FOES = [
  // ---- Act I: The Ember Shallows ----
  F('ash-imp', 'Ash Imp', 'imp', 18, [30, 38], [
    { kind: 'attack', dmg: 6, w: 3 }, { kind: 'attack', dmg: 4, hits: 2, w: 2 },
    { kind: 'debuff', status: 'weak', n: 1, w: 1 }]),
  F('cinder-rat', 'Cinder Rat', 'rat', 28, [24, 30], [
    { kind: 'attack', dmg: 5, w: 3 }, { kind: 'attack', dmg: 3, hits: 3, w: 2 }]),
  F('hollow-acolyte', 'Hollow Acolyte', 'cultist', 270, [34, 42], [
    { kind: 'buff', strength: 2, w: 2, first: true }, { kind: 'attack', dmg: 7, w: 4 }]),
  F('slag-slime', 'Slag Slime', 'slime', 140, [40, 50], [
    { kind: 'attack', dmg: 8, w: 3 }, { kind: 'debuff', status: 'weak', n: 1, w: 2 },
    { kind: 'block', n: 8, w: 1 }]),
  F('ember-bat', 'Ember Bat', 'bat', 330, [26, 32], [
    { kind: 'attack', dmg: 4, hits: 2, w: 3 }, { kind: 'attack', dmg: 9, w: 2 }]),

  // ---- Act II: The Cinder Halls ----
  F('cinder-knight', 'Cinder Knight', 'knight', 210, [52, 62], [
    { kind: 'attack', dmg: 9, w: 3 }, { kind: 'block', n: 12, w: 2 },
    { kind: 'attackDebuff', dmg: 7, status: 'vulnerable', n: 1, w: 2 }]),
  F('pyre-spider', 'Pyre Spider', 'spider', 350, [42, 50], [
    { kind: 'attack', dmg: 6, hits: 2, w: 3 }, { kind: 'debuff', status: 'weak', n: 2, w: 2 },
    { kind: 'attack', dmg: 11, w: 2 }]),
  F('ash-golem', 'Ash Golem', 'golem', 230, [64, 76], [
    { kind: 'charge', w: 2 }, { kind: 'attack', dmg: 16, w: 3, afterCharge: true },
    { kind: 'attack', dmg: 9, w: 2 }]),
  F('veil-witch', 'Veil Witch', 'witch', 285, [44, 52], [
    { kind: 'debuff', status: 'vulnerable', n: 2, w: 2 }, { kind: 'attack', dmg: 10, w: 3 },
    { kind: 'buff', strength: 2, w: 1 }]),
  F('furnace-hound', 'Furnace Hound', 'hound', 12, [46, 54], [
    { kind: 'attack', dmg: 8, hits: 2, w: 3 }, { kind: 'buff', strength: 3, w: 1 },
    { kind: 'attack', dmg: 12, w: 2 }]),

  // ---- Act III: The Hollow Crown ----
  F('obsidian-revenant', 'Obsidian Revenant', 'revenant', 260, [70, 82], [
    { kind: 'attack', dmg: 12, w: 3 }, { kind: 'attack', dmg: 6, hits: 3, w: 2 },
    { kind: 'block', n: 16, w: 2 }]),
  F('starved-oracle', 'Starved Oracle', 'oracle', 310, [58, 68], [
    { kind: 'debuff', status: 'weak', n: 2, w: 2 }, { kind: 'attack', dmg: 13, w: 3 },
    { kind: 'buff', strength: 3, w: 1 }]),
  F('magma-serpent', 'Magma Serpent', 'serpent', 8, [64, 74], [
    { kind: 'attack', dmg: 9, hits: 2, w: 3 },
    { kind: 'attackDebuff', dmg: 11, status: 'burn', n: 2, w: 2 },
    { kind: 'charge', w: 1 }, { kind: 'attack', dmg: 20, w: 2, afterCharge: true }]),
  F('choir-of-teeth', 'Choir of Teeth', 'choir', 345, [54, 64], [
    { kind: 'attack', dmg: 5, hits: 4, w: 3 }, { kind: 'buff', strength: 2, w: 2 },
    { kind: 'attack', dmg: 14, w: 2 }]),

  // ---- Elites ----
  F('furnace-brute', 'Furnace Brute', 'brute', 16, [96, 108], [
    { kind: 'attack', dmg: 14, w: 3 }, { kind: 'charge', w: 2 },
    { kind: 'attack', dmg: 23, w: 3, afterCharge: true }, { kind: 'buff', strength: 3, w: 1 }]),
  F('glass-widow', 'Glass Widow', 'widow', 195, [84, 94], [
    { kind: 'attack', dmg: 7, hits: 3, w: 3 }, { kind: 'debuff', status: 'weak', n: 2, w: 2 },
    { kind: 'attackDebuff', dmg: 11, status: 'vulnerable', n: 2, w: 2 }]),
  F('banner-wraith', 'Banner Wraith', 'wraith', 250, [88, 100], [
    { kind: 'buff', strength: 3, w: 2, first: true }, { kind: 'attack', dmg: 13, w: 4 },
    { kind: 'block', n: 18, w: 1 }]),

  // ---- The boss at the top of the spire ----
  F('mother-of-cinders', 'Mother of Cinders', 'mother', 22, [164, 178], [
    { kind: 'attack', dmg: 12, hits: 2, w: 3 },
    { kind: 'attackDebuff', dmg: 14, status: 'burn', n: 3, w: 2 },
    { kind: 'buff', strength: 3, w: 1 }, { kind: 'block', n: 20, w: 1 },
    { kind: 'charge', w: 2 }, { kind: 'attack', dmg: 25, w: 3, afterCharge: true }]),
];
export const FOE_BY_ID = Object.fromEntries(FOES.map(f => [f.id, f]));

// Encounter pools per act band (0,1,2). Each entry is a list of foe ids.
export const ENCOUNTERS = [
  [['ash-imp'], ['cinder-rat', 'cinder-rat'], ['hollow-acolyte'], ['slag-slime'],
   ['ember-bat', 'ember-bat'], ['ash-imp', 'cinder-rat'], ['hollow-acolyte', 'ember-bat'],
   ['slag-slime', 'ash-imp'], ['cinder-rat', 'ember-bat']],
  [['cinder-knight'], ['pyre-spider', 'ember-bat'], ['ash-golem'], ['veil-witch', 'ash-imp'],
   ['furnace-hound'], ['pyre-spider', 'pyre-spider'], ['cinder-knight', 'ash-imp'],
   ['furnace-hound', 'cinder-rat'], ['ash-golem', 'cinder-rat']],
  [['obsidian-revenant'], ['starved-oracle', 'pyre-spider'], ['magma-serpent'],
   ['choir-of-teeth'], ['obsidian-revenant', 'hollow-acolyte'], ['magma-serpent', 'ember-bat'],
   ['starved-oracle', 'pyre-spider'], ['cinder-knight', 'furnace-hound']],
];
export const ELITES = [['furnace-brute'], ['glass-widow'], ['banner-wraith']];
export const BOSS = ['mother-of-cinders'];

export const ACTS = [
  { name: 'Act I', title: 'The Ember Shallows', sky: ['#2a1220', '#571f1e', '#8a3a1e'] },
  { name: 'Act II', title: 'The Cinder Halls', sky: ['#160f2e', '#3c1a3e', '#6e2438'] },
  { name: 'Act III', title: 'The Hollow Crown', sky: ['#0a0d26', '#1c1a44', '#3e2050'] },
];

// Events: choices resolved by the engine via their `do` key.
export const EVENTS = [
  { id: 'shrine', name: 'Shrine of the First Ember', glyph: 'shrine', hue: 36,
    text: 'A stone bowl still holds a coal from the first fire ever lit in the spire. It pulses like a slow heart.',
    choices: [
      { label: '<b>Kneel</b> — heal 25% of your Max HP', do: 'heal25' },
      { label: '<b>Take the coal</b> — gain 8 Max HP, lose 6 HP now', do: 'maxhp' },
      { label: '<b>Leave</b> — nothing happens', do: 'leave' }] },
  { id: 'forge', name: 'The Forgotten Forge', glyph: 'anvil', hue: 24,
    text: 'The anvil is warm. A hammer hangs in the air, waiting for a hand that left a century ago.',
    choices: [
      { label: '<b>Forge</b> — upgrade a random card in your deck', do: 'upgradeRandom' },
      { label: '<b>Melt down</b> — remove a random card, gain 60 gold', do: 'melt' },
      { label: '<b>Leave</b> — nothing happens', do: 'leave' }] },
  { id: 'pilgrim', name: 'Wounded Pilgrim', glyph: 'pilgrim', hue: 150,
    text: 'A pilgrim with a burned cloak begs for coin to buy passage down. Her pack, though, rattles with something precious.',
    choices: [
      { label: '<b>Give 50 gold</b> — she presses a relic into your hand', do: 'pilgrimRelic', needGold: 50 },
      { label: '<b>Share your rations</b> — heal 10 HP', do: 'heal10' },
      { label: '<b>Walk past</b>', do: 'leave' }] },
  { id: 'mirror', name: 'Mirror Pool', glyph: 'mirror', hue: 195,
    text: 'The pool shows you, a half-second ahead. Your reflection is holding a card you do not own.',
    choices: [
      { label: '<b>Reach in</b> — gain a random rare card, lose 8 HP', do: 'mirrorCard' },
      { label: '<b>Study yourself</b> — upgrade a card of your choice', do: 'upgradeChoice' },
      { label: '<b>Leave</b> — nothing happens', do: 'leave' }] },
  { id: 'sprite', name: 'Ember Sprite', glyph: 'sprite', hue: 44,
    text: 'A sprite made of sparks dances around your lantern, giggling in tiny pops and crackles.',
    choices: [
      { label: '<b>Play along</b> — gain a random potion and 30 gold', do: 'spriteGift' },
      { label: '<b>Catch it</b> — gain a random uncommon card', do: 'spriteCard' },
      { label: '<b>Shoo it away</b>', do: 'leave' }] },
  { id: 'gambler', name: 'The Ash Gambler', glyph: 'dice', hue: 275,
    text: 'A figure of packed ash shuffles three cups. "Double or nothing, warden. The spire loves a wager."',
    choices: [
      { label: '<b>Wager 40 gold</b> — 55% chance to win 90 gold', do: 'gamble', needGold: 40 },
      { label: '<b>Ask about the road</b> — heal 6 HP', do: 'heal6' },
      { label: '<b>Leave</b> — nothing happens', do: 'leave' }] },
];
