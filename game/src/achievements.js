// Eight achievements, shown as toasts when they unlock and listed on the ending screen.
export const ACHIEVEMENTS = [
  { id: 'first', name: 'First Find', desc: 'Pick up your first object.' },
  { id: 'keymaster', name: 'Keymaster', desc: 'Unlock the lighthouse door.' },
  { id: 'tinkerer', name: 'Tinkerer', desc: 'Repair the cliff winch.' },
  { id: 'lamp', name: 'Lamp Lit', desc: 'Light the lamp with the oiled wick.' },
  { id: 'prism', name: 'Prism Set', desc: 'Seat the prism in the lens housing.' },
  { id: 'dawn', name: 'Dawn Breaker', desc: 'Light the beacon before dawn.' },
  { id: 'swift', name: 'Swift Keeper', desc: 'Finish in under 8 minutes.' },
  { id: 'nohints', name: 'No Hints Needed', desc: 'Finish without asking for a hint.' },
];

export function unlockAchievement(state, id) {
  if (state.achievements[id]) return false;
  state.achievements[id] = true;
  const def = ACHIEVEMENTS.find((a) => a.id === id);
  if (def) state.toasts.push({ title: `Achievement — ${def.name}`, text: def.desc, left: 4 });
  return true;
}

export function achievementCount(state) {
  return ACHIEVEMENTS.filter((a) => state.achievements[a.id]).length;
}
