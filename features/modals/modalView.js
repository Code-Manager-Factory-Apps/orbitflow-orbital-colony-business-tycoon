import { ASSETS, CELLS, GAME_CONFIG, RULES_LIST, SERVICES } from '../../shared/constants.js';
import { getAssetCost, getAssetSaleValue } from '../economy/state.js';

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const credits = (value) => `${Math.round(Number(value) || 0).toLocaleString()} cr`;
const signedCredits = (value) => `${Number(value) < 0 ? '−' : '+'}${credits(Math.abs(Number(value) || 0))}`;
const close = (label = 'Close') => `<div class="modalfoot"><button class="btn primary" type="button" data-action="close-modal">${esc(label)}</button></div>`;
const shell = (content, extra = '') => `<div class="overlay"><section class="modal ${extra}" role="dialog" aria-modal="true" aria-labelledby="modal-title">${content}</section></div>`;

/** Render a decision supplied by the turn engine. Choice indices are the stable controller key. */
export function renderDecisionModal(model) {
  const m = model || {};
  const choices = Array.isArray(m.choices) ? m.choices : [];
  const banner = m.settlementBanner ? `<div class="settlement-banner">${esc(m.settlementBanner)}</div>` : '';
  const rows = choices.map((choice, index) => {
    const c = choice || {};
    const disabled = Boolean(c.disabled);
    const badgeText = c.badge || (disabled ? 'Unavailable' : '');
    const badge = badgeText ? `<span class="choice-badge">${esc(badgeText)}</span>` : '';
    const sub = c.sublabel ? `<small>${esc(c.sublabel)}</small>` : '';
    return `<button class="choice${disabled ? ' is-disabled' : ''}" type="button" data-action="pick-choice" data-choice-index="${index}"${disabled ? ' disabled aria-disabled="true"' : ''}><span class="choice-head"><b>${esc(c.label)}</b>${badge}</span>${sub}</button>`;
  }).join('');
  const heading = esc(m.title || 'Colony decision');
  return shell(`<div class="eyebrow">${esc(m.eyebrow || 'Colony decision')}</div><h2 id="modal-title">${heading}</h2>${m.description ? `<p>${esc(m.description)}</p>` : ''}${banner}<div class="choice-list">${rows || '<p>No choices are available.</p>'}</div>${m.dismissible ? close(m.closeLabel || 'Close') : ''}`);
}

export function renderRulesModal() {
  return shell(`<div class="eyebrow">Quick reference</div><h2 id="modal-title">Rules &amp; glossary</h2><ol class="rules">${RULES_LIST.map((rule) => `<li>${esc(rule)}</li>`).join('')}</ol>${close('Got it')}`);
}

/** Read-only preview of a board cell and its underlying asset/service economics. */
export function renderCellInspectorModal(index, state) {
  const i = Number(index);
  const cell = CELLS[i];
  if (!cell) return shell(`<div class="eyebrow">Cell inspector</div><h2 id="modal-title">Unknown cell</h2><p>This board cell is unavailable.</p>${close()}`);
  const s = state || {};
  const tier = Number(s.assets?.[i] || 0);
  const asset = ASSETS[i];
  const service = SERVICES[i];
  let detail = '';
  if (asset) {
    const nextTier = tier < asset.maxTier ? tier + 1 : null;
    const cost = nextTier ? getAssetCost(i, tier) : null;
    const income = asset.income * (tier || 1);
    const upkeep = asset.upkeep * (tier || 1);
    const sale = tier ? getAssetSaleValue(i, tier) : 0;
    detail = `<div class="summary-grid"><div class="summary-card"><div class="label">Status</div><div class="value">${tier ? `Owned · Tier ${tier}` : 'Unclaimed'}</div></div><div class="summary-card"><div class="label">${tier ? 'Payday income' : 'Tier 1 income'}</div><div class="value">${credits(income)}</div></div><div class="summary-card"><div class="label">${tier ? 'Upkeep' : 'Tier 1 upkeep'}</div><div class="value">−${credits(upkeep)}</div></div><div class="summary-card"><div class="label">${tier ? 'Sale value' : 'Acquisition cost'}</div><div class="value">${credits(tier ? sale : asset.basePrice)}</div></div></div>${nextTier ? `<p class="sub">Next tier: ${nextTier} · upgrade cost ${credits(cost)} · income and upkeep scale with tier.</p>` : `<p class="sub">Maximum Tier ${asset.maxTier} reached.</p>`}`;
  } else if (service) {
    const currentCredits = Number(s.credits) || 0;
    const currentTu = Number(s.tu) || 0;
    detail = `<div class="inspector-options">${service.options.map((option) => {
      const short = option.costCredits > currentCredits || option.costTu > currentTu;
      const costText = [option.costCredits ? `${credits(option.costCredits)}` : '', option.costTu ? `${option.costTu} TU` : ''].filter(Boolean).join(' · ') || 'No cost';
      return `<div class="summary-card"><div class="choice-head"><b>${esc(option.label)}</b><span>${short ? 'Shortfall' : option.costCredits || option.costTu ? `Affordable · ${esc(costText)}` : 'No cost'}</span></div><div class="sub">${esc(option.summary)}</div>${short ? `<div class="sub choice-warning">Requires ${esc(option.costCredits ? credits(option.costCredits) : '')}${option.costCredits && option.costTu ? ' and ' : ''}${esc(option.costTu ? `${option.costTu} TU` : '')}.</div>` : ''}</div>`;
    }).join('')}</div>`;
  } else if (cell.type === 'payday') {
    detail = `<div class="settlement-banner">Payday settles asset cashflow and penalties, then restores ${GAME_CONFIG.maxTu} Time Units.</div>`;
  } else {
    detail = `<p class="sub">${cell.type === 'event' ? 'An incident will present choices and possible lasting effects.' : 'The orbital entry point begins each contract lap.'}</p>`;
  }
  return shell(`<div class="eyebrow">Cell inspector · ${esc(cell.type)}</div><h2 id="modal-title">${esc(cell.name)}</h2><p>${esc(cell.blurb)}</p>${detail}${close('Done')}`);
}

export function renderEndCareerModal(state, outcome, breakdown) {
  const s = state || {};
  const o = outcome || {};
  const b = breakdown || {};
  const worth = Number(o.worth ?? 0);
  const standing = Number(o.standing ?? s.standing ?? 0);
  const worthTarget = Number(o.targetWorth ?? GAME_CONFIG.targetNetWorth);
  const standingTarget = Number(o.targetStanding ?? GAME_CONFIG.targetStanding);
  const outcomeCode = ['independent', 'survived', 'ended'].includes(o.code) ? o.code : 'ended';
  const metric = (label, value, target, unit) => {
    const met = value >= target;
    const progress = Math.max(0, Math.min(100, target ? value / target * 100 : 0));
    return `<div class="summary-card"><div class="label">${label}</div><div class="value">${esc(value.toLocaleString())}${unit}</div><div class="sub">${met ? 'Target reached' : `${esc((target - value).toLocaleString())}${unit} to target`} · target ${esc(target.toLocaleString())}${unit}</div><div class="bar" role="progressbar" aria-label="${label} progress" aria-valuemin="0" aria-valuemax="${esc(target)}" aria-valuenow="${esc(value)}"><i style="width:${progress}%"></i></div></div>`;
  };
  return shell(`<div class="eyebrow">Career complete</div><h2 id="modal-title">${esc(o.title || 'Contract concluded')}</h2><div class="outcome-banner is-${outcomeCode}"><b>${esc(o.subtitle || 'Your term has ended.')}</b></div><div class="summary-grid">${metric('Net worth', worth, worthTarget, ' cr')}${metric('Standing', standing, standingTarget, '')}</div><div class="settlement-banner">Final Payday estimate: ${signedCredits(b.projectedNet ?? 0)} · asset net ${signedCredits(b.assetNet ?? 0)} · penalties −${credits(b.totalPenalties ?? 0)}</div>${close('Return to menu')}`);
}
