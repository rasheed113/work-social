import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL(path, import.meta.url), 'utf8');
const [inbox, chat, updates, calls, pkg] = await Promise.all([
  read('./InboxPage.tsx'),
  read('./ChatExperiencePage.tsx'),
  read('./WorkSocialUpdatesPage.tsx'),
  read('../components/StableInboxCallControls.tsx'),
  read('../../../package.json'),
]);

assert.match(inbox, /data-ws-chat-composer="true"/, 'Chat composer must remain mounted and addressable');
assert.match(inbox, /\.ws-chat-composer\{display:flex!important;visibility:visible!important/, 'Composer must be explicitly visible');
assert.match(inbox, /ws-chat-conversation-row/, 'Conversation rows need a dedicated non-clipping layout');
assert.match(inbox, /ws-chat-conversation-avatar/, 'Conversation avatar must not shrink');
assert.match(inbox, /message_hidden_for/,'Delete-for-me rows must be excluded from the current user inbox');
assert.match(inbox, /setReactions\(current=>\[/,'Reaction changes must update the UI optimistically');
assert.match(inbox, /ws-message-selection-guard/,'Message text selection must be disabled on long press surfaces');
assert.match(inbox, /maxHeight:'min\(70dvh,520px\)'/,'Message action popup must stay within the viewport');

assert.doesNotMatch(chat, /CallSpeakerEnhancer/,'The injected duplicate speaker control must not mount');
assert.match(chat, /body\.ws-call-fullscreen-active \.ws-chat-tabs/,'Bottom tabs must hide during calls');
assert.match(calls, /height:100dvh!important/,'Call stage and card must occupy the full screen');
assert.match(calls, /z-index:100000!important/,'Call overlay must sit above application navigation');

assert.match(updates, /new Date\(value\).*month: 'short', day: 'numeric'/,'Expiry label must show the expiry date as well as its clock time');
assert.match(updates, /xhr\.upload\.onprogress/,'Media upload progress must come from actual transferred bytes');
assert.match(updates, /capture="environment"/,'Photo/video action must prefer the device camera capture flow');
assert.match(updates, /height:100dvh/,'Status viewer must use the full screen');
assert.match(updates, /setDeleteConfirm\(active\)/,'Delete must ask for confirmation before removing a status');
assert.match(updates, /seenOpen && ownStatuses\.some/,'Orphaned Seen by panel must not render when no owned status exists');
assert.equal((updates.match(/＋ Photo \/ Video/g) ?? []).length, 1,'Updates page must render one media action');
assert.equal((updates.match(/Share update/g) ?? []).length, 1,'Updates page must render one publish action');
assert.equal((chat.match(/<WorkSocialUpdatesPage profileId=\{profileId\}\/>/g) ?? []).length, 1,'Chat experience must mount one Updates page');

assert.match(pkg, /chatExperienceRegression\.test\.mjs/,'Regression checks must run in npm test');
console.log('WhatsApp chat and Updates regression checks passed.');
