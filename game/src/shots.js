// shots.js — deterministic screenshot staging (?shot=cover|map|combat|reward
// &seed=7). Builds a rich mid-run scene with no interaction needed, so the
// four dossier screenshots show the real game at its best: intents, statuses,
// relics, a fanned hand of mixed rarities, a half-climbed map.

import { newRun } from './state.js';
import { makeCard } from './cards.js';
import { createCombat } from './combat.js';
import { gainRelic } from './relics.js';
import { nodeById } from './map.js';

function midRun(seed) {
  const run = newRun(seed);
  run.hp = 58; run.maxHp = 83; run.gold = 214; run.floor = 6;
  run.deck = [
    makeCard('strike', true), makeCard('strike'), makeCard('defend', true), makeCard('defend'),
    makeCard('kindle', true), makeCard('emberBolt'), makeCard('cinderWave'), makeCard('infernoBlade'),
    makeCard('bulwarkBash'), makeCard('shieldWall'), makeCard('battleTrance'), makeCard('hexOfAsh'),
    makeCard('warDrums'), makeCard('pyroclasm'), makeCard('quickJab'), makeCard('meteor'),
  ];
  for (const id of ['ironLocket', 'swiftBoots', 'whetstone', 'goldTooth']) gainRelic(run, id);
  run.hp = 58; // locket heal already counted in the staged numbers
  // mark a plausible climbed path up to floor 6
  let cur = run.map.floors[0][1] || run.map.floors[0][0];
  cur.visited = true;
  while (cur.floor < 6) {
    cur = nodeById(run.map, cur.links[0]);
    cur.visited = true;
  }
  run.currentNode = cur.id;
  run.floor = cur.floor;
  run.stats = { kills: 14, combats: 7, cardsPlayed: 63, damageDealt: 412, goldEarned: 286 };
  return run;
}

export function stageShot(app, shot, seed) {
  const run = midRun(seed || '7');
  app.run = run;
  app.seedDraft = run.seed;
  if (shot === 'cover') {
    app.screen = 'cover';
    app.run = null;
    app.seedDraft = seed || '7';
  } else if (shot === 'map') {
    app.screen = 'map';
  } else if (shot === 'reward') {
    app.screen = 'reward';
    app.reward = {
      gold: 38, relic: 'phoenixFeather', nodeType: 'elite',
      choices: [makeCard('detonate'), makeCard('phoenixForm'), makeCard('ashArmor', true)],
    };
  } else { // combat — the money shot
    app.screen = 'combat';
    const combat = createCombat(run, ['pyreKnight', 'emberCultist', 'sootBat'], 'battle');
    combat.turn = 3;
    combat.energy = 3;
    combat.player.block = 11;
    combat.player.str = 2;
    combat.enemies[0].hp = 31; combat.enemies[0].burn = 4; combat.enemies[0].vuln = 2;
    combat.enemies[0].intent = { kind: 'attack', dmg: 9 };
    combat.enemies[1].hp = 19; combat.enemies[1].burn = 2;
    combat.enemies[1].intent = { kind: 'attack', dmg: 7, hits: 2 };
    combat.enemies[2].hp = 12;
    combat.enemies[2].intent = { kind: 'debuff', frail: 1 };
    combat.hand = [
      makeCard('infernoBlade'), makeCard('defend', true), makeCard('detonate'),
      makeCard('quickJab'), makeCard('meteor'),
    ];
    combat.drawPile = run.deck.slice(0, 7);
    combat.discardPile = run.deck.slice(7, 11);
    combat.exhaustPile = [makeCard('battleFocus')];
    app.combat = combat;
    app.message = 'Turn 3 · Knight is Vulnerable and Burning — Detonate would deal 12!';
  }
}
