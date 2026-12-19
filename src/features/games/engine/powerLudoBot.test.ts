import assert from 'node:assert/strict';
import { createLudoGame, rollDice, moveToken } from './powerLudoEngine';
import { chooseBotMove } from './powerLudoBot';

const initial = createLudoGame('two-player', ['human', 'bot']);
assert.equal(chooseBotMove(initial), null, 'bot must not move outside the move phase');

const opening = rollDice(initial, 6);
const openingChoice = chooseBotMove(opening);
assert.deepEqual(openingChoice, { tokenId: 0, score: 50, reason: 'open-token' });

const afterOpen = moveToken(opening, openingChoice!.tokenId).state;
const botTurn = { ...afterOpen, players: afterOpen.players.map((player, index) => index === 1 ? { ...player, tokens: player.tokens.map((token, tokenIndex) => tokenIndex === 0 ? { ...token, progress: 10 } : token) } : player), currentPlayer: 1, turnNumber: 2, phase: 'move' as const, dice: 4 };
const moveChoice = chooseBotMove(botTurn);
assert.ok(moveChoice);
assert.equal(moveChoice?.tokenId, 0);
assert.equal(moveChoice?.reason, 'advance');

const noMoves = { ...initial, phase: 'move' as const, dice: 2 };
assert.equal(chooseBotMove(noMoves), null);

console.log('Power Ludo bot strategy tests passed');
