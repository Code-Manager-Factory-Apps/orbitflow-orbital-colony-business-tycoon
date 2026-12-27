/**
 * Core game constants, board geometry, colony assets, service menus, and rules.
 */

export const SAVE_KEY = 'orbitflow-save-v1';
export const MUTE_KEY = 'orbitflow-mute-v1';

export const GAME_CONFIG = Object.freeze({
  title: 'Orbitflow — Orbital Colony Business Tycoon',
  termLaps: 8,
  startCredits: 1100,
  startTu: 8,
  maxTu: 8,
  startMorale: 72,
  startHull: 78,
  startStanding: 58,
  baseIncome: 80,
  targetNetWorth: 4500,
  targetStanding: 60,
  survivedNetWorth: 2500,
  thrusterCost: 90,
  upgradeFactor: 0.68,
  saleFactor: 0.7,
  maxAssetTier: 3,
  penaltyThreshold: 25,
  repairPenalty: 30,
  dockPenalty: 20,
});

const CELL_DEFINITIONS = [
  ['Terminal', 'Terminal', 'terminal', 'terminal', 'Main orbital entry gate. Crossing Payday starts a new lap of your 8-lap contract term.'],
  ['Spacedock', 'Spacedock', 'service', 'service', 'Refuel work pods, run hull inspections, or purchase scarce precise thrusters.'],
  ['Event: Signal', 'Event: Signal', 'event', 'event', 'Draw an orbital incident card with immediate tradeoffs and lasting effects.'],
  ['Mining Claim', 'Mining Claim', 'asset', 'asset', 'Acquire or upgrade an orbital asteroid claim for steady Payday cashflow.'],
  ['Fuel Depot', 'Fuel Depot', 'service', 'service', 'Hedge fuel futures for next Payday or spend Time Units to tune the reactor.'],
  ['Cargo Hauler', 'Cargo Hauler', 'asset', 'asset', 'Acquire or upgrade a freighter route delivering reliable Payday returns.'],
  ['Event: Crew', 'Event: Crew', 'event', 'event', 'Draw an orbital incident card with immediate tradeoffs and lasting effects.'],
  ['Hydroponics', 'Hydro&shy;ponics', 'service', 'service', 'Trade fresh produce or organize supply rotas to boost crew morale.'],
  ['Solar Array', 'Solar Array', 'asset', 'asset', 'Acquire or upgrade low-upkeep orbital solar collectors.'],
  ['Sensor Relay', 'Sensor Relay', 'asset', 'asset', 'Acquire or upgrade a compact telemetry relay with minimal upkeep.'],
  ['Event: Drift', 'Event: Drift', 'event', 'event', 'Draw an orbital incident card with immediate tradeoffs and lasting effects.'],
  ['Refinery', 'Refinery', 'asset', 'asset', 'Acquire or upgrade a high-output orbital ore refinery.'],
  ['Event: Trade', 'Event: Trade', 'event', 'event', 'Draw an orbital incident card with immediate tradeoffs and lasting effects.'],
  ['Medical Bay', 'Medical Bay', 'service', 'service', 'Fund station upkeep or host an authority briefing to support station health.'],
  ['Event: Market', 'Event: Market', 'event', 'event', 'Draw an orbital incident card with immediate tradeoffs and lasting effects.'],
  ['Docking Bay', 'Docking Bay', 'asset', 'asset', 'Acquire or upgrade a commercial berth collecting steady docking fees.'],
  ['Habitat Module', 'Habitat Module', 'asset', 'asset', 'Acquire or upgrade pressurized crew quarters with balanced returns.'],
  ['Event: Authority', 'Event: Authority', 'event', 'event', 'Draw an orbital incident card with immediate tradeoffs and lasting effects.'],
  ['Research Lab', 'Research Lab', 'asset', 'asset', 'Acquire or upgrade the colony’s highest-yielding orbital laboratory.'],
  ['Event: Flare', 'Event: Flare', 'event', 'event', 'Draw an orbital incident card with immediate tradeoffs and lasting effects.'],
  ['Spacedock Annex', 'Spacedock Annex', 'service', 'service', 'Refuel work pods, run hull inspections, or purchase scarce precise thrusters.'],
  ['Event: Rival', 'Event: Rival', 'event', 'event', 'Draw an orbital incident card with immediate tradeoffs and lasting effects.'],
  ['Hydroponics Exchange', 'Hydro&shy;ponics Exchange', 'service', 'service', 'Trade fresh produce or organize supply rotas to boost crew morale.'],
  ['Payday', 'Payday', 'payday', 'payday', 'Settle asset income, upkeep, bonuses, and penalties, then restore 8 Time Units.'],
];

export const CELLS = Object.freeze(
  CELL_DEFINITIONS.map(([name, displayName, type, iconKey, blurb], index) =>
    Object.freeze({ index, name, displayName, type, iconKey, blurb })
  )
);

function buildBoardCoords() {
  const coords = [];
  for (let col = 1; col <= 7; col++) coords.push(Object.freeze([1, col]));
  for (let row = 2; row <= 7; row++) coords.push(Object.freeze([row, 7]));
  for (let col = 6; col >= 1; col--) coords.push(Object.freeze([7, col]));
  for (let row = 6; row >= 2; row--) coords.push(Object.freeze([row, 1]));
  return Object.freeze(coords);
}

export const BOARD_COORDS = buildBoardCoords();

const ASSET_SPECS = [
  [3, 'Mining Claim', 420, 34, 8, 'Asteroid extraction claim with solid early-term cashflow.'],
  [5, 'Cargo Hauler', 520, 43, 12, 'Dedicated shuttle freighter serving inner-ring berths.'],
  [8, 'Solar Array', 480, 32, 5, 'Low-upkeep photovoltaic wing generating clean baseline power.'],
  [9, 'Sensor Relay', 360, 25, 4, 'Affordable orbital telemetry node with minimal maintenance.'],
  [11, 'Refinery', 610, 52, 16, 'High-yield orbital smelter turning raw ore into refined stock.'],
  [15, 'Docking Bay', 560, 45, 13, 'Commercial transit berth earning steady traffic tariffs.'],
  [16, 'Habitat Module', 500, 39, 9, 'Pressurized living ring supporting growing station operations.'],
  [18, 'Research Lab', 650, 54, 17, 'Flagship microgravity lab with the highest Payday output.'],
];

export const ASSETS = Object.freeze(
  Object.fromEntries(
    ASSET_SPECS.map(([cellIndex, name, basePrice, income, upkeep, blurb]) => [
      cellIndex,
      Object.freeze({
        cellIndex,
        name,
        basePrice,
        income,
        upkeep,
        maxTier: GAME_CONFIG.maxAssetTier,
        blurb,
      }),
    ])
  )
);

function serviceOption(code, label, summary, costCredits = 0, costTu = 0) {
  return Object.freeze({ code, label, summary, costCredits, costTu });
}

const SPACEDOCK_OPTIONS = Object.freeze([
  serviceOption('fuel', 'Refuel work pod', 'Pay 35 cr; gain 3 Time Units (cap 8).', 35, 0),
  serviceOption('hull', 'Safety inspection', 'Spend 2 TU; hull +8.', 0, 2),
  serviceOption('thruster', 'Buy precise thruster', 'Pay 90 cr for one scarce move; select 1–6 cells ahead instead of rolling.', 90, 0),
  serviceOption('ok', 'Pass', 'Keep resources as they are.', 0, 0),
]);

const FUEL_DEPOT_OPTIONS = Object.freeze([
  serviceOption('futures', 'Buy fuel futures', 'Pay 30 cr; next Payday +55 cr.', 30, 0),
  serviceOption('hull', 'Tune reactor', 'Spend 2 TU; hull +8.', 0, 2),
  serviceOption('ok', 'Pass', 'No cost or effect.', 0, 0),
]);

const HYDROPONICS_OPTIONS = Object.freeze([
  serviceOption('garden', 'Trade produce', 'Pay 20 cr; morale +7.', 20, 0),
  serviceOption('moral', 'Organize supply rota', 'Spend 2 TU; morale +9.', 0, 2),
  serviceOption('ok', 'Pass', 'No cost or effect.', 0, 0),
]);

const MEDICAL_BAY_OPTIONS = Object.freeze([
  serviceOption('upkeep', 'Station upkeep', 'Pay 25 cr; hull +5, morale +3.', 25, 0),
  serviceOption('brief', 'Authority briefing', 'Spend 2 TU; standing +6.', 0, 2),
  serviceOption('ok', 'Pass', 'No cost or effect.', 0, 0),
]);

export const SERVICES = Object.freeze({
  1: Object.freeze({
    cellIndex: 1,
    name: 'Spacedock',
    blurb: CELLS[1].blurb,
    options: SPACEDOCK_OPTIONS,
  }),
  4: Object.freeze({
    cellIndex: 4,
    name: 'Fuel Depot',
    blurb: CELLS[4].blurb,
    options: FUEL_DEPOT_OPTIONS,
  }),
  7: Object.freeze({
    cellIndex: 7,
    name: 'Hydroponics',
    blurb: CELLS[7].blurb,
    options: HYDROPONICS_OPTIONS,
  }),
  13: Object.freeze({
    cellIndex: 13,
    name: 'Medical Bay',
    blurb: CELLS[13].blurb,
    options: MEDICAL_BAY_OPTIONS,
  }),
  20: Object.freeze({
    cellIndex: 20,
    name: 'Spacedock Annex',
    blurb: CELLS[20].blurb,
    options: SPACEDOCK_OPTIONS,
  }),
  22: Object.freeze({
    cellIndex: 22,
    name: 'Hydroponics Exchange',
    blurb: CELLS[22].blurb,
    options: HYDROPONICS_OPTIONS,
  }),
});

export const RULES_LIST = Object.freeze([
  'Roll once per turn; your shuttle moves clockwise and lands exactly on a cell.',
  'Services offer small exchanges for credits, time, or station health.',
  'Green asset cells let you buy or upgrade up to Tier 3; confirm before paying.',
  'Each asset lists Payday income and upkeep; both scale with its tier.',
  'Payday settles income, upkeep, bonuses and penalties, then restores 8 Time Units.',
  'Time Units pay for focused work; ordinary turns do not cost them.',
  'Crew Morale below 25 triggers a strike and halves positive Payday cashflow.',
  'Hull below 25 causes a 30 cr repair charge at each Payday.',
  'Standing below 25 adds a 20 cr dock fee at each Payday.',
  'Events are drawn from 30 original incidents with lasting tradeoffs.',
  'Reach 4,500 cr net worth and 60 Standing by the end of 8 laps for independence.',
  'Each lap ends at Payday; your progress autosaves on this device.',
]);
