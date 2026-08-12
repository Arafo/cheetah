import type { AppContext, AppInstance } from '../types';

export function mount(container: HTMLElement, _ctx: AppContext): AppInstance {
  const h = document.createElement('h1');
  h.style.font = '500 18px var(--font-ui)';
  h.style.margin = '0 0 8px';
  h.textContent = 'Rafa Marcén';

  const p = document.createElement('p');
  p.style.color = 'var(--text-dim)';
  p.textContent = 'iOS Developer at adidas — Zaragoza, Spain';

  container.append(h, p);
  return { unmount() { container.innerHTML = ''; } };
}
