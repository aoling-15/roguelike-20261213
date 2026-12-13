// cards.js — every card definition: cost, type, rarity, effect numbers,
// upgrade overrides and flavour. Combat reads these numbers; render reads
// the text. Adding a card = adding one entry here (plus a `special` hook in
// combat.js only if it needs a brand-new mechanic).
//
// Effect fields (all optional): dmg, hits, block, draw, energy, burn,
// allBurn, vuln, weak, str, heal, selfDmg, thorns, power (id), exhaust,
// ethereal, special (named hook in combat.js).

export const RARITY = {
  starter: { label: 'Starter', color: '#9a8b78' },
  common: { label: 'Common', color: '#b8c4d4' },
  uncommon: { label: 'Uncommon', color: '#3fd0c9' },
  rare: { label: 'Rare', color: '#ffc94d' },
};

export const CARDS = {
  // ---- starter deck -------------------------------------------------------
  strike: { name: 'Ember Strike', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy', icon: '🗡', hue: 18, dmg: 6, up: { dmg: 9 } },
  defend: { name: 'Ash Guard', cost: 1, type: 'skill', rarity: 'starter', target: 'self', icon: '🛡', hue: 210, block: 5, up: { block: 8 } },
  kindle: { name: 'Kindle', cost: 1, type: 'skill', rarity: 'starter', target: 'enemy', icon: '🔥', hue: 28, burn: 3, up: { burn: 5 } },

  // ---- common -------------------------------------------------------------
  heavySlash: { name: 'Heavy Slash', cost: 2, type: 'attack', rarity: 'common', target: 'enemy', icon: '⚔', hue: 8, dmg: 14, up: { dmg: 19 } },
  quickJab: { name: 'Quick Jab', cost: 0, type: 'attack', rarity: 'common', target: 'enemy', icon: '✦', hue: 45, dmg: 4, up: { dmg: 6 } },
  emberBolt: { name: 'Ember Bolt', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', icon: '☄', hue: 24, dmg: 7, burn: 2, up: { dmg: 9, burn: 3 } },
  sparkFlurry: { name: 'Spark Flurry', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', icon: '✧', hue: 38, dmg: 3, hits: 3, up: { dmg: 4 } },
  cinderWave: { name: 'Cinder Wave', cost: 1, type: 'attack', rarity: 'common', target: 'all', icon: '🌊', hue: 16, dmg: 5, allBurn: 1, up: { dmg: 7, allBurn: 2 } },
  shieldWall: { name: 'Shield Wall', cost: 2, type: 'skill', rarity: 'common', target: 'self', icon: '🧱', hue: 205, block: 14, up: { block: 18 } },
  sidestep: { name: 'Sidestep', cost: 1, type: 'skill', rarity: 'common', target: 'self', icon: '💨', hue: 190, block: 6, draw: 1, up: { block: 8 } },
  shrugOff: { name: 'Shrug It Off', cost: 1, type: 'skill', rarity: 'common', target: 'self', icon: '🪨', hue: 220, block: 8, up: { block: 11 } },
  scorch: { name: 'Scorch', cost: 0, type: 'skill', rarity: 'common', target: 'enemy', icon: '♨', hue: 20, burn: 2, exhaust: true, up: { burn: 4 } },
  battleFocus: { name: 'Battle Focus', cost: 0, type: 'skill', rarity: 'common', target: 'self', icon: '◎', hue: 265, energy: 1, exhaust: true, up: { energy: 2 } },
  intimidate: { name: 'Intimidate', cost: 1, type: 'skill', rarity: 'common', target: 'all', icon: '👁', hue: 275, weak: 1, up: { weak: 2 } },
  expose: { name: 'Expose Weakness', cost: 1, type: 'skill', rarity: 'common', target: 'enemy', icon: '🎯', hue: 340, vuln: 2, up: { vuln: 3 } },

  // ---- uncommon -----------------------------------------------------------
  infernoBlade: { name: 'Inferno Blade', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', icon: '🔱', hue: 12, dmg: 10, burn: 4, up: { dmg: 13, burn: 5 } },
  bulwarkBash: { name: 'Bulwark Bash', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', icon: '🛡', hue: 200, special: 'blockDamage', up: { bonus: 4 } },
  pyroclasm: { name: 'Pyroclasm', cost: 2, type: 'attack', rarity: 'uncommon', target: 'all', icon: '🌋', hue: 14, dmg: 11, up: { dmg: 15 } },
  executioner: { name: 'Executioner', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', icon: '🪓', hue: 350, dmg: 8, special: 'vulnBonus', bonus: 8, up: { dmg: 10, bonus: 12 } },
  detonate: { name: 'Detonate', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', icon: '💥', hue: 30, special: 'detonate', up: { mult: 4 } },
  stoke: { name: 'Stoke the Flames', cost: 1, type: 'skill', rarity: 'uncommon', target: 'enemy', icon: '🪵', hue: 26, special: 'doubleBurn', up: { draw: 1 } },
  hexOfAsh: { name: 'Hex of Ash', cost: 1, type: 'skill', rarity: 'uncommon', target: 'enemy', icon: '☠', hue: 285, vuln: 2, weak: 1, up: { vuln: 3, weak: 2 } },
  warDrums: { name: 'War Drums', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', icon: '🥁', hue: 355, str: 2, power: 'warDrums', up: { str: 3 } },
  flameWard: { name: 'Flame Ward', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', icon: '🧿', hue: 22, thorns: 3, power: 'flameWard', up: { thorns: 5 } },
  stoneSkin: { name: 'Stoneskin', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', icon: '⛰', hue: 150, power: 'stoneSkin', blockPerTurn: 4, up: { blockPerTurn: 6 } },
  battleTrance: { name: 'Battle Trance', cost: 0, type: 'skill', rarity: 'uncommon', target: 'self', icon: '🌀', hue: 250, draw: 3, exhaust: true, up: { draw: 4 } },
  secondWind: { name: 'Second Wind', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', icon: '🍃', hue: 160, special: 'discardDraw', up: { block: 6 } },
  suture: { name: 'Field Suture', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', icon: '✚', hue: 130, heal: 6, exhaust: true, up: { heal: 9 } },
  ashArmor: { name: 'Ashen Armor', cost: 2, type: 'skill', rarity: 'uncommon', target: 'self', icon: '♜', hue: 215, block: 11, draw: 1, up: { block: 15 } },
  recklessCharge: { name: 'Reckless Charge', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', icon: '🐗', hue: 5, dmg: 13, selfDmg: 3, up: { dmg: 17 } },

  // ---- rare ---------------------------------------------------------------
  meteor: { name: 'Call Meteor', cost: 3, type: 'attack', rarity: 'rare', target: 'all', icon: '☄', hue: 32, dmg: 24, exhaust: true, up: { dmg: 32 } },
  cataclysm: { name: 'Cataclysm', cost: 3, type: 'attack', rarity: 'rare', target: 'enemy', icon: '⚡', hue: 45, dmg: 30, up: { dmg: 40 } },
  immolate: { name: 'Immolate', cost: 2, type: 'attack', rarity: 'rare', target: 'all', icon: '🔥', hue: 10, dmg: 16, allBurn: 3, selfDmg: 5, up: { dmg: 20 } },
  bladeDance: { name: 'Blade Dance', cost: 1, type: 'attack', rarity: 'rare', target: 'enemy', icon: '🌀', hue: 320, dmg: 4, hits: 5, up: { dmg: 5 } },
  phoenixForm: { name: 'Phoenix Form', cost: 3, type: 'power', rarity: 'rare', target: 'self', icon: '🦅', hue: 36, power: 'phoenix', up: { cost: 2 } },
  pyreHeart: { name: 'Heart of the Pyre', cost: 2, type: 'power', rarity: 'rare', target: 'self', icon: '♥', hue: 0, power: 'pyre', up: { cost: 1 } },
  fortress: { name: 'Living Fortress', cost: 2, type: 'skill', rarity: 'rare', target: 'self', icon: '🏰', hue: 230, block: 25, up: { block: 32 } },
  timeWarp: { name: 'Time Warp', cost: 0, type: 'skill', rarity: 'rare', target: 'self', icon: '⌛', hue: 275, energy: 2, draw: 2, exhaust: true, up: { draw: 3 } },
  rebirth: { name: 'Rebirth', cost: 2, type: 'skill', rarity: 'rare', target: 'self', icon: '🌅', hue: 48, heal: 15, exhaust: true, up: { heal: 22 } },
  finalSpark: { name: 'Final Spark', cost: 0, type: 'attack', rarity: 'rare', target: 'enemy', icon: '✨', hue: 52, dmg: 6, special: 'burnBonus', up: { dmg: 9 } },
};

let uid = 1;
// A card instance in a deck/hand: definition id + upgrade flag + unique id.
export function makeCard(id, upgraded = false) {
  return { uid: uid++, id, up: upgraded };
}

// Resolved definition for an instance (upgrade overrides merged in).
export function cardDef(inst) {
  const base = CARDS[inst.id];
  if (!inst.up || !base.up) return { ...base, id: inst.id, up: false };
  return { ...base, ...base.up, id: inst.id, up: true, name: base.name + '+' };
}

export function starterDeck() {
  return [
    ...Array.from({ length: 5 }, () => makeCard('strike')),
    ...Array.from({ length: 4 }, () => makeCard('defend')),
    makeCard('kindle'),
  ];
}

// Reward/shop pool by rarity (starter cards never drop).
export function poolByRarity(rarity) {
  return Object.keys(CARDS).filter((id) => CARDS[id].rarity === rarity);
}

// Human-readable rules text built from the numbers, so text can never
// disagree with what combat actually does.
export function cardText(def) {
  const parts = [];
  if (def.special === 'blockDamage') parts.push(`Deal damage equal to your Block${def.bonus ? ` + ${def.bonus}` : ''}.`);
  else if (def.special === 'detonate') parts.push(`Deal damage equal to ${def.mult || 3}× the target's Burn.`);
  else if (def.special === 'doubleBurn') parts.push(`Double the target's Burn.`);
  else if (def.dmg) {
    const who = def.target === 'all' ? ' to ALL enemies' : '';
    parts.push(def.hits > 1 ? `Deal ${def.dmg} damage ${def.hits} times${who}.` : `Deal ${def.dmg} damage${who}.`);
    if (def.special === 'vulnBonus') parts.push(`+${def.bonus} if target is Vulnerable.`);
    if (def.special === 'burnBonus') parts.push(`+1 per Burn on target.`);
  }
  if (def.burn) parts.push(`Apply ${def.burn} Burn.`);
  if (def.allBurn) parts.push(`Apply ${def.allBurn} Burn to ALL enemies.`);
  if (def.block) parts.push(`Gain ${def.block} Block.`);
  if (def.vuln) parts.push(`Apply ${def.vuln} Vulnerable.`);
  if (def.weak) parts.push(`Apply ${def.weak} Weak.`);
  if (def.str) parts.push(`Gain ${def.str} Strength.`);
  if (def.thorns) parts.push(`Attackers take ${def.thorns} damage.`);
  if (def.power === 'stoneSkin') parts.push(`Gain ${def.blockPerTurn} Block each turn.`);
  if (def.power === 'phoenix') parts.push('Each turn: +1 Strength, heal 2.');
  if (def.power === 'pyre') parts.push('Each turn: apply 2 Burn to ALL enemies.');
  if (def.energy) parts.push(`Gain ${def.energy} Energy.`);
  if (def.draw) parts.push(`Draw ${def.draw} card${def.draw > 1 ? 's' : ''}.`);
  if (def.special === 'discardDraw') parts.push('Discard your hand, draw that many cards.');
  if (def.heal) parts.push(`Heal ${def.heal} HP.`);
  if (def.selfDmg) parts.push(`Take ${def.selfDmg} damage.`);
  if (def.exhaust) parts.push('Exhaust.');
  if (def.ethereal) parts.push('Ethereal.');
  return parts.join(' ');
}
