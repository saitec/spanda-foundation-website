// Reach: the card follows the pointer in from the side it came by, each point
// of its edge at its own speed. Adapted from Lookbook Hover Effects by Codrops (MIT).

import { inward, locate, motion } from './motion.js';

const POINTS = 8;
const corner = {
  left: (d, a) => `${d * 100}% ${a * 100}%`,
  right: (d, a) => `${(1 - d) * 100}% ${a * 100}%`,
  top: (d, a) => `${a * 100}% ${d * 100}%`,
  bottom: (d, a) => `${a * 100}% ${(1 - d) * 100}%`,
};

export function reach(cover) {
  const card = cover.querySelector('.cover__card');
  const speeds = Array.from({ length: POINTS }, () => gsap.utils.random(0.45, 0.95));
  let from = null;
  let full = false;

  const edge = () =>
    speeds.map((duration) => {
      const point = { d: 0 };
      point.to = (d) => {
        gsap.to(point, { d, duration: duration * motion, ease: 'expo.out', overwrite: true, onUpdate: draw, onComplete: draw });
      };
      return point;
    });
  const lead = edge();
  const trail = edge();

  function draw() {
    if (!from) return;
    if (trail.every((p) => p.d >= 1) || lead.every((p) => p.d <= 0)) {
      if ([...lead, ...trail].some((p) => gsap.isTweening(p) && p.d > 0 && p.d < 1)) return;
      if (!over) {
        [...lead, ...trail].forEach((p) => { gsap.killTweensOf(p); p.d = 0; });
        from = null;
        full = false;
        card.style.clipPath = '';
        return;
      }
    }
    const at = (p, i) => corner[from](p.d, i / (POINTS - 1));
    card.style.clipPath = `polygon(${[...lead.map(at), ...trail.map(at).reverse()].join(', ')})`;
  }

  let over = false;
  const follow = (e) => {
    if (!over || !from) return;
    const depth = inward(locate(cover, e), from);
    if (depth > 0.4) full = true;
    lead.forEach((p) => p.to(full ? 1 : depth));
  };

  // On a touch screen the cover is simply a link, so nothing gets in its way.
  cover.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'touch') return;
    over = true;
    from ??= locate(cover, e).side;
    trail.forEach((p) => p.to(0));
    follow(e);
  });
  cover.addEventListener('pointermove', (e) => e.pointerType !== 'touch' && follow(e));
  cover.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'touch' || !from) return;
    over = false;
    if (inward(locate(cover, e), from) > 0.5) [...lead, ...trail].forEach((p) => p.to(1));
    else lead.forEach((p) => p.to(0));
  });
}
