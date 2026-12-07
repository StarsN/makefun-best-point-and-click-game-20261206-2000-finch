// Every object Wren can carry. Icons are drawn procedurally by render.js from `icon`.
// `combine` names the recipe that turns two carried items into a third.
export const ITEMS = {
  key: { name: 'Brass Key', icon: 'key', desc: 'Heavy, warm from the fire. It fits the lighthouse door.' },
  oil: { name: 'Oil Can', icon: 'oil', desc: 'Lamp oil, half full. Smells of whale and rain.' },
  matches: { name: 'Matches', icon: 'matches', desc: 'A dry box of matches. Strike carefully.' },
  wick: { name: 'Lamp Wick', icon: 'wick', desc: 'A clean cotton wick, trimmed and ready.' },
  gear: { name: 'Brass Gear', icon: 'gear', desc: 'A cog from the wrecked cart. Still true.' },
  rope: { name: 'Coiled Rope', icon: 'rope', desc: 'Salt-stiff rope, strong enough for a crate.' },
  prism: { name: 'Glass Prism', icon: 'prism', desc: 'Cut glass that catches even starlight.' },
  oiledWick: { name: 'Oiled Wick', icon: 'oiledWick', desc: 'Wick soaked in lamp oil. Ready for the lamp.' },
};

// Combine recipes: [first, second] -> result. Order does not matter.
export const RECIPES = [
  { a: 'wick', b: 'oil', result: 'oiledWick', line: 'You soak the wick in oil until it drinks no more. An oiled wick — ready for the lamp.' },
];

export function findRecipe(a, b) {
  return RECIPES.find((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a)) || null;
}

export function itemName(id) {
  return ITEMS[id] ? ITEMS[id].name : id;
}
