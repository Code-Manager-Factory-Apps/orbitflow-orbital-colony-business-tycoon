/**
 * Economy state store, validated localStorage persistence, and pure financial calculators.
 */

import { ASSETS, CELLS, GAME_CONFIG, SAVE_KEY } from '../../shared/constants.js';

const WELCOME_LOG =
  'Welcome aboard. Build a positive cashflow, keep the station healthy, and earn independence.';

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function toFiniteNumber(value, fallback) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function clampInt(value, min, max, fallback) {
  const num = typeof value === 'number' ? value : NaN;
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

/**
 * Clamp a station meter (morale, hull, standing) to 0..100 after applying an optional delta.
 */
export function clampMeter(v, d = 0) {
  const base = toFiniteNumber(v, 0);
  const delta = toFiniteNumber(d, 0);
  return Math.max(0, Math.min(100, Math.round(base + delta)));
}

/**
 * Create a fresh career state matching the orbitflow-save-v1 schema.
 */
export function createFreshState() {
  return {
    pos: 0,
    lap: 1,
    term: GAME_CONFIG.termLaps,
    credits: GAME_CONFIG.startCredits,
    tu: GAME_CONFIG.startTu,
    morale: GAME_CONFIG.startMorale,
    hull: GAME_CONFIG.startHull,
    standing: GAME_CONFIG.startStanding,
    assets: {},
    incomeBonus: 0,
    ended: false,
    log: WELCOME_LOG,
    seen: 0,
    thrusters: 0,
    history: [
      {
        lap: 1,
        pos: 0,
        text: WELCOME_LOG,
        kind: 'info',
      },
    ],
  };
}

function normalizeAssets(rawAssets) {
  const normalized = {};
  if (!isPlainObject(rawAssets)) return normalized;

  for (const [key, tierRaw] of Object.entries(rawAssets)) {
    if (!Object.prototype.hasOwnProperty.call(ASSETS, key)) continue;
    const tier = clampInt(tierRaw, 0, GAME_CONFIG.maxAssetTier, 0);
    if (tier > 0) {
      normalized[key] = tier;
    }
  }
  return normalized;
}

function normalizeHistory(rawHistory, fallbackLog, lap, pos) {
  if (!Array.isArray(rawHistory) || rawHistory.length === 0) {
    return [{ lap, pos, text: fallbackLog, kind: 'info' }];
  }

  const entries = rawHistory
    .filter((entry) => isPlainObject(entry) && typeof entry.text === 'string' && entry.text.trim())
    .slice(-60)
    .map((entry) => ({
      lap: clampInt(entry.lap, 1, 99, lap),
      pos: clampInt(entry.pos, 0, CELLS.length - 1, pos),
      text: entry.text,
      kind: typeof entry.kind === 'string' ? entry.kind : 'info',
    }));

  return entries.length > 0 ? entries : [{ lap, pos, text: fallbackLog, kind: 'info' }];
}

function normalizeState(raw) {
  if (!isPlainObject(raw)) return null;

  const fresh = createFreshState();
  const term = Math.max(1, clampInt(raw.term, 1, 99, fresh.term));
  const lap = clampInt(raw.lap, 1, term, fresh.lap);
  const pos = clampInt(raw.pos, 0, CELLS.length - 1, fresh.pos);
  const log =
    typeof raw.log === 'string' && raw.log.trim().length > 0 ? raw.log : fresh.log;
  const pendingIncidentSale = isPlainObject(raw.pendingIncidentSale) &&
      typeof raw.pendingIncidentSale.cardId === 'string' &&
      Number.isFinite(raw.pendingIncidentSale.pct)
    ? {
        cardId: raw.pendingIncidentSale.cardId,
        pct: Math.max(0, Math.min(100, raw.pendingIncidentSale.pct)),
      }
    : undefined;

  const normalized = {
    pos,
    lap,
    term,
    credits: toFiniteNumber(raw.credits, fresh.credits),
    tu: clampInt(raw.tu, 0, GAME_CONFIG.maxTu, fresh.tu),
    morale: clampMeter(toFiniteNumber(raw.morale, fresh.morale), 0),
    hull: clampMeter(toFiniteNumber(raw.hull, fresh.hull), 0),
    standing: clampMeter(toFiniteNumber(raw.standing, fresh.standing), 0),
    assets: normalizeAssets(raw.assets),
    incomeBonus: toFiniteNumber(raw.incomeBonus, fresh.incomeBonus),
    ended: typeof raw.ended === 'boolean' ? raw.ended : fresh.ended,
    log,
    seen: Math.max(0, clampInt(raw.seen, 0, Number.MAX_SAFE_INTEGER, fresh.seen)),
    thrusters: Math.max(0, clampInt(raw.thrusters, 0, 999, fresh.thrusters)),
    history: normalizeHistory(raw.history, log, lap, pos),
  };
  if (pendingIncidentSale) normalized.pendingIncidentSale = pendingIncidentSale;
  return normalized;
}

/**
 * Load and normalize saved career state from localStorage, returning null if absent or corrupt.
 */
export function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return normalizeState(parsed);
  } catch {
    return null;
  }
}

/**
 * Persist a normalized career state to localStorage.
 */
export function saveState(s) {
  if (!s) return false;
  try {
    const normalized = normalizeState(s);
    if (!normalized) return false;
    localStorage.setItem(SAVE_KEY, JSON.stringify(normalized));
    return true;
  } catch {
    return false;
  }
}

/**
 * Remove any saved career state from localStorage.
 */
export function clearState() {
  try {
    localStorage.removeItem(SAVE_KEY);
    return true;
  } catch {
    return false;
  }
}

/**
 * Return the credit cost to buy (tier 0) or upgrade (tier 1..2) an asset, or 0 if maxed/invalid.
 */
export function getAssetCost(i, tier = 0) {
  const asset = ASSETS[i];
  if (!asset) return 0;
  const currentTier = clampInt(tier, 0, GAME_CONFIG.maxAssetTier, 0);
  if (currentTier >= GAME_CONFIG.maxAssetTier) return 0;
  return Math.round(asset.basePrice * (currentTier > 0 ? GAME_CONFIG.upgradeFactor : 1));
}

/**
 * Return the credit proceeds from selling an asset at a given tier and percentage (default 70%).
 */
export function getAssetSaleValue(i, tier, pct = 70) {
  const asset = ASSETS[i];
  if (!asset) return 0;
  const currentTier = clampInt(tier, 0, GAME_CONFIG.maxAssetTier, 0);
  if (currentTier <= 0) return 0;
  const rate = Math.max(0, Math.min(100, toFiniteNumber(pct, 70)));
  return Math.floor((asset.basePrice * currentTier * rate) / 100);
}

/**
 * Compute base Payday net cashflow (base income plus owned asset net) before one-off bonuses/penalties.
 */
export function computeNetPayday(s) {
  const assets = isPlainObject(s?.assets) ? s.assets : {};
  let assetNet = 0;
  for (const [cellId, tierRaw] of Object.entries(assets)) {
    const asset = ASSETS[cellId];
    if (!asset) continue;
    const tier = clampInt(tierRaw, 0, GAME_CONFIG.maxAssetTier, 0);
    assetNet += (asset.income - asset.upkeep) * tier;
  }
  return GAME_CONFIG.baseIncome + assetNet;
}

/**
 * Compute total net worth (credits plus 70% liquidation value of all owned assets).
 */
export function computeNetWorth(s) {
  const credits = toFiniteNumber(s?.credits, 0);
  const assets = isPlainObject(s?.assets) ? s.assets : {};
  let assetWorth = 0;
  for (const [cellId, tierRaw] of Object.entries(assets)) {
    const asset = ASSETS[cellId];
    if (!asset) continue;
    const tier = clampInt(tierRaw, 0, GAME_CONFIG.maxAssetTier, 0);
    assetWorth += (asset.basePrice * tier * 70) / 100;
  }
  return credits + assetWorth;
}

/**
 * Compute a detailed Payday settlement breakdown for HUD/ledger previews and turn settlement.
 */
export function computePaydayBreakdown(s) {
  const assets = isPlainObject(s?.assets) ? s.assets : {};
  let assetIncome = 0;
  let assetUpkeep = 0;

  for (const [cellId, tierRaw] of Object.entries(assets)) {
    const asset = ASSETS[cellId];
    if (!asset) continue;
    const tier = clampInt(tierRaw, 0, GAME_CONFIG.maxAssetTier, 0);
    assetIncome += asset.income * tier;
    assetUpkeep += asset.upkeep * tier;
  }

  const baseIncome = GAME_CONFIG.baseIncome;
  const assetNet = assetIncome - assetUpkeep;
  const incomeBonus = toFiniteNumber(s?.incomeBonus, 0);
  const gross = baseIncome + assetNet + incomeBonus;

  const morale = clampMeter(toFiniteNumber(s?.morale, GAME_CONFIG.startMorale), 0);
  const hull = clampMeter(toFiniteNumber(s?.hull, GAME_CONFIG.startHull), 0);
  const standing = clampMeter(toFiniteNumber(s?.standing, GAME_CONFIG.startStanding), 0);

  const strikePenalty =
    morale < GAME_CONFIG.penaltyThreshold && gross > 0 ? Math.floor(gross * 0.5) : 0;
  const repairPenalty =
    hull < GAME_CONFIG.penaltyThreshold ? GAME_CONFIG.repairPenalty : 0;
  const dockPenalty =
    standing < GAME_CONFIG.penaltyThreshold ? GAME_CONFIG.dockPenalty : 0;
  const totalPenalties = strikePenalty + repairPenalty + dockPenalty;
  const projectedNet = gross - totalPenalties;

  return {
    baseIncome,
    assetIncome,
    assetUpkeep,
    assetNet,
    incomeBonus,
    gross,
    strikePenalty,
    repairPenalty,
    dockPenalty,
    totalPenalties,
    projectedNet,
  };
}

/**
 * Evaluate the career-end outcome against independence and survival thresholds.
 */
export function evaluateOutcome(s) {
  const worth = Math.floor(computeNetWorth(s));
  const standing = clampMeter(toFiniteNumber(s?.standing, 0), 0);
  const targetWorth = GAME_CONFIG.targetNetWorth;
  const targetStanding = GAME_CONFIG.targetStanding;

  if (worth >= targetWorth && standing >= targetStanding) {
    return {
      code: 'independent',
      title: 'Independent habitat secured',
      subtitle: `You reached ${worth.toLocaleString()} cr net worth and ${standing} standing to claim full orbital independence.`,
      worth,
      standing,
      targetWorth,
      targetStanding,
    };
  }

  if (worth >= GAME_CONFIG.survivedNetWorth) {
    return {
      code: 'survived',
      title: 'Survived the term with a working colony',
      subtitle: `You finished with ${worth.toLocaleString()} cr net worth and ${standing} standing—short of independence, but your station endures.`,
      worth,
      standing,
      targetWorth,
      targetStanding,
    };
  }

  return {
    code: 'ended',
    title: 'Contract ended before independence',
    subtitle: `Term closed at ${worth.toLocaleString()} cr net worth and ${standing} standing. Replay with the lessons from this career.`,
    worth,
    standing,
    targetWorth,
    targetStanding,
  };
}
