// Bento tiles: theme chart, keyboard tile, privacy switch, orbit pause. Waveform lives in wave.ts.
import { initWave } from './wave';

type Theme = { id: string; label: string; weeks: number[] };

function initChart(tile: HTMLElement) {
  const bars = tile.querySelector<HTMLElement>('[data-bars]');
  const readout = tile.querySelector<HTMLElement>('[data-readout]');
  if (!bars || !readout) return;
  const themes: Theme[] = JSON.parse(bars.dataset.themes || '[]');
  const max = Number(bars.dataset.max || 30);
  const btns = [...bars.querySelectorAll<HTMLButtonElement>('.bar')];
  const segs = [...tile.querySelectorAll<HTMLButtonElement>('[data-theme]')];
  let theme = themes[0];

  const say = (i: number) => {
    const v = theme.weeks[i];
    const when = i === 11 ? 'This week' : `${11 - i} week${11 - i === 1 ? '' : 's'} ago`;
    readout.innerHTML = `${when}: <strong>${v}</strong> calls mentioned ${theme.label.toLowerCase()}`;
  };
  btns.forEach((b, i) => {
    b.addEventListener('pointerenter', () => say(i));
    b.addEventListener('focus', () => say(i));
    b.addEventListener('click', () => say(i));
  });
  bars.addEventListener('pointerleave', () => say(11));
  segs.forEach((s) =>
    s.addEventListener('click', () => {
      theme = themes.find((t) => t.id === s.dataset.theme) || theme;
      segs.forEach((x) => x.setAttribute('aria-pressed', String(x === s)));
      btns.forEach((b, i) => {
        b.style.setProperty('--h', String(theme.weeks[i] / max));
        b.setAttribute('aria-label', `Week ${i + 1}: ${theme.weeks[i]} calls`);
      });
      say(11);
    }),
  );
}

function initKeys(tile: HTMLElement) {
  const out = tile.querySelector<HTMLElement>('[data-keys-out]');
  const caps = [...tile.querySelectorAll<HTMLButtonElement>('[data-key]')];
  if (!out) return;
  const fire = (k: string) => {
    const cap = caps.find((c) => c.dataset.key === k);
    if (!cap) return false;
    const label = cap.getAttribute('aria-label')!.split(': ')[1];
    out.innerHTML = `<b>${k === '/' ? '/' : k.toUpperCase()}</b> ${label}`;
    cap.classList.add('down');
    window.setTimeout(() => cap.classList.remove('down'), 180);
    return true;
  };
  caps.forEach((c) => c.addEventListener('click', () => fire(c.dataset.key!)));
  // only listens while the tile (or a key inside it) has focus: no global character shortcuts
  tile.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (fire(e.key.toLowerCase())) e.preventDefault();
  });
  tile.addEventListener('pointerdown', (e) => {
    if (!(e.target as HTMLElement).closest('button')) window.setTimeout(() => tile.focus(), 0);
  });
}

function initPrivacy(tile: HTMLElement) {
  const sw = tile.querySelector<HTMLButtonElement>('[data-switch]');
  const note = tile.querySelector<HTMLElement>('[data-priv-note]');
  if (!sw || !note) return;
  sw.addEventListener('click', () => {
    const on = sw.getAttribute('aria-checked') !== 'true';
    sw.setAttribute('aria-checked', String(on));
    tile.classList.toggle('redacted', on);
    note.textContent = on
      ? 'On: names, phone numbers and emails are removed from audio and text for everyone without admin access.'
      : 'Off: everyone with access hears and reads everything.';
  });
}

function initOrbit(root: HTMLElement) {
  const btn = root.querySelector<HTMLButtonElement>('[data-orbit-toggle]');
  const tile = btn?.closest<HTMLElement>('.tile');
  if (!btn || !tile) return;
  new IntersectionObserver(([en]) => tile.classList.toggle('offscreen', !en.isIntersecting)).observe(tile);
  btn.addEventListener('click', () => {
    const paused = tile.classList.toggle('paused');
    btn.textContent = paused ? 'Play animation' : 'Pause animation';
  });
}

export function initBento(root: HTMLElement) {
  const wave = root.querySelector<HTMLElement>('[data-wave]');
  if (wave) initWave(wave);
  const chart = root.querySelector<HTMLElement>('[data-bars]')?.closest<HTMLElement>('.tile');
  if (chart) initChart(chart);
  const keys = root.querySelector<HTMLElement>('[data-keys]');
  if (keys) initKeys(keys);
  const priv = root.querySelector<HTMLElement>('[data-privacy]');
  if (priv) initPrivacy(priv);
  initOrbit(root);
}
