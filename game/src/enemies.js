// enemies.js — enemy definitions: HP, silhouette kind (render draws the SVG),
// colour, and intent patterns. Combat cycles the pattern and shows the next
// intent above the enemy so the player can plan around it.
//
// Intent kinds: attack {dmg,hits} · defend {block} · buff {str} ·
// debuff {weak|vuln|frail} · summon {id} · burn {burn} (applies Burn to you)

export const ENEMIES = {
  cinderImp: {
    name: 'Cinder Imp', kind: 'imp', color: '#e25822', hp: [18, 24], tier: 1,
    pattern: [
      { kind: 'attack', dmg: 6 }, { kind: 'attack', dmg: 4, hits: 2 },
      { kind: 'debuff', weak: 1 }, { kind: 'attack', dmg: 8 },
    ],
  },
  ashHound: {
    name: 'Ash Hound', kind: 'hound', color: '#8a6d5a', hp: [22, 30], tier: 1,
    pattern: [
      { kind: 'attack', dmg: 7 }, { kind: 'buff', str: 2 },
      { kind: 'attack', dmg: 5, hits: 2 }, { kind: 'attack', dmg: 9 },
    ],
  },
  sootBat: {
    name: 'Soot Bat', kind: 'bat', color: '#5a4a7a', hp: [14, 19], tier: 1,
    pattern: [
      { kind: 'attack', dmg: 3, hits: 3 }, { kind: 'attack', dmg: 6 },
      { kind: 'debuff', frail: 1 },
    ],
  },
  emberCultist: {
    name: 'Ember Cultist', kind: 'cultist', color: '#b03a2e', hp: [26, 34], tier: 1,
    pattern: [
      { kind: 'buff', str: 3 }, { kind: 'attack', dmg: 7 },
      { kind: 'attack', dmg: 10 }, { kind: 'burn', burn: 2 },
    ],
  },
  slagGolem: {
    name: 'Slag Golem', kind: 'golem', color: '#6e7b8b', hp: [40, 48], tier: 2,
    pattern: [
      { kind: 'attack', dmg: 11 }, { kind: 'defend', block: 12 },
      { kind: 'attack', dmg: 14 }, { kind: 'debuff', vuln: 1 },
    ],
  },
  wraith: {
    name: 'Cinder Wraith', kind: 'wraith', color: '#7fd4d9', hp: [27, 34], tier: 2,
    pattern: [
      { kind: 'debuff', weak: 1 }, { kind: 'attack', dmg: 6, hits: 2 },
      { kind: 'attack', dmg: 12 }, { kind: 'defend', block: 9 },
    ],
  },
  pyreKnight: {
    name: 'Pyre Knight', kind: 'knight', color: '#c9a227', hp: [36, 44], tier: 2,
    pattern: [
      { kind: 'attack', dmg: 9 }, { kind: 'defend', block: 10 },
      { kind: 'attack', dmg: 7, hits: 2 }, { kind: 'buff', str: 2 },
    ],
  },
  magmaSerpent: {
    name: 'Magma Serpent', kind: 'serpent', color: '#d35400', hp: [32, 40], tier: 2,
    pattern: [
      { kind: 'burn', burn: 3 }, { kind: 'attack', dmg: 10 },
      { kind: 'attack', dmg: 4, hits: 3 }, { kind: 'attack', dmg: 13 },
    ],
  },
  // ---- elites -------------------------------------------------------------
  furnaceBrute: {
    name: 'Furnace Brute', kind: 'brute', color: '#922b21', hp: [76, 86], tier: 3, elite: true,
    pattern: [
      { kind: 'attack', dmg: 13 }, { kind: 'buff', str: 3 },
      { kind: 'attack', dmg: 8, hits: 2 }, { kind: 'attack', dmg: 18 },
      { kind: 'defend', block: 14 },
    ],
  },
  ashMatriarch: {
    name: 'Ash Matriarch', kind: 'witch', color: '#884ea0', hp: [64, 74], tier: 3, elite: true,
    pattern: [
      { kind: 'summon', id: 'cinderImp' }, { kind: 'debuff', weak: 1 },
      { kind: 'attack', dmg: 9, hits: 2 }, { kind: 'burn', burn: 3 },
      { kind: 'attack', dmg: 15 },
    ],
  },
  // ---- boss ---------------------------------------------------------------
  cinderSovereign: {
    name: 'The Cinder Sovereign', kind: 'sovereign', color: '#e67e22', hp: [148, 148], tier: 4, boss: true,
    pattern: [
      { kind: 'attack', dmg: 12, hits: 2 }, { kind: 'summon', id: 'sootBat' },
      { kind: 'burn', burn: 4 }, { kind: 'attack', dmg: 18 },
      { kind: 'defend', block: 18 }, { kind: 'debuff', vuln: 1 },
    ],
    enragePattern: [
      { kind: 'attack', dmg: 9, hits: 3 }, { kind: 'attack', dmg: 21 },
      { kind: 'buff', str: 3 }, { kind: 'burn', burn: 4 },
      { kind: 'attack', dmg: 14, hits: 2 },
    ],
  },
};

// Encounter composition by floor band. Returns enemy ids for a node type.
export function encounterFor(rng, floor, nodeType) {
  if (nodeType === 'boss') return ['cinderSovereign'];
  if (nodeType === 'elite') return [rng.pick(['furnaceBrute', 'ashMatriarch'])];
  const t1 = ['cinderImp', 'ashHound', 'sootBat', 'emberCultist'];
  const t2 = ['slagGolem', 'wraith', 'pyreKnight', 'magmaSerpent'];
  if (floor <= 1) return rng.chance(0.5) ? [rng.pick(t1)] : [rng.pick(t1), rng.pick(t1)];
  if (floor <= 4) return rng.weighted([
    [[rng.pick(t1), rng.pick(t1)], 3],
    [[rng.pick(t2)], 2],
    [[rng.pick(t1), rng.pick(t1), rng.pick(t1)], 1],
  ]);
  if (floor <= 8) return rng.weighted([
    [[rng.pick(t2), rng.pick(t1)], 3],
    [[rng.pick(t2)], 1],
    [[rng.pick(t1), rng.pick(t1), rng.pick(t1)], 2],
  ]);
  return rng.weighted([
    [[rng.pick(t2), rng.pick(t2)], 3],
    [[rng.pick(t2), rng.pick(t1), rng.pick(t1)], 2],
  ]);
}

// Intent display: icon + number the player plans around.
export function intentLabel(intent, enemy) {
  if (!intent) return { icon: '?', text: '' };
  switch (intent.kind) {
    case 'attack': {
      const per = Math.max(0, intent.dmg + (enemy.str || 0));
      return { icon: '⚔', text: intent.hits > 1 ? `${per}×${intent.hits}` : `${per}` };
    }
    case 'defend': return { icon: '🛡', text: `${intent.block}` };
    case 'buff': return { icon: '⬆', text: 'STR' };
    case 'debuff': return { icon: '⬇', text: 'HEX' };
    case 'burn': return { icon: '🔥', text: `${intent.burn}` };
    case 'summon': return { icon: '✚', text: 'SUMMON' };
    default: return { icon: '?', text: '' };
  }
}
