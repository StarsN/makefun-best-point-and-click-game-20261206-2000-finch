// The world: Wren, her inventory, the flags behind every puzzle, and the click-to-walk
// loop. The screen (title / chapter select / play / paused / ending) lives in main.js;
// this module owns everything that happens while playing.
import { GROUND_Y, PLAYER_HOME_X, STEP, TASK_TOTAL, WALK_SPEED } from './config.js';
import { createRandom } from './random.js';
import { hotspotsFor } from './scenes.js';
import { interact } from './puzzles.js';
import { findRecipe, itemName } from './items.js';
import { hintFor, say } from './dialogue.js';
import { setMuted, sfx, unlockAudio } from './audio.js';
import { loadSave, writeSave } from './save.js';
import { ACTION_CONFIRM, ACTION_HINT, ACTION_MUTE, ACTION_NEXT, ACTION_PAUSE, ACTION_PREV, actionSlot } from './input.js';
import { INV_SLOTS, inventorySlotAt, isHintButton, isMuteButton, isMenuButton, dialogueRect } from './render.js';

function freshState(rng) {
  return {
    rng,
    chapter: 0,
    player: { x: PLAYER_HOME_X, targetX: PLAYER_HOME_X, facing: 1, walking: false, bob: 0 },
    inventory: [],
    selected: null,
    flags: {},
    talkIndex: {},
    dialogue: null,
    toasts: [],
    achievements: {},
    tasksDone: 0,
    hintsUsed: 0,
    elapsed: 0,
    finished: false,
    finishTime: null,
    finishDelay: 0,
    pending: null,
    focused: null,
    hovered: null,
    save: loadSave(),
    muted: false,
  };
}

// Catch-up kit for starting a later chapter from the chapter select: the tools the
// earlier chapters would have gathered, already in hand.
function catchUp(state, chapter) {
  if (chapter >= 1) {
    Object.assign(state.flags, {
      keyTaken: true, oilTaken: true, wickTaken: true, matchesTaken: true, doorUnlocked: true,
    });
    state.tasksDone = 5;
    state.inventory = ['oil', 'wick', 'matches'];
  }
  if (chapter >= 2) {
    Object.assign(state.flags, {
      gearTaken: true, ropeTaken: true, winchGear: true, winchRope: true, winchFixed: true, crateRaised: true, prismTaken: true,
    });
    state.tasksDone = 10;
    state.inventory = ['oil', 'wick', 'matches', 'prism'];
  }
}

export function createWorld(seed) {
  const rng = createRandom(seed);
  const state = freshState(rng);
  const world = {
    state,
    rng,

    reset() {
      const next = freshState(createRandom(seed));
      Object.keys(state).forEach((k) => delete state[k]);
      Object.assign(state, next);
    },

    startChapter(chapter) {
      world.reset();
      state.chapter = chapter;
      catchUp(state, chapter);
      state.player.x = 140;
      state.player.targetX = 140;
      say(state, 'Wren', chapter === 0
        ? 'Three nights the lamp has been dark. Tonight I light it — before dawn.'
        : chapter === 1
          ? 'The cliff path. The winch, the crate — and Pip, watching everything.'
          : 'The lamp room. Oil the wick, light the lamp, set the prism — then the beacon.');
    },

    currentHotspots() {
      return hotspotsFor(state.chapter);
    },

    hotspotAt(x, y) {
      const list = world.currentHotspots();
      for (let i = list.length - 1; i >= 0; i -= 1) {
        const h = list[i];
        if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
      }
      return null;
    },

    selectSlot(index) {
      if (index < 0 || index >= state.inventory.length) return;
      const id = state.inventory[index];
      state.selected = state.selected === id ? null : id;
      sfx.click();
    },

    tryCombine(a, b) {
      const recipe = findRecipe(a, b);
      if (!recipe) {
        sfx.error();
        say(state, 'Wren', `The ${itemName(a)} and the ${itemName(b)} don't go together.`);
        return;
      }
      state.inventory = state.inventory.filter((i) => i !== a && i !== b);
      state.inventory.push(recipe.result);
      state.selected = null;
      state.tasksDone += 1;
      sfx.combine();
      say(state, 'Wren', recipe.line);
    },

    useHotspot(hotspot, itemId) {
      const before = state.tasksDone;
      interact(state, hotspot.id, itemId);
      if (state.tasksDone > before) state.selected = null;
      if (state.chapter > 0 && state.save.unlocked < state.chapter + 1) {
        state.save.unlocked = state.chapter + 1;
        writeSave(state.save);
      }
      if (state.finished) {
        state.save.finished += 1;
        if (state.finishTime !== null && (state.save.bestTime === null || state.finishTime < state.save.bestTime)) {
          state.save.bestTime = state.finishTime;
        }
        Object.assign(state.save.achievements, state.achievements);
        writeSave(state.save);
      }
    },

    askHint() {
      state.hintsUsed += 1;
      sfx.click();
      say(state, 'Wren', hintFor(state));
    },

    update(dt, input) {
      const mouse = input.mouse();
      // Hover + keyboard focus.
      state.hovered = mouse.inside && mouse.y < 600 ? world.hotspotAt(mouse.x, mouse.y) : null;

      // Timers.
      if (state.dialogue) {
        state.dialogue.left -= dt;
        if (state.dialogue.left <= 0) state.dialogue = null;
      }
      for (const toast of state.toasts) toast.left -= dt;
      state.toasts = state.toasts.filter((t) => t.left > 0);
      if (!state.finished) state.elapsed += dt;
      else if (state.finishDelay < 3) state.finishDelay += dt;

      // Keyboard actions.
      const actions = input.takeActions();
      if (actions & ACTION_MUTE) {
        state.muted = !state.muted;
        setMuted(state.muted);
      }
      if (actions & ACTION_HINT) world.askHint();
      if (actions & (ACTION_NEXT | ACTION_PREV)) {
        const list = world.currentHotspots();
        const dir = (actions & ACTION_NEXT) ? 1 : -1;
        const cur = list.findIndex((h) => state.focused && h.id === state.focused.id);
        const next = list[(cur + dir + list.length) % list.length];
        state.focused = next;
        sfx.hover();
      }
      const slot = actionSlot(actions);
      if (slot >= 0) world.selectSlot(slot);
      if (actions & ACTION_CONFIRM && state.focused) {
        world.walkToAndUse(state.focused);
      }
      if (actions & ACTION_PAUSE) {
        state.paused = true;
      }

      // Clicks.
      for (const click of input.takeClicks()) {
        unlockAudio();
        if (state.dialogue && click.y >= dialogueRect.y && click.y <= dialogueRect.y + dialogueRect.h
          && click.x >= dialogueRect.x && click.x <= dialogueRect.x + dialogueRect.w) {
          state.dialogue = null;
          continue;
        }
        if (isHintButton(click.x, click.y)) { world.askHint(); continue; }
        if (isMuteButton(click.x, click.y)) {
          state.muted = !state.muted;
          setMuted(state.muted);
          continue;
        }
        if (isMenuButton(click.x, click.y)) { state.paused = true; continue; }
        const slotIndex = inventorySlotAt(click.x, click.y);
        if (slotIndex >= 0) {
          const clickedId = state.inventory[slotIndex];
          if (state.selected && clickedId && clickedId !== state.selected) {
            world.tryCombine(state.selected, clickedId);
          } else if (clickedId) {
            world.selectSlot(slotIndex);
          }
          continue;
        }
        const hotspot = world.hotspotAt(click.x, click.y);
        if (hotspot) {
          state.focused = hotspot;
          world.walkToAndUse(hotspot);
          continue;
        }
        if (click.y < 600) {
          state.pending = null;
          state.player.targetX = Math.max(60, Math.min(1220, click.x));
        }
      }

      // Walking.
      const p = state.player;
      const dx = p.targetX - p.x;
      if (Math.abs(dx) > 4) {
        p.facing = dx > 0 ? 1 : -1;
        p.walking = true;
        p.x += Math.sign(dx) * Math.min(Math.abs(dx), WALK_SPEED * dt);
        p.bob += dt * 10;
        if (Math.floor(p.bob) % 2 === 0 && Math.abs(dx) > 40) {
          // Footstep ticks are throttled by the bob cycle itself.
        }
      } else {
        p.walking = false;
        p.x = p.targetX;
      }
      if (state.pending && !p.walking) {
        const job = state.pending;
        state.pending = null;
        world.useHotspot(job.hotspot, job.itemId);
      }
    },

    walkToAndUse(hotspot) {
      const p = state.player;
      const itemId = state.selected;
      state.pending = { hotspot, itemId };
      p.targetX = Math.max(60, Math.min(1220, hotspot.standX));
      if (Math.abs(p.x - p.targetX) <= 4) {
        state.pending = null;
        world.useHotspot(hotspot, itemId);
      }
    },
  };
  return world;
}

export { TASK_TOTAL };
