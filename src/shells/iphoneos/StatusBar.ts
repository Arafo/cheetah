import { h } from '../../ui/aqua';

export interface StatusBar {
  el: HTMLElement;
  destroy(): void;
}

export function createStatusBar(): StatusBar {
  const clock = h('span', { className: 'ios-status__clock' });

  const bars = h(
    'span',
    { className: 'ios-status__cell' },
    [4, 6, 8, 10, 12].map((height) =>
      h('i', { style: { height: `${height}px` } }),
    ),
  );

  const el = h('div', { className: 'ios-status' }, [
    h('span', { className: 'ios-status__carrier' }, [bars, h('span', { text: 'adidas' })]),
    clock,
    h('span', { className: 'ios-status__battery' }, [
      h('span', { text: '100%' }),
      h('span', {
        style: {
          width: '18px',
          height: '9px',
          border: '1px solid #fff',
          borderRadius: '2px',
          background: '#fff',
          display: 'inline-block',
        },
      }),
    ]),
  ]);

  const tick = () => {
    clock.textContent = new Date().toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    });
  };
  tick();
  const timer = setInterval(tick, 10_000);

  return {
    el,
    destroy() {
      clearInterval(timer);
    },
  };
}
