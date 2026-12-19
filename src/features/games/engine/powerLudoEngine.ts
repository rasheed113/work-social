export type LudoColor = 'green' | 'blue' | 'red' | 'yellow';
export type LudoTeam = 'A' | 'B';
export type PowerInventory = { doubleDice: number; bonusDice: number; shields: number };
export type TokenState = { id: number; progress: number; shieldedUntilTurn: number | null };
export type PlayerState = { id: string; color: LudoColor; team: LudoTeam; tokens: TokenState[]; powers: PowerInventory };
export type LudoMode = 'two-player' | 'four-player';
export type LudoMatchFormat = 'free-for-all' | 'team-2v2';

export const LUDO_BET_OPTIONS = [3_800, 50_000, 100_000, 200_000] as const;
export const DEFAULT_LUDO_BET = 50_000;
export const KILL_BONUS_COINS = 10_000;
export const SECOND_PLACE_REWARD = 50_000;
export const THIRD_PLACE_REWARD = 25_000;

export type LudoPayout = { playerId: string; place: 1 | 2 | 3; coins: number };

export function isValidLudoBet(amount: number): amount is (typeof LUDO_BET_OPTIONS)[number] {
  return LUDO_BET_OPTIONS.some(option => option === amount);
}

export function addKillBonusToPot(currentPot: number): number {
  if (!Number.isSafeInteger(currentPot) || currentPot < 0) throw new Error('Invalid Ludo prize pot.');
  return currentPot + KILL_BONUS_COINS;
}

export function calculateFreeForAllPayouts(finishOrder: string[], totalPot: number): LudoPayout[] {
  if (finishOrder.length < 2 || finishOrder.length > 4 || new Set(finishOrder).size !== finishOrder.length || finishOrder.some(id => !id.trim())) {
    throw new Error('Finish order must contain two to four unique players.');
  }
  if (!Number.isSafeInteger(totalPot) || totalPot < 0) throw new Error('Invalid Ludo prize pot.');
  return finishOrder.slice(0, 3).map((playerId, index) => ({
    playerId,
    place: (index + 1) as 1 | 2 | 3,
    coins: index === 0 ? totalPot : index === 1 ? SECOND_PLACE_REWARD : THIRD_PLACE_REWARD,
  }));
}
export type LudoState = {
  mode: LudoMode;
  matchFormat: LudoMatchFormat;
  players: PlayerState[];
  currentPlayer: number;
  turnNumber: number;
  dice: number | null;
  lastDice: number | null;
  phase: 'roll' | 'move' | 'finished';
  consecutiveSixes: number;
  winner: LudoTeam | LudoColor | null;
  lastAction: string;
};
export type MoveResult = { state: LudoState; legalTokenIds: number[]; extraTurn: boolean; captured: string[]; collected: keyof PowerInventory | 'plus' | null };

export const TRACK_LENGTH = 52;
export const HOME_LENGTH = 6;
export const FINISHED_PROGRESS = TRACK_LENGTH + HOME_LENGTH;
export const START_OFFSET: Record<LudoColor, number> = { green: 13, blue: 26, red: 39, yellow: 0 };
// Every color follows the same counter-clockwise track direction.
export const TRACK_DIRECTION: Record<LudoColor, 1 | -1> = { green: -1, blue: -1, red: -1, yellow: -1 };
export const SAFE_TRACK_CELLS = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

export function createLudoGame(mode: LudoMode, playerIds: string[], matchFormat: LudoMatchFormat = 'free-for-all'): LudoState {
  if (mode === 'two-player' && matchFormat !== 'free-for-all') throw new Error('Two-player games use Free-for-All rules.');
  const colors: LudoColor[] = mode === 'two-player' ? ['green', 'red'] : matchFormat === 'team-2v2' ? ['green', 'red', 'blue', 'yellow'] : ['green', 'blue', 'red', 'yellow'];
  if (playerIds.length !== colors.length || new Set(playerIds).size !== playerIds.length || playerIds.some(id => !id.trim())) {
    throw new Error('Player list does not match the selected Ludo mode.');
  }
  const players = colors.map((color, index): PlayerState => ({
    id: playerIds[index],
    color,
    team: color === 'green' || color === 'blue' ? 'A' : 'B',
    tokens: Array.from({ length: 4 }, (_, id) => ({ id, progress: -1, shieldedUntilTurn: null })),
    powers: { doubleDice: 0, bonusDice: 0, shields: 0 },
  }));
  return { mode, matchFormat, players, currentPlayer: 0, turnNumber: 1, dice: null, lastDice: null, phase: 'roll', consecutiveSixes: 0, winner: null, lastAction: 'Game created' };
}

export function absoluteTrackCell(color: LudoColor, progress: number): number | null {
  if (progress < 0 || progress >= TRACK_LENGTH) return null;
  return (START_OFFSET[color] + TRACK_DIRECTION[color] * progress + TRACK_LENGTH * 2) % TRACK_LENGTH;
}

export function legalTokenIds(state: LudoState, dice: number): number[] {
  if (!Number.isInteger(dice) || dice < 1 || dice > 6 || state.phase === 'finished') return [];
  const player = state.players[state.currentPlayer];
  return player.tokens.filter(token => {
    if (token.progress === FINISHED_PROGRESS) return false;
    if (token.progress === -1) return dice === 6;
    return token.progress + dice <= FINISHED_PROGRESS;
  }).map(token => token.id);
}

export function rollDice(state: LudoState, forcedValue?: number): LudoState {
  if (state.phase !== 'roll' || state.winner) throw new Error('It is not the dice-roll phase.');
  const value = forcedValue ?? (Math.floor(Math.random() * 6) + 1);
  if (!Number.isInteger(value) || value < 1 || value > 6) throw new Error('Dice value must be between 1 and 6.');
  const sixes = value === 6 ? state.consecutiveSixes + 1 : 0;
  if (sixes >= 3) return advanceTurn({ ...state, dice: null, lastDice: value, consecutiveSixes: 0, lastAction: 'Three consecutive sixes: turn forfeited' });
  const next = { ...state, dice: value, lastDice: value, phase: 'move' as const, consecutiveSixes: sixes, lastAction: 'Rolled ' + value };
  if (legalTokenIds(next, value).length === 0) {
    if (value === 6) return { ...next, phase: 'roll', dice: null, lastAction: 'No legal move; six grants another roll' };
    return advanceTurn({ ...next, dice: null, lastAction: 'No legal move; turn passed' });
  }
  return next;
}

function advanceTurn(state: LudoState): LudoState {
  const current = state.players[state.currentPlayer];
  let nextIndex = (state.currentPlayer + 1) % state.players.length;
  for (let offset = 0; offset < state.players.length; offset++) {
    const candidate = (state.currentPlayer + 1 + offset) % state.players.length;
    if (!state.players[candidate].tokens.every(token => token.progress === FINISHED_PROGRESS)) {
      nextIndex = candidate;
      break;
    }
  }
  const nextTurn = state.turnNumber + 1;
  const players = state.players.map(player => ({
    ...player,
    tokens: player.tokens.map(token => token.shieldedUntilTurn !== null && token.shieldedUntilTurn < nextTurn
      ? { ...token, shieldedUntilTurn: null } : token),
  }));
  return { ...state, players, currentPlayer: nextIndex, turnNumber: nextTurn, dice: null, phase: 'roll', consecutiveSixes: 0, lastAction: current.color + ' turn ended' };
}

export function moveToken(state: LudoState, tokenId: number): MoveResult {
  if (state.phase !== 'move' || state.dice === null) throw new Error('Roll the dice before moving.');
  const legal = legalTokenIds(state, state.dice);
  if (!legal.includes(tokenId)) throw new Error('That token cannot make this move.');
  const current = state.players[state.currentPlayer];
  const token = current.tokens.find(item => item.id === tokenId)!;
  const progress = token.progress === -1 ? 0 : token.progress + state.dice;
  const targetCell = absoluteTrackCell(current.color, progress);
  const captured: string[] = [];
  let blockedByShield = false;
  let players = state.players.map(player => ({ ...player, tokens: player.tokens.map(item => ({ ...item })) }));
  if (targetCell !== null && !SAFE_TRACK_CELLS.has(targetCell)) {
    for (let p = 0; p < players.length; p++) {
      if (state.matchFormat === 'team-2v2' && players[p].team === current.team) continue;
      players[p].tokens = players[p].tokens.map(other => {
        if (absoluteTrackCell(players[p].color, other.progress) !== targetCell || other.progress < 0 || other.progress >= TRACK_LENGTH) return other;
        if (other.shieldedUntilTurn !== null) {
          blockedByShield = true;
          return { ...other, shieldedUntilTurn: null };
        }
        captured.push(players[p].id + ':' + other.id);
        return { ...other, progress: -1, shieldedUntilTurn: null };
      });
    }
  }
  const actualProgress = blockedByShield ? token.progress : progress;
  players[state.currentPlayer].tokens = players[state.currentPlayer].tokens.map(item => item.id === tokenId
    ? { ...item, progress: actualProgress, shieldedUntilTurn: item.shieldedUntilTurn } : item);
  const playerFinished = players[state.currentPlayer].tokens.every(item => item.progress === FINISHED_PROGRESS);
  const teamFinished = state.matchFormat === 'team-2v2'
    && players.filter(player => player.team === current.team).every(player => player.tokens.every(item => item.progress === FINISHED_PROGRESS));
  const finished = state.matchFormat === 'team-2v2' ? teamFinished : playerFinished;
  const nextState: LudoState = {
    ...state, players, dice: null, phase: finished ? 'finished' : 'roll',
    winner: finished ? (state.mode === 'two-player' || state.matchFormat === 'free-for-all' ? current.color : current.team) : null,
    lastAction: blockedByShield ? current.color + ' attack blocked by shield' : current.color + ' token ' + tokenId + ' moved',
  };
  const extraTurn = !blockedByShield && !playerFinished && (state.dice === 6 || captured.length > 0 || progress === FINISHED_PROGRESS);
  const collected = null;
  if (nextState.phase !== 'finished' && extraTurn) {
    return { state: { ...nextState, phase: 'roll', lastAction: nextState.lastAction + ' · extra turn' }, legalTokenIds: [], extraTurn: true, captured, collected };
  }
  return { state: nextState.phase === 'finished' ? nextState : advanceTurn(nextState), legalTokenIds: [], extraTurn: false, captured, collected };
}

export function activatePower(state: LudoState, power: keyof PowerInventory, tokenId?: number): LudoState {
  if (state.phase !== 'roll') throw new Error('Powers can only be used before rolling.');
  const player = state.players[state.currentPlayer];
  if (player.powers[power] < 1) throw new Error('This power is not available.');
  if (power === 'shields') {
    if (tokenId === undefined) throw new Error('Choose a token to protect.');
    const token = player.tokens.find(item => item.id === tokenId);
    if (!token || token.progress < 0 || token.progress >= FINISHED_PROGRESS) throw new Error('Choose an active token.');
    return { ...state, players: state.players.map((item, index) => index === state.currentPlayer ? {
      ...item, powers: { ...item.powers, shields: item.powers.shields - 1 },
      tokens: item.tokens.map(piece => piece.id === tokenId ? { ...piece, shieldedUntilTurn: state.turnNumber + 1 } : piece),
    } : item), lastAction: 'Shield activated' };
  }
  if (power === 'doubleDice') return { ...state, players: state.players.map((item, index) => index === state.currentPlayer ? { ...item, powers: { ...item.powers, doubleDice: item.powers.doubleDice - 1 } } : item), lastAction: 'Double dice selected' };
  return { ...state, players: state.players.map((item, index) => index === state.currentPlayer ? { ...item, powers: { ...item.powers, bonusDice: item.powers.bonusDice - 1 } } : item), lastAction: 'Bonus dice selected' };
}

export const CLASSIC_2V2_PLAYER_FEE = 25_000;
export type TeamWalletDelta = { playerId: string; team: LudoTeam; deltaCoins: number };

export function canJoinClassic2v2PaidMatch(balance: number): boolean {
  return Number.isSafeInteger(balance) && balance >= CLASSIC_2V2_PLAYER_FEE;
}

/**
 * Pure settlement preview only. A trusted server transaction must independently
 * validate the match result and apply these deltas atomically to wallet rows.
 */
export function calculateClassic2v2Settlement(
  players: Array<{ playerId: string; team: LudoTeam }>,
  winningTeam: LudoTeam,
): TeamWalletDelta[] {
  if (players.length !== 4 || new Set(players.map(player => player.playerId)).size !== 4
    || players.some(player => !player.playerId.trim())
    || players.filter(player => player.team === 'A').length !== 2
    || players.filter(player => player.team === 'B').length !== 2) {
    throw new Error('Classic 2V2 settlement requires four unique players split into two teams.');
  }
  if (winningTeam !== 'A' && winningTeam !== 'B') throw new Error('Invalid winning team.');
  return players.map(player => ({
    playerId: player.playerId,
    team: player.team,
    deltaCoins: player.team === winningTeam ? CLASSIC_2V2_PLAYER_FEE : -CLASSIC_2V2_PLAYER_FEE,
  }));
}
