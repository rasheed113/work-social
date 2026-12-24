import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const provider = read('./LanguageProvider.tsx');
const app = read('../app/App.tsx');
const settings = read('../app/pages/SettingsPage.tsx');
const guide = read('../app/components/user-guide/WorkSocialUserGuide.tsx');
const rtl = read('./language.css');

assert.match(provider, /\.from\('user_settings'\)[\s\S]*?\.select\('preferred_language'\)/);
assert.match(provider, /\.eq\('profile_id', userId\)/);
assert.match(provider, /preferred_language: nextLanguage/);
assert.match(provider, /root\.lang = language/);
assert.match(provider, /root\.dir = language === 'ur' \? 'rtl' : 'ltr'/);
assert.match(app, /<LanguageProvider[^>]*userId=\{session\.user\.id\}>[\s\S]*?<Router profileId=\{session\.user\.id\}/);
assert.match(app, /<WorkSocialUserGuide userId=\{session\.user\.id\}/);
assert.match(settings, /setLanguage\('ur'\)/);
assert.match(settings, /setLanguage\('en'\)/);
assert.match(guide, /useLanguage\(\)/);
assert.doesNotMatch(guide, /useState<.*GuideLanguage/);
assert.match(rtl, /html\[dir='rtl'\]/);
assert.match(rtl, /Noto Naskh Arabic/);

console.log('Language provider integration contracts passed.');
