import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const directory = read('./PagesModulePage.tsx');
const profile = read('./PageProfilePage.tsx');
const settings = read('./PageSettingsPage.tsx');
const social = read('./PagePostSocial.tsx');

// Design guardrails for the Pages 2027 visual pass.
for (const [name, source] of [['directory', directory], ['profile', profile], ['settings', settings]]) {
  assert.match(source, /Soft Colorful Premium 2027/, name + ' must declare the approved Pages design direction');
  assert.match(source, /#F8FAFC/, name + ' must retain the light cloud canvas');
  assert.match(source, /prefers-reduced-motion:reduce/, name + ' must respect reduced motion');
}
assert.match(directory, /\.ws-pages-card/, 'Pages directory cards must receive the visual treatment');
assert.match(directory, /ws-pages-eyebrow/, 'Pages directory hero must have its community eyebrow');
assert.match(directory, /\.ws-pages-search-wrap/, 'Pages directory search must have its premium search surface');
assert.match(directory, /ws-pages-category-pill/, 'Page rows must distinguish category metadata');
assert.match(directory, /ws-pages-retry/, 'Retry action must use the coordinated soft-color button style');
assert.match(directory, /\.ws-pages-head:after/, 'Pages directory hero must retain its soft decorative gradient accent');
assert.match(directory, /\.ws-pages-category-menu/, 'Create Page category dropdown must be styled');
assert.match(profile, /\.ws-profile-tabs/, 'Page profile tabs must receive the visual treatment');
assert.match(profile, /\.ws-followers-dialog/, 'Followers dialog must receive the visual treatment');
assert.match(profile, /\.ws-remove-dialog/, 'Destructive confirmation must retain its dedicated treatment');
assert.match(settings, /\.ws-light-select-menu/, 'Settings custom dropdown must remain a light custom menu');
assert.match(social, /ws-page-post-social/, 'Page post reaction and comment surface must receive the visual treatment');

// Guard existing real flows while keeping this a visual-only change.
assert.match(directory, /supabase\.from\('pages'\)\.insert/, 'Page creation must keep its real Supabase insert');
assert.match(profile, /uploadPageMedia/, 'Page media must keep its real storage upload path');
assert.match(profile, /supabase\.from\('page_followers'\)/, 'Follow and follower flows must remain connected');
assert.match(profile, /supabase\.from\('page_showcase'\)/, 'Showcase must keep its real database path');
assert.match(settings, /changeRole\(/, 'Page role management must remain connected');
assert.match(social, /supabase\.from\('page_post_reactions'\)/, 'Page post reactions must keep real persistence');
assert.match(social, /supabase\.from\('page_post_comments'\)/, 'Page comments and replies must keep real persistence');

console.log('Pages Soft Colorful Premium 2027 regression checks passed.');
