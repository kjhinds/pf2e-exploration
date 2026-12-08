import { MODULE_ID, MAX_ROLL_SUMMARY_ROWS } from './constants.js';
import { isTrackedActivity } from './checks.js';

export function getPartyExplorationData() {
  const actors = game.actors.party?.members ?? [];
  const partyMembers = [];

  for (const actor of actors) {

    if (actor.type != 'character') continue;

    const lastCheck = actor.flags[MODULE_ID]?.lastCheck;
    const activityIds = actor.system.exploration ?? [];
    let hasCheckActivity = false;

    for (const id of activityIds) {
      const item = actor.items.get(id);
      if (item && isTrackedActivity(item.name)) {
        hasCheckActivity = true;
        break;
      }
    }

    partyMembers.push({
      id: actor.id,
      name: actor.name,
      activity: lastCheck?.activityName || '',
      rollSummary: lastCheck?.summary.slice(0, MAX_ROLL_SUMMARY_ROWS) || '',
      hasCheckActivity,
    });
  }

  return partyMembers;
}

 export function getPublicPartyData() {
  return getPartyExplorationData().map(({ id, name, activity }) => ({ id, name, activity }));
}