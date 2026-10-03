import { registerSocketListener, emitSocketMessage } from './socket.js';
import { openExplorationChooser } from './chooser-dialog.js';
import { rollExplorationCheck } from './checks.js';
import { getPublicPartyData } from './party-data.js';

const pending = new Map();
 
export function registerSocketHandlers() {
  registerSocketListener(handleSocketMessage);
}
 
export async function fetchPartyActivities(timeoutMs = 1500) {
  if (game.user.isGM || !game.users.activeGM) return getPublicPartyData();

  const requestId = foundry.utils.randomID();
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      pending.delete(requestId);
      resolve(getPublicPartyData());
    }, timeoutMs);

    pending.set(requestId, (party) => {
      clearTimeout(timer);
      resolve(party);
    });

    emitSocketMessage({
      type: 'request-party-data',
      requestId,
      userId: game.user.id,
    });
  });
} 
 
function handleSocketMessage(data) {
  switch (data?.type) {
    case 'investigate-whisper':
      return handleInvestigateWhisper(data);
    case 'request-reroll':
      return handleRerollRequest(data);
    case 'request-exploration':
      return handleExplorationRequest(data);
    case 'request-party-data':
      return handlePartyDataRequest(data);
    case 'party-data-response':
      return handlePartyDataResponse(data);
  }
}
 
function handleInvestigateWhisper({ speaker, content }) {
  if (!game.user.isGM) return;
  ChatMessage.create({
    speaker,
    content,
    whisper: ChatMessage.getWhisperRecipients('GM').map((u) => u.id),
  });
}
 
function handleRerollRequest({ actorId, activityName }) {
  if (game.user.isGM) return;
  const actor = game.actors.get(actorId);
  if (!actor?.isOwner) return;
  rollExplorationCheck(actor, activityName);
}
 
function handleExplorationRequest({ actorId }) {
  const actor = game.actors.get(actorId);
  if (actor?.isOwner || (!game.user.isGM && !actor)) openExplorationChooser();
}

function handlePartyDataRequest({ requestId, userId }) {
  if (!game.user.isActiveGM) return;
  emitSocketMessage(
    { type: 'party-data-response', requestId, userId, party: getPublicPartyData() },
    { recipients: [userId] }
  );
}

function handlePartyDataResponse({ requestId, userId, party }) {
  if (userId !== game.user.id) return;
  pending.get(requestId)?.(party);
  pending.delete(requestId);
}