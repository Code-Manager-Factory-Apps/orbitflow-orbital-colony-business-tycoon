/**
 * Deterministic turn engine: movement, Payday settlement, modal builders,
 * asset transactions, service actions, thruster navigation, and 30-card incidents.
 */

import { ASSETS, CELLS, GAME_CONFIG, SERVICES } from '../../shared/constants.js';
import { INCIDENT_DECK } from '../../shared/incidents.js';
import {
  clampMeter,
  computeNetWorth,
  computePaydayBreakdown,
  createFreshState,
  evaluateOutcome,
  getAssetCost,
  getAssetSaleValue,
} from './state.js';

const SERVICE_EFFECTS = Object.freeze({
  fuel: (s) => {
    s.tu = Math.min(GAME_CONFIG.maxTu, s.tu + 3);
    return 'Refueled: −35 cr, +3 TU.';
  },
  hull: (s) => {
    s.hull = clampMeter(s.hull, 8);
    return 'Safety inspection: −2 TU, Hull +8.';
  },
  thruster: (s) => {
    s.thrusters = (s.thrusters || 0) + 1;
    return `Precise thruster acquired: −${GAME_CONFIG.thrusterCost} cr, +1 charge.`;
  },
  futures: (s) => {
    s.incomeBonus += 55;
    return 'Fuel futures: −30 cr now, +55 cr at Payday.';
  },
  garden: (s) => {
    s.morale = clampMeter(s.morale, 7);
    return 'Produce trade: −20 cr, Morale +7.';
  },
  moral: (s) => {
    s.morale = clampMeter(s.morale, 9);
    return 'Supply rota: −2 TU, Morale +9.';
  },
  upkeep: (s) => {
    s.hull = clampMeter(s.hull, 5);
    s.morale = clampMeter(s.morale, 3);
    return 'Upkeep: −25 cr, Hull +5, Morale +3.';
  },
  brief: (s) => {
    s.standing = clampMeter(s.standing, 6);
    return 'Briefing: −2 TU, Standing +6.';
  },
});

function cloneState(s) {
  return {
    ...s,
    assets: { ...(s?.assets || {}) },
    history: Array.isArray(s?.history) ? [...s.history] : [],
  };
}

function makeChoice(id, label, sublabel, payload, { disabled = false, badge = null } = {}) {
  return { id, label, sublabel, disabled, badge, payload };
}

function makeModal({
  kind = 'decision',
  eyebrow = 'Colony decision',
  title,
  description,
  settlementBanner = null,
  dismissible = true,
  closeLabel = 'Continue',
  choices = [],
}) {
  return {
    kind,
    eyebrow,
    title,
    description,
    settlementBanner,
    dismissible,
    closeLabel,
    choices,
  };
}

function formatCostBadge(costCredits = 0, costTu = 0) {
  if (costCredits > 0) return `${costCredits} cr`;
  if (costTu > 0) return `${costTu} TU`;
  return null;
}

function hasResources(s, costCredits = 0, costTu = 0) {
  return s.credits >= costCredits && s.tu >= costTu;
}

function resolveResult(state, overrides = {}) {
  return {
    state,
    nextModal: null,
    rollNormal: false,
    returnToMenu: false,
    startNew: false,
    soundCue: 'confirm',
    stepsToAnimate: 0,
    ...overrides,
  };
}

/**
 * Record a log entry onto state.log and append a structured entry to state.history.
 */
export function appendLog(s, text, kind = 'info') {
  const message = String(text);
  s.log = message;
  if (!Array.isArray(s.history)) s.history = [];
  s.history.push({
    lap: s.lap,
    pos: s.pos,
    text: message,
    kind,
  });
  if (s.history.length > 60) {
    s.history = s.history.slice(-60);
  }
  return s;
}

/**
 * Settle Payday income, upkeep, bonuses, penalties, TU restoration, and lap progression.
 */
export function resolvePayday(s) {
  const next = cloneState(s);
  const breakdown = computePaydayBreakdown(next);
  const paid = breakdown.projectedNet;

  next.credits += paid;
  next.incomeBonus = 0;
  next.tu = GAME_CONFIG.maxTu;

  if (next.morale < GAME_CONFIG.penaltyThreshold) {
    next.morale = clampMeter(next.morale, 4);
  }
  if (next.hull < GAME_CONFIG.penaltyThreshold) {
    next.hull = clampMeter(next.hull, 8);
  }

  if (next.lap < next.term) {
    next.lap += 1;
  } else {
    next.ended = true;
  }

  const penaltyParts = [
    breakdown.strikePenalty ? `strike loss −${breakdown.strikePenalty} cr · ` : '',
    breakdown.repairPenalty ? `hull repair −${breakdown.repairPenalty} cr · ` : '',
    breakdown.dockPenalty ? `dock fee −${breakdown.dockPenalty} cr · ` : '',
  ].join('');

  const summary =
    `Payday settled · Cashflow ${paid >= 0 ? '+' : ''}${paid} cr · ${penaltyParts}` +
    `Time Units restored to ${GAME_CONFIG.maxTu}. Net worth ${Math.floor(computeNetWorth(next)).toLocaleString()} cr.`;

  next.settlement = summary;
  appendLog(next, summary, 'payday');
  return next;
}

function buildEndModal(s, settlementBanner) {
  const outcome = evaluateOutcome(s);
  return makeModal({
    kind: 'end',
    eyebrow: 'Career complete',
    title: outcome.title,
    description: outcome.subtitle,
    settlementBanner,
    dismissible: false,
    closeLabel: 'Return to menu',
    choices: [
      makeChoice(
        'end-career',
        'Return to command menu',
        'Review your final standing or launch a new orbital contract.',
        { type: 'end' }
      ),
      makeChoice(
        'new-career',
        'Start new career',
        'Begin a fresh 8-lap contract with 1,100 cr.',
        { type: 'new-game' }
      ),
    ],
  });
}

function buildAssetModal(s, settlementBanner) {
  const cellIndex = s.pos;
  const asset = ASSETS[cellIndex];
  const tier = s.assets?.[cellIndex] || 0;
  const netPerTier = asset.income - asset.upkeep;

  if (tier < GAME_CONFIG.maxAssetTier) {
    const cost = getAssetCost(cellIndex, tier);
    const nextTier = tier + 1;
    const nextNet = netPerTier * nextTier;
    const affordable = s.credits >= cost;
    const choices = [
      makeChoice(
        'buy-asset',
        tier > 0 ? 'Upgrade asset' : 'Buy asset',
        `Spend ${cost} cr and gain +${netPerTier} cr net per Payday. ${affordable ? 'Affordable.' : 'Not enough credits.'}`,
        { type: 'buy-asset', cellIndex },
        { disabled: !affordable, badge: `${cost} cr` }
      ),
      makeChoice(
        'pass-asset',
        'Pass',
        'Keep your credits for another opportunity.',
        { type: 'ok' }
      ),
    ];

    if (tier > 0) {
      const saleValue = getAssetSaleValue(cellIndex, tier);
      choices.push(
        makeChoice(
          'sell-asset',
          `Sell asset for ${saleValue} cr`,
          'Receive 70% of base value per tier; lose this asset’s income and upkeep.',
          { type: 'sell-asset', cellIndex, pct: 70 },
          { badge: `+${saleValue} cr` }
        )
      );
    }

    return makeModal({
      eyebrow: 'Colony asset',
      title: `${asset.name} · ${tier > 0 ? `Upgrade to Tier ${nextTier}` : 'Available to buy'}`,
      description:
        `${cost} cr cost · +${nextNet} cr net per Payday at Tier ${nextTier} ` +
        `(${asset.income * nextTier} income − ${asset.upkeep * nextTier} upkeep). Each tier adds +${netPerTier} cr net / Payday.`,
      settlementBanner,
      choices,
    });
  }

  const saleValue = getAssetSaleValue(cellIndex, tier);
  return makeModal({
    eyebrow: 'Colony asset',
    title: `${asset.name} · Tier ${GAME_CONFIG.maxAssetTier}`,
    description: 'This asset is fully developed. Income and upkeep are included in your Payday cashflow.',
    settlementBanner,
    choices: [
      makeChoice(
        'inspect-asset',
        'Inspect ledger',
        'Income and upkeep are already in your HUD.',
        { type: 'ok' }
      ),
      makeChoice(
        'sell-asset',
        `Sell asset for ${saleValue} cr`,
        'Remove its income and upkeep.',
        { type: 'sell-asset', cellIndex, pct: 70 },
        { badge: `+${saleValue} cr` }
      ),
    ],
  });
}

function buildServiceModal(s, settlementBanner) {
  const service = SERVICES[s.pos];
  const choices = service.options.map((opt) => {
    const affordable = hasResources(s, opt.costCredits, opt.costTu);
    return makeChoice(
      `service-${opt.code}`,
      opt.label,
      opt.summary,
      { type: 'service', cellIndex: s.pos, code: opt.code },
      {
        disabled: !affordable,
        badge: formatCostBadge(opt.costCredits, opt.costTu),
      }
    );
  });

  return makeModal({
    eyebrow: 'Station service',
    title: service.name,
    description: `Choose a service. Current resources: ${Math.floor(s.credits).toLocaleString()} cr and ${s.tu} TU.`,
    settlementBanner,
    choices,
  });
}

function buildIncidentModal(s, settlementBanner) {
  const card = INCIDENT_DECK[(s.seen || 0) % INCIDENT_DECK.length];
  const choices = card.options.map((opt, optionIndex) => {
    const affordable = hasResources(s, opt.costCredits, opt.costTu);
    return makeChoice(
      `incident-${card.id}-${optionIndex}`,
      opt.label,
      opt.summary || 'Take this option as stated.',
      { type: 'incident', cardId: card.id, optionIndex },
      {
        disabled: !affordable,
        badge: formatCostBadge(opt.costCredits, opt.costTu),
      }
    );
  });

  return makeModal({
    eyebrow: 'Orbital incident',
    title: card.title,
    description: card.description,
    settlementBanner,
    dismissible: false,
    closeLabel: 'Resolve',
    choices,
  });
}

function buildIncidentSaleModal(s, card, pct) {
  const ownedEntries = Object.entries(s.assets || {}).filter(([, tier]) => tier > 0);
  const offers = ownedEntries.map(([cellId, tier]) => {
    const cellIndex = Number(cellId);
    const asset = ASSETS[cellIndex];
    const amount = getAssetSaleValue(cellIndex, tier, pct);
    return makeChoice(
      `incident-sell-${cellIndex}`,
      `Sell ${asset.name} for ${amount} cr`,
      `Tier ${tier} · Lose its Payday income and upkeep.`,
      { type: 'sell-asset', cellIndex, pct },
      { badge: `+${amount} cr` }
    );
  });

  offers.push(
    makeChoice(
      'incident-keep-assets',
      'Keep assets',
      'Decline the buyout offer.',
      { type: 'ok' }
    )
  );

  return makeModal({
    eyebrow: 'Asset buyout',
    title: card.title,
    description: ownedEntries.length
      ? `Select an asset to sell at ${pct}% of base value per tier.`
      : 'You have no assets to sell.',
    dismissible: true,
    closeLabel: 'Keep assets',
    choices: offers,
  });
}

/**
 * Build the decision modal for the cell the shuttle is currently on.
 */
export function buildLandingModal(s) {
  const settlementBanner = s.settlement || null;
  const cell = CELLS[s.pos];

  if (s.pos === 0) {
    return makeModal({
      eyebrow: 'Terminal gate',
      title: 'Terminal gate',
      description: `Lap ${s.lap} of ${s.term}. Your contract clock is moving; Payday renews your working hours.`,
      settlementBanner,
      choices: [
        makeChoice(
          'review',
          'Review your plan',
          'Check assets and station systems in the HUD.',
          { type: 'ok' }
        ),
      ],
    });
  }

  if (ASSETS[s.pos]) {
    return buildAssetModal(s, settlementBanner);
  }

  if (SERVICES[s.pos]) {
    return buildServiceModal(s, settlementBanner);
  }

  if (cell.type === 'payday') {
    return makeModal({
      eyebrow: 'Payday settlement',
      title: 'Payday settled',
      description:
        settlementBanner ||
        'Income, upkeep, bonuses, and penalties settled. Time Units restored to 8.',
      settlementBanner: null,
      choices: [
        makeChoice(
          'payday-continue',
          'Continue',
          'Roll into your next lap.',
          { type: 'ok' }
        ),
      ],
    });
  }

  return buildIncidentModal(s, settlementBanner);
}

/**
 * Build the prompt asking whether to spend a precise thruster or roll normally.
 */
export function buildThrusterPromptModal(s) {
  const thrusters = s.thrusters || 0;
  return makeModal({
    eyebrow: 'Navigation',
    title: 'Precise thruster available',
    description: 'Spend one scarce charge to choose a nearby cell, or roll the dice as usual.',
    choices: [
      makeChoice(
        'use-thruster',
        'Use precise thruster',
        'Choose a destination 1–6 cells ahead.',
        { type: 'thruster-select' },
        { disabled: thrusters <= 0, badge: `${thrusters} left` }
      ),
      makeChoice(
        'roll-normal',
        'Roll normally',
        'Keep the charge and roll a random 1–6.',
        { type: 'roll-normal' }
      ),
    ],
  });
}

/**
 * Build the 1..6 destination picker modal for spending a precise thruster.
 */
export function buildThrusterSelectModal(s) {
  const thrusters = s.thrusters || 0;
  const choices = [];
  for (let steps = 1; steps <= 6; steps++) {
    const targetPos = (s.pos + steps) % CELLS.length;
    const targetCell = CELLS[targetPos];
    choices.push(
      makeChoice(
        `thruster-move-${steps}`,
        `${steps} ${steps === 1 ? 'cell' : 'cells'} · ${targetCell.name}`,
        `Spend one precise thruster; land on ${targetCell.name}.`,
        { type: 'thruster-move', steps },
        { disabled: thrusters <= 0, badge: targetCell.type }
      )
    );
  }

  return makeModal({
    eyebrow: 'Navigation',
    title: 'Choose a nearby cell',
    description: 'One thruster charge will be spent to move the selected distance.',
    choices,
  });
}

/**
 * Advance the shuttle clockwise by `steps` cells, settling Payday if crossed.
 */
export function advancePosition(s, steps, source = 'Dice') {
  let next = cloneState(s);
  if (next.ended) {
    return {
      state: next,
      modal: buildEndModal(next, next.settlement || null),
      soundCue: 'warning',
      crossedPayday: false,
    };
  }
  delete next.settlement;

  const parsedSteps = Number(steps);
  const n = Number.isFinite(parsedSteps)
    ? Math.max(1, Math.min(6, Math.floor(parsedSteps)))
    : 1;
  const prev = next.pos;
  next.pos = (prev + n) % CELLS.length;

  appendLog(next, `${source} ${n}: moved from ${CELLS[prev].name} to ${CELLS[next.pos].name}.`, 'move');

  const crossedPayday = prev < 23 && prev + n >= 23;
  if (crossedPayday) {
    next = resolvePayday(next);
    if (next.ended) {
      const outcome = evaluateOutcome(next);
      return {
        state: next,
        modal: buildEndModal(next, next.pos === 23 ? null : next.settlement),
        soundCue: outcome.code === 'ended' ? 'warning' : 'victory',
        crossedPayday: true,
      };
    }
    if (next.pos === 23) {
      return {
        state: next,
        modal: buildLandingModal(next),
        soundCue: 'payday',
        crossedPayday: true,
      };
    }
  }

  const modal = buildLandingModal(next);
  const cellType = CELLS[next.pos].type;
  const soundCue = crossedPayday ? 'payday' : cellType === 'event' ? 'incident' : 'confirm';

  return {
    state: next,
    modal,
    soundCue,
    crossedPayday,
  };
}

function resolveAssetBuy(next, cellIndex) {
  const asset = ASSETS[cellIndex];
  if (cellIndex !== next.pos) {
    appendLog(next, 'Purchase declined: the shuttle is not at that asset.', 'warning');
    return resolveResult(next, { soundCue: 'warning' });
  }
  const tier = next.assets[cellIndex] || 0;
  if (!asset || tier >= GAME_CONFIG.maxAssetTier) {
    appendLog(next, 'Asset is already at maximum tier.', 'warning');
    return resolveResult(next, { soundCue: 'warning' });
  }

  const cost = getAssetCost(cellIndex, tier);
  if (next.credits < cost) {
    appendLog(next, 'Purchase declined: not enough credits.', 'warning');
    return resolveResult(next, { soundCue: 'warning' });
  }

  next.credits -= cost;
  next.assets[cellIndex] = tier + 1;
  const netDelta = asset.income - asset.upkeep;
  appendLog(
    next,
    `Acquired ${asset.name} Tier ${next.assets[cellIndex]}. Payday net increased by ${netDelta} cr.`,
    'asset'
  );
  return resolveResult(next, { soundCue: 'buy' });
}

function resolveAssetSell(next, cellIndex, pct = 70, allowRemote = false) {
  const asset = ASSETS[cellIndex];
  if (cellIndex !== next.pos && !allowRemote) {
    appendLog(next, 'Sale declined: the shuttle is not at that asset.', 'warning');
    return resolveResult(next, { soundCue: 'warning' });
  }
  const tier = next.assets[cellIndex] || 0;
  if (!asset || tier <= 0) {
    appendLog(next, 'Sale declined: asset not owned.', 'warning');
    return resolveResult(next, { soundCue: 'warning' });
  }

  const proceeds = getAssetSaleValue(cellIndex, tier, pct);
  next.credits += proceeds;
  delete next.assets[cellIndex];
  appendLog(
    next,
    `Sold ${asset.name} Tier ${tier} for ${proceeds} cr; its income and upkeep ended.`,
    'asset'
  );
  return resolveResult(next, { soundCue: 'buy' });
}

function resolveService(next, cellIndex, code) {
  const service = SERVICES[cellIndex];
  const option = service?.options.find((opt) => opt.code === code);
  if (!option || option.code === 'ok') {
    return resolveResult(next, { soundCue: 'confirm' });
  }

  if (!hasResources(next, option.costCredits, option.costTu)) {
    appendLog(next, 'Insufficient resources; no changes made.', 'warning');
    return resolveResult(next, { soundCue: 'warning' });
  }

  next.credits -= option.costCredits;
  next.tu -= option.costTu;

  const effect = SERVICE_EFFECTS[option.code];
  const msg = effect ? effect(next) : 'Service completed.';
  appendLog(next, msg, 'service');
  return resolveResult(next, { soundCue: 'buy' });
}

function resolveIncident(next, cardId, optionIndex) {
  const card =
    INCIDENT_DECK.find((entry) => entry.id === cardId) ||
    INCIDENT_DECK[(next.seen || 0) % INCIDENT_DECK.length];
  const option = card?.options[optionIndex];

  if (!card || !option) {
    return resolveResult(next, { soundCue: 'confirm' });
  }

  if (!hasResources(next, option.costCredits, option.costTu)) {
    appendLog(next, 'Insufficient resources. No changes made.', 'warning');
    return resolveResult(next, { soundCue: 'warning' });
  }

  next.credits -= option.costCredits;
  next.tu -= option.costTu;
  next.seen = (next.seen || 0) + 1;

  if (option.sellAssetPct > 0) {
    next.pendingIncidentSale = { cardId: card.id, pct: option.sellAssetPct };
    return resolveResult(next, {
      nextModal: buildIncidentSaleModal(next, card, option.sellAssetPct),
      soundCue: 'incident',
    });
  }

  next.credits += option.gainCredits;
  next.morale = clampMeter(next.morale, option.morale);
  next.hull = clampMeter(next.hull, option.hull);
  next.standing = clampMeter(next.standing, option.standing);
  next.incomeBonus += option.incomeBonus;

  const detail = option.summary ? ` (${option.summary})` : '';
  appendLog(next, `${card.title}: ${option.label}${detail}.`, 'event');
  return resolveResult(next, { soundCue: 'confirm' });
}

/**
 * Resolve a modal choice payload deterministically and return the updated state + UI directives.
 */
export function resolveChoice(s, payload) {
  const next = cloneState(s);
  if (next.ended && payload?.type !== 'end' && payload?.type !== 'new-game') {
    return resolveResult(next, { soundCue: 'warning' });
  }
  delete next.settlement;

  const type = payload?.type || 'ok';

  if (type === 'ok' || type === 'review') {
    delete next.pendingIncidentSale;
    return resolveResult(next, { soundCue: 'confirm' });
  }

  if (type === 'end') {
    return resolveResult(next, { returnToMenu: true, soundCue: 'confirm' });
  }

  if (type === 'new-game') {
    return resolveResult(createFreshState(), { startNew: true, soundCue: 'confirm' });
  }

  if (type === 'roll-normal') {
    return resolveResult(next, { rollNormal: true, soundCue: null });
  }

  if (type === 'thruster-select') {
    return resolveResult(next, {
      nextModal: buildThrusterSelectModal(next),
      soundCue: 'confirm',
    });
  }

  if (type === 'thruster-move') {
    if ((next.thrusters || 0) <= 0) {
      appendLog(next, 'No precise thrusters available.', 'warning');
      return resolveResult(next, { soundCue: 'warning' });
    }
    const steps = Math.max(1, Math.min(6, Math.floor(Number(payload.steps) || 1)));
    next.thrusters -= 1;
    return resolveResult(next, { stepsToAnimate: steps, soundCue: 'roll' });
  }

  if (type === 'buy-asset') {
    return resolveAssetBuy(next, payload.cellIndex ?? next.pos);
  }

  if (type === 'sell-asset') {
    const pending = next.pendingIncidentSale;
    if (pending) {
      const requestedPct = Number(payload.pct);
      if (payload.pct !== undefined && requestedPct !== pending.pct) {
        appendLog(next, 'Sale declined: incident offer no longer matches.', 'warning');
        delete next.pendingIncidentSale;
        return resolveResult(next, { soundCue: 'warning' });
      }
      delete next.pendingIncidentSale;
      return resolveAssetSell(next, payload.cellIndex ?? next.pos, pending.pct, true);
    }
    return resolveAssetSell(next, payload.cellIndex ?? next.pos, payload.pct ?? 70);
  }

  if (type === 'service') {
    if ((payload.cellIndex ?? next.pos) !== next.pos) {
      appendLog(next, 'Service declined: the shuttle is not at that station.', 'warning');
      return resolveResult(next, { soundCue: 'warning' });
    }
    return resolveService(next, payload.cellIndex ?? next.pos, payload.code);
  }

  if (type === 'incident') {
    return resolveIncident(next, payload.cardId, payload.optionIndex ?? 0);
  }

  return resolveResult(next, { soundCue: 'confirm' });
}
