import confetti from 'canvas-confetti';
import { prefersReducedMotion } from './utils.js';

const BRAND = ['#7C5CFF', '#22D3EE', '#00E5A8', '#FFB020', '#F5F7FA'];

/** Big celebration for Accepted / badges. */
export function celebrate({ origin, intensity = 1 } = {}) {
  if (prefersReducedMotion()) return;
  const base = { colors: BRAND, disableForReducedMotion: true, zIndex: 9999 };
  confetti({ ...base, particleCount: Math.round(90 * intensity), spread: 75, startVelocity: 45, origin: origin || { y: 0.6 } });
  setTimeout(() => {
    confetti({ ...base, particleCount: Math.round(50 * intensity), angle: 60, spread: 60, origin: { x: 0, y: 0.7 } });
    confetti({ ...base, particleCount: Math.round(50 * intensity), angle: 120, spread: 60, origin: { x: 1, y: 0.7 } });
  }, 220);
}

/** Small burst from an element, e.g. a button. */
export function burstFrom(element, count = 40) {
  if (prefersReducedMotion() || !element) return;
  const rect = element.getBoundingClientRect();
  confetti({
    colors: BRAND,
    particleCount: count,
    spread: 70,
    startVelocity: 30,
    scalar: 0.8,
    zIndex: 9999,
    disableForReducedMotion: true,
    origin: {
      x: (rect.left + rect.width / 2) / window.innerWidth,
      y: (rect.top + rect.height / 2) / window.innerHeight,
    },
  });
}
