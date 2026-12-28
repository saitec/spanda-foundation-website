import { reach } from './reach.js';
import { plain, shadowFirst } from './shadow.js';
import { motion } from './motion.js';
import { flower, scenes, years } from './scenes.js';

document.documentElement.classList.add('js');
if (motion) document.documentElement.classList.add('moving');
flower();
years();
scenes();
document.querySelectorAll('[data-reach]').forEach(reach);

const looks = [...document.querySelectorAll('[data-look]')];
const pictures = looks.map((look) => look.querySelector('img'));
Promise.all([
  document.fonts.load('italic 40px "EB Garamond"'),
  document.fonts.load('500 16px Manrope'),
  ...pictures.map((img) => img.decode().catch(() => {})),
]).then(start);

function start() {
  const cards = looks.map((look) => {
    let card;
    try {
      card = shadowFirst(look);
    } catch (error) {
      look.classList.remove('look--drawn');
      look.querySelector('canvas')?.remove();
      card = plain(look);
    }
    return { look, ...card, open: false };
  });

  const show = (card, how) => {
    card.open = true;
    how();
    card.button.setAttribute('aria-pressed', 'true');
  };
  const hide = (card, how) => {
    card.open = false;
    how();
    card.button.setAttribute('aria-pressed', 'false');
  };

  // Until someone touches the pictures, one card stays open to show there is
  // something behind them all.
  let touched = false;
  const touch = (keep) => {
    if (touched) return;
    touched = true;
    cards.forEach((card) => card !== keep && card.open && hide(card, () => card.leave(true)));
  };

  cards.forEach((card) => {
    const { look } = card;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'look__hit';
    button.setAttribute('aria-label', look.querySelector('.look__card').innerText.replace(/\s+/g, ' ').trim());
    button.setAttribute('aria-pressed', 'false');
    card.button = button;
    look.append(button);

    look.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch') return;
      touch(card);
      show(card, () => card.enterAt(e));
    });
    look.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'touch') return;
      hide(card, () => card.leaveAt(e));
    });
    button.addEventListener('focus', () => {
      if (!button.matches(':focus-visible')) return;
      touch(card);
      show(card, () => card.enter('left'));
    });
    button.addEventListener('blur', () => card.open && !look.matches(':hover') && hide(card, () => card.leave(true)));
    // A tap opens a card and the next tap closes it. Enter and Space do the same.
    let kind = '';
    button.addEventListener('pointerdown', (e) => (kind = e.pointerType));
    button.addEventListener('click', (e) => {
      const byKey = e.detail === 0;
      if (!byKey && kind !== 'touch') return;
      touch(card);
      if (card.open) hide(card, () => (byKey ? card.leave(true) : card.leaveAt(e)));
      else show(card, () => (byKey ? card.enter('left') : card.enterAt(e)));
    });
  });

  // The opening: one pulse runs through the six, and the card marked data-open stays.
  cards.forEach((card, i) => {
    const stay = 'open' in card.look.dataset;
    if (!motion && !stay) return;
    gsap.delayedCall((0.35 + i * 0.16) * motion, () => {
      if (touched) return;
      show(card, () => card.enter('left'));
      if (!stay) gsap.delayedCall(0.75, () => !touched && hide(card, () => card.leave(true)));
    });
  });
}

// Once the conference is over the page says so, without anyone having to edit it.
if (Date.now() > Date.parse('2027-01-23T18:30:00Z')) {
  document.querySelector('[data-before]')?.remove();
  const text = document.querySelector('.conference__text p');
  if (text) text.textContent = 'The conference took place on 22 and 23 January 2027 in Bengaluru.';
}
