import type {
  MultiplayerSessionModel,
  SessionAction,
} from "./session-model.js";

export interface SessionInvariantViolation {
  invariantId: string;
  message: string;
  playerId?: string;
  arenaId?: string;
}

export function checkSessionInvariants(
  model: MultiplayerSessionModel,
): SessionInvariantViolation[] {
  const violations: SessionInvariantViolation[] = [];

  const arenaMembership = new Map<string, string[]>();
  for (const arena of Object.values(model.arenas)) {
    for (const playerId of arena.activePlayerIds) {
      const memberships = arenaMembership.get(playerId) ?? [];
      memberships.push(arena.arenaId);
      arenaMembership.set(playerId, memberships);
    }
  }

  for (const [playerId, memberships] of arenaMembership) {
    if (memberships.length > 1) {
      violations.push({
        invariantId: "multiplayer.state-isolation",
        message: `Player ${playerId} belongs to multiple arenas: ${memberships.join(", ")}`,
        playerId,
      });
    }
  }

  for (const player of Object.values(model.players)) {
    if (player.arenaId) {
      const arena = model.arenas[player.arenaId];
      if (!arena || !arena.activePlayerIds.includes(player.playerId)) {
        violations.push({
          invariantId: "multiplayer.assignment-consistency",
          message: `Player ${player.playerId} references arena ${player.arenaId} without matching arena membership.`,
          playerId: player.playerId,
          arenaId: player.arenaId,
        });
      }
    }

    if (!player.connected && player.progress !== 0) {
      violations.push({
        invariantId: "multiplayer.disconnect-resets-progress",
        message: `Disconnected player ${player.playerId} retained progress ${player.progress}.`,
        playerId: player.playerId,
      });
    }

    if (
      player.phase === "playing" &&
      (!player.connected || !player.arenaId)
    ) {
      violations.push({
        invariantId: "multiplayer.playing-requires-active-session",
        message: `Player ${player.playerId} is playing without a connected assigned session.`,
        playerId: player.playerId,
      });
    }
  }

  for (const arena of Object.values(model.arenas)) {
    const hasStartingPlayer = arena.activePlayerIds.some((id) =>
      model.players[id]?.phase === "starting");

    if (arena.cutsceneActive && !hasStartingPlayer) {
      violations.push({
        invariantId: "multiplayer.cutscene-owned-by-arena-session",
        message: `Arena ${arena.arenaId} has an active cutscene without a starting player.`,
        arenaId: arena.arenaId,
      });
    } else if (!arena.cutsceneActive && hasStartingPlayer) {
      violations.push({
        invariantId: "multiplayer.starting-requires-cutscene",
        message: `Arena ${arena.arenaId} has a starting player but its cutscene is inactive.`,
        arenaId: arena.arenaId,
      });
    }
  }

  return violations;
}

/** Action-specific contracts of the synthetic session model only.
 * Separate from state checks so state-space search can check every edge
 * without rescanning the same state for every incoming transition.
 */
export function checkSessionActionInvariants(
  before: MultiplayerSessionModel,
  action: SessionAction,
  after: MultiplayerSessionModel,
): SessionInvariantViolation[] {
  const violations: SessionInvariantViolation[] = [];

  if (action.kind === "start") {
    const previous = before.players[action.playerId];
    const next = after.players[action.playerId];
    const eligible = previous?.connected === true &&
      Boolean(previous.arenaId && before.arenas[previous.arenaId]) &&
      previous.phase === "assigned";
    if (eligible && next?.phase !== "starting") {
      violations.push({
        invariantId: "multiplayer.start-enters-starting",
        message: `Eligible start for ${action.playerId} did not enter starting.`,
        playerId: action.playerId,
      });
    } else if (!eligible && next?.phase !== previous?.phase) {
      violations.push({
        invariantId: "multiplayer.start-respects-admission",
        message: `Ineligible start changed the phase of ${action.playerId}.`,
        playerId: action.playerId,
      });
    }
  } else if (action.kind === "reset-arena") {
    for (const playerId of before.arenas[action.arenaId]?.activePlayerIds ?? []) {
      const next = after.players[playerId];
      if (next?.phase !== "assigned" || next.progress !== 0) {
        violations.push({
          invariantId: "multiplayer.arena-reset-clears-progress",
          message: `Reset of arena ${action.arenaId} did not restore assigned phase and zero progress for ${playerId}.`,
          playerId,
          arenaId: action.arenaId,
        });
      }
    }
  }

  return violations;
}

/** Completed transition oracle for sequence and mutation runners.
 * Synthetic-model contracts are not universal selected-map gameplay rules.
 */
export function checkSessionTransitionInvariants(
  before: MultiplayerSessionModel,
  action: SessionAction,
  after: MultiplayerSessionModel,
): SessionInvariantViolation[] {
  return [
    ...checkSessionInvariants(after),
    ...checkSessionActionInvariants(before, action, after),
  ];
}
