import { GAME_CONFIG } from '../../shared/constants.js';
import { renderIcon } from '../../shared/icons.js';

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const number = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const credits = (value) => `${Math.round(number(value)).toLocaleString()} cr`;

export function renderMenu(saved) {
  const canContinue = Boolean(saved && (typeof saved !== 'object' || saved.position !== undefined || saved.pos !== undefined || saved.credits !== undefined));
  return `<section class="menu" aria-label="Orbitflow main menu"><div class="menucard">
    <div class="orb" aria-hidden="true">${renderIcon('orbit')}</div>
    <div class="eyebrow">Orbital colony business tycoon</div>
    <h1>Orbitflow</h1>
    <p>Build a resilient station, invest in orbital assets, and turn each lap into a stronger colony.</p>
    ${canContinue ? '<button class="menubtn primary" data-action="continue-game">Continue Career</button>' : ''}
    <button class="menubtn primary" data-action="new-game">${canContinue ? 'Start New Career' : 'Start Career'} ${renderIcon('arrow')}</button>
    <button class="menubtn" data-action="open-rules">${renderIcon('rules')} How to play</button>
    <p class="small">Eight laps to build your future among the stars.</p>
  </div></section>`;
}

export function renderTopBar(muted) {
  return `<header class="top"><div class="brand">${renderIcon('orbit')} ORBIT<span>FLOW</span> <small>COLONY TYCOON</small></div>
    <div class="top-actions"><button class="iconbtn" id="btn-menu" data-action="open-menu" aria-label="Open menu" title="Menu">${renderIcon('menu')}</button>
    <button class="iconbtn" id="btn-mute" data-action="toggle-mute" aria-label="${muted ? 'Unmute sound' : 'Mute sound'}" title="${muted ? 'Unmute' : 'Mute'}">${renderIcon(muted ? 'mute' : 'sound')}</button></div></header>`;
}

export function renderHero(s, netWorth) {
  const lap = Math.max(1, number(s?.lap ?? s?.currentLap, 1));
  const term = number(s?.termLaps, GAME_CONFIG.termLaps);
  const name = s?.colonyName || s?.careerName || 'Your Colony';
  const standing = number(s?.standing, GAME_CONFIG.startStanding);
  return `<section class="hero"><div><div class="eyebrow">Career command</div><h1>${esc(name)}</h1><div class="sub">${credits(netWorth)} net worth <span aria-hidden="true">·</span> ${Math.round(standing)} standing</div></div><div class="term"><span>CONTRACT TERM</span><b>Lap ${lap} / ${term}</b></div></section>`;
}

function renderMeter(label, value, icon, tone, warning) {
  const amount = Math.max(0, Math.min(100, number(value)));
  const danger = amount < GAME_CONFIG.penaltyThreshold;
  const warningClass = danger ? ' is-danger' : amount < 40 ? ' is-warning' : '';
  const alert = danger ? `<span class="badge badge-danger">${renderIcon('warning')} Payday penalty</span>` : '';
  return `<div class="meter${warningClass}"><div class="mhead"><span>${renderIcon(icon)} ${label}</span><b>${Math.round(amount)}%</b></div><div class="bar"><i style="width:${amount}%;background:${tone}"></i></div>${alert}</div>`;
}

export function renderHud(s, breakdown = {}) {
  const net = number(breakdown.projectedNet ?? breakdown.netPayday ?? s?.netPayday);
  const bonus = number(breakdown.incomeBonus ?? s?.incomeBonus ?? s?.pendingBonus);
  const tu = Math.max(0, number(s?.tu ?? s?.timeUnits ?? s?.timeUnit, GAME_CONFIG.startTu));
  const maxTu = Math.max(1, number(s?.maxTu, GAME_CONFIG.maxTu));
  const thrusters = Math.max(0, number(s?.thrusters ?? s?.thrusterCharges ?? s?.thruster, 0));
  const bonusText = bonus ? ` · ${bonus > 0 ? '+' : ''}${credits(bonus)} pending bonus` : '';
  return `<section class="hud" aria-label="Colony status">
    <div class="stat"><div class="label">${renderIcon('credits')} Credits</div><strong id="hud-credits">${credits(s?.credits)}</strong><small>Net Payday ${net >= 0 ? '+' : '−'}${credits(Math.abs(net))}${esc(bonusText)}</small></div>
    <div class="stat"><div class="label">${renderIcon('thruster')} Time Units</div><strong id="hud-tu">${tu} / ${maxTu} TU</strong><small>${thrusters} precise thruster${thrusters === 1 ? '' : 's'} ready</small></div>
    <div class="meters">${renderMeter('Morale', s?.morale ?? GAME_CONFIG.startMorale, 'morale', 'var(--green)')}${renderMeter('Hull', s?.hull ?? GAME_CONFIG.startHull, 'hull', 'var(--cyan)')}${renderMeter('Standing', s?.standing ?? GAME_CONFIG.startStanding, 'trophy', 'var(--gold)')}</div>
  </section>`;
}
