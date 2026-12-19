// Monthly / annual switch: swaps prices and the billing line, which states the yearly saving.
export function initPricing(root: HTMLElement) {
  const radios = root.querySelectorAll<HTMLInputElement>('input[name="fn-period"]');
  const apply = (period: string) => {
    root.dataset.period = period;
    const key = period === 'annual' ? 'a' : 'm';
    root.querySelectorAll<HTMLElement>('.num[data-m]').forEach((el) => {
      el.textContent = el.dataset[key] || el.textContent;
      el.classList.remove('flip');
      void el.offsetWidth;
      el.classList.add('flip');
    });
    root.querySelectorAll<HTMLElement>('.bill[data-m]').forEach((el) => (el.textContent = el.dataset[key] || el.textContent));
  };
  radios.forEach((r) => r.addEventListener('change', () => r.checked && apply(r.value)));
}
