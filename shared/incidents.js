/**
 * 30 original orbital incident cards with structured numeric effect objects.
 * Prototype 'research' bonuses are mapped to `standing`.
 */

function incidentOption(label, summary, effects = {}) {
  return Object.freeze({
    label,
    summary,
    costCredits: effects.costCredits ?? 0,
    costTu: effects.costTu ?? 0,
    gainCredits: effects.gainCredits ?? 0,
    morale: effects.morale ?? 0,
    hull: effects.hull ?? 0,
    standing: effects.standing ?? 0,
    incomeBonus: effects.incomeBonus ?? 0,
    sellAssetPct: effects.sellAssetPct ?? 0,
  });
}

function incidentCard(id, title, description, options) {
  return Object.freeze({
    id,
    title,
    description,
    options: Object.freeze(options),
  });
}

export const INCIDENT_DECK = Object.freeze([
  incidentCard(
    'cargo-shortage',
    'Cargo shortage',
    'A delayed freighter pushes up food prices.',
    [
      incidentOption('Pay 45 cr', 'morale +5', { costCredits: 45, morale: 5 }),
      incidentOption('Skip', 'morale −7', { morale: -7 }),
    ]
  ),
  incidentCard(
    'solar-flare',
    'Solar flare',
    'Radiation shutters the outer work ring.',
    [
      incidentOption('Spend 2 TU', 'hull +7', { costTu: 2, hull: 7 }),
      incidentOption('Take the hit', 'hull −12', { hull: -12 }),
    ]
  ),
  incidentCard(
    'rival-buyout',
    'Rival buyout',
    'A rival offers a quick contract for your claim.',
    [
      incidentOption('Sell one asset for 75% value', 'Take this option as stated.', { sellAssetPct: 75 }),
      incidentOption('Decline', 'standing +4', { standing: 4 }),
    ]
  ),
  incidentCard(
    'crew-dispute',
    'Crew dispute',
    'Two shifts disagree over airlock duty.',
    [
      incidentOption('Pay 30 cr', 'morale +10', { costCredits: 30, morale: 10 }),
      incidentOption('Mediate', 'spend 2 TU, morale +4', { costTu: 2, morale: 4 }),
    ]
  ),
  incidentCard(
    'research-breakthrough',
    'Research breakthrough',
    'Your lab spots a useful alloy process.',
    [
      incidentOption('Spend 3 TU', 'research +9', { costTu: 3, standing: 9 }),
      incidentOption('License it', 'gain 65 cr, standing −4', { gainCredits: 65, standing: -4 }),
    ]
  ),
  incidentCard(
    'fuel-price-spike',
    'Fuel price spike',
    'Tanker rates climb across the ring.',
    [
      incidentOption('Pay 40 cr', 'next income +20', { costCredits: 40, incomeBonus: 20 }),
      incidentOption('Wait it out', 'no effect'),
    ]
  ),
  incidentCard(
    'quiet-solar-window',
    'Quiet solar window',
    'Extra sunlight reaches the arrays.',
    [
      incidentOption('Hull +5', 'income +15 this Payday', { hull: 5, incomeBonus: 15 }),
      incidentOption('Bank the forecast', 'research +4', { standing: 4 }),
    ]
  ),
  incidentCard(
    'dock-audit',
    'Dock audit',
    'The authority reviews your ledgers.',
    [
      incidentOption('Pay 25 cr', 'standing +8', { costCredits: 25, standing: 8 }),
      incidentOption('Contest', 'spend 2 TU, standing +3', { costTu: 2, standing: 3 }),
    ]
  ),
  incidentCard(
    'micrometeorite',
    'Micrometeorite',
    'A pebble storm pocks the station skin.',
    [
      incidentOption('Spend 2 TU', 'hull +8', { costTu: 2, hull: 8 }),
      incidentOption('Patch later', 'hull −10', { hull: -10 }),
    ]
  ),
  incidentCard(
    'garden-blight',
    'Garden blight',
    'A fungus hits the hydroponics trays.',
    [
      incidentOption('Pay 35 cr', 'morale +6', { costCredits: 35, morale: 6 }),
      incidentOption('Ration greens', 'morale −6', { morale: -6 }),
    ]
  ),
  incidentCard(
    'cargo-rush',
    'Cargo rush',
    'A medical shipment needs a fast escort.',
    [
      incidentOption('Spend 2 TU', 'gain 70 cr', { costTu: 2, gainCredits: 70 }),
      incidentOption('Decline', 'standing −2', { standing: -2 }),
    ]
  ),
  incidentCard(
    'union-vote',
    'Union vote',
    'Crew asks for a clearer rotation policy.',
    [
      incidentOption('Spend 2 TU', 'morale +8', { costTu: 2, morale: 8 }),
      incidentOption('Promise a review', 'morale +2', { morale: 2 }),
    ]
  ),
  incidentCard(
    'tax-rebate',
    'Tax rebate',
    'Authority rewards verified clean power.',
    [
      incidentOption('Gain 55 cr', 'standing +4', { gainCredits: 55, standing: 4 }),
      incidentOption('Put it toward research +5', 'Take this option as stated.', { standing: 5 }),
    ]
  ),
  incidentCard(
    'scrap-auction',
    'Scrap auction',
    'A derelict cache is up for bid.',
    [
      incidentOption('Pay 60 cr', 'gain 115 cr', { costCredits: 60, gainCredits: 115 }),
      incidentOption('Pass', 'research +2', { standing: 2 }),
    ]
  ),
  incidentCard(
    'navigation-error',
    'Navigation error',
    'A route beacon has drifted off mark.',
    [
      incidentOption('Spend 1 TU', 'hull +4', { costTu: 1, hull: 4 }),
      incidentOption('Lose cargo', 'pay 35 cr', { costCredits: 35 }),
    ]
  ),
  incidentCard(
    'supply-dividend',
    'Supply dividend',
    'Your vendors return an overpayment.',
    [
      incidentOption('Gain 40 cr', 'Take this option as stated.', { gainCredits: 40 }),
      incidentOption('Share it', 'morale +4', { morale: 4 }),
    ]
  ),
  incidentCard(
    'night-shift',
    'Night shift',
    'A crew team volunteers for maintenance.',
    [
      incidentOption('Hull +7', 'Take this option as stated.', { hull: 7 }),
      incidentOption('Give them leave', 'morale +7', { morale: 7 }),
    ]
  ),
  incidentCard(
    'authority-survey',
    'Authority survey',
    'The station requests a safety briefing.',
    [
      incidentOption('Spend 2 TU', 'standing +7', { costTu: 2, standing: 7 }),
      incidentOption('Send a summary', 'standing +2', { standing: 2 }),
    ]
  ),
  incidentCard(
    'broker-tip',
    'Broker tip',
    'A buyer is looking for a sensor relay.',
    [
      incidentOption('Sell one asset at 90% value', 'Take this option as stated.', { sellAssetPct: 90 }),
      incidentOption('Keep assets', 'research +3', { standing: 3 }),
    ]
  ),
  incidentCard(
    'water-leak',
    'Water leak',
    'A seal is failing near the gardens.',
    [
      incidentOption('Pay 30 cr', 'hull +6', { costCredits: 30, hull: 6 }),
      incidentOption('Emergency patch', 'hull −7, morale −2', { hull: -7, morale: -2 }),
    ]
  ),
  incidentCard(
    'prototype-offer',
    'Prototype offer',
    'A startup wants to test your spare bay.',
    [
      incidentOption('Gain 85 cr', 'hull −3', { gainCredits: 85, hull: -3 }),
      incidentOption('Decline', 'standing +3', { standing: 3 }),
    ]
  ),
  incidentCard(
    'crew-celebration',
    'Crew celebration',
    'A milestone deserves a shared meal.',
    [
      incidentOption('Pay 25 cr', 'morale +9', { costCredits: 25, morale: 9 }),
      incidentOption('Keep funds', 'morale −2', { morale: -2 }),
    ]
  ),
  incidentCard(
    'solar-dust',
    'Solar dust',
    'Dust dims your power output.',
    [
      incidentOption('Spend 2 TU', 'next income +25', { costTu: 2, incomeBonus: 25 }),
      incidentOption('Brush it off', 'no effect'),
    ]
  ),
  incidentCard(
    'inspection-window',
    'Inspection window',
    'An inspector can certify your habitat.',
    [
      incidentOption('Pay 35 cr', 'standing +8', { costCredits: 35, standing: 8 }),
      incidentOption('Spend 3 TU', 'standing +4', { costTu: 3, standing: 4 }),
    ]
  ),
  incidentCard(
    'market-surge',
    'Market surge',
    'Demand for refined material rises.',
    [
      incidentOption('Next Payday +40 cr', 'Take this option as stated.', { incomeBonus: 40 }),
      incidentOption('Sell inventory now +25 cr', 'Take this option as stated.', { gainCredits: 25 }),
    ]
  ),
  incidentCard(
    'comms-blackout',
    'Comms blackout',
    'A relay drops beyond the beacon arc.',
    [
      incidentOption('Spend 2 TU', 'research +5', { costTu: 2, standing: 5 }),
      incidentOption('Wait', 'standing −3', { standing: -3 }),
    ]
  ),
  incidentCard(
    'shared-workshop',
    'Shared workshop',
    'Neighbor crews offer a joint build day.',
    [
      incidentOption('Spend 2 TU', 'hull +5, morale +3', { costTu: 2, hull: 5, morale: 3 }),
      incidentOption('Gain 20 cr from rentals', 'Take this option as stated.', { gainCredits: 20 }),
    ]
  ),
  incidentCard(
    'rival-undercuts',
    'Rival undercuts',
    'A competitor cuts freight prices.',
    [
      incidentOption('Pay 20 cr', 'standing +4', { costCredits: 20, standing: 4 }),
      incidentOption('Hold rates', 'income −15 this Payday', { incomeBonus: -15 }),
    ]
  ),
  incidentCard(
    'cold-storage-alarm',
    'Cold storage alarm',
    'A freezer draws too much station power.',
    [
      incidentOption('Pay 25 cr', 'morale +4', { costCredits: 25, morale: 4 }),
      incidentOption('Reset it', 'spend 1 TU', { costTu: 1 }),
    ]
  ),
  incidentCard(
    'contract-extension',
    'Contract extension',
    'Authority offers a short paid survey run.',
    [
      incidentOption('Spend 2 TU', 'gain 90 cr', { costTu: 2, gainCredits: 90 }),
      incidentOption('Decline', 'research +3', { standing: 3 }),
    ]
  ),
]);
