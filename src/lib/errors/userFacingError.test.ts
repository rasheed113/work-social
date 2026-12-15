import assert from 'node:assert/strict';
import { getUserFacingErrorMessage } from './userFacingError';

assert.equal(getUserFacingErrorMessage(new Error('HTTP 502 — sb-error-code EDGE_FUNCTION_ERROR — server GEMINI_HTTP_ERROR — This model is currently experiencing high demand.'), 'AI could not reply.'), 'The service is temporarily busy. Please try again in a moment.');
assert.equal(getUserFacingErrorMessage({ message: 'Failed to fetch' }), 'You appear to be offline. Check your internet connection and try again.');
assert.equal(getUserFacingErrorMessage({ status: 429, message: 'rate limit exceeded' }), 'Too many requests right now. Please wait a moment and try again.');
assert.equal(getUserFacingErrorMessage({ status: 403, message: 'permission denied' }), 'You do not have permission to complete this action.');
assert.equal(getUserFacingErrorMessage(new Error('HTTP 500 — SQLSTATE 23505'), 'Could not save your changes.'), 'The service is temporarily busy. Please try again in a moment.');
assert.equal(getUserFacingErrorMessage(new Error('Please enter a valid amount.')), 'Please enter a valid amount.');
assert.equal(getUserFacingErrorMessage(new Error('ReferenceError: token is undefined at app.ts:42'), 'Could not complete this action.'), 'Could not complete this action.');
console.log('User-facing error message contracts passed.');
