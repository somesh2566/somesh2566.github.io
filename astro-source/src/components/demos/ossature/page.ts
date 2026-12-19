// Ossature page: the one load sequence (the wordmark settles onto its baseline, the photograph settles into its
// frame), the enquiry form, and the lazy lens on project pictures.
import { gsap, prefersReducedMotion } from '../../../scripts/smooth';
import { initDistort } from './distort';

function intro(root: HTMLElement) {
  if (prefersReducedMotion()) return;
  const word = root.querySelector<HTMLElement>('[data-word]');
  const pic = root.querySelector<HTMLElement>('[data-hero-pic]');
  const rise = root.querySelectorAll<HTMLElement>('[data-rise]');
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  // transforms only: nothing changes layout, and the h1 is never hidden (it is visible from the first paint)
  if (word) tl.from(word, { yPercent: 14, duration: 1.4 }, 0);
  // the photograph is the LCP image: it is painted at once and only settles (transform), never hidden
  if (pic) tl.from(pic, { scale: 1.06, duration: 1.8, ease: 'power3.out', clearProps: 'transform' }, 0);
  if (rise.length) tl.from(rise, { autoAlpha: 0, y: 10, duration: 0.7, stagger: 0.06, ease: 'power2.out', clearProps: 'all' }, 0.45);
}

function enquiry(root: HTMLElement) {
  const form = root.querySelector<HTMLFormElement>('[data-enquiry]');
  if (!form) return;
  const msg = form.querySelector<HTMLElement>('[data-enquiry-msg]')!;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const bad = [...form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[required]')].filter((f) => !f.checkValidity());
    form.querySelectorAll('[required]').forEach((f) => f.setAttribute('aria-invalid', String(bad.includes(f as HTMLInputElement))));
    if (bad.length) {
      const names = bad.map((b) => b.dataset.name || b.name);
      const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
      msg.textContent = `Add your ${list} to send the enquiry.`;
      msg.dataset.state = 'error';
      bad[0].focus();
      return;
    }
    msg.dataset.state = 'ok';
    msg.textContent = 'Enquiry ready. Ossature is a concept, so nothing was sent, but a real practice would reply within two working days.';
  });
}

export function initPage() {
  const root = document.querySelector<HTMLElement>('.oss');
  if (!root) return;
  intro(root);
  enquiry(root);
  initDistort();
}
