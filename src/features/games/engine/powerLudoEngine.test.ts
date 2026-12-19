import assert from 'node:assert/strict';
import { absoluteTrackCell, activatePower, addKillBonusToPot, calculateFreeForAllPayouts, createLudoGame, DEFAULT_LUDO_BET, FINISHED_PROGRESS, isValidLudoBet, legalTokenIds, LUDO_BET_OPTIONS, moveToken, rollDice, START_OFFSET, TRACK_DIRECTION } from './powerLudoEngine';

for (const color of ['green', 'blue', 'red', 'yellow'] as const) {
  assert.equal(TRACK_DIRECTION[color], -1, color + ' must move in the shared right-to-left track direction');
  assert.equal(absoluteTrackCell(color, 1), (START_OFFSET[color] + 51) % 52, color + ' next cell must follow the shared direction');
}

const two = createLudoGame('two-player', ['p1', 'p2']);
assert.equal(two.players.length, 2);
assert.equal(two.players[0].color, 'green');
assert.equal(two.players[1].color, 'red');
assert.deepEqual(legalTokenIds(two, 5), []);
assert.deepEqual(legalTokenIds(two, 6), [0, 1, 2, 3]);
const rolled = rollDice(two, 6);
assert.equal(rolled.phase, 'move');
const moved = moveToken(rolled, 0);
assert.equal(moved.state.players[0].tokens[0].progress, 0);
assert.equal(moved.extraTurn, true);
const shieldGame = { ...two, players: two.players.map((p, i) => i === 0 ? { ...p, powers: { ...p.powers, shields: 1 }, tokens: p.tokens.map((t, j) => j === 0 ? { ...t, progress: 2 } : t) } : p) };
const shielded = activatePower(shieldGame, 'shields', 0);
assert.equal(shielded.players[0].tokens[0].shieldedUntilTurn, 2);
assert.equal(shielded.players[0].powers.shields, 0);

const shieldTargetCell = absoluteTrackCell('green', 3)!;
const redShieldProgress = (START_OFFSET.red - shieldTargetCell + 52) % 52;
const shieldCollision: typeof two = {
  ...two,
  phase: 'move',
  dice: 1,
  players: two.players.map((p, i) => i === 0
    ? { ...p, tokens: p.tokens.map((t, j) => j === 0 ? { ...t, progress: 2 } : t) }
    : { ...p, tokens: p.tokens.map((t, j) => j === 0 ? { ...t, progress: redShieldProgress, shieldedUntilTurn: 2 } : t) }),
};
const blockedAttack = moveToken(shieldCollision, 0);
assert.equal(blockedAttack.state.players[0].tokens[0].progress, 2, 'attacker must stop before shielded cell');
assert.equal(blockedAttack.state.players[1].tokens[0].progress, redShieldProgress, 'shielded token must not be captured');
assert.equal(blockedAttack.state.players[1].tokens[0].shieldedUntilTurn, null, 'shield must break on collision');
assert.equal(blockedAttack.extraTurn, false, 'shield collision does not grant an extra turn');
console.log('Power Ludo shield collision tests passed');

const teamWinBase = createLudoGame('four-player', ['green-human','red-bot','blue-bot','yellow-bot'], 'team-2v2');
const teamWinState = {
  ...teamWinBase,
  phase: 'move' as const,
  dice: 1,
  players: teamWinBase.players.map((player, index) => ({
    ...player,
    tokens: player.tokens.map((token, tokenIndex) => ({
      ...token,
      progress: index === 0 && tokenIndex === 0 ? 57 : index === 0 || index === 2 ? FINISHED_PROGRESS : -1,
    })),
  })),
};
const teamWon = moveToken(teamWinState, 0).state;
assert.equal(teamWon.phase, 'finished', '2V2 ends only when both teammates finish all four tokens');
assert.equal(teamWon.winner, 'A');

const skipFinishedBase = createLudoGame('four-player', ['green-human','red-bot','blue-bot','yellow-bot'], 'team-2v2');
const skipFinishedState = {
  ...skipFinishedBase,
  phase: 'move' as const,
  dice: 1,
  players: skipFinishedBase.players.map((player, index) => ({
    ...player,
    tokens: player.tokens.map((token, tokenIndex) => ({
      ...token,
      progress: index === 0 && tokenIndex === 0 ? 2 : index === 1 ? FINISHED_PROGRESS : -1,
    })),
  })),
};
const afterFinishedSeat = moveToken(skipFinishedState, 0).state;
assert.equal(afterFinishedSeat.currentPlayer, 2, 'finished teammate seat is skipped');


const four = createLudoGame('four-player', ['g', 'b', 'r', 'y']);
assert.deepEqual(four.players.map(p => p.team), ['A', 'A', 'B', 'B']);
assert.throws(() => createLudoGame('four-player', ['one', 'two']), /does not match/);
const firstSix = moveToken(rollDice(two, 6), 0).state;
const secondSix = moveToken(rollDice(firstSix, 6), 0).state;
const tripleSix = rollDice(secondSix, 6);
assert.equal(tripleSix.currentPlayer, 1);
assert.equal(tripleSix.phase, 'roll');
console.log('Power Ludo engine tests passed');

assert.deepEqual(LUDO_BET_OPTIONS, [3_800, 50_000, 100_000, 200_000]);
assert.equal(DEFAULT_LUDO_BET, 50_000);
assert.equal(isValidLudoBet(50_000), true);
assert.equal(isValidLudoBet(38_000), false);
assert.equal(addKillBonusToPot(100_000), 110_000);
assert.deepEqual(calculateFreeForAllPayouts(['winner', 'second'], 210_000), [
  { playerId: 'winner', place: 1, coins: 210_000 },
  { playerId: 'second', place: 2, coins: 50_000 },
]);
assert.deepEqual(calculateFreeForAllPayouts(['first', 'second', 'third', 'fourth'], 240_000), [
  { playerId: 'first', place: 1, coins: 240_000 },
  { playerId: 'second', place: 2, coins: 50_000 },
  { playerId: 'third', place: 3, coins: 25_000 },
]);
assert.throws(() => calculateFreeForAllPayouts(['same', 'same'], 100_000), /unique players/);
assert.throws(() => calculateFreeForAllPayouts(['a', 'b'], -1), /Invalid Ludo prize pot/);
console.log('Power Ludo bet and payout tests passed');

const teamGame = createLudoGame('four-player', ['g', 'r', 'b', 'y'], 'team-2v2');
assert.equal(teamGame.matchFormat, 'team-2v2');
assert.equal(four.matchFormat, 'free-for-all');
assert.throws(() => createLudoGame('two-player', ['p1', 'p2'], 'team-2v2'), /Two-player games use Free-for-All/);
console.log('Power Ludo match format tests passed');

import { canJoinClassic2v2PaidMatch, calculateClassic2v2Settlement, CLASSIC_2V2_PLAYER_FEE } from './powerLudoEngine';

assert.equal(CLASSIC_2V2_PLAYER_FEE, 25_000);
assert.equal(canJoinClassic2v2PaidMatch(25_000), true);
assert.equal(canJoinClassic2v2PaidMatch(24_999), false);
assert.equal(canJoinClassic2v2PaidMatch(-1), false);
assert.equal(canJoinClassic2v2PaidMatch(25_000.5), false);
assert.deepEqual(calculateClassic2v2Settlement([
  { playerId: 'green', team: 'A' },
  { playerId: 'blue', team: 'A' },
  { playerId: 'red', team: 'B' },
  { playerId: 'yellow', team: 'B' },
], 'A'), [
  { playerId: 'green', team: 'A', deltaCoins: 25_000 },
  { playerId: 'blue', team: 'A', deltaCoins: 25_000 },
  { playerId: 'red', team: 'B', deltaCoins: -25_000 },
  { playerId: 'yellow', team: 'B', deltaCoins: -25_000 },
]);
assert.throws(() => calculateClassic2v2Settlement([
  { playerId: 'same', team: 'A' }, { playerId: 'same', team: 'A' },
  { playerId: 'red', team: 'B' }, { playerId: 'yellow', team: 'B' },
], 'A'), /four unique players/);
console.log('Classic 2V2 wallet rule tests passed');
