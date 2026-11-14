import { TRACKER_TEMPLATE } from './constants.js';
import { getPartyExplorationData, getPublicPartyData } from './party-data.js';

const TOOLTIP_ID = 'pf2e-exploration-tooltip';
const renderTemplate = foundry.applications.handlebars.renderTemplate;

let mouseoverListener = null;
let mouseoutListener = null;
let tooltipTimeout = null;

export function registerExplorationTooltip() {
  const actorTab = document.querySelector('#sidebar-tabs button[data-tab="actors"]');
  if (!actorTab) return;

  if (mouseoverListener) {
    actorTab.removeEventListener('mouseover', mouseoverListener);
  }
  if (mouseoutListener) {
    actorTab.removeEventListener('mouseout', mouseoutListener);
  }

  mouseoverListener = () => showExplorationTooltip();
  mouseoutListener = (event) => {
    const relatedTarget = event.relatedTarget;
    
    if (relatedTarget && actorTab.contains(relatedTarget)) {
      return;
    }
    
    if (tooltipTimeout) clearTimeout(tooltipTimeout);
    tooltipTimeout = setTimeout(() => hideExplorationTooltip(), 100);
  };

  actorTab.addEventListener('mouseover', mouseoverListener);
  actorTab.addEventListener('mouseout', mouseoutListener);
}

async function showExplorationTooltip() {
  const partyMembers = game.user.isGM ? getPartyExplorationData() : getPublicPartyData();
  if (partyMembers.length === 0) return;

  const existingTooltip = document.getElementById(TOOLTIP_ID);
  if (existingTooltip) {
    existingTooltip.remove();
  }

  const explorationTable = await renderTemplate(TRACKER_TEMPLATE, {partyMembers, GM: game.user.isGM, interactable: false});
  const content = document.createElement('div');
  content.id = TOOLTIP_ID;
  content.insertAdjacentHTML('afterbegin', explorationTable);
  document.body.appendChild(content);

  positionTooltip(content);
}

function positionTooltip(content) {
  const actorTab = document.querySelector('#sidebar-tabs button[data-tab="actors"]');
  const actorTabRect = actorTab.getBoundingClientRect();
  const viewport = document.body.getBoundingClientRect();
  content.style.right = `${viewport.width - actorTabRect.left + 10}px`;
  content.style.top = `${actorTabRect.bottom + 10}px`;
}

function hideExplorationTooltip() {
  // Clear any pending timeouts
  if (tooltipTimeout) {
    clearTimeout(tooltipTimeout);
    tooltipTimeout = null;
  }
  
  // Use a small delay to prevent flickering when quickly moving between elements
  setTimeout(() => {
    const tooltip = document.getElementById(TOOLTIP_ID);
    if (tooltip) {
      tooltip.remove();
    }
  }, 50);
}