// Dialogue: one line at a time in the box above the inventory strip. `say` replaces the
// current line; `hintFor` gives the contextual hint for the chapter and puzzle state.
import { DIALOGUE_SECONDS } from './config.js';

export function say(state, speaker, text) {
  state.dialogue = { speaker, text, left: DIALOGUE_SECONDS };
}

export function clearDialogue(state) {
  state.dialogue = null;
}

/** The hint for where the player is stuck, in story order. */
export function hintFor(state) {
  const f = state.flags;
  if (state.chapter === 0) {
    if (!f.keyTaken) return 'Marlowe: "The door key is in the drawer by the fire, Wren. I keep losing it there."';
    if (!f.oilTaken) return 'Marlowe: "Lamp oil sits on the shelf above the table. The lamp drinks a lot."';
    if (!f.wickTaken) return 'Marlowe: "A fresh wick lies on the table. Soak it in oil before it goes in the lamp."';
    if (!f.matchesTaken) return 'Marlowe: "Matches, on the table. Dry ones. The damp box is useless."';
    if (!f.doorUnlocked) return 'Marlowe: "The brass key opens the lighthouse door. Out, then up the cliff path."';
    return 'Marlowe: "Up the cliff path, Wren. The winch at the top has not turned in years."';
  }
  if (state.chapter === 1) {
    if (!f.gearTaken) return 'Pip: "KRAA! Shiny cog in the wrecked cart, down the path. KRAA!"';
    if (!f.ropeTaken) return 'Pip: "Rope in the old fishing net. Gulls know rope. KRAA!"';
    if (!f.winchFixed) return 'Pip: "Winch needs a gear AND rope, both. Then it lifts the crate. KRAA!"';
    if (!f.prismTaken) return 'Pip: "The crate is up! The glass inside is the lighthouse lens. Take it. KRAA!"';
    return 'Pip: "Through the gate, up the tower. Light it before dawn, little keeper. KRAA!"';
  }
  if (!f.lampLit) return 'The logbook: "Soak the wick in oil, fit it in the lamp, then strike a match. In that order."';
  if (!f.prismInstalled) return 'The logbook: "The lens housing is empty. The prism from the crate belongs there."';
  if (!f.beaconLit) return 'The logbook: "Lamp lit, lens set — pull the beacon switch and the light goes out to sea."';
  return 'The light is lit. Dawn can come now.';
}
