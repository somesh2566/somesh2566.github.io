// Hero mini app: tag quotes in the transcript, watch tag counts update, search/filter the library instantly.
type Quote = { id: string; text: string; who: string; call: string; tag: string; when: string };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function initTour(root: HTMLElement) {
  const labels: Record<string, string> = JSON.parse(root.dataset.tags || '{}');
  let quotes: Quote[] = JSON.parse(root.dataset.library || '[]');
  const call = root.dataset.call || '';
  const them = root.dataset.them || '';
  const list = root.querySelector<HTMLElement>('[data-list]')!;
  const status = root.querySelector<HTMLElement>('[data-status]')!;
  const search = root.querySelector<HTMLInputElement>('[data-search]')!;
  const filterBtns = [...root.querySelectorAll<HTMLButtonElement>('[data-filter]')];
  let filter = 'all';
  let query = '';
  let fresh: string | null = null;
  let statusTimer = 0;

  const highlight = (text: string) => {
    if (!query) return esc(text);
    const re = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    return text.split(re).map((part, i) => (i % 2 ? `<mark>${esc(part)}</mark>` : esc(part))).join('');
  };

  function render(message?: string) {
    const q = query.toLowerCase();
    const shown = quotes.filter(
      (x) => (filter === 'all' || x.tag === filter) && (!q || `${x.text} ${x.who} ${x.call} ${labels[x.tag]}`.toLowerCase().includes(q)),
    );
    if (!shown.length) {
      const where = filter === 'all' ? 'the library' : `${labels[filter]}`;
      list.innerHTML = `<li class="empty">No quotes in ${esc(where)} mention “${esc(query)}”. Try “export” or <button type="button" data-clear>clear the search</button>.</li>`;
    } else {
      list.innerHTML = shown
        .map(
          (x) => `<li data-id="${x.id}" class="${x.id === fresh ? 'new enter' : ''}"><p class="q">${highlight(x.text)}</p><p class="src"><span class="chip">${esc(labels[x.tag])}</span>${esc(x.who)}, ${esc(x.call)}${x.when === 'Just now' ? ' <strong>just now</strong>' : ''}</p></li>`,
        )
        .join('');
    }
    // debounce the live region so screen readers are not flooded while typing
    window.clearTimeout(statusTimer);
    const text = shown.length === quotes.length ? `${quotes.length} quotes` : `${shown.length} of ${quotes.length} quotes`;
    statusTimer = window.setTimeout(() => (status.textContent = message || text), query ? 350 : 0);
    fresh = null;
  }

  function updateCounts(changedTag?: string) {
    const counts: Record<string, number> = { all: quotes.length };
    quotes.forEach((x) => (counts[x.tag] = (counts[x.tag] || 0) + 1));
    root.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
      const key = el.dataset.count!;
      el.textContent = String(counts[key] || 0);
      if (key === changedTag || key === 'all') {
        el.classList.remove('bump');
        void el.offsetWidth;
        el.classList.add('bump');
      }
    });
  }

  function toggle(hl: HTMLElement) {
    const id = hl.dataset.hl!;
    const tag = hl.dataset.tag!;
    const on = hl.getAttribute('aria-pressed') !== 'true';
    hl.setAttribute('aria-pressed', String(on));
    const label = hl.querySelector<HTMLElement>('[data-hl-label]');
    if (label) label.textContent = on ? `Tagged ${labels[tag]}` : `Tag as ${labels[tag]}`;
    const text = (hl.firstChild?.textContent || '').trim();
    if (on) {
      quotes = [{ id, text, who: them, call, tag, when: 'Just now' }, ...quotes];
      fresh = id;
    } else {
      quotes = quotes.filter((x) => x.id !== id);
    }
    root.classList.remove('nudge');
    updateCounts(tag);
    render(on ? `Tagged as ${labels[tag]}. ${quotes.length} quotes` : `Tag removed. ${quotes.length} quotes`);
  }

  root.querySelectorAll<HTMLElement>('[data-hl]').forEach((hl) => {
    hl.addEventListener('click', () => toggle(hl));
    hl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggle(hl);
      }
    });
  });

  filterBtns.forEach((btn) =>
    btn.addEventListener('click', () => {
      filter = btn.dataset.filter!;
      filterBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      render();
    }),
  );

  search.addEventListener('input', () => {
    query = search.value.trim();
    render();
  });

  list.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('[data-clear]')) {
      search.value = '';
      query = '';
      render();
      search.focus();
    }
  });

  // "/" focuses search while the pointer or focus is inside the demo (not a global shortcut)
  root.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== search) {
      e.preventDefault();
      search.focus();
    }
  });

  // One gentle invitation: untagged highlights pulse twice when the demo first comes into view
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((en) => en.isIntersecting)) {
          window.setTimeout(() => root.classList.add('nudge'), 1200);
          io.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    io.observe(root);
  }

  // expose a programmatic search hook for the keyboard tile
  root.addEventListener('fieldnote:search', ((e: CustomEvent<string>) => {
    search.value = e.detail;
    query = e.detail;
    render();
  }) as EventListener);
}
