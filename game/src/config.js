// Shared constants for The Last Light, a point and click adventure about lighting a
// lighthouse before dawn. One logical screen, 1280 by 720, painted on a canvas.
export const W = 1280;
export const H = 720;
export const STEP = 1 / 60;
export const SAVE_KEY = 'last-light-save-v1';
export const GROUND_Y = 560;
export const WALK_SPEED = 260;
export const PLAYER_HOME_X = 640;

// The dawn deadline is flavour, not a fail state: the speedrun achievement is measured
// against real elapsed play time instead.
export const SPEEDRUN_SECONDS = 8 * 60;

// How long a dialogue line stays on screen, in seconds.
export const DIALOGUE_SECONDS = 5.5;
export const TOAST_SECONDS = 4;

export const CHAPTERS = [
  { id: 'cottage', name: 'Chapter 1 — The Cottage', sub: 'Gather what the lamp needs' },
  { id: 'cliff', name: 'Chapter 2 — The Cliff Path', sub: 'Raise the crate with the winch' },
  { id: 'lighthouse', name: 'Chapter 3 — The Lamp Room', sub: 'Light the beacon before dawn' },
];

// Every puzzle step the game counts toward the progress bar: 5 in the cottage
// (key, oil, matches, wick, door), 5 on the cliff (gear, rope, gear fitted, rope
// fitted, prism) and 5 in the lamp room (oiled wick, wick fitted, lamp lit, prism
// set, beacon lit).
export const TASK_TOTAL = 15;
