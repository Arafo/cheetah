import type { AppContext, AppInstance } from '../types';
import { cv } from '../../content/cv';
import { h } from '../../ui/aqua';

/**
 * Uses a native <embed> rather than pdf.js. Every browser we target renders PDFs
 * natively, so shipping ~1 MB of viewer would buy nothing the user can see. A
 * download link sits alongside for anyone whose browser declines to inline it.
 */
export function mount(container: HTMLElement, _ctx: AppContext): AppInstance {
  container.style.padding = '0';
  container.style.display = 'flex';
  container.style.flexDirection = 'column';

  const bar = h(
    'div',
    {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '6px 10px',
        borderBottom: '1px solid var(--sep)',
        fontSize: '11px',
      },
    },
    [
      h('span', { text: cv.pdfPath, style: { color: 'var(--text-dim)' } }),
      h('a', {
        className: 'btn-aqua',
        text: 'Download',
        attrs: {
          href: cv.pdfPath,
          download: '',
          style: 'margin-left:auto;text-decoration:none;font-size:11px',
        },
      }),
    ],
  );

  // <object> rather than <embed>: its children render when the browser cannot
  // display a PDF inline, so a failure degrades to a readable message and a
  // working link instead of a silent blank rectangle.
  const view = h(
    'object',
    {
      className: 'preview-frame',
      attrs: { data: cv.pdfPath, type: 'application/pdf' },
      style: { flex: '1' },
    },
    [
      h('div', { style: { padding: '20px', fontSize: '12px', lineHeight: '1.6' } }, [
        h('p', { text: 'This browser cannot display PDFs inline.', style: { margin: '0 0 8px' } }),
        h('a', {
          className: 'btn-aqua',
          text: 'Download the CV',
          attrs: { href: cv.pdfPath, download: '', style: 'text-decoration:none' },
        }),
      ]),
    ],
  );

  container.append(bar, view);

  return {
    unmount() {
      container.innerHTML = '';
      container.removeAttribute('style');
    },
  };
}
