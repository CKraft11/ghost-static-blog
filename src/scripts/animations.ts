// Site-wide animations, built on Motion (https://motion.dev/docs).
// Loaded on every page from Layout.astro. The work experience slider has its own
// script in components/ExperienceCarousel.astro; simple hovers are plain CSS.
import { animate, backOut, circInOut, hover, scroll, transform } from 'motion';

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The header bar shrinks into a floating pill over the first 200px of scrolling. */
function shrinkHeader() {
  const bar = document.querySelector<HTMLElement>('.site-header__bar');
  if (!bar?.parentElement) return;
  const SCROLL = [0, 200];
  let full = 0;
  let fit = 0;
  let y = 0;

  const render = () => {
    bar.style.width = `${transform(y, SCROLL, [full, fit], { ease: circInOut })}px`;
    bar.style.scale = String(transform(y, SCROLL, [1, 0.95], { ease: backOut }));
    bar.style.borderRadius = `${transform(y, SCROLL, [16, 80], { ease: circInOut })}px`;
  };
  const measure = () => {
    const style = getComputedStyle(bar.parentElement!);
    full = bar.parentElement!.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    bar.style.width = 'fit-content';
    fit = Math.min(full, Math.max(240, bar.offsetWidth));
    render();
  };

  measure();
  document.fonts.ready.then(measure); // text width changes once the font is in
  addEventListener('resize', measure);
  addEventListener('load', measure);
  scroll((_progress: number, info: { y: { current: number } }) => {
    y = info.y.current;
    render();
  });
}

/** Post cards grow slightly and their button pops. */
function cardHover() {
  hover('.post-card', (card) => {
    const el = card as HTMLElement;
    const button = el.querySelector('.btn');
    const scale = Math.min(1.05, (document.documentElement.clientWidth - 8) / el.offsetWidth);
    animate(el, { scale }, { duration: 0.4, ease: 'easeOut' });
    if (button) animate(button, { scale: 1.2 }, { duration: 0.4, ease: 'backOut' });
    return () => {
      animate(el, { scale: 1 }, { duration: 0.4, ease: 'easeOut' });
      if (button) animate(button, { scale: 1 }, { duration: 0.4, ease: 'easeOut' });
    };
  });
}

if (!reduceMotion) {
  shrinkHeader();
  cardHover();
}
