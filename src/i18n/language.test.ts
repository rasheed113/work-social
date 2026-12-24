import assert from 'node:assert/strict';
import { messages, translate } from './messages';
import { DEFAULT_LANGUAGE, normalizeLanguage } from './types';

assert.equal(DEFAULT_LANGUAGE, 'en');
assert.equal(normalizeLanguage('ur'), 'ur');
assert.equal(normalizeLanguage('en'), 'en');
assert.equal(normalizeLanguage(undefined), 'en');
assert.equal(normalizeLanguage('roman-ur'), 'en');

const englishKeys = Object.keys(messages.en).sort();
const urduKeys = Object.keys(messages.ur).sort();
assert.deepEqual(urduKeys, englishKeys, 'Every English message must have an Urdu translation.');
assert.equal(translate('ur', 'profileSettings'), 'پروفائل کی ترتیبات');
assert.equal(translate('en', 'profileSettings'), 'Profile Settings');

console.log('Language dictionary and locale contracts passed.');
