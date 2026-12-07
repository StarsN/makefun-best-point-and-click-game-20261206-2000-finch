// Every hotspot's behaviour: what happens when Wren uses it, with an item or bare-handed.
// Mutates state, speaks dialogue, plays sound and unlocks achievements. Returns nothing;
// the world reads the flags afterwards.
import { say } from './dialogue.js';
import { unlockAchievement } from './achievements.js';
import { itemName } from './items.js';
import { sfx } from './audio.js';

function take(state, itemId, line) {
  state.inventory.push(itemId);
  state.tasksDone += 1;
  sfx.pickup();
  say(state, 'Wren', line);
  unlockAchievement(state, 'first');
}

function talkCycle(state, id, lines) {
  const idx = state.talkIndex[id] || 0;
  state.talkIndex[id] = (idx + 1) % lines.length;
  return lines[idx];
}

function wrongItem(state, itemId) {
  sfx.error();
  say(state, 'Wren', `The ${itemName(itemId)} doesn't help here.`);
}

export function interact(state, hotspotId, itemId) {
  const f = state.flags;

  switch (hotspotId) {
    // ---- Chapter 1: the cottage ------------------------------------------
    case 'drawer':
      if (itemId) { wrongItem(state, itemId); return; }
      if (!f.keyTaken) {
        f.keyTaken = true;
        take(state, 'key', 'A brass key, heavy and warm from the fire. This opens the lighthouse door.');
      } else say(state, 'Wren', 'The drawer is empty now — just dust and an old candle stub.');
      return;
    case 'shelf':
      if (itemId) { wrongItem(state, itemId); return; }
      if (!f.oilTaken) {
        f.oilTaken = true;
        take(state, 'oil', 'Lamp oil, half a can. Enough for one long night.');
      } else say(state, 'Wren', 'Jars of nails and twine. Nothing else the lamp needs.');
      return;
    case 'matches':
      if (itemId) { wrongItem(state, itemId); return; }
      if (!f.matchesTaken) {
        f.matchesTaken = true;
        take(state, 'matches', 'A dry box of matches. One strike is all the lamp will need.');
      } else say(state, 'Wren', 'Only the empty matchbox now.');
      return;
    case 'wick':
      if (itemId) { wrongItem(state, itemId); return; }
      if (!f.wickTaken) {
        f.wickTaken = true;
        take(state, 'wick', 'A fresh wick, trimmed square. It needs oil before it will burn.');
      } else say(state, 'Wren', 'The table is bare except for a ring where the wick lay.');
      return;
    case 'marlowe': {
      if (itemId) {
        sfx.click();
        say(state, 'Marlowe', '"Keep it, Wren. You will need it more than I will tonight."');
        return;
      }
      const line = talkCycle(state, 'marlowe', [
        'Marlowe: "The lamp has been dark three nights, Wren. The ships are waiting on you now."',
        'Marlowe: "Key in the drawer, oil on the shelf, wick and matches on the table. Soak the wick first."',
        'Marlowe: "I lit this light forty years. Tonight it is yours. Go on — before dawn."',
      ]);
      say(state, 'Marlowe', line);
      sfx.click();
      return;
    }
    case 'door':
      if (itemId === 'key' && !f.doorUnlocked) {
        f.doorUnlocked = true;
        state.inventory = state.inventory.filter((i) => i !== 'key');
        state.tasksDone += 1;
        sfx.unlock();
        say(state, 'Wren', 'The key turns with a deep clunk. The door to the cliff path stands open.');
        unlockAchievement(state, 'keymaster');
        return;
      }
      if (itemId) { wrongItem(state, itemId); return; }
      if (!f.doorUnlocked) {
        sfx.error();
        say(state, 'Wren', 'Locked. The key must be here somewhere — Marlowe always loses it by the fire.');
      } else {
        state.chapter = 1;
        state.player.x = 120;
        state.player.targetX = 120;
        state.pending = null;
        state.focused = null;
        sfx.success();
        say(state, 'Wren', 'Cold air, salt, and the sound of the sea far below. The cliff path winds up to the tower.');
      }
      return;

    // ---- Chapter 2: the cliff path ----------------------------------------
    case 'cart':
      if (itemId) { wrongItem(state, itemId); return; }
      if (!f.gearTaken) {
        f.gearTaken = true;
        take(state, 'gear', 'A brass gear, pried from the wrecked cart. It still turns true.');
      } else say(state, 'Wren', 'The cart is a skeleton now — no wheel, no gear, only rust.');
      return;
    case 'net':
      if (itemId) { wrongItem(state, itemId); return; }
      if (!f.ropeTaken) {
        f.ropeTaken = true;
        take(state, 'rope', 'A coil of rope, salt-stiff but strong. The winch has been waiting for this.');
      } else say(state, 'Wren', 'The net is empty. The gulls picked it clean years ago.');
      return;
    case 'winch':
      if (itemId === 'gear' && !f.winchGear) {
        f.winchGear = true;
        state.inventory = state.inventory.filter((i) => i !== 'gear');
        state.tasksDone += 1;
        sfx.unlock();
        say(state, 'Wren', 'The gear seats into the winch with a satisfying click. Now it needs rope.');
        return;
      }
      if (itemId === 'rope' && f.winchGear && !f.winchRope) {
        f.winchRope = true;
        f.winchFixed = true;
        f.crateRaised = true;
        state.inventory = state.inventory.filter((i) => i !== 'rope');
        state.tasksDone += 1;
        sfx.success();
        say(state, 'Wren', 'Rope threaded, gear turning — the winch hauls the crate up out of the dark!');
        unlockAchievement(state, 'tinkerer');
        return;
      }
      if (itemId) { wrongItem(state, itemId); return; }
      if (!f.winchGear) say(state, 'Wren', 'The winch is missing its gear. Something brass, cog-shaped, would fit.');
      else if (!f.winchRope) say(state, 'Wren', 'The gear is in. The winch still needs rope to lift anything.');
      else say(state, 'Wren', 'The winch turns smoothly now. The crate hangs within reach.');
      return;
    case 'crate':
      if (itemId) { wrongItem(state, itemId); return; }
      if (!f.crateRaised) {
        sfx.error();
        say(state, 'Wren', 'The crate hangs out of reach over the drop. The winch must lift it first.');
      } else if (!f.prismTaken) {
        f.prismTaken = true;
        take(state, 'prism', 'The glass prism! It catches the moonlight and throws it back in colours. The lens housing needs this.');
      } else say(state, 'Wren', 'The crate is empty — just straw and a gull feather.');
      return;
    case 'gull': {
      if (itemId) {
        sfx.gull();
        say(state, 'Pip', '"KRAA! No. Gulls do not carry things. Gulls watch."');
        return;
      }
      const line = talkCycle(state, 'gull', [
        'Pip: "KRAA! The gear is in the wrecked cart. The rope is in the net. I saw it all. KRAA!"',
        'Pip: "Winch needs gear AND rope. Both. Then the crate comes up. KRAA!"',
        'Pip: "You smell of lamp oil, little keeper. The light will smell it too. KRAA!"',
      ]);
      say(state, 'Pip', line);
      sfx.gull();
      return;
    }
    case 'gate':
      if (itemId) { wrongItem(state, itemId); return; }
      if (!f.crateRaised) {
        sfx.error();
        say(state, 'Wren', 'The fallen crate blocks the gate. The winch must lift it out of the way first.');
      } else {
        state.chapter = 2;
        state.player.x = 140;
        state.player.targetX = 140;
        state.pending = null;
        state.focused = null;
        sfx.success();
        say(state, 'Wren', 'Through the gate and up the winding stair. The lamp room waits at the top.');
      }
      return;

    // ---- Chapter 3: the lamp room -----------------------------------------
    case 'logbook': {
      if (itemId) { wrongItem(state, itemId); return; }
      const line = talkCycle(state, 'logbook', [
        'The logbook: "Soak the wick in oil, fit it in the lamp, then strike a match. In that order."',
        'The logbook: "The lens housing is empty. The prism from the cliff crate belongs in its heart."',
        'The logbook: "Lamp lit, lens set — pull the beacon switch, and the light goes out to sea."',
      ]);
      say(state, 'Wren', line);
      sfx.click();
      return;
    }
    case 'lamp':
      if (itemId === 'oiledWick' && !f.wickInstalled) {
        f.wickInstalled = true;
        state.inventory = state.inventory.filter((i) => i !== 'oiledWick');
        state.tasksDone += 1;
        sfx.unlock();
        say(state, 'Wren', 'The oiled wick slides into the lamp. Now it needs a flame.');
        return;
      }
      if (itemId === 'matches' && f.wickInstalled && !f.lampLit) {
        f.lampLit = true;
        state.inventory = state.inventory.filter((i) => i !== 'matches');
        state.tasksDone += 1;
        sfx.success();
        say(state, 'Wren', 'The match flares — and the lamp catches, warm and gold. It burns!');
        unlockAchievement(state, 'lamp');
        return;
      }
      if (itemId === 'wick' && !f.wickInstalled) {
        sfx.error();
        say(state, 'Wren', 'A dry wick would burn out in seconds. Soak it in oil first — combine it with the oil can.');
        return;
      }
      if (itemId === 'matches' && !f.wickInstalled) {
        sfx.error();
        say(state, 'Wren', 'Nothing to light yet. The lamp needs its wick first — an oiled one.');
        return;
      }
      if (itemId) { wrongItem(state, itemId); return; }
      if (!f.wickInstalled) say(state, 'Wren', 'The great lamp, dark and cold. It needs an oiled wick, then a match.');
      else if (!f.lampLit) say(state, 'Wren', 'The wick sits in the lamp, oiled and ready. Strike a match.');
      else say(state, 'Wren', 'The lamp burns steady and gold. Beautiful.');
      return;
    case 'lens':
      if (itemId === 'prism' && !f.prismInstalled) {
        f.prismInstalled = true;
        state.inventory = state.inventory.filter((i) => i !== 'prism');
        state.tasksDone += 1;
        sfx.success();
        say(state, 'Wren', 'The prism seats into the housing with a soft chime. Starlight bends through it already.');
        unlockAchievement(state, 'prism');
        return;
      }
      if (itemId) { wrongItem(state, itemId); return; }
      if (!f.prismInstalled) say(state, 'Wren', 'The lens housing stands empty. A prism belongs in its heart.');
      else say(state, 'Wren', 'The prism turns lamplight into a blade of light. It is ready.');
      return;
    case 'window':
      if (itemId) { wrongItem(state, itemId); return; }
      sfx.click();
      say(state, 'Wren', 'Black sea, and somewhere out there, ships waiting for the light. Not much longer now.');
      return;
    case 'switch':
      if (itemId) { wrongItem(state, itemId); return; }
      if (!f.lampLit) {
        sfx.error();
        say(state, 'Wren', 'The switch does nothing — the lamp is still dark. Light it first.');
        return;
      }
      if (!f.prismInstalled) {
        sfx.error();
        say(state, 'Wren', 'The lamp burns, but the lens is empty. The light would scatter nowhere. Set the prism first.');
        return;
      }
      if (!f.beaconLit) {
        f.beaconLit = true;
        state.tasksDone += 1;
        sfx.beacon();
        say(state, 'Wren', 'The switch pulls — and the beam sweeps out across the sea. The light is lit!');
        unlockAchievement(state, 'dawn');
        if (state.elapsed < 8 * 60) unlockAchievement(state, 'swift');
        if (state.hintsUsed === 0) unlockAchievement(state, 'nohints');
        state.finished = true;
        state.finishTime = state.elapsed;
        return;
      }
      say(state, 'Wren', 'The beam sweeps the sea, steady and bright. Dawn can come now.');
      return;
    default:
      return;
  }
}
