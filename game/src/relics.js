// relics.js — passive treasures with real hooks. Combat/state check
// hasRelic(run, id) at the moment the effect triggers; render shows them in
// the HUD bar with these descriptions as tooltips.

export const RELICS = {
  emberCharm: { name: 'Ember Charm', icon: '🔥', desc: 'At the start of combat, apply 2 Burn to ALL enemies.' },
  ironLocket: { name: 'Iron Locket', icon: '♥', desc: '+8 Max HP. Heal 8 HP when obtained.' },
  swiftBoots: { name: 'Swift Boots', icon: '🥾', desc: 'Draw 1 extra card on the first turn of combat.' },
  bloodVial: { name: 'Blood Vial', icon: '🧪', desc: 'Heal 2 HP after each combat.' },
  whetstone: { name: 'Whetstone', icon: '🪨', desc: 'Your Attacks deal +1 damage.' },
  turtleShell: { name: 'Turtle Shell', icon: '🐢', desc: 'Start each combat with 8 Block.' },
  goldTooth: { name: 'Gold Tooth', icon: '🦷', desc: 'Gain 25% more Gold from combat.' },
  energyCrystal: { name: 'Energy Crystal', icon: '💎', desc: 'Gain +1 Energy every turn.' },
  thornCloak: { name: 'Thorn Cloak', icon: '🌵', desc: 'When an enemy hits you, it takes 3 damage.' },
  phoenixFeather: { name: 'Phoenix Feather', icon: '🪶', desc: 'The first time you would die, revive at 50% HP instead.' },
  scholarLens: { name: 'Scholar Lens', icon: '🔍', desc: 'Card rewards offer 1 extra choice.' },
  kindlingBag: { name: 'Kindling Bag', icon: '🪵', desc: 'Your cards apply +1 Burn.' },
  luckyCoin: { name: 'Lucky Coin', icon: '🪙', desc: 'Shop prices are 20% cheaper.' },
  warBanner: { name: 'War Banner', icon: '🚩', desc: 'Start each combat with 1 Strength.' },
};

export function hasRelic(run, id) {
  return run.relics.includes(id);
}

// A relic the player doesn't own yet, or null when they own them all.
export function randomRelic(rng, run) {
  const pool = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
  return pool.length ? rng.pick(pool) : null;
}

export function gainRelic(run, id) {
  if (!id || run.relics.includes(id)) return;
  run.relics.push(id);
  if (id === 'ironLocket') { run.maxHp += 8; run.hp = Math.min(run.maxHp, run.hp + 8); }
}
