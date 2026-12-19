import type { DemoCtx } from './boot';

type VTDoc = Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } };

export function init(stage: HTMLElement, ctx: DemoCtx) {
  const list = stage.querySelector<HTMLElement>('.mo-list')!;
  const detail = stage.querySelector<HTMLElement>('.mo-detail')!;
  const hero = stage.querySelector<HTMLImageElement>('.mo-hero')!;
  const title = stage.querySelector<HTMLElement>('.mo-title')!;
  const note = stage.querySelector<HTMLElement>('.mo-note')!;
  const cost = stage.querySelector<HTMLElement>('.mo-cost')!;
  const back = stage.querySelector<HTMLButtonElement>('.mo-back')!;
  let openBtn: HTMLButtonElement | null = null;
  const doc = document as VTDoc;

  const name = (el: HTMLElement | null, n: string) => { if (el) el.style.viewTransitionName = n; };
  const run = (update: () => void) => {
    if (ctx.reduced || !doc.startViewTransition) { update(); return Promise.resolve(); }
    return doc.startViewTransition(update).finished;
  };

  stage.querySelectorAll<HTMLButtonElement>('.mo-item').forEach((btn) => {
    btn.addEventListener('click', async () => {
      openBtn = btn;
      const thumb = btn.querySelector<HTMLImageElement>('.mo-thumb');
      const label = btn.querySelector<HTMLElement>('.mo-name');
      // The big photo reuses the file the thumbnail already loaded, decoded before the morph starts.
      if (thumb) {
        hero.src = thumb.currentSrc || thumb.src;
        hero.alt = btn.dataset.alt ?? '';
        try { await hero.decode(); } catch { /* show it anyway */ }
      }
      name(thumb, 'lab-dish'); name(label, 'lab-dish-title');
      run(() => {
        name(thumb, ''); name(label, '');
        title.textContent = btn.dataset.name ?? '';
        note.textContent = btn.dataset.note ?? '';
        cost.textContent = `${btn.dataset.price}`;
        list.hidden = true;
        detail.hidden = false;
        name(hero, 'lab-dish'); name(title, 'lab-dish-title');
        title.focus({ preventScroll: true });
      });
    });
  });

  back.addEventListener('click', () => {
    const btn = openBtn;
    run(() => {
      name(hero, ''); name(title, '');
      detail.hidden = true;
      list.hidden = false;
      if (btn) {
        name(btn.querySelector<HTMLElement>('.mo-thumb'), 'lab-dish');
        name(btn.querySelector<HTMLElement>('.mo-name'), 'lab-dish-title');
        btn.focus({ preventScroll: true });
      }
    }).then(() => {
      if (btn) { name(btn.querySelector<HTMLElement>('.mo-thumb'), ''); name(btn.querySelector<HTMLElement>('.mo-name'), ''); }
    });
  });
  stage.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !detail.hidden) back.click();
  });
}
