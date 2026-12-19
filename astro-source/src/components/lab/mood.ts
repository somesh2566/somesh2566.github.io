// "Say it in your own words": a miniature Vessel shop page that restyles itself around the scent that fits what the
// visitor types. A small sentence-embedding model (all-MiniLM-L6-v2, int8) runs in a Web Worker on the visitor's
// device; it loads only after a click. The three suggestion chips work before that, from answers computed at build
// time (scripts/mood-build.mjs).
import type { DemoCtx } from './boot';
import { MOOD_SCENTS, type MoodScent } from './mood/scents';
import type { Ranked } from './mood/match';
import type { Out } from './mood/worker';
import precomputed from './mood/precomputed.json';
import { photo } from '../../config/credits';

const byId = new Map(MOOD_SCENTS.map((s) => [s.id, s]));
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const EASE = 'cubic-bezier(0.2, 0.7, 0.1, 1)';
const MIN_SCORE = 0.3; // below this the best match is only a guess, and we say so

export function init(stage: HTMLElement, ctx: DemoCtx) {
  const root = stage.querySelector<HTMLElement>('[data-mood]');
  if (!root) return;
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const form = $<HTMLFormElement>('[data-ask]');
  const input = $<HTMLInputElement>('[data-q]');
  const go = $<HTMLButtonElement>('[data-go]');
  const goLabel = $('[data-go-label]');
  const goSize = $('[data-go-size]');
  const status = $('[data-status]');
  const progress = $('[data-progress]');
  const bar = $('[data-progress-bar]');
  const fill = $('[data-progress-fill]');
  const chips = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-chip]'));
  const pics = Array.from(root.querySelectorAll<HTMLImageElement>('[data-pic]'));
  const credit = $('[data-credit]');
  const nameEl = $('[data-name]');
  const nameSr = $('[data-name-sr]');
  const swaps = Array.from(root.querySelectorAll<HTMLElement>('[data-swap]'));
  const why = $('[data-why]');
  const whyLine = $('[data-why-line]');
  const alts = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-alt]'));
  const live = $('[data-live]');
  const bagBtn = $<HTMLButtonElement>('[data-bag]');
  const bagNote = $('[data-bag-note]');
  const reduced = ctx.reduced;

  const base = `${import.meta.env.BASE_URL.replace(/\/$/, '')}/lab/mood/`;
  // Runtime: the CPU (WebAssembly) build by default. Measured on this model, WebGPU was slower (14 s to set up,
  // about 1 s per query while it compiles shaders for each new sentence length, against 12 ms on the CPU) and needs a
  // 13 MB bigger runtime, so it is off. To compare: move ort-wasm-simd-threaded.asyncify.* back from asset-src/unused/mood-ort/
  // into public/lab/mood/ort/, set PREFER_WEBGPU, and use ?mood-device=webgpu.
  const PREFER_WEBGPU = false;
  const override = new URLSearchParams(location.search).get('mood-device');
  const device: 'auto' | 'webgpu' | 'wasm' =
    PREFER_WEBGPU && override !== 'wasm' ? (override === 'webgpu' ? 'webgpu' : 'auto') : 'wasm';
  // State the download the click really starts (uncompressed; a compressing server sends less)
  const gpuLikely = device === 'webgpu' || (device === 'auto' && 'gpu' in navigator);
  const sizeMb = gpuLikely ? root.dataset.sizeGpu : root.dataset.sizeWasm;
  goSize.textContent = `(loads ${sizeMb} MB once)`;

  let current = root.dataset.scent || MOOD_SCENTS[0].id;
  let ranking: Ranked[] | null = null;
  let token = 0;
  let running: Animation[] = [];

  // Split the product name into letters inside word masks, for the rise-in.
  const splitName = (text: string) => {
    nameEl.textContent = '';
    text.split(' ').forEach((word, wi, words) => {
      const w = document.createElement('span');
      w.className = 'w';
      for (const ch of word) {
        const c = document.createElement('span');
        c.className = 'c';
        c.textContent = ch;
        w.append(c);
      }
      nameEl.append(w);
      if (wi < words.length - 1) nameEl.append(' ');
    });
  };
  splitName(byId.get(current)!.name);

  // Fonts: fetch every scent's faces the first time the visitor shows interest, so swaps never flash.
  const fontKeys = (s: MoodScent) => [
    `${s.fonts.displayStyle} ${s.fonts.displayWeight} 1em ${s.fonts.display}`,
    `normal 400 1em ${s.fonts.body}`,
    `${s.fonts.lineStyle} ${s.fonts.lineWeight} 1em ${s.fonts.line}`,
  ];
  const loadFonts = (s: MoodScent) =>
    Promise.all(fontKeys(s).map((k) => document.fonts.load(k, s.name).catch(() => []))).then(() => undefined);
  let fontsWarm = false;
  const warmFonts = () => {
    if (fontsWarm) return;
    fontsWarm = true;
    MOOD_SCENTS.forEach((s) => void loadFonts(s));
  };
  root.addEventListener('pointerenter', warmFonts, { once: true });
  root.addEventListener('focusin', warmFonts, { once: true });

  // Photos: two stacked images; the incoming one is decoded first, then wiped in.
  let front = pics[0];
  const preparePhoto = async (s: MoodScent) => {
    const p = photo(s.photo.concept, s.photo.name);
    const back = pics.find((x) => x !== front)!;
    back.srcset = `${p.src800} 800w, ${p.src1600} 1600w`;
    back.sizes = front.sizes;
    back.src = p.src800;
    back.style.objectPosition = s.photo.position;
    try {
      await back.decode();
    } catch {
      /* show it anyway */
    }
    return { back, credit: `Photo: ${p.author}, Unsplash` };
  };
  const revealPhoto = (back: HTMLImageElement) => {
    if (back === front) return;
    back.hidden = false;
    const old = front;
    front = back;
    if (reduced) {
      back.classList.add('is-front');
      old.classList.remove('is-front');
      old.hidden = true;
      return;
    }
    back.classList.add('is-entering');
    const a = back.animate(
      [
        { clipPath: 'inset(100% 0 0 0)', transform: 'scale(1.08)' },
        { clipPath: 'inset(0% 0 0 0)', transform: 'scale(1)' },
      ],
      { duration: 1100, easing: EASE },
    );
    a.finished
      .then(() => {
        back.classList.add('is-front');
        back.classList.remove('is-entering');
        if (front === back) {
          old.classList.remove('is-front');
          old.hidden = true;
        }
      })
      .catch(() => {});
  };

  const setScent = (s: MoodScent) => {
    const st = root.style;
    st.setProperty('--mood-bg', s.palette.bg);
    st.setProperty('--mood-surface', s.palette.surface);
    st.setProperty('--mood-ink', s.palette.ink);
    st.setProperty('--mood-accent', s.palette.accent);
    st.setProperty('--mood-liquid', s.palette.liquid);
    st.setProperty('--mood-display', s.fonts.display);
    st.setProperty('--mood-body', s.fonts.body);
    st.setProperty('--mood-dw', String(s.fonts.displayWeight));
    st.setProperty('--mood-ds', s.fonts.displayStyle);
    st.setProperty('--mood-track', `${s.fonts.tracking}em`);
    st.setProperty('--mood-scale', String(s.fonts.scale));
    st.setProperty('--mood-line', s.fonts.line);
    st.setProperty('--mood-ls', s.fonts.lineStyle);
    st.setProperty('--mood-lw', String(s.fonts.lineWeight));
    root.toggleAttribute('data-upper', !!s.fonts.upper);
    root.dataset.scent = s.id;
    splitName(s.name);
    nameSr.textContent = s.name;
    $('[data-no]').textContent = `No. ${s.no}`;
    $('[data-family]').textContent = s.family;
    $('[data-line]').textContent = s.line;
    $('[data-desc]').textContent = s.description;
    $('[data-top]').textContent = s.notes.top;
    $('[data-heart]').textContent = s.notes.heart;
    $('[data-base]').textContent = s.notes.base;
    $('[data-price]').textContent = `€${s.price}`;
    $('[data-label]').textContent = s.name;
    bagNote.textContent = '';
  };

  const show = async (id: string) => {
    if (id === current) return;
    const s = byId.get(id);
    if (!s) return;
    current = id;
    const my = ++token;
    running.forEach((a) => a.cancel());
    running = [];
    const ready = Promise.all([loadFonts(s), preparePhoto(s)]);
    if (!reduced) {
      const out = [nameEl, ...swaps].map((el) =>
        el.animate([{ opacity: 0, transform: 'translateY(-6px)' }], { duration: 200, easing: 'ease-in', fill: 'forwards' }),
      );
      running.push(...out);
      await Promise.all(out.map((a) => a.finished.catch(() => {})));
    }
    // Wait for the new faces and photo, but never long: a slow network still gets a quick restyle.
    const got = await Promise.race([ready, wait(reduced ? 300 : 600).then(() => null)]);
    if (my !== token) return;
    running.forEach((a) => a.cancel());
    running = [];
    root.classList.toggle('is-instant', reduced);
    setScent(s);
    const pic = got ? got[1] : await preparePhoto(s);
    if (my !== token) return;
    credit.textContent = pic.credit;
    revealPhoto(pic.back);
    if (reduced) return;
    const chars = Array.from(nameEl.querySelectorAll<HTMLElement>('.c'));
    chars.forEach((c, i) => {
      running.push(
        c.animate([{ transform: 'translateY(112%)' }, { transform: 'translateY(0)' }], {
          duration: 900,
          delay: 60 + i * 28,
          easing: EASE,
          fill: 'backwards',
        }),
      );
    });
    swaps.forEach((el, i) => {
      running.push(
        el.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], {
          duration: 700,
          delay: 200 + i * 90,
          easing: EASE,
          fill: 'backwards',
        }),
      );
    });
  };

  // The "why" line and the two runner-ups
  const renderWhy = (shownId: string) => {
    if (!ranking) return;
    const entry = ranking.find((r) => r.id === shownId) ?? ranking[0];
    const isTop = entry.id === ranking[0].id;
    const guess = ranking[0].score < MIN_SCORE;
    whyLine.textContent = '';
    const strong = document.createElement('strong');
    strong.textContent = isTop ? (guess ? 'A loose guess: ' : 'Why this one: ') : 'Your pick: ';
    whyLine.append(strong);
    const q1 = document.createElement('q');
    q1.textContent = entry.near[0][0];
    const q2 = document.createElement('q');
    q2.textContent = entry.near[1][0];
    whyLine.append(guess && isTop ? 'nothing in the range is close, but the nearest moods are ' : 'your words sit closest to ', q1, ' and ', q2, '.');
    if (guess && isTop) whyLine.append(' Try a place, a season or a moment.');
    const others = ranking.filter((r) => r.id !== shownId).slice(0, 2);
    alts.forEach((b, i) => {
      const o = others[i];
      b.hidden = !o;
      if (!o) return;
      const sc = byId.get(o.id)!;
      b.textContent = sc.name;
      b.dataset.id = o.id;
      b.setAttribute('aria-label', `Show ${sc.name}, ${sc.family.toLowerCase()}`);
    });
    why.hidden = false;
  };

  let announceTimer = 0;
  const announce = (shownId: string) => {
    clearTimeout(announceTimer);
    announceTimer = window.setTimeout(() => {
      if (!ranking) return;
      const s = byId.get(shownId)!;
      const entry = ranking.find((r) => r.id === shownId) ?? ranking[0];
      const others = ranking.filter((r) => r.id !== shownId).slice(0, 2).map((r) => byId.get(r.id)!.name);
      live.textContent = `${shownId === ranking[0].id ? 'Best match' : 'Showing'}: ${s.name}, ${s.family.toLowerCase()}. Closest to “${entry.near[0][0]}” and “${entry.near[1][0]}”. Also close: ${others.join(' and ')}.`;
    }, 650);
  };

  const applyRanking = (r: Ranked[]) => {
    ranking = r;
    const top = r[0].id;
    renderWhy(top);
    announce(top);
    void show(top);
  };

  // ---- The model (Web Worker) ----
  let worker: Worker | null = null;
  let ready = false;
  let loading = false;
  let qid = 0;
  let shownQid = 0;
  const stats = { device: '', loadMs: 0, warmMs: 0, times: [] as number[] };
  (window as unknown as { __mood: typeof stats }).__mood = stats;

  const setStatus = (t: string) => (status.textContent = t);
  const mbOf = (n: number) => (n / 1e6).toFixed(0);

  const query = (text: string) => {
    const t = text.trim();
    if (!ready || !worker || t.length < 3) return;
    worker.postMessage({ type: 'match', id: ++qid, text: t });
  };

  const fail = (msg: string) => {
    console.warn('[lab] mood:', msg);
    loading = false;
    ready = false;
    worker?.terminate();
    worker = null;
    progress.hidden = true;
    go.removeAttribute('aria-disabled');
    goLabel.textContent = 'Try loading again';
    goSize.hidden = true;
    setStatus('The model could not load on this device. The three suggestions still work.');
  };

  const onMessage = (e: MessageEvent<Out>) => {
    const m = e.data;
    if (m.type === 'progress') {
      const pct = Math.min(100, Math.round((m.loaded / m.total) * 100));
      fill.style.setProperty('--p', String(pct / 100));
      bar.setAttribute('aria-valuenow', String(pct));
      setStatus(`Loading the model: ${mbOf(m.loaded)} of ${mbOf(m.total)} MB`);
    } else if (m.type === 'ready') {
      ready = true;
      loading = false;
      stats.device = m.device;
      stats.loadMs = m.loadMs;
      stats.warmMs = m.warmMs;
      progress.hidden = true;
      go.removeAttribute('aria-disabled');
      goLabel.textContent = 'Find my scent';
      goSize.hidden = true;
      setStatus(`Model ready on your ${m.device === 'webgpu' ? 'graphics chip' : 'processor'}. Results change as you type.`);
      if (input.value.trim().length >= 3) query(input.value);
      else input.focus();
    } else if (m.type === 'result') {
      if (m.id < shownQid) return;
      shownQid = m.id;
      stats.times.push(m.ms);
      setStatus(`Matched in ${m.ms < 10 ? m.ms.toFixed(1) : Math.round(m.ms)} ms on your device.`);
      applyRanking(m.ranking);
    } else if (m.type === 'error') {
      fail(m.message);
    }
  };

  const startLoad = () => {
    if (ready || loading) return;
    loading = true;
    go.setAttribute('aria-disabled', 'true');
    goLabel.textContent = 'Loading the model';
    goSize.hidden = true;
    progress.hidden = false;
    fill.style.setProperty('--p', '0');
    setStatus('Starting…');
    try {
      worker = new Worker(`${base}mood-worker.js`, { type: 'module', name: 'vessel-mood' });
    } catch (err) {
      fail(String(err));
      return;
    }
    worker.onmessage = onMessage;
    worker.onerror = (ev) => {
      ev.preventDefault();
      fail(ev.message || 'worker error');
    };
    worker.postMessage({ type: 'load', base, device });
  };

  // ---- Controls ----
  let debounce = 0;
  input.addEventListener('input', () => {
    chips.forEach((c) => c.setAttribute('aria-pressed', 'false'));
    clearTimeout(debounce);
    if (ready) {
      debounce = window.setTimeout(() => query(input.value), 180);
    } else if (!loading && input.value.trim()) {
      setStatus('Press “Find my scent” to match your own words.');
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (go.getAttribute('aria-disabled') === 'true') return;
    if (!ready) startLoad();
    else if (input.value.trim().length >= 3) query(input.value);
    else input.focus();
  });

  chips.forEach((chip) =>
    chip.addEventListener('click', () => {
      const text = chip.dataset.chip!;
      input.value = text;
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
      if (ready) {
        query(text);
        return;
      }
      const r = (precomputed as Record<string, Ranked[]>)[text.toLowerCase()];
      if (r) {
        applyRanking(r);
        if (!loading) setStatus('Matched from an answer worked out in advance. Load the model to try your own words.');
      }
    }),
  );

  alts.forEach((b) =>
    b.addEventListener('click', () => {
      const id = b.dataset.id;
      if (!id) return;
      renderWhy(id);
      announce(id);
      void show(id);
    }),
  );

  let bagTimer = 0;
  bagBtn.addEventListener('click', () => {
    clearTimeout(bagTimer);
    bagNote.textContent = `This is a sample shop, so ${byId.get(current)!.name} was not added to a bag.`;
    bagTimer = window.setTimeout(() => (bagNote.textContent = ''), 5000);
  });

  // Free the model's memory when the visitor leaves for good (the back/forward cache keeps it otherwise)
  window.addEventListener('pagehide', (e) => {
    if (!e.persisted) worker?.terminate();
  });
}
