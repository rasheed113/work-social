import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('./FriendsPage.tsx', import.meta.url), 'utf8');

// Soft Colorful Premium 2027 visual contract.
assert.match(source, /#F8FAFC/, 'Friends page must retain the light cloud canvas');
assert.match(source, /#EDE9FE/, 'Friends page must use its lavender social identity');
assert.match(source, /ws-friends-eyebrow/, 'Friends hero must include its compact branded eyebrow');
assert.match(source, /ws-friends-search:focus-within/, 'Search must have a visible premium focus state');
assert.match(source, /ws-friends-search-heading/, 'Search people must have its own clear section label');
assert.match(source, /linear-gradient\(115deg,#FFFFFF 0%,#F7F4FF 54%,#EFF6FF 100%\)/, 'Search field must use the soft colorful premium surface');
assert.match(source, /type="search" inputMode="search" enterKeyHint="search"/, 'Search input must expose mobile search keyboard semantics');
assert.match(source, /ws-friends-people-count/, 'Search result count must use a distinct compact badge');
assert.match(source, /ws-friends-row/, 'People and request rows must use the coordinated visual treatment');
assert.match(source, /#F1EDFF/, 'People cards must use a soft tinted surface instead of plain white');
assert.match(source, /#8B5CF6/, 'Add friend must use the refreshed colorful gradient');
assert.match(source, /#C4B5FD/, 'Follow must use the refreshed lavender gradient');
assert.match(source, /grid-template-columns:minmax\(0,1fr\) auto!important/, 'Standard mobile cards must remain compact horizontal rows');
assert.match(source, /@media\(max-width:340px\)/, 'Only extra-narrow screens should stack card actions');
assert.match(source, /minHeight: 40/, 'Friend actions must retain compact, comfortable touch targets');
assert.match(source, /min-height:40px!important/, 'Mobile friend actions must remain comfortably tappable');
assert.match(source, /prefers-reduced-motion:reduce/, 'Motion must respect reduced-motion preferences');
assert.match(source, /@keyframes ws-friends-enter/, 'Rows must have a restrained entrance animation');

// Existing live behavior must remain connected; no mock/fake friend state.
assert.match(source, /supabase\.from\('profiles'\)/, 'People must continue loading from real profiles');
assert.match(source, /supabase\.from\('friend_requests'\)\.insert/, 'Add friend must keep its real request insert');
assert.match(source, /supabase\.from\('friend_requests'\)\.delete/, 'Cancel request must keep its real delete path');
assert.match(source, /respond\(request, 'accepted'\)/, 'Accept must retain its real request response path');
assert.match(source, /respond\(request, 'rejected'\)/, 'Reject must retain its real request response path');
assert.match(source, /supabase\.from\('friends'\)\.insert/, 'Accepted requests must keep the real friendship insert');
assert.match(source, /supabase\.from\('follows'\)/, 'Follow and unfollow must keep their real persistence path');
assert.match(source, /useOnlinePresence/, 'Online presence must remain live');
assert.match(source, /encodeURIComponent\(p\.id\)/, 'Profile navigation must remain connected');

console.log('Friends Soft Colorful Premium 2027 regression checks passed.');
