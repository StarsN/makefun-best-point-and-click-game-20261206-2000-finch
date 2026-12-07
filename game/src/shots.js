// Screenshot staging: each shot sets the world to a real, reachable game state and
// returns the screen to draw over it. The frame is what a short game really looks like;
// the same seed always gives the same frame. The renderer paints with a fixed clock in
// shot mode, so the pictures are deterministic.
import { SCREEN_ENDING, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { say } from './dialogue.js';

function base(world, chapter) {
  world.reset();
  const state = world.state;
  state.chapter = chapter;
  state.player.x = 640;
  state.player.targetX = 640;
  return state;
}

export function stageShot(name, world) {
  if (name === 'cliff') {
    const state = base(world, 1);
    Object.assign(state.flags, {
      keyTaken: true, oilTaken: true, wickTaken: true, matchesTaken: true, doorUnlocked: true,
      gearTaken: true, ropeTaken: true, winchGear: true, winchRope: true, winchFixed: true, crateRaised: true,
    });
    state.tasksDone = 9;
    state.inventory = ['oil', 'wick', 'matches'];
    state.player.x = 280;
    state.player.targetX = 280;
    state.player.facing = 1;
    say(state, 'Pip', '"KRAA! The winch hauls the crate up! The glass inside is the lighthouse lens. Take it. KRAA!"');
    return { screen: SCREEN_PLAY };
  }
  if (name === 'lamp') {
    const state = base(world, 2);
    Object.assign(state.flags, {
      keyTaken: true, oilTaken: true, wickTaken: true, matchesTaken: true, doorUnlocked: true,
      gearTaken: true, ropeTaken: true, winchGear: true, winchRope: true, winchFixed: true, crateRaised: true,
      prismTaken: true, prismInstalled: true, wickInstalled: true,
    });
    state.tasksDone = 13;
    state.inventory = ['matches'];
    state.player.x = 1240;
    state.player.targetX = 1240;
    state.player.facing = -1;
    say(state, 'Wren', 'The wick sits in the lamp, oiled and ready. Strike a match — and the lens is already set.');
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    const state = base(world, 2);
    Object.assign(state.flags, {
      keyTaken: true, oilTaken: true, wickTaken: true, matchesTaken: true, doorUnlocked: true,
      gearTaken: true, ropeTaken: true, winchGear: true, winchRope: true, winchFixed: true, crateRaised: true,
      prismTaken: true, prismInstalled: true, wickInstalled: true, lampLit: true, beaconLit: true,
    });
    state.tasksDone = 15;
    state.elapsed = 372;
    state.finishTime = 372;
    state.finished = true;
    state.achievements = { first: true, keymaster: true, tinkerer: true, lamp: true, prism: true, dawn: true, swift: true, nohints: true };
    return { screen: SCREEN_ENDING };
  }
  // Default: the cover — the cottage mid-play, two objects in the inventory strip,
  // Marlowe speaking, three hotspots glowing.
  const state = base(world, 0);
  Object.assign(state.flags, { keyTaken: true, oilTaken: true });
  state.tasksDone = 2;
  state.inventory = ['key', 'oil'];
  state.selected = 'oil';
  state.player.x = 280;
  state.player.targetX = 280;
  state.player.facing = 1;
  state.focused = { id: 'shelf', x: 470, y: 168, w: 200, h: 92, label: 'Shelf', standX: 570 };
  say(state, 'Marlowe', '"Key in the drawer, oil on the shelf, wick and matches on the table. Soak the wick first."');
  return { screen: SCREEN_PLAY };
}
