// Shared by both effects. Adapted from Lookbook Hover Effects by Codrops (MIT).

// 0 for visitors who asked for less motion: everything then shows and hides at once.
export const motion = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1;

// Where the pointer is on a box, 0 to 1 across and down, and the side it is nearest.
export function locate(box, e) {
  const r = box.getBoundingClientRect();
  const x = gsap.utils.clamp(0, 1, (e.clientX - r.left) / r.width);
  const y = gsap.utils.clamp(0, 1, (e.clientY - r.top) / r.height);
  const gaps = { left: x, right: 1 - x, top: y, bottom: 1 - y };
  return { x, y, side: Object.keys(gaps).reduce((a, b) => (gaps[b] < gaps[a] ? b : a)) };
}

// How far in from `side` a point is, 0 to 1.
export const inward = ({ x, y }, side) => ({ left: x, right: 1 - x, top: y, bottom: 1 - y })[side];
