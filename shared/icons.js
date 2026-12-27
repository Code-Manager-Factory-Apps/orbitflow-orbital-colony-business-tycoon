/** Small, self-contained SVG icon set used throughout Orbitflow. */
const stroke = (content) => `<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${content}</g>`;

export const ICON_PATHS = Object.freeze({
  orbit: stroke('<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="9" ry="4.2" transform="rotate(-28 12 12)"/><circle cx="19.5" cy="6" r="1" fill="currentColor" stroke="none"/>'),
  ship: stroke('<path d="M12 3 19 18l-7-3-7 3 7-15Z"/><path d="m9 20 3-5 3 5M5 10l-2 2m18-2 2 2"/>'),
  shuttle: stroke('<path d="M12 3c3 2 5 5 5 10l-5 4-5-4c0-5 2-8 5-10Z"/><path d="m7 11-3 2v4l4-2m9-4 3 2v4l-4-2m-4 0v5m-2-2 2 2 2-2"/><circle cx="12" cy="9" r="1.5"/>'),
  terminal: stroke('<rect x="3.5" y="4" width="17" height="16" rx="2"/><path d="m7 9 3 3-3 3m5 0h5"/>'),
  service: stroke('<path d="M14.5 6.5a4 4 0 0 0-5-5L12 4l-3 3-2.5-2.5a4 4 0 0 0 5 5l7 7a2.1 2.1 0 0 1-3 3l-7-7"/><path d="m5 15-2 2 4 4 2-2"/>'),
  event: stroke('<path d="M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1m-8.6 8.6-2.1 2.1"/><circle cx="12" cy="12" r="5"/><path d="M12 9v3l2 1"/>'),
  asset: stroke('<path d="M4 20V9l8-5 8 5v11H4Z"/><path d="M8 20v-6h8v6M4 10h16"/>'),
  payday: stroke('<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5c-.7-.8-1.7-1.2-3-1.2-1.7 0-2.8.8-2.8 2s1 1.8 2.7 2.2l.8.2c1.7.4 2.6 1 2.6 2.2s-1.1 2.3-3 2.3c-1.4 0-2.5-.5-3.3-1.4M12 5.5v13"/>'),
  ledger: stroke('<path d="M6 4h13v16H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/><path d="M7 4v16m4-11h5m-5 4h5"/>'),
  rules: stroke('<path d="M5 4h14v16H5z"/><path d="M8 8h8M8 12h8M8 16h5"/><path d="m3 6 2-2m-2 6 2-2"/>'),
  thruster: stroke('<path d="M12 3c2.5 2 4 5 4 9l-4 4-4-4c0-4 1.5-7 4-9Z"/><path d="M8 11 4 13v4l5-2m7-4 4 2v4l-5-2m-3 1v5m-2-2 2 2 2-2"/>'),
  close: stroke('<path d="m6 6 12 12M18 6 6 18"/>'),
  trophy: stroke('<path d="M8 4h8v5a4 4 0 0 1-8 0V4Zm4 9v5m-4 2h8m-8-2h8"/><path d="M8 6H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4"/>'),
  warning: stroke('<path d="M10.3 4.5 2.9 17.3A1.8 1.8 0 0 0 4.5 20h15a1.8 1.8 0 0 0 1.6-2.7L13.7 4.5a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 3h.01"/>'),
  reset: stroke('<path d="M4 11a8 8 0 1 1 2.3 6M4 5v6h6"/><path d="M12 7v5l3 2"/>'),
  menu: stroke('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  mute: stroke('<path d="M4 10v4h4l5 4V6l-5 4H4Z"/><path d="m17 9 5 6m0-6-5 6"/>'),
  sound: stroke('<path d="M4 10v4h4l5 4V6l-5 4H4Z"/><path d="M17 9a5 5 0 0 1 0 6m2-9a9 9 0 0 1 0 12"/>'),
  credits: stroke('<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5c-.7-.8-1.7-1.2-3-1.2-1.7 0-2.8.8-2.8 2s1 1.8 2.7 2.2l.8.2c1.7.4 2.6 1 2.6 2.2s-1.1 2.3-3 2.3c-1.4 0-2.5-.5-3.3-1.4M12 5.5v13"/>'),
  hull: stroke('<path d="m12 3 8 3v5c0 5-3.4 8-8 10-4.6-2-8-5-8-10V6l8-3Z"/><path d="m8 12 2.5 2.5L16 9"/>'),
  morale: stroke('<path d="M20.8 8.7c0 5-8.8 11-8.8 11s-8.8-6-8.8-11A4.7 4.7 0 0 1 12 6a4.7 4.7 0 0 1 8.8 2.7Z"/>'),
  arrow: stroke('<path d="M4 12h15m-6-6 6 6-6 6"/>'),
});

const FALLBACK = stroke('<circle cx="12" cy="12" r="8"/><path d="M8 12h8m-4-4v8"/>');
const escapeAttr = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Return accessible, decorative inline SVG. Unknown keys receive a safe mark. */
export function renderIcon(key, className = '') {
  const content = Object.prototype.hasOwnProperty.call(ICON_PATHS, key) ? ICON_PATHS[key] : FALLBACK;
  const classAttr = className ? ` class="${escapeAttr(className)}"` : '';
  return `<svg${classAttr} viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">${content}</svg>`;
}
