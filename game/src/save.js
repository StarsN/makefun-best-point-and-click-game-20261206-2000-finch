// Save file: unlocked chapters, achievements, best finish time and total games finished.
// Local only; nothing leaves the browser.
import { SAVE_KEY } from './config.js';

export function loadSave() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return { unlocked: 1, achievements: {}, bestTime: null, finished: 0 };
    const parsed = JSON.parse(raw);
    return {
      unlocked: Math.max(1, Math.min(3, parsed.unlocked || 1)),
      achievements: parsed.achievements || {},
      bestTime: typeof parsed.bestTime === 'number' ? parsed.bestTime : null,
      finished: parsed.finished || 0,
    };
  } catch {
    return { unlocked: 1, achievements: {}, bestTime: null, finished: 0 };
  }
}

export function writeSave(save) {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Storage can be off: the game still plays, it just does not remember.
  }
}
