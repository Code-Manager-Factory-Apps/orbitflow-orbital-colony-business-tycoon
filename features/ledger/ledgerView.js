import { ASSETS, GAME_CONFIG } from '../../shared/constants.js';
import { getAssetSaleValue } from '../economy/state.js';

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const cr = (value) => `${Math.round(Number(value) || 0).toLocaleString()} cr`;
const signedCr = (value) => `${Number(value) < 0 ? '−' : '+'}${cr(Math.abs(Number(value) || 0))}`;

function progress(label, value, target, unit = '') {
  const amount = Number(value) || 0;
  const goal = Number(target) || 0;
  const pct = goal ? Math.max(0, Math.min(100, amount / goal * 100)) : 0;
  return `<div class="summary-card"><div class="label">${label}</div><div class="value">${esc(amount.toLocaleString())}${unit}</div><div class="sub">${amount >= goal ? 'Target reached' : `${esc(Math.max(0, goal - amount).toLocaleString())}${unit} remaining`} · goal ${esc(goal.toLocaleString())}${unit}</div><div class="bar" role="progressbar" aria-label="${label} progress" aria-valuemin="0" aria-valuemax="${esc(goal)}" aria-valuenow="${esc(amount)}"><i style="width:${pct}%"></i></div></div>`;
}

function portfolio(s, breakdown, worth) {
  const standing = Number(s.standing) || 0;
  const tiers = Object.entries(s.assets || {}).map(([key, rawTier]) => [Number(key), Number(rawTier) || 0]).filter(([cell, tier]) => ASSETS[cell] && tier > 0).sort((a, b) => a[0] - b[0]);
  const rows = tiers.length ? tiers.map(([cell, tier]) => {
    const asset = ASSETS[cell];
    const income = asset.income * tier;
    const upkeep = asset.upkeep * tier;
    const sale = getAssetSaleValue(cell, tier);
    return `<tr><td><b>${esc(asset.name)}</b><div class="sub">Tier ${esc(tier)}</div></td><td>${cr(income)}</td><td>−${cr(upkeep)}</td><td>${cr(sale)}</td><td><button class="ledger-sell-btn" type="button" data-action="ledger-sell" data-cell="${cell}" aria-label="Sell ${esc(asset.name)} for ${esc(cr(sale))}">Sell</button></td></tr>`;
  }).join('') : '<tr><td colspan="5">No owned assets yet. Claim an asset cell to begin building your portfolio.</td></tr>';
  return `<div class="ledger-summary"><div class="ledger-kpi"><span>Credits</span><b>${cr(s.credits)}</b></div><div class="ledger-kpi"><span>Assets owned</span><b>${tiers.length}</b></div><div class="ledger-kpi"><span>Payday net</span><b>${signedCr(breakdown.projectedNet)}</b></div></div><div class="summary-grid">${progress('Net worth', worth, GAME_CONFIG.targetNetWorth, ' cr')}${progress('Standing', standing, GAME_CONFIG.targetStanding)}</div><h3>Owned assets</h3><div class="ledger-table-wrap"><table class="ledger-table"><thead><tr><th scope="col">Asset</th><th scope="col">Income</th><th scope="col">Upkeep</th><th scope="col">Sale value</th><th scope="col">Action</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function cashflow(b) {
  const entries = [
    ['Base contract income', b.baseIncome],
    ['Asset income', b.assetIncome],
    ['Asset upkeep', -Number(b.assetUpkeep || 0)],
    ['Asset net', b.assetNet],
    ['Income bonus', b.incomeBonus],
    ['Gross before penalties', b.gross],
    ['Strike penalty', -Number(b.strikePenalty || 0)],
    ['Hull repair penalty', -Number(b.repairPenalty || 0)],
    ['Dock penalty', -Number(b.dockPenalty || 0)],
    ['Total penalties', -Number(b.totalPenalties || 0)],
    ['Projected Payday', b.projectedNet],
  ];
  return `<div class="ledger-summary"><div class="ledger-kpi"><span>Payday net</span><b>${signedCr(b.projectedNet)}</b></div><div class="ledger-kpi"><span>Gross</span><b>${cr(b.gross)}</b></div><div class="ledger-kpi"><span>Penalties</span><b>−${cr(b.totalPenalties)}</b></div></div><div class="ledger-table-wrap"><table class="ledger-table"><tbody>${entries.map(([label, amount]) => `<tr${label === 'Projected Payday' ? ' class="ledger-total"' : ''}><th scope="row">${esc(label)}</th><td>${signedCr(amount)}</td></tr>`).join('')}</tbody></table></div>`;
}

function stationLog(s) {
  let entries = Array.isArray(s.log) ? s.log : (typeof s.log === 'string' && s.log.trim() ? s.log.split('\n') : []);
  entries = entries.filter((entry) => entry != null && String(typeof entry === 'object' ? entry.text ?? entry.message ?? '' : entry).trim());
  if (!entries.length) return '<p class="sub">No station history recorded yet. Decisions and Payday settlements will appear here.</p>';
  return `<ol class="ledger-log">${entries.slice().reverse().map((entry) => {
    const text = typeof entry === 'object' ? entry.text ?? entry.message ?? '' : entry;
    const kind = typeof entry === 'object' ? entry.kind : '';
    return `<li${kind ? ` data-kind="${esc(kind)}"` : ''}>${esc(text)}</li>`;
  }).join('')}</ol>`;
}

/** activeTab is supplied by the controller on every render, including after a sell action. */
export function renderLedgerModal(state, breakdown, netWorth, activeTab = 'portfolio') {
  const s = state || {};
  const b = breakdown || {};
  const tab = activeTab === 'log' ? 'log' : 'portfolio';
  const lap = Number(s.lap) || 1;
  const term = Number(s.term) || GAME_CONFIG.termLaps;
  const content = tab === 'log' ? stationLog(s) : portfolio(s, b, Number(netWorth) || 0);
  return `<div class="overlay"><section class="modal modal-ledger" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="eyebrow">Colony records · Lap ${esc(lap)} / ${esc(term)}</div><h2 id="modal-title">Colony ledger</h2><div class="ledger-tabs" role="tablist" aria-label="Ledger sections"><button class="ledger-tab${tab === 'portfolio' ? ' active' : ''}" type="button" role="tab" id="ledger-tab-portfolio" aria-controls="ledger-panel" aria-selected="${tab === 'portfolio'}" data-action="ledger-tab" data-tab="portfolio">Portfolio</button><button class="ledger-tab${tab === 'log' ? ' active' : ''}" type="button" role="tab" id="ledger-tab-log" aria-controls="ledger-panel" aria-selected="${tab === 'log'}" data-action="ledger-tab" data-tab="log">Station log</button></div><div id="ledger-panel" role="tabpanel" aria-labelledby="ledger-tab-${tab}">${content}</div>${tab === 'portfolio' ? `<h3>Payday cashflow</h3>${cashflow(b)}` : ''}<div class="modalfoot"><button class="btn primary" type="button" data-action="close-modal">Close ledger</button></div></section></div>`;
}
