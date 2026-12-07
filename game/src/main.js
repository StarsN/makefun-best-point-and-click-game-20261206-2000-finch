// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps, and the renderer paints what is there. The game moves between five screens:
// title, chapter select, play, paused and ending.
//
// ?seed=N fixes the decorative random pattern. ?shot=start|play|cliff|lamp|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice with a fixed
// clock and sets window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { ACTION_CONFIRM, createInput } from './input.js';
import { createRenderer, SCREEN_ENDING, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_SELECT, SCREEN_TITLE, screenAction } from './render.js';
import { stageShot } from './shots.js';
import { unlockAudio } from './audio.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, 2.5);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let clock = 0;

  function startChapter(chapter) {
    world.startChapter(chapter);
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Chapter ${chapter + 1}.`);
  }

  function handleScreenClicks() {
    for (const click of input.takeClicks()) {
      unlockAudio();
      const action = screenAction(screen, click.x, click.y, world.state);
      if (!action) continue;
      if (action === 'new') startChapter(0);
      else if (action === 'select') screen = SCREEN_SELECT;
      else if (action === 'title') screen = SCREEN_TITLE;
      else if (action === 'resume') screen = SCREEN_PLAY;
      else if (action === 'restart') startChapter(world.state.chapter);
      else if (action === 'again') startChapter(0);
      else if (action.startsWith('chapter:')) startChapter(Number(action.slice(8)));
    }
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE) startChapter(0);
      else if (screen === SCREEN_ENDING) startChapter(0);
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    accumulator += dt;
    clock += dt;

    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        world.update(STEP, input);
        accumulator -= STEP;
        if (world.state.paused) {
          world.state.paused = false;
          screen = SCREEN_PAUSED;
          announce('Paused.');
          break;
        }
      }
      if (world.state.finished && world.state.finishDelay >= 2.5 && screen === SCREEN_PLAY) {
        screen = SCREEN_ENDING;
        announce('The light is lit. Dawn breaks.');
      }
    } else {
      accumulator = 0;
      handleScreenClicks();
      if (screen === SCREEN_PAUSED) {
        // Esc / Enter resumes; clicks are handled above.
        const actions = input.takeActions();
        if (actions & ACTION_CONFIRM) screen = SCREEN_PLAY;
      }
    }
    renderer.draw(world.state, screen, clock);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('The Last Light. Press Enter or click Begin the Night to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
