// Everything that answers to scrolling, plus the two toys: the years and the flower.
// The page is complete without this file. Here it is wound back to the start and
// played by the visitor's own scrolling, so nothing runs away from them.

import { motion } from './motion.js';

const clamp = gsap.utils.clamp(0, 1);
const span = (p, from, to) => clamp((p - from) / (to - from)); // 0 at `from`, 1 at `to`
const soft = (p) => p * p * (3 - 2 * p);
const acts = []; // { el, how, play, now }

// Pinned scenes run while their tall section passes; the rest as they cross the screen.
function add(el, how, play) {
  if (el) acts.push({ el, how, play, now: -1 });
}

function where({ el, how }) {
  const r = el.getBoundingClientRect();
  return clamp(how === 'pin' ? -r.top / (r.height - innerHeight) : (innerHeight - r.top) / (innerHeight + r.height));
}

let running = false;
function run() {
  let moving = false;
  for (const act of acts) {
    const goal = where(act);
    const next = act.now < 0 ? goal : act.now + (goal - act.now) * 0.16;
    const settled = Math.abs(goal - next) < 0.0005;
    const value = settled ? goal : next;
    if (value !== act.now) act.play((act.now = value));
    if (!settled) moving = true;
  }
  if (moving) requestAnimationFrame(run);
  else running = false;
}
function wake() {
  if (running) return;
  running = true;
  requestAnimationFrame(run);
}

export function scenes() {
  if (!motion) return;
  const all = (q) => document.querySelectorAll(q);

  // Lines draw themselves.
  all('[data-draw]').forEach((el) => {
    const stars = [...el.querySelectorAll('.star')];
    add(el, 'pass', (p) => {
      const drawn = span(p, 0.12, 0.62);
      el.style.setProperty('--p', drawn);
      stars.forEach((star, i) => star.style.setProperty('--o', soft(span(drawn, (i / stars.length) * 0.85, (i / stars.length) * 0.85 + 0.15))));
    });
  });

  // Moons rise one after another.
  all('[data-moons]').forEach((el) => {
    const moons = [...el.querySelectorAll('.moon')];
    add(el, 'pass', (p) => moons.forEach((moon, i) => moon.style.setProperty('--o', soft(span(p, 0.15 + i * 0.045, 0.3 + i * 0.045)))));
  });

  // The sea begins as an arched window and opens to fill the screen. Then the promise.
  const sea = document.querySelector('.promise');
  const picture = sea.querySelector('.promise__img');
  const lines = [...sea.querySelectorAll('.promise__line > *')];
  add(sea, 'pin', (p) => {
    const open = 1 - soft(span(p, 0, 0.42));
    const narrow = innerWidth <= 800;
    const side = open * (narrow ? 17 : 36);
    const lean = open * (narrow ? 0 : 20); // the window starts over her, not the middle
    const round = open * (narrow ? 33 : 14);
    picture.style.clipPath = `inset(${open * 14}% ${side - lean}% ${open * 10}% ${side + lean}% round ${round}vw ${round}vw 0 0)`;
    picture.style.transform = `scale(${1 + open * 0.12})`;
    lines.forEach((line, i) => {
      const q = soft(span(p, 0.44 + i * 0.15, 0.56 + i * 0.15));
      line.style.opacity = q;
      line.style.transform = `translateY(${(1 - q) * 40}px)`;
    });
  });

  // Sentences light up word by word. The slow one loses its thread on the way.
  all('[data-words]').forEach((el) => {
    const words = split(el);
    const slow = el.dataset.words === 'slow';
    add(el, 'pass', (p) => {
      words.forEach((word, i) => {
        const at = i / words.length;
        const from = slow && at > 0.5 ? 0.52 + (at - 0.5) * 0.24 : 0.24 + at * (slow ? 0.36 : 0.3);
        const q = span(p, from, from + 0.06);
        word.style.setProperty('--o', 0.13 + 0.87 * q);
        if (slow) word.style.filter = q < 1 ? `blur(${(1 - q) * 7}px)` : '';
      });
    });
  });

  // Each sheet's drawing is made as the sheet arrives.
  all('.panel').forEach((panel) => {
    const art = panel.querySelector('.art');
    const bars = [...art.querySelectorAll('.bar')];
    // Measured from the top of its own slot, which sticks, so it stays drawn.
    add(panel, 'pass', (p) => {
      const q = soft(span(p, 0.12, 0.5));
      art.style.setProperty('--p', q);
      bars.forEach((bar, i) => bar.style.setProperty('--h', 0.06 + 0.94 * span(q, i / 30, i / 30 + 0.3)));
    });
  });
  sound();

  all('[data-arch]').forEach((el) => add(el, 'pass', (p) => el.style.setProperty('--p', span(p, 0.05, 0.75))));

  const seen = new IntersectionObserver(
    (list) => list.forEach((e) => e.isIntersecting && (e.target.classList.add('in'), seen.unobserve(e.target))),
    { rootMargin: '100000px 0px -12% 0px' }, // anything already scrolled past counts as seen,
  );
  all('[data-rise]').forEach((el) => seen.observe(el));

  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', wake);
  wake();
}

function split(el) {
  const words = [];
  const texts = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) texts.push(walker.currentNode);
  texts.forEach((node) => {
    const bits = node.data.split(/(\s+)/).filter(Boolean);
    node.replaceWith(...bits.map((bit) => {
      if (!bit.trim()) return bit;
      const word = document.createElement('span');
      word.className = 'w';
      word.textContent = bit;
      words.push(word);
      return word;
    }));
  });
  return words;
}

// The sound bars lean towards the pointer.
function sound() {
  const art = document.querySelector('.art--sound');
  const bars = [...art.querySelectorAll('.bar')];
  art.addEventListener('pointermove', (e) => {
    const r = art.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * bars.length;
    bars.forEach((bar, i) => bar.style.setProperty('--h', 0.35 + 1.1 * Math.exp(-((i - x) ** 2) / 12)));
  });
  art.addEventListener('pointerleave', () => bars.forEach((bar) => bar.style.setProperty('--h', 1)));
}

// One tick for every year from 20 to 80, with a sun to drag along them.
const YOUNG = 20;
const OLD = 80;
const said = (age) => {
  if (age < 35) return 'Perimenopause can start at 35.';
  if (age < 46) return 'Perimenopause can start in these years.';
  if (age === 46) return 'Around the age women in India reach menopause.';
  if (age < 54) return 'Hot flashes can last 7 years.';
  return 'At least a third of life comes after menopause.';
};

export function years() {
  const section = document.querySelector('.years');
  const dial = section.querySelector('.years__dial');
  const range = section.querySelector('.years__range');
  const number = section.querySelector('.years__age');
  const words = section.querySelector('.years__say');
  const sun = section.querySelector('.years__sun');
  const at = (age, r) => {
    const a = Math.PI * (1 - (age - YOUNG) / (OLD - YOUNG));
    return [500 + r * Math.cos(a), 500 - r * Math.sin(a)];
  };
  const ticks = [];
  for (let age = YOUNG; age <= OLD; age++) {
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    if (age > 46) line.setAttribute('class', 'after');
    section.querySelector('.years__ticks').append(line);
    ticks.push({ age, line });
  }
  const show = (exact) => {
    const age = Math.round(exact);
    ticks.forEach((tick) => {
      const near = Math.exp(-((tick.age - exact) ** 2) / 14);
      const [x1, y1] = at(tick.age, 376 - near * 10);
      const [x2, y2] = at(tick.age, 402 + near * 46 + (tick.age === 35 || tick.age === 46 ? 16 : 0));
      Object.entries({ x1, y1, x2, y2 }).forEach(([k, v]) => tick.line.setAttribute(k, v.toFixed(1)));
      tick.line.classList.toggle('on', tick.age <= age);
    });
    const [cx, cy] = at(exact, 338);
    sun.setAttribute('cx', cx.toFixed(1));
    sun.setAttribute('cy', cy.toFixed(1));
    number.textContent = age;
    if (words.textContent !== said(age)) words.textContent = said(age);
    range.value = age;
    range.setAttribute('aria-valuetext', `${age}. ${said(age)}`);
  };
  show(46);

  let mine = false; // once the visitor takes hold, scrolling lets go
  range.addEventListener('input', () => {
    mine = true;
    show(Number(range.value));
  });
  const drag = (e) => {
    mine = true;
    const r = dial.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 1000 - 500;
    const y = 500 - ((e.clientY - r.top) / r.width) * 1000;
    const a = Math.atan2(Math.max(y, 0), x);
    show(YOUNG + (1 - a / Math.PI) * (OLD - YOUNG));
  };
  // A finger moving up or down is scrolling, so touch counts only once it goes sideways.
  let held = null;
  dial.addEventListener('pointerdown', (e) => {
    held = { x: e.clientX, going: e.pointerType !== 'touch' };
    if (!held.going) return;
    dial.setPointerCapture(e.pointerId);
    drag(e);
  });
  dial.addEventListener('pointermove', (e) => {
    if (!held) return;
    held.going ||= Math.abs(e.clientX - held.x) > 8;
    if (held.going) drag(e);
  });
  dial.addEventListener('pointerup', (e) => {
    if (held) drag(e);
    held = null;
  });
  dial.addEventListener('pointercancel', () => (held = null));
  if (motion) add(section, 'pin', (p) => !mine && show(YOUNG + span(p, 0.04, 0.92) * (OLD - YOUNG)));
}

// Nine questions, nine petals.
export function flower() {
  const svg = document.querySelector('.flower');
  const items = [...document.querySelectorAll('.questions__list li')];
  const make = (name, attributes, parent) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', name);
    Object.entries(attributes).forEach(([k, v]) => el.setAttribute(k, v));
    parent.append(el);
    return el;
  };
  const petals = items.map((item, i) => {
    const turn = make('g', { transform: `rotate(${(360 / items.length) * i})` }, svg);
    const petal = make('g', { class: 'petal', role: 'button', tabindex: 0, 'aria-label': item.textContent.trim() }, turn);
    make('path', { d: 'M0 -34C52 -84 58 -168 0 -218C-58 -168 -52 -84 0 -34Z' }, petal);
    petal.addEventListener('click', () => pick(i));
    petal.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && pick(i));
    petal.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      pick(i);
    });
    return petal;
  });
  make('circle', { class: 'flower__heart', r: 30 }, svg);
  function pick(i) {
    items.forEach((item, k) => item.classList.toggle('now', k === i));
    petals.forEach((petal, k) => {
      petal.classList.toggle('now', k === i);
      petal.setAttribute('aria-pressed', k === i);
    });
  }
  pick(0);
  // It opens as it comes up the page.
  if (motion) {
    add(svg, 'pass', (p) => {
      const q = soft(span(p, 0.1, 0.5));
      petals.forEach((petal, i) => petal.parentNode.setAttribute('transform', `rotate(${(360 / items.length) * i * q}) scale(${0.35 + 0.65 * q})`));
    });
  }
}
