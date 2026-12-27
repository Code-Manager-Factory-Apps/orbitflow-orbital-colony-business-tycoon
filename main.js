import { audioEngine } from './shared/audio.js';
import { computeNetWorth, computePaydayBreakdown, createFreshState, evaluateOutcome, loadState, saveState } from './features/economy/state.js';
import { advancePosition, buildThrusterPromptModal, resolveChoice } from './features/economy/engine.js';
import { renderBoardSection, animateShuttlePath } from './features/board/boardView.js';
import { renderHero, renderHud, renderMenu, renderTopBar } from './features/hud/hudView.js';
import { renderCellInspectorModal, renderDecisionModal, renderEndCareerModal, renderRulesModal } from './features/modals/modalView.js';
import { renderLedgerModal } from './features/ledger/ledgerView.js';
import { initOrbitalBackdrop } from './features/atmosphere/backdrop.js';

const root = document.querySelector('#app');
const backdrop = initOrbitalBackdrop(document.querySelector('#orbital-backdrop'));
let state = null;
let modal = null;
let screen = 'menu';
let busy = false;
let ledgerTab = 'portfolio';
let savedAtBoot = loadState();

function save() { if (state) saveState(state); }
function metrics() { return { breakdown: computePaydayBreakdown(state), worth: computeNetWorth(state) }; }

function draw() {
  if (!root) return;
  let html = renderTopBar(audioEngine.isMuted());
  if (screen === 'menu') {
    html += renderMenu(savedAtBoot);
  } else {
    const { breakdown, worth } = metrics();
    html += renderHero(state, worth) + renderHud(state, breakdown) + renderBoardSection(state, { busy, modalOpen: Boolean(modal), feed: state.log });
  }
  if (modal) {
    const { breakdown, worth } = state ? metrics() : { breakdown: {}, worth: 0 };
    if (modal.type === 'rules') html += renderRulesModal();
    else if (modal.type === 'inspect') html += renderCellInspectorModal(modal.cell, state);
    else if (modal.type === 'ledger') html += renderLedgerModal(state, breakdown, worth, ledgerTab);
    else if (modal.type === 'end') {
      const endHtml = renderEndCareerModal(state, modal.outcome, breakdown);
      html += endHtml.replace('</div></section></div>', '<button class="btn" type="button" data-action="new-game">Replay career</button></div></section></div>');
    } else if (modal.type === 'decision') html += renderDecisionModal(modal.model);
  }
  root.innerHTML = html;
}

function enterCareer(next) {
  state = next;
  screen = 'game';
  modal = null;
  busy = false;
  save();
  draw();
  if (state.ended) openEnd(evaluateOutcome(state));
}

function openEnd(outcome) {
  modal = { type: 'end', outcome };
  draw();
}

function cue(name) {
  const method = name && audioEngine[`play${name[0].toUpperCase()}${name.slice(1)}`];
  if (typeof method === 'function') method();
}

async function move(steps, source) {
  if (!state || busy || state.ended) return;
  const start = state.pos;
  const result = advancePosition(state, steps, source);
  state = result.state;
  save();
  cue(result.soundCue);
  busy = true;
  modal = null;
  draw();
  await animateShuttlePath(root.querySelector('.board'), start, steps, () => {});
  busy = false;
  if (result.modal?.kind === 'end') openEnd(evaluateOutcome(state));
  else modal = result.modal ? { type: 'decision', model: result.modal } : null;
  draw();
}

function roll(forceNormal = false) {
  if (!state || busy || modal || state.ended) return;
  audioEngine.unlock();
  if (state.thrusters > 0 && !forceNormal) {
    modal = { type: 'decision', model: buildThrusterPromptModal(state) };
    draw();
    return;
  }
  const steps = 1 + Math.floor(Math.random() * 6);
  audioEngine.playRoll();
  void move(steps, 'Dice');
}

function resolveSelected(index) {
  if (!state || !modal || modal.type !== 'decision' || busy) return;
  const choice = modal.model.choices?.[index];
  if (!choice || choice.disabled) return;
  const result = resolveChoice(state, choice.payload);
  state = result.state;
  save();
  cue(result.soundCue);
  if (result.returnToMenu) { savedAtBoot = state; screen = 'menu'; modal = null; draw(); return; }
  if (result.startNew) { savedAtBoot = state; enterCareer(state); return; }
  if (result.rollNormal) { modal = null; draw(); roll(true); return; }
  if (result.stepsToAnimate) { modal = null; void move(result.stepsToAnimate, 'Thruster'); return; }
  if (result.nextModal) modal = { type: 'decision', model: result.nextModal };
  else modal = null;
  draw();
}

function closeModal() {
  if (!modal) return;
  if (modal.type === 'end') { screen = 'menu'; savedAtBoot = state; modal = null; draw(); return; }
  if (modal.type === 'decision' && !modal.model.dismissible) return;
  modal = null;
  draw();
}

function handleAction(action, target) {
  if (action === 'toggle-mute') { audioEngine.toggleMute(); draw(); return; }
  if (action === 'open-menu') { screen = 'menu'; modal = null; savedAtBoot = loadState(); draw(); return; }
  if (action === 'new-game') { enterCareer(createFreshState()); return; }
  if (action === 'continue-game') { enterCareer(loadState() || createFreshState()); return; }
  if (action === 'open-rules') { modal = { type: 'rules' }; draw(); return; }
  if (action === 'open-ledger' && state) { ledgerTab = 'portfolio'; modal = { type: 'ledger' }; draw(); return; }
  if (action === 'ledger-tab') { ledgerTab = target.dataset.tab === 'log' ? 'log' : 'portfolio'; draw(); return; }
  if (action === 'ledger-sell' && state && modal?.type === 'ledger') {
    const result = resolveChoice(state, { type: 'sell-asset', cellIndex: Number(target.dataset.cell), pct: 70 });
    state = result.state; save(); cue(result.soundCue); draw(); return;
  }
  if (action === 'inspect-cell' && state && !busy) { modal = { type: 'inspect', cell: Number(target.dataset.cell) }; draw(); return; }
  if (action === 'roll') { roll(); return; }
  if (action === 'pick-choice') { resolveSelected(Number(target.dataset.choiceIndex)); return; }
  if (action === 'close-modal') { closeModal(); }
}

root?.addEventListener('click', (event) => {
  const target = event.target.closest?.('[data-action]');
  if (target) { handleAction(target.dataset.action, target); return; }
  if (event.target.closest?.('.overlay') && event.target === event.target.closest('.overlay')) closeModal();
});

globalThis.addEventListener?.('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const key = event.key.toLowerCase();
  if (modal?.type === 'decision' && /^[1-6]$/.test(key)) { event.preventDefault(); resolveSelected(Number(key) - 1); return; }
  if (key === 'escape') { closeModal(); return; }
  if (key === 'l' && screen === 'game' && !modal) { handleAction('open-ledger'); return; }
  if (key === 'r') { handleAction('open-rules'); return; }
  if (key === 'm') { handleAction('toggle-mute'); return; }
  if (key === ' ' && screen === 'game' && !modal) { event.preventDefault(); roll(); }
});

globalThis.orbitflow = Object.freeze({
  getState: () => state ? structuredClone(state) : null,
  newGame: () => enterCareer(createFreshState()),
  continueGame: () => enterCareer(loadState() || createFreshState()),
  roll,
  closeModal,
  openLedger: () => handleAction('open-ledger'),
  openRules: () => handleAction('open-rules'),
  toggleMute: () => { const muted = audioEngine.toggleMute(); draw(); return muted; },
});

draw();
