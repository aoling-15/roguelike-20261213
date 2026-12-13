// state.js — run state: the serialisable truth of one climb (HP, gold, deck,
// relics, map position, stats). Rendering never owns this; combat mutates a
// combat object and writes HP back here when the fight ends.

import { makeRng, hashSeed } from './random.js';
import { starterDeck } from './cards.js';
import { generateMap } from './map.js';

export function newRun(seedText) {
  const seed = seedText || String(Math.floor(Math.random() * 900000) + 100000);
  const rng = makeRng(hashSeed(seed));
  return {
    seed,
    rng,
    hp: 80,
    maxHp: 80,
    gold: 99,
    deck: starterDeck(),
    relics: ['emberCharm'], // the witch's starting keepsake
    map: generateMap(rng),
    currentNode: null,
    floor: 0,
    stats: { kills: 0, combats: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0 },
    phoenixUsed: false,
  };
}

export function score(run, won) {
  return Math.max(0,
    run.floor * 120 + run.stats.kills * 30 + run.stats.combats * 40 +
    run.gold + run.hp * 2 + (won ? 1000 : 0));
}
