import type { DemoCtx } from './boot';

type Pkg = { name: string; for: string; includes: string[]; usd: number; inr: number; timeline: string };
type Key = 'audit' | 'launch' | 'signature' | 'immersive';
const NAME: Record<Key, string> = { audit: 'Conversion audit', launch: 'Launch page', signature: 'Signature site', immersive: 'Immersive 3D' };
const SCORES: Record<string, Partial<Record<Key, number>>> = {
  sell: { signature: 2, immersive: 1 },
  leads: { launch: 2, audit: 1 },
  brand: { signature: 3 },
  launch: { immersive: 3, launch: 1 },
  none: { launch: 1, signature: 1, immersive: 1 },
  leaky: { audit: 3 },
  dated: { signature: 2 },
  month: { audit: 2, launch: 2 },
  quarter: { signature: 2, launch: 1 },
  right: { immersive: 2, signature: 1 },
};
const ORDER: Key[] = ['signature', 'launch', 'audit', 'immersive'];

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export function init(stage: HTMLElement, _ctx: DemoCtx) {
  const form = stage.querySelector<HTMLFormElement>('.qz')!;
  const out = stage.querySelector<HTMLElement>('.qz-result')!;
  const pkgs: Pkg[] = JSON.parse(form.dataset.packages || '[]');
  const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('change', () => {
    const data = new FormData(form);
    const answers = ['goal', 'now', 'when'].map((k) => data.get(k) as string | null);
    const answered = answers.filter(Boolean).length;
    if (answered < 3) {
      out.innerHTML = `<p class="qz-empty">${answered} of 3 answered. ${3 - answered === 1 ? 'One more' : `${3 - answered} more`} and the package we would start with appears here.</p>`;
      return;
    }
    const score: Record<Key, number> = { audit: 0, launch: 0, signature: 0, immersive: 0 };
    answers.forEach((a) => Object.entries(SCORES[a!] ?? {}).forEach(([k, v]) => (score[k as Key] += v!)));
    const best = ORDER.reduce((b, k) => (score[k] > score[b] ? k : b), ORDER[0]);
    const p = pkgs.find((x) => x.name === NAME[best]) ?? pkgs[0];
    if (!p) return;
    out.innerHTML = `
      <div class="qz-pick">
        <p class="qz-kicker">We would start with</p>
        <p class="qz-name">${esc(p.name)}</p>
        <p class="qz-for">${esc(p.for)}.</p>
        <ul>${p.includes.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
        <p class="qz-price">From ${usd.format(p.usd)} (${inr.format(p.inr)}), ${esc(p.timeline)}.</p>
        <a class="btn btn-primary" href="/#contact">Book a call about ${esc(p.name.toLowerCase())}</a>
      </div>`;
  });
}
