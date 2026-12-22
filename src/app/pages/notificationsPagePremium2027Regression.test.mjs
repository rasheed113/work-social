import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('./NotificationsPage.tsx', import.meta.url), 'utf8');

// Soft Colorful Premium notifications visual contract.
assert.match(source, /ws-notifications-header/, 'Notifications header must use the premium hero surface');
assert.match(source, /linear-gradient\(130deg,#FFFFFF 0%,#F5F3FF 55%,#EFF6FF 100%\)/, 'Header must use the shared lavender and blue identity');
assert.match(source, /ws-notification-card/, 'Notification rows must use the redesigned card treatment');
assert.match(source, /\.is-unread/, 'Unread notifications must have a distinct visual state');
assert.match(source, /ws-notifications-empty/, 'Empty state must use the premium notification surface');
assert.match(source, /ws-notifications-error/, 'Errors must have a visible accessible treatment');
assert.match(source, /prefers-reduced-motion:reduce/, 'Motion must respect reduced-motion preferences');
assert.match(source, /safe-area-inset-bottom/, 'Mobile page spacing must respect the device safe area');
assert.match(source, /max-width:360px/, 'Compact mobile layout must be covered');

// Preserve real notification data, realtime updates and user actions.
assert.match(source, /supabase\.from\('notifications'\)\.select/, 'Notifications must load from Supabase');
assert.match(source, /postgres_changes/, 'Realtime notification updates must remain connected');
assert.match(source, /NOTIFICATIONS_PAGE_SIZE = 50/, 'Notifications must have a fixed 50-item page cap');
assert.match(source, /\.limit\(NOTIFICATIONS_PAGE_SIZE\)/, 'Supabase must fetch only the latest 50 notifications');
assert.match(source, /slice\(0,NOTIFICATIONS_PAGE_SIZE\)/, 'Realtime inserts must not grow the visible list beyond the cap');
assert.match(source, /supabase\.from\('notifications'\)\.update\(\{is_read:true\}\)/, 'Mark all read must retain its real update');
assert.match(source, /respond_to_contractor_team_invitation/, 'Team invitation responses must retain the RPC');
assert.match(source, /respond_to_post_tag/, 'Post tag responses must retain the RPC');
assert.match(source, /respond_to_post_timeline_tag/, 'Timeline tag responses must retain the RPC');
assert.match(source, /decline_contractor_team_work_entry_report/, 'Contractor report handling must retain the RPC');
assert.match(source, /marketplace_listings'\)\.update/, 'Marketplace availability confirmation must retain its update');
assert.match(source, /navigate\('\/friends'\)/, 'Friend notification navigation must remain connected');
assert.match(source, /\/inbox\?conversation=\$\{encodeURIComponent\(id\)\}/, 'Message notification must open its matching conversation when an ID is available');
assert.match(source, /:\s*'\/inbox'\)/, 'Message notification must retain the inbox fallback when no conversation ID is available');
assert.match(source, /navigate\('\/marketplace'\)/, 'Marketplace notification navigation must remain connected');

console.log('Notifications Soft Colorful Premium regression checks passed.');

assert.match(source, /ws-notification-type-icon/, 'Avatar activity icons must use the premium badge treatment');
assert.match(source, /ws-notification-type-comment_reply/, 'Comment reply icon must have its own premium color treatment');
assert.match(source, /ws-notification-type-post_tag_request/, 'Post tag icon must have a premium color treatment');
assert.match(source, /ws-notification-type-team_invitation/, 'Team invitation icon must have a premium color treatment');
