import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const directory = read('./PagesModulePage.tsx');
const profile = read('./PageProfilePage.tsx');
const settings = read('./PageSettingsPage.tsx');
const social = read('./PagePostSocial.tsx');
const showcaseSocial = read('./PageShowcaseSocial.tsx');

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
assert.match(directory, /<dialog[\s\S]*className="ws-pages-create-dialog"/, 'Create New Page must use its own accessible modal dialog');
assert.match(directory, /showModal\(\)/, 'Create Page must open as a real modal, not an inline form');
assert.match(directory, /pageNameInputRef\.current\?\.focus\(\{ preventScroll: true \}\)/, 'Opening the modal must focus the first field without scrolling the dialog away from the visible viewport');
assert.match(directory, /\.ws-pages-create-dialog:not\(\[open\]\)\{display:none\}/, 'Create Page modal must remain hidden until opened');
assert.match(directory, /visualViewport/, 'Create Page modal must track Android keyboard viewport changes');
assert.match(directory, /--ws-pages-viewport-height/, 'Create Page modal height must follow the visible viewport');
assert.match(directory, /--ws-pages-viewport-top/, 'Create Page modal must follow visual viewport offset');
assert.match(directory, /height:min\(760px,calc\(var\(--ws-pages-viewport-height,100dvh\) - 16px\)\)/, 'Create Page dialog must have an explicit height based on the visible keyboard viewport');
assert.match(directory, /@media\(max-width:520px\)[\s\S]*?height:calc\(var\(--ws-pages-viewport-height,100dvh\) - 16px\)/, 'Mobile dialog height must continue following visualViewport instead of overriding it with 100dvh');
assert.match(directory, /@media\(max-height:560px\)[\s\S]*?height:calc\(var\(--ws-pages-viewport-height,100dvh\) - 10px\)/, 'Short viewport dialog height must continue following visualViewport');
assert.doesNotMatch(directory, /(?:max-)?height:calc\(100dvh/, 'Responsive rules must not override keyboard-aware modal sizing with raw 100dvh');
assert.match(directory, /flex:1 1 auto/, 'Create Page modal body must shrink and scroll when the keyboard opens');
assert.match(directory, /flex:0 0 auto/, 'Create Page action footer must remain visible above the keyboard');
assert.match(directory, /enterKeyHint="next"/, 'Text fields must guide mobile keyboard navigation');
assert.match(directory, /autoComplete="organization"/, 'Page name must use the organization keyboard autofill context');
assert.match(directory, /inputMode="tel"/, 'WhatsApp field must open a telephone keypad');
assert.match(directory, /ws-pages-modal-footer/, 'Modal actions must remain grouped in a mobile-safe footer');
assert.match(profile, /\.ws-profile-tabs/, 'Page profile tabs must receive the visual treatment');
assert.match(profile, /\.ws-followers-dialog/, 'Followers dialog must receive the visual treatment');
assert.match(profile, /\.ws-remove-dialog/, 'Destructive confirmation must retain its dedicated treatment');
assert.match(settings, /\.ws-light-select-menu/, 'Settings custom dropdown must remain a light custom menu');
assert.match(social, /ws-page-post-social/, 'Page post reaction and comment surface must receive the visual treatment');
assert.match(social, /useOverlayBack\(expanded/, 'Android Back must close the Page post comments panel before navigating away');
assert.match(showcaseSocial, /useOverlayBack\(expanded/, 'Android Back must close the Showcase comments panel before navigating away');
assert.match(profile, /ws-page-composer-dialog/, 'Page post and Showcase composers must use dedicated modal dialogs');
assert.match(profile, /postDialogRef/, 'Page post modal must have a managed dialog ref');
assert.match(profile, /showcaseDialogRef/, 'Showcase modal must have a managed dialog ref');
assert.match(profile, /visualViewport/, 'Page content dialogs must track Android keyboard viewport changes');
assert.match(profile, /--ws-page-dialog-viewport-height/, 'Page content dialogs must size to the visible viewport');
assert.match(profile, /ws-page-composer-body/, 'Page content dialog fields must scroll independently');
assert.match(profile, /ws-page-composer-footer/, 'Page content dialog actions must remain in a fixed footer');
assert.match(profile, /ws-page-composer-publish/, 'Page content publish actions must use the premium colorful button treatment');

// Guard existing real flows while keeping this a visual-only change.
assert.match(directory, /supabase\.from\('pages'\)\.insert/, 'Page creation must keep its real Supabase insert');
assert.match(profile, /uploadPageMedia/, 'Page media must keep its real storage upload path');
assert.match(profile, /supabase\.from\('page_followers'\)/, 'Follow and follower flows must remain connected');
assert.match(profile, /supabase\.from\('page_showcase'\)/, 'Showcase must keep its real database path');
assert.match(settings, /changeRole\(/, 'Page role management must remain connected');
assert.match(social, /supabase\.from\('page_post_reactions'\)/, 'Page post reactions must keep real persistence');
assert.match(social, /supabase\.from\('page_post_comments'\)/, 'Page comments and replies must keep real persistence');

console.log('Pages Soft Colorful Premium 2027 regression checks passed.');

// Account-language integration: Pages surfaces consume the shared preference provider.
for (const [name, source] of [['directory', directory], ['profile', profile], ['settings', settings], ['post editor', read('./PagePostEditorPage.tsx')], ['post social', social], ['showcase social', showcaseSocial]]) {
  assert.match(source, /useLanguage\(\)/, name + ' must use the account-wide language provider');
}

const pageMessages = read('../../i18n/messages.ts');
const pageDictionaryKeys = new Set([...pageMessages.matchAll(/^\s{4}([A-Za-z0-9_]+):/gm)].map(match => match[1]));
for (const [name, source] of [['directory', directory], ['profile', profile], ['settings', settings], ['post editor', read('./PagePostEditorPage.tsx')], ['post social', social], ['showcase social', showcaseSocial]]) {
  for (const match of source.matchAll(/\bt\('([^']+)'\)/g)) {
    assert.ok(pageDictionaryKeys.has(match[1]), name + ' references a missing translation key: ' + match[1]);
  }
}
