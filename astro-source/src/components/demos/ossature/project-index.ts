// Project index <-> detail view. Same-document View Transitions morph the chosen drawing and title;
// browsers without the API (or reduced motion) switch instantly. Hash + history keep Back working.
import { initSmoothScroll } from '../../../scripts/smooth';

type Source = { fig: HTMLElement | null; title: HTMLElement | null };
type VT = { finished: Promise<void> };
type DocVT = Document & { startViewTransition?: (cb: () => void) => VT };

export function initIndex(root: HTMLElement) {
  const list = root.querySelector<HTMLElement>('[data-list]')!;
  const details = new Map<string, HTMLElement>();
  root.querySelectorAll<HTMLElement>('[data-detail]').forEach((d) => details.set(d.dataset.detail!, d));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let current: string | null = null;
  let busy = false;

  // JS takes over: hide the long no-JS reading of every project
  root.classList.add('is-js');
  details.forEach((d) => (d.hidden = true));

  const parts = (scope: Element | null): Source => ({
    fig: scope?.querySelector<HTMLElement>('[data-vt-fig]') ?? null,
    title: scope?.querySelector<HTMLElement>('[data-vt-title]') ?? null,
  });
  // the focusable title link of a project in the list (the picture link is a duplicate, hidden from AT)
  const rowFor = (slug: string) => list.querySelector<HTMLElement>(`[data-open="${slug}"][data-row]`);
  const entryFor = (slug: string) => list.querySelector<HTMLElement>(`[data-entry="${slug}"]`);

  const headerH = () => (document.querySelector<HTMLElement>('.top')?.offsetHeight ?? 0) + 16;
  function scrollTo(el: HTMLElement, offset = -headerH()) {
    const lenis = initSmoothScroll();
    if (lenis) lenis.scrollTo(el, { immediate: true, offset, force: true });
    else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + offset, behavior: 'instant' as ScrollBehavior });
  }

  function run(from: Source, to: () => Source, update: () => void, after: () => void) {
    const doc = document as DocVT;
    if (!doc.startViewTransition || reduce.matches) {
      update();
      after();
      return;
    }
    busy = true;
    if (from.fig) from.fig.style.viewTransitionName = 'oss-fig';
    if (from.title) from.title.style.viewTransitionName = 'oss-title';
    let target: Source = { fig: null, title: null };
    const vt = doc.startViewTransition(() => {
      if (from.fig) from.fig.style.viewTransitionName = '';
      if (from.title) from.title.style.viewTransitionName = '';
      update();
      target = to();
      if (target.fig) target.fig.style.viewTransitionName = 'oss-fig';
      if (target.title) target.title.style.viewTransitionName = 'oss-title';
    });
    vt.finished.finally(() => {
      if (target.fig) target.fig.style.viewTransitionName = '';
      if (target.title) target.title.style.viewTransitionName = '';
      busy = false;
      after();
    });
  }

  function open(slug: string, from: Source, push = true) {
    const d = details.get(slug);
    if (!d || busy) return;
    run(
      from,
      () => parts(d),
      () => {
        list.hidden = true;
        details.forEach((el, k) => (el.hidden = k !== slug));
        current = slug;
        root.classList.add('is-detail');
        scrollTo(d);
      },
      () => d.querySelector<HTMLElement>('.d-title')?.focus({ preventScroll: true }),
    );
    if (push) history.pushState({ oss: slug }, '', `#${slug}`);
  }

  function close(push = true) {
    if (!current || busy) return;
    const slug = current;
    const row = rowFor(slug);
    run(
      parts(details.get(slug)!),
      () => parts(entryFor(slug)),
      () => {
        details.forEach((el) => (el.hidden = true));
        list.hidden = false;
        current = null;
        root.classList.remove('is-detail');
        const entry = entryFor(slug);
        if (entry) scrollTo(entry, -window.innerHeight / 5);
      },
      () => row?.focus({ preventScroll: true }),
    );
    if (push) history.pushState({ oss: null }, '', '#work');
  }

  // Capture phase so the shared smooth-scroll anchor handler never sees these clicks
  document.addEventListener(
    'click',
    (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const t = e.target as HTMLElement;
      const opener = t.closest<HTMLElement>('[data-open]');
      const closer = t.closest<HTMLElement>('[data-close]');
      if (!opener && !closer) return;
      e.preventDefault();
      e.stopPropagation();
      if (closer) return close();
      const scope = opener!.closest('[data-vt-scope]') ?? opener!;
      open(opener!.dataset.open!, parts(scope));
    },
    true,
  );

  window.addEventListener('popstate', () => {
    const slug = location.hash.slice(1);
    if (details.has(slug)) open(slug, current ? parts(details.get(current)!) : parts(entryFor(slug)), false);
    else if (current) close(false);
  });

  const initial = location.hash.slice(1);
  if (details.has(initial)) {
    list.hidden = true;
    details.get(initial)!.hidden = false;
    current = initial;
    root.classList.add('is-detail');
  }
}
