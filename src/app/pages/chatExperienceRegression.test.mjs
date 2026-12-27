import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL(path, import.meta.url), 'utf8');
const [inbox, chat, updates, calls, pkg, reactionMigration, router, homeContacts, statusInteractionMigration, statusInteractionTest] = await Promise.all([
  read('./InboxPage.tsx'),
  read('./ChatExperiencePage.tsx'),
  read('./WorkSocialUpdatesPage.tsx'),
  read('../components/StableInboxCallControls.tsx'),
  read('../../../package.json'),
  read('../../../supabase/migrations/20261215124000_allow_full_emoji_message_reactions.sql'),
  read('../Router.tsx'),
  read('../components/HomeContactsStrip.tsx'),
  read('../../../supabase/migrations/20261222090000_work_social_status_reactions_and_inbox_replies.sql'),
  read('../../../supabase/tests/work_social_status_interactions.test.sql'),
]);
const homeCss = await read('./home-premium-2027.css');
const aiAssistant = await read('../../features/ai/components/WorkSocialAiAssistant.tsx');
const callsPage = await read('./WorkSocialCallsPage.tsx');

assert.match(aiAssistant, /useLanguage\(\)/, 'AI assistant must consume the account-wide language provider');
assert.match(aiAssistant, /t\('aiWelcomeDescription'\)/, 'AI welcome guidance must be localized');
assert.match(aiAssistant, /t\('aiConfirmationRequired'\)/, 'AI pending-action confirmation label must be localized');
assert.match(aiAssistant, /confirmAiAction\(action\.id, accountMode\)/, 'AI action confirmation must retain the existing confirmation API');
assert.match(aiAssistant, /sendAiMessage\(trimmed, conversationIdRef\.current, mode/, 'AI message submission must retain the existing send flow');
assert.match(aiAssistant, /t\('aiPromptPlaceholder'\)/, 'AI composer placeholder must be localized');
assert.match(aiAssistant, /dir="auto"/, 'AI user and assistant message text must retain natural text direction in RTL');
assert.match(chat, /aria-label=\{t\('chatNavigation'\)\}/, 'Chat tab navigation accessible name must be localized');
assert.match(inbox, /t\('onlyImageVideo'\)/, 'Inbox media validation must use localized copy');
assert.match(inbox, /t\('deleteMessageForMeFailed'\)/, 'Delete-for-me fallback must be localized');
assert.match(inbox, /t\('deleteMessageForEveryoneFailed'\)/, 'Delete-for-everyone fallback must be localized');
assert.match(updates, /t\('openSharedPage'\)/, 'Shared Page link label must be localized');
assert.match(updates, /t\('updateProgressLabel'\)/, 'Update viewer progress accessibility label must be localized');
assert.match(updates, /t\('updateUploadPathFailed'\)/, 'Update upload-path fallback must be localized');
assert.match(callsPage, /language==='ur'\?'ur-PK':'en-PK'/, 'Call timestamps must follow the selected language locale');
assert.match(inbox, /data-ws-chat-composer="true"/, 'Chat composer must remain mounted and addressable');
assert.match(inbox, /gridTemplateRows:replyId\?'auto minmax\(0,1fr\) auto auto':'auto minmax\(0,1fr\) auto'/, 'Composer grid must reserve a row for Reply only when it is visible');
assert.match(inbox, /onTouchMove=\{endPress\} onTouchEnd=\{endPress\} onTouchCancel=\{endPress\}/, 'Scrolling or cancelling a touch must cancel the long-press menu');
assert.match(inbox, /\.ws-message-selection-guard,\.ws-message-selection-guard \*\{[^}]*user-select:none!important/s, 'Native text selection must be blocked on message long-press surfaces');
assert.match(inbox, /deleteId&&createPortal\(/, 'Message delete confirmation must render in a body-level portal above chat navigation');
assert.match(inbox, /zIndex:2147483600/, 'Message delete confirmation overlay must stack above all application navigation');
assert.match(inbox, /\.ws-chat-composer\{display:flex!important;visibility:visible!important/, 'Composer must be explicitly visible');
assert.match(inbox, /ws-chat-conversation-row/, 'Conversation rows need a dedicated non-clipping layout');
assert.match(inbox, /ws-chat-conversation-avatar/, 'Conversation avatar must not shrink');
assert.match(inbox, /ws-chat-conversation-avatar-slot/, 'Avatar and fallback must occupy the same fixed-width slot');
assert.match(inbox, /ws-chat-conversation-name/, 'Inbox names must use a dedicated single-line ellipsis element');
assert.match(inbox, /\.ws-chat-conversation-copy\{[^}]*width:100%!important/s, 'Inbox name column must use the full grid column width');
assert.match(inbox, /flex:0 0 40px!important;width:40px!important;min-width:40px!important/, 'Inbox avatar width must stay fixed at 40px');
assert.match(inbox, /text-overflow:ellipsis!important;white-space:nowrap!important/, 'Inbox names must truncate only at the right edge');
assert.match(inbox, /message_hidden_for/,'Delete-for-me rows must be excluded from the current user inbox');
assert.match(inbox, /setReactions\(current=>\[/,'Reaction changes must update the UI optimistically');
assert.match(inbox, /rpc\('set_message_reaction',\{p_message_id:id,p_reaction:emoji\}\)/, 'Reaction must call the database RPC with the selected emoji');
assert.match(inbox, /event\.preventDefault\(\);event\.stopPropagation\(\);void toggleReaction/, 'Reaction tap must not bubble into the composer or other message actions');
assert.match(inbox, /rpc\('edit_message',\{p_message_id:targetId,p_content:text\}\)/, 'Edit must persist through the edit_message RPC');
assert.match(inbox, /setMessages\(current=>current\.map\(message=>message\.id===targetId\?\{\.\.\.message,\.\.\.updated\}:message\)\)/, 'Edited message must update from the RPC result immediately');
assert.match(inbox, /rpc\('delete_message_for_me',\{p_message_id:id\}\)/, 'Delete for me must call its database RPC');
assert.match(inbox, /rpc\('delete_message_for_everyone',\{p_message_id:id\}\)/, 'Delete for everyone must call its database RPC');
assert.match(inbox, /<h2 id="delete-message-title"[^>]*>\{t\('deleteMessageQuestion'\)\}<\/h2>/, 'Message deletion must show a clearly titled localized confirmation dialog');
assert.match(inbox, /t\('deleteMessageChoice'\)/, 'Message deletion dialog must explain the choice before destructive actions');
assert.match(inbox, /t\('edited'\)/, 'Edited messages must display a localized Edited label');
assert.match(inbox, /ws-message-selection-guard/,'Message text selection must be disabled on long press surfaces');
assert.match(inbox, /maxHeight:'min\(70dvh,520px\)'/,'Message action popup must stay within the viewport');

assert.doesNotMatch(chat, /CallSpeakerEnhancer/,'The injected duplicate speaker control must not mount');
assert.match(chat, /body\.ws-call-fullscreen-active \.ws-chat-tabs/,'Bottom tabs must hide during calls');
assert.match(calls, /height:100dvh!important/,'Call stage and card must occupy the full screen');
assert.match(calls, /z-index:100000!important/,'Call overlay must sit above application navigation');
assert.match(calls, /previousTracks\.forEach\(track => \{\s*track\.stop\(\);[\s\S]*?getUserMedia\(\{\s*audio: false,\s*video: \{ facingMode: \{ exact: nextFacing \} \}/, 'Camera switch must stop the old camera before requesting the opposite facing mode');
assert.match(calls, /await sender\.replaceTrack\(replacement\)/, 'Camera switch must replace the sender track after acquiring the new camera');
assert.match(calls, /sender\.replaceTrack\(replacement\)/, 'Camera switch must replace the active WebRTC video sender track');
assert.match(calls, /aria-label="Switch camera"/, 'Video call controls must expose an accessible camera switch button');
assert.match(calls, /cameraFacing === 'user' \? 'environment' : 'user'/, 'Camera switch must toggle between front and rear cameras');

assert.match(updates, /month: 'short', day: 'numeric'.*new Date\(value\)/,'Expiry label must show the expiry date as well as its clock time');
assert.match(updates, /xhr\.upload\.onprogress/,'Media upload progress must come from actual transferred bytes');
assert.doesNotMatch(updates, /capture="environment"/,'Photo/video action must use the system media picker instead of forcing camera capture');
assert.match(updates, /setSaving\(false\);\s*void load\(\);/,'Publishing must finish after the database insert without waiting for feed hydration');
assert.match(updates, /object-fit:contain/,'Status media must fit the fullscreen viewer without cropping');
assert.match(updates, /height:100dvh/,'Status viewer must use the full screen');
assert.match(updates, /const statusGroups = useMemo/, 'Updates list must group all statuses into one row per user');
assert.match(updates, /statusGroups\.map\(group => <button/, 'Each user must have one WhatsApp-style status circle');
assert.match(updates, /const statusSequence = useMemo\(\(\) => statusGroups\.flatMap/, 'Viewer navigation must keep each user\'s updates together');
assert.match(updates, /onTouchStart=\{event=>\{swipeStartX\.current/, 'Status viewer must capture swipe start position');
assert.match(updates, /Math\.abs\(delta\)>55\)void navigateStatus/, 'Left/right swipe must navigate between updates without closing viewer');
assert.match(updates, /t\('seenList'\)/, 'Seen list must appear inside the individual status viewer with localized label');
assert.match(updates, /seenBy\(active\.id\)/, 'Viewer must show only the active update\'s viewers');
assert.doesNotMatch(updates, /seenOpen && ownStatuses/, 'Global combined Seen List panel must not render');
assert.match(updates, /setDeleteConfirm\(active\)/,'Delete must ask for confirmation before removing a status');
assert.equal((updates.match(/className="ws-update-media-picker"/g) ?? []).length, 1,'Updates page must render one media picker action');
assert.match(updates, /className="ws-update-media-icon">＋[\s\S]*?<strong>\{t\('photoVideo'\)\}<\/strong>/, 'Media picker must retain its premium plus icon and localized Photo / Video label');
assert.match(updates, /ws-updates-share-trigger/, 'Updates page must expose one premium Share update entry point');
assert.match(updates, /role="dialog" aria-modal="true" aria-labelledby="ws-update-composer-title"/, 'Share update must open a dedicated accessible composer window');
assert.match(updates, /ws-update-publish/, 'Dedicated composer must provide a premium Publish action');
assert.match(updates, /ws-update-cancel/, 'Dedicated composer must provide a Cancel action');
assert.match(updates, /setComposerOpen\(false\)/, 'Composer must support closing without publishing');
assert.match(updates, /ws-update-upload-track/, 'Composer upload progress must remain visible in the dedicated window');
assert.match(updates, /ws-updates-recent/, 'Recent updates must use the redesigned section hierarchy');
assert.match(updates, /ws-status-row-meta/, 'Recent update cards must show compact media and timestamp metadata');
assert.match(updates, /group\.latest\.media_type==='video'/, 'Recent update card media type must come from the actual latest status');
assert.match(updates, /ws-status-count/, 'Recent update cards must expose the real per-person update count');
assert.match(updates, /Soft Colorful Premium 2027 — Updates page and Recent updates cards/, 'Updates page must follow the documented Soft Colorful Premium direction');

assert.match(updates, /ws-updates-page \.ws-updates-hero/, 'Updates hero must use the scoped premium pastel surface');
assert.match(updates, /#F0F6FF 0%,#F5F2FF 58%,#FBF7FF 100%/, 'Updates hero must use the soft blue-lavender gradient');
assert.match(updates, /\.ws-updates-page \.ws-updates-title\{color:#28365D/, 'Updates heading must use the refined soft-ink text color');
assert.match(updates, /\.ws-updates-page \.ws-updates-sub\{max-width:270px;color:#7180A0/, 'Updates supporting copy must use readable muted blue text');
assert.match(updates, /@media\(max-width:360px\)/, 'Updates cards must have a narrow 360px responsive layout');

assert.equal((updates.match(/className="ws-updates-share-trigger"/g) ?? []).length, 1,'Updates page must render one Share update entry point');
assert.equal((updates.match(/className="ws-update-publish"/g) ?? []).length, 1,'Updates composer must render one Publish action');
assert.equal((chat.match(/<WorkSocialUpdatesPage profileId=\{profileId\}\/>/g) ?? []).length, 1,'Chat experience must mount one Updates page');

assert.match(pkg, /chatExperienceRegression\.test\.mjs/,'Regression checks must run in npm test');
console.log('WhatsApp chat and Updates regression checks passed, including outside-click regression coverage.');

assert.match(inbox, /import EmojiPicker from 'emoji-picker-react'/, 'Chat reactions must use the complete Unicode emoji picker');
assert.match(inbox, /reactionsDefaultOpen/, 'Reaction picker must start with quick reactions');
assert.match(inbox, /allowExpandReactions/, 'Quick reactions must expose the plus button to expand all emojis');
assert.match(inbox, /onEmojiClick=\{\(emojiData,event\)=>\{event\.stopPropagation\(\);void toggleReaction\(m\.id,emojiData\.emoji\)\}\}/, 'Every selected emoji must persist through the reaction RPC without triggering outside-click dismissal');
assert.match(pkg, /"emoji-picker-react": "5\.1\.5"/, 'Full emoji picker dependency must be pinned');

assert.match(reactionMigration, /drop constraint if exists message_reactions_reaction_check/i, 'Migration must widen the reaction constraint for Unicode emoji');
assert.match(reactionMigration, /create or replace function public\.set_message_reaction/i, 'Migration must update the real reaction RPC');
assert.match(reactionMigration, /auth\.uid\(\) is null/i, 'Reaction RPC must preserve authenticated-user enforcement');
assert.match(reactionMigration, /public\.is_conversation_member\(m\.conversation_id\)/, 'Reaction RPC must preserve conversation membership authorization');
assert.match(reactionMigration, /security definer/i, 'Reaction RPC must preserve its existing execution security mode');

assert.match(inbox, /actionId===m\.id&&createPortal\(/, 'Message action popup must render in a body-level portal, outside chat message touch handlers');
assert.match(inbox, /\.premium-message-actions\{z-index:2147483001!important;/, 'Action popup must stack above its full-screen backdrop so taps hit the intended emoji and action controls');
assert.match(inbox, /className="premium-message-actions-backdrop" onPointerDown=\{e=>\{e\.stopPropagation\(\);if\(e\.target===e\.currentTarget\)\{setActionId\(null\);setActionPosition\(null\)\}\}\} onTouchStart=\{e=>e\.stopPropagation\(\)\} onTouchEnd=\{e=>e\.stopPropagation\(\)\} style=\{\{position:'fixed'.*pointerEvents:actionPosition\?'auto':'none'/, 'Backdrop must stay non-interactive until the popup is positioned and must isolate touch/pointer events');
assert.match(inbox, /ref=\{actionMenuRef\} className="premium-message-actions"[^>]*onPointerDown=\{e=>e\.stopPropagation\(\)\}[^>]*onMouseDown=\{e=>e\.stopPropagation\(\)\}[^>]*onClick=\{e=>e\.stopPropagation\(\)\}[^>]*onTouchStart=\{e=>e\.stopPropagation\(\)\}[^>]*onTouchEnd=\{e=>e\.stopPropagation\(\)\}/, 'Portal popup must isolate pointer, mouse, click and touch events from message-row dismissal handlers');
assert.doesNotMatch(inbox, /document\.addEventListener\('pointerdown',onPointerDown\)/, 'Document-level outside-click listener must not dismiss the popup before picker callbacks run');
const reactionHandler = inbox.match(/const toggleReaction=async\(id:string,emoji:string\)=>\{[\s\S]*?(?=const deleteMe=async)/)?.[0];
assert.ok(reactionHandler, 'Reaction handler must exist');
assert.doesNotMatch(reactionHandler, /setActionId\(null\)|setActionPosition\(null\)/, 'Applying a reaction must not dismiss the Reaction/Edit/Delete/Reply popup before the user finishes the selection');

assert.match(inbox, /onReactionClick=\{\(emojiData,event\)=>\{event\.stopPropagation\(\);void toggleReaction\(m\.id,emojiData\.emoji\)\}\}/, 'Quick emoji reactions must apply on the picker mouse-down callback and stop propagation');
assert.match(inbox, /onEmojiClick=\{\(emojiData,event\)=>\{event\.stopPropagation\(\);void toggleReaction\(m\.id,emojiData\.emoji\)\}\}/, 'Full emoji selection must persist and stop event propagation');
assert.match(inbox, /className="action-button" onPointerDown=\{e=>e\.stopPropagation\(\)\} onClick=\{e=>\{e\.stopPropagation\(\);setReplyId\(m\.id\)/, 'Reply action must stop pointer and click propagation');
assert.match(inbox, /className="action-button" onPointerDown=\{e=>e\.stopPropagation\(\)\} onClick=\{e=>\{e\.stopPropagation\(\);setEditingId\(m\.id\)/, 'Edit action must stop pointer and click propagation');
assert.match(inbox, /className="action-button delete-button" onPointerDown=\{e=>e\.stopPropagation\(\)\} onClick=\{e=>\{e\.stopPropagation\(\);setDeleteId\(m\.id\)/, 'Delete action must stop pointer and click propagation');
assert.match(inbox, /placeholder=\{editingId\?t\('editMessagePlaceholder'\):t\('writeMessage'\)\} style=\{\{flex:'1 1 140px'.*minWidth:110/s, 'Composer must reserve enough width to show the localized message placeholder');
assert.doesNotMatch(inbox, /onClickCapture=\{e=>e\.stopPropagation\(\)\}/, 'Popup must not suppress child button click handlers during capture');
assert.match(inbox, /className="premium-message-actions"[\s\S]*?onMouseDown=\{e=>e\.stopPropagation\(\)\}[\s\S]*?onClick=\{e=>e\.stopPropagation\(\)\}/, 'Portal mouse and click events must stop bubbling to the message-row long-press handlers after child callbacks run');
assert.match(inbox, /deleteId&&createPortal\(/, 'Delete confirmation must render in a document-level portal to escape clipped chat containers');
assert.match(inbox, /role="alertdialog" aria-modal="true"/, 'Delete confirmation must be an accessible modal dialog');
assert.match(inbox, /\{t\('deleteForMe'\)\}\s*<span[^>]*>\{t\('removeOnlyYourChat'\)\}/, 'Delete for me must clearly explain its scope using localized labels');
assert.match(inbox, /\{t\('deleteForEveryone'\)\}\s*<span[^>]*>\{t\('removeAllParticipants'\)\}/, 'Delete for everyone must clearly explain its scope using localized labels');
assert.match(inbox, /gridTemplateColumns:'minmax\(0,1fr\)'/, 'Delete actions must stack vertically without overlapping on mobile');

assert.doesNotMatch(inbox, /onMouseDownCapture=\\{e=>e\\.stopPropagation\(\)\\}/, 'Picker mouse-down callbacks must remain reachable');

assert.match(router, /route==='inbox'\?<button type="button" className="ws-main-header__chat" aria-label=\{c\("Exit Inbox and return Home"\)\} onClick=\{\(\)=>navigate\('\/'\)\}>[\s\S]*?<span className="ws-header-action-label">\{c\("Home"\)\}<\/span><\/button>/, 'Inbox must expose a localized visible icon-and-label Home exit navigation instead of trapping users on the chat route');

assert.match(homeContacts, /const viewerQueue = useMemo/, 'Home avatar viewer must build one cross-contact update queue');
assert.match(homeContacts, /aUnseen = aStatuses\.some\(status => !viewedStatusIds\.has\(status\.id\)\) \? 0 : 1/, 'Contacts with unseen updates must sort before contacts whose updates were viewed');
assert.match(homeContacts, /const first = updates\.find\(status => !viewedStatusIds\.has\(status\.id\)\) \?\? updates\[0\]/, 'Opening a contact must start at its first unseen update');
assert.match(homeContacts, /setActiveSequence\(sequence\)/, 'Home viewer must retain a stable queue while seen state changes');
assert.match(homeContacts, /rpc\('react_to_work_social_status'/, 'Status reactions must persist through the database RPC');
assert.match(homeContacts, /rpc\('reply_to_work_social_status'/, 'Status replies must persist through the Inbox reply RPC');
assert.match(homeContacts, /work_social_status_views/,'Home viewer must use persisted view records');
assert.match(homeContacts, /activeViewers\.length/, 'Status owner must see the real view count');
assert.match(statusInteractionMigration, /create table if not exists public\.work_social_status_reactions/i, 'Status reactions need durable database storage');
assert.match(statusInteractionMigration, /create table if not exists public\.work_social_status_replies/i, 'Status replies need a durable link to Inbox messages');
assert.match(statusInteractionMigration, /public\.create_direct_conversation\(v_owner\)/, 'Status interactions must open the existing direct Inbox conversation');
assert.match(statusInteractionMigration, /insert into public\.messages/, 'Status reactions and replies must be delivered as real Inbox messages');
assert.match(statusInteractionMigration, /private\.can_view_work_social_status\(v_owner\)/, 'Status interaction RPCs must enforce the existing status audience rules');
assert.match(statusInteractionTest, /Clients must write status interactions only through validated RPCs/, 'Status interaction regression SQL must protect direct table writes');

assert.match(homeContacts, /className="ws-home-update-video"/, 'Home avatar viewer must use the custom video player rather than browser-native controls');
assert.doesNotMatch(homeContacts, /<video[^>]*controls/, 'Home avatar viewer must not expose dated native video controls');
assert.match(homeContacts, /toggleStatusFullscreen/, 'Home custom video player must fullscreen the complete viewer');
assert.match(homeContacts, /setVideoMuted\(value=>!value\)/, 'Home custom video player must provide a working mute toggle');

assert.match(homeContacts, /Date\.now\(\) - startedAt\) \/ 5000/, 'Photo and text updates must auto-advance after five seconds');
assert.match(homeContacts, /onEnded=\{\(\)=>\{setVideoPlaying\(false\);void navigateUpdate\(1\);\}\}/, 'Video updates must auto-advance only after playback ends');
assert.match(homeContacts, /videoCurrentTime\/videoDuration/, 'Video progress segment must follow actual playback duration');
assert.match(homeContacts, /else if \(direction === 1\) closeViewer\(\)/, 'Viewer must close after the final update in the queue');

assert.match(homeContacts, /className="ws-home-video-controls" aria-label=\{t\('videoControls'\)\}/, 'Video toolbar must be a dedicated accessible control rail with the selected language');
assert.match(homeContacts, /className="ws-home-video-play-toggle"/, 'Video toolbar must expose one premium play/pause control');
assert.match(homeContacts, /className="ws-home-update-navigation"/, 'Previous and Next must live in a dedicated footer navigation row');
assert.doesNotMatch(homeContacts, /className="ws-home-update-nav (?:prev|next)"/, 'Invisible side navigation overlays must not cover video controls');
assert.match(homeCss, /\.ws-home-video-controls\{position:absolute;z-index:11;left:10px;right:10px;bottom:calc\(76px \+ env\(safe-area-inset-bottom\)\)/, 'Video toolbar must sit in its own safe-area-aware row above footer navigation');
assert.match(homeCss, /\.ws-home-update-navigation\{display:flex;align-items:center;gap:8px/, 'Footer navigation must use a compact aligned control row');
assert.match(homeCss, /\.ws-home-video-center::before/, 'Status video play affordance must use a custom premium play glyph');
assert.match(homeCss, /linear-gradient\(145deg,#4389ff 0%,#315ee8 48%,#7048d8 100%\)/, 'Status video play affordance must use the premium blue-violet gradient instead of a flat white disc');


// Account-wide English/Urdu coverage for Inbox, Updates, Calls and group flows.
const [groupMaker, groupMenu, callHistory, languageMessages] = await Promise.all([
  read('../components/InboxGroupMaker.tsx'),
  read('../components/InboxGroupMenu.tsx'),
  read('./WorkSocialCallsPage.tsx'),
  read('../../i18n/messages.ts'),
]);
const inboxSurfaces = [['Inbox', inbox], ['chat tabs', chat], ['group creation', groupMaker], ['group management', groupMenu], ['Updates', updates], ['call history', callHistory]];
for (const [name, source] of inboxSurfaces) {
  assert.match(source, /useLanguage\(\)/, name + ' must consume the account-wide language preference');
}
const dictionaryKeys = new Set([...languageMessages.matchAll(/^\s{4}([A-Za-z0-9_]+):/gm)].map(match => match[1]));
for (const [name, source] of inboxSurfaces) {
  for (const match of source.matchAll(/\bt\('([^']+)'\)/g)) {
    assert.ok(dictionaryKeys.has(match[1]), name + ' references a missing language dictionary key: ' + match[1]);
  }
}
// Voice recording is a draft until the user explicitly sends it.
assert.match(inbox, /getByteTimeDomainData/, 'Chat voice composer must render a live microphone-level waveform');
assert.match(inbox, /recorder\.pause\(\)/, 'Chat voice recording must support pause');
assert.match(inbox, /recorder\.resume\(\)/, 'Chat voice recording must support resume');
assert.match(inbox, /discardVoiceMessage/, 'Chat voice recording must be discardable before upload');
assert.match(inbox, /sendVoiceMessage/, 'Chat voice recording must have an explicit send action');
assert.match(inbox, /setPendingVoice\(blob\)/, 'Stopping a recording must keep it as a draft instead of auto-sending');
assert.doesNotMatch(inbox, /r\.onstop=async/, 'Stopping a recording must not automatically upload and send it');
assert.ok(dictionaryKeys.has('resumeVoiceRecording'), 'Resume recording must have English and Urdu dictionary entries');

console.log('Inbox account-language regression checks passed.');


// WebRTC call acceptance and signaling must be idempotent across Realtime
// broadcast + persisted call_signals delivery.
assert.match(calls, /pc\.signalingState !== 'have-local-offer' \|\| pc\.remoteDescription/, 'A duplicate remote answer must be ignored once the peer connection is stable');
assert.match(calls, /await pc\.setRemoteDescription\(s\.sdp\)/, 'The first valid remote answer must still be applied');
assert.match(calls, /acceptingCallRef\.current = s\.callId;[\s\S]*?stopCallRingtone\(\);[\s\S]*?await setup\(s\.kind/, 'Accepting an incoming call must stop its ringtone before WebRTC setup');
assert.match(calls, /if \(incomingRef\.current\?\.callId === s\.callId\) \{[\s\S]*?startCallRingtone\(\);/, 'A failed accept must restore the ringtone while the incoming call remains active');
