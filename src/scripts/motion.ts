// Site-wide motion: the home hero's first-visit entrance, scroll reveals and project card tilt.
// Rules: transform and opacity only, ease-out for anything entering, short staggers,
// content is visible without JavaScript, and reduced motion keeps only gentle fades.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const EASE = 'expo.out'; // matches --ease-out, cubic-bezier(0.16, 1, 0.3, 1)

// Everything that rises into place as it scrolls into view. Siblings matched together stagger.
const REVEAL = [
  '.services__head', '.rows .row',
  '.split__text', '.demo',
  '.section__head', '.projects > .project',
  '.post-row', '.cta-band__row > *',
  '.steps > *', '.skills > *', '.who', '.how', '.facts > *',
].join(', ');

function heroIntro() {
  const root = document.documentElement;
  if (!root.classList.contains('intro')) return;
  const lines = gsap.utils.toArray<HTMLElement>('.hero .line > span');
  const rest = gsap.utils.toArray<HTMLElement>('.hero .lead, .hero__actions .btn, .logo3d__hint');
  // Hand the start state from the stylesheet to GSAP in the same frame, so nothing flashes
  // and GSAP doesn't read the stylesheet's offset as a starting value of its own.
  root.classList.remove('intro');
  gsap.set(lines, { y: 0, yPercent: 105 });
  gsap.set(rest, { opacity: 0, y: 14 });
  gsap.timeline({ defaults: { ease: EASE } })
    .to(lines, { yPercent: 0, duration: 0.9, stagger: 0.07 })
    .to(rest, { opacity: 1, y: 0, duration: 0.7, stagger: 0.05, clearProps: 'all' }, 0.35);
}

function reveals(reduce: boolean) {
  const fold = innerHeight * 0.92;
  // Anything already on screen at load stays put; only what is below the fold waits.
  const items = gsap.utils.toArray<HTMLElement>(REVEAL).filter((el) => el.getBoundingClientRect().top > fold);
  if (!items.length) return;
  gsap.set(items, reduce ? { opacity: 0 } : { opacity: 0, y: 28 });
  ScrollTrigger.batch(items, {
    start: 'top 90%',
    once: true,
    onEnter: (batch) => gsap.to(batch, {
      opacity: 1, y: 0,
      duration: reduce ? 0.4 : 0.8,
      ease: reduce ? 'none' : EASE,
      stagger: 0.06,
      clearProps: 'transform,opacity',
    }),
  });
}

function cardTilt() {
  gsap.utils.toArray<HTMLElement>('.project').forEach((card) => {
    const face = card.querySelector<HTMLElement>('.project__face b');
    gsap.set(card, { transformPerspective: 900 });
    const rx = gsap.quickTo(card, 'rotationX', { duration: 0.5, ease: 'power3.out' });
    const ry = gsap.quickTo(card, 'rotationY', { duration: 0.5, ease: 'power3.out' });
    const fx = face && gsap.quickTo(face, 'x', { duration: 0.6, ease: 'power3.out' });
    const fy = face && gsap.quickTo(face, 'y', { duration: 0.6, ease: 'power3.out' });
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      rx(-py * 6); ry(px * 8);
      fx?.(px * 10); fy?.(py * 8);
    });
    card.addEventListener('pointerleave', () => { rx(0); ry(0); fx?.(0); fy?.(0); });
  });
}

export function initMotion() {
  const mm = gsap.matchMedia();
  mm.add({
    full: '(prefers-reduced-motion: no-preference)',
    reduce: '(prefers-reduced-motion: reduce)',
    fine: '(hover: hover) and (pointer: fine)',
  }, (ctx) => {
    const { full, reduce, fine } = ctx.conditions as Record<string, boolean>;
    if (full) heroIntro();
    reveals(reduce);
    if (full && fine) cardTilt();
  });
}
