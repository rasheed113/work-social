import assert from 'node:assert/strict';
import { messages, translate } from './messages';
import { DEFAULT_LANGUAGE, getLocaleDefinition, normalizeLanguage, SUPPORTED_LANGUAGES } from './types';

assert.equal(DEFAULT_LANGUAGE, 'en');
assert.equal(normalizeLanguage('ur'), 'ur');
assert.equal(normalizeLanguage('en'), 'en');
assert.equal(normalizeLanguage(undefined), 'en');
assert.equal(normalizeLanguage('roman-ur'), 'en');
assert.deepEqual(SUPPORTED_LANGUAGES, ['en', 'ur']);
assert.equal(getLocaleDefinition('en').direction, 'ltr');
assert.equal(getLocaleDefinition('ur').direction, 'rtl');
assert.equal(getLocaleDefinition('ur').intlLocale, 'ur-PK');

const englishKeys = Object.keys(messages.en).sort();
const urduKeys = Object.keys(messages.ur).sort();
assert.deepEqual(urduKeys, englishKeys, 'Every English message must have an Urdu translation.');
assert.equal(translate('ur', 'profileSettings'), 'پروفائل کی ترتیبات');
assert.equal(translate('en', 'profileSettings'), 'Profile Settings');
assert.equal(translate('en', 'latestPosts'), 'Latest posts');
assert.equal(translate('ur', 'latestPosts'), 'تازہ پوسٹس');
assert.equal(translate('en', 'writeComment'), 'Write a comment...');
assert.equal(translate('ur', 'notifications'), 'نوٹیفکیشنز');
assert.equal(translate('ur', 'harassmentOrBullying'), 'ہراسانی یا تنگ کرنا');
assert.equal(translate('ur', 'profilePrivacySettings'), 'پروفائل اور پرائیویسی سیٹنگز');
assert.equal(translate('ur', 'friendRequests'), 'دوستی کی درخواستیں');
assert.equal(translate('ur', 'lastSeen'), 'آخری بار دیکھا');
assert.equal(translate('ur', 'updateProgressLabel', { current: 2, total: 5 }), 'اپ ڈیٹ 2 از 5');
assert.equal(translate('en', 'updateProgressLabel', { current: 2, total: 5 }), 'Update 2 of 5');

console.log('Language dictionary and locale contracts passed.');
