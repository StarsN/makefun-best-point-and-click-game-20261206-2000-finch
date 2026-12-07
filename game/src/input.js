// Mouse and keyboard input. The game is click-first: a click on empty floor walks Wren
// there; a click on a hotspot walks her to it and then uses it. Tab cycles hotspots,
// Enter uses the focused one, H asks for a hint, M mutes, Esc pauses.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_HINT = 4;
export const ACTION_MUTE = 8;
export const ACTION_NEXT = 16;
export const ACTION_PREV = 32;

export function createInput(canvas) {
  const clicks = [];
  const actions = { bits: 0 };
  let mouse = { x: -1, y: -1, inside: false };
  const keys = new Set();

  function toGame(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * canvas.width,
      y: ((e.clientY - r.top) / r.height) * canvas.height,
    };
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = toGame(e);
    mouse = { x: p.x, y: p.y, inside: true };
  });
  canvas.addEventListener('mouseleave', () => { mouse.inside = false; });
  canvas.addEventListener('click', (e) => {
    const p = toGame(e);
    clicks.push(p);
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'Enter' || e.code === 'Space') actions.bits |= ACTION_CONFIRM;
    else if (e.code === 'Escape') actions.bits |= ACTION_PAUSE;
    else if (e.code === 'KeyH') actions.bits |= ACTION_HINT;
    else if (e.code === 'KeyM') actions.bits |= ACTION_MUTE;
    else if (e.code === 'Tab') { actions.bits |= (e.shiftKey ? ACTION_PREV : ACTION_NEXT); e.preventDefault(); }
    else if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3' || e.code === 'Digit4'
      || e.code === 'Digit5' || e.code === 'Digit6' || e.code === 'Digit7' || e.code === 'Digit8') {
      actions.bits |= 0x100 << (Number(e.code.slice(5)) - 1);
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  return {
    mouse() { return mouse; },
    takeClicks() { return clicks.splice(0, clicks.length); },
    takeActions() {
      const bits = actions.bits;
      actions.bits = 0;
      return bits;
    },
    slotKey() {
      // Returns 0-7 when a Digit1..8 key was pressed this frame, else -1.
      return -1;
    },
  };
}

// Keyboard slot selection is read straight from the action bits: bit 0x100 is slot 1.
export function actionSlot(bits) {
  for (let i = 0; i < 8; i += 1) {
    if (bits & (0x100 << i)) return i;
  }
  return -1;
}
