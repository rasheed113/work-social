import {
  absoluteTrackCell,
  FINISHED_PROGRESS,
  legalTokenIds,
  moveToken,
  SAFE_TRACK_CELLS,
  type LudoState,
} from './powerLudoEngine';

export type BotMoveChoice = {
  tokenId: number;
  score: number;
  reason: 'finish' | 'capture' | 'safe-cell' | 'advance' | 'open-token';
};

/**
 * Deterministic, rules-aware move selection.
 *
 * This is a pure strategy function intended to be called by the trusted game
 * authority (Edge Function / server), never as permission to accept a client
 * supplied bot move. The caller must persist the returned move only after
 * re-validating it against the authoritative match state.
 */
export function chooseBotMove(state: LudoState): BotMoveChoice | null {
  if (state.phase !== 'move' || state.dice === null || state.winner) return null;

  const player = state.players[state.currentPlayer];
  const candidates = legalTokenIds(state, state.dice);
  if (candidates.length === 0) return null;

  const ranked = candidates.map(tokenId => {
    const before = player.tokens.find(token => token.id === tokenId);
    if (!before) return null;

    const result = moveToken(state, tokenId);
    const after = result.state.players[state.currentPlayer].tokens.find(token => token.id === tokenId);
    if (!after) return null;

    const destination = absoluteTrackCell(player.color, after.progress);
    const isOpen = before.progress === -1;
    const isFinished = after.progress === FINISHED_PROGRESS;
    const isSafe = destination !== null && SAFE_TRACK_CELLS.has(destination);

    // Prefer winning/finishing, then captures, then safe positioning and progress.
    const score =
      (isFinished ? 10_000 : 0) +
      result.captured.length * 1_000 +
      (isSafe ? 150 : 0) +
      (isOpen ? 50 : 0) +
      Math.max(0, after.progress - Math.max(0, before.progress));

    const reason: BotMoveChoice['reason'] = isFinished
      ? 'finish'
      : result.captured.length > 0
        ? 'capture'
        : isSafe
          ? 'safe-cell'
          : isOpen
            ? 'open-token'
            : 'advance';

    return { tokenId, score, reason };
  }).filter((choice): choice is BotMoveChoice => choice !== null);

  // Stable tie-break makes the same authoritative state produce the same move.
  ranked.sort((a, b) => b.score - a.score || a.tokenId - b.tokenId);
  return ranked[0] ?? null;
}
