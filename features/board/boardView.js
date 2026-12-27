import { BOARD_COORDS, CELLS } from '../../shared/constants.js';
import { renderIcon } from '../../shared/icons.js';

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

function currentPosition(state) {
  const raw = state?.position ?? state?.pos ?? state?.cellIndex ?? 0;
  return ((Math.trunc(Number(raw) || 0) % CELLS.length) + CELLS.length) % CELLS.length;
}

function assetTier(state, index) {
  const collection = state?.assets ?? state?.ownedAssets ?? state?.portfolio ?? {};
  const item = Array.isArray(collection) ? collection.find((asset) => Number(asset?.cellIndex ?? asset?.index) === index) : collection?.[index] ?? collection?.[String(index)];
  if (typeof item === 'number') return item > 0 ? item : 0;
  if (item === true) return 1;
  return item && item.owned !== false ? Math.max(0, Number(item.tier ?? item.level ?? 1) || 0) : 0;
}

function renderCell(cell, position, state) {
  const [row, column] = BOARD_COORDS[cell.index];
  const current = position === cell.index;
  const tier = cell.type === 'asset' ? assetTier(state, cell.index) : 0;
  const displayName = esc(cell.displayName).replace(/&amp;shy;/g, '&shy;');
  return `<button class="cell ${esc(cell.type)}${current ? ' current' : ''}" style="grid-area:${row} / ${column}" data-action="inspect-cell" data-cell="${cell.index}" aria-label="${esc(cell.name)}${tier ? `, Tier ${tier}` : ''}${current ? ', current position' : ''}" title="${esc(cell.name)}${tier ? ` · Tier ${tier}` : ''}">
    ${current ? `<span class="token" aria-label="Your shuttle">${renderIcon('shuttle')}</span>` : renderIcon(cell.iconKey, 'emoji')}
    <span class="name">${displayName}</span>${tier ? `<span class="badge badge-good">Tier ${tier}</span>` : ''}</button>`;
}

function feedContent(state, ui) {
  const feed = ui?.feed ?? ui?.message ?? state?.feed ?? state?.log?.at?.(-1);
  if (typeof feed === 'string') return feed;
  if (feed && typeof feed === 'object') return feed.text ?? feed.message ?? feed.title ?? 'Your colony is ready for its next move.';
  return 'Your colony is ready for its next move.';
}

export function renderBoardSection(s, ui = {}) {
  const position = currentPosition(s);
  const cellName = CELLS[position]?.name ?? 'Terminal';
  const disabled = Boolean(ui?.busy ?? ui?.isAnimating ?? ui?.modalOpen);
  return `<section class="boardbox" aria-label="Orbital colony board"><div class="board">
    ${CELLS.map((cell) => renderCell(cell, position, s)).join('')}
    <div class="console"><div class="actions">
      <button class="roll" id="btn-roll" data-action="roll"${disabled ? ' disabled' : ''}>${renderIcon('ship')} Roll Dice</button>
      <button class="btn sidebtn" id="btn-ledger" data-action="open-ledger">${renderIcon('ledger')} Ledger</button>
      <button class="btn sidebtn" id="btn-rules" data-action="open-rules">${renderIcon('rules')} Rules</button>
    </div>
    <div class="feed" aria-live="polite"><b>Station Log</b><p>${esc(feedContent(s, ui))}</p></div>
    </div>
  </div>
  <div class="board-note"><span>Current cell: <b>${esc(cellName)}</b></span><span class="legend" aria-label="Board legend"><span>🔧 Service</span> · <span>◆ Asset</span> · <span>✦ Incident</span> · <span>◉ Payday</span></span></div>
  </section>`;
}

/** Animate clockwise cell hops, resolving immediately for absent boards or reduced motion. */
export async function animateShuttlePath(boardEl, startPos, steps, onStep) {
  const count = Math.max(0, Math.min(CELLS.length, Math.trunc(Number(steps) || 0)));
  if (!boardEl || !count) return;
  let reduced = false;
  try { reduced = Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches); } catch { reduced = false; }
  const cells = boardEl.querySelectorAll?.('.cell[data-cell]');
  if (!cells?.length) return;
  const lookup = new Map(Array.from(cells, (cell) => [Number(cell.dataset.cell), cell]));
  let pos = ((Math.trunc(Number(startPos) || 0) % CELLS.length) + CELLS.length) % CELLS.length;
  const delay = reduced ? 0 : Math.min(42, 500 / count);
  for (let hop = 0; hop < count; hop += 1) {
    pos = (pos + 1) % CELLS.length;
    for (const cell of cells) cell.classList?.remove('hop-active');
    lookup.get(pos)?.classList?.add('hop-active');
    if (typeof onStep === 'function') onStep(pos, hop + 1);
    if (delay && hop < count - 1) await new Promise((resolve) => setTimeout(resolve, delay));
  }
  // Leave the final hop highlighted briefly, within the animation budget.
  if (delay) await new Promise((resolve) => setTimeout(resolve, Math.min(35, delay)));
}
