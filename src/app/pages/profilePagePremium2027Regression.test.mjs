import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../../features/profile/components/ProfilePanel.tsx', import.meta.url), 'utf8');
const page = readFileSync(new URL('./ProfilePage.tsx', import.meta.url), 'utf8');
const avatar = readFileSync(new URL('../../features/profile/components/AvatarUploader.tsx', import.meta.url), 'utf8');
const profileApi = readFileSync(new URL('../../features/profile/api/updateProfile.ts', import.meta.url), 'utf8');

// Profile presentation contract.
assert.match(panel, /profile-cover/, 'Profile must include its new cover treatment');
assert.match(panel, /role="tablist" aria-label="Profile sections"/, 'Profile must expose accessible Posts and About tabs');
assert.match(panel, /aria-selected=\{activeTab==='posts'\}/, 'Posts tab must expose its selected state');
assert.match(panel, /aria-selected=\{activeTab==='about'\}/, 'About tab must expose its selected state');
assert.match(panel, /ArrowRight/, 'Profile tabs must support right-arrow keyboard navigation');
assert.match(panel, /ArrowLeft/, 'Profile tabs must support left-arrow keyboard navigation');
assert.match(panel, /tabIndex=\{activeTab==='posts'\?0:-1\}/, 'Only the active profile tab should be in the tab sequence');
assert.match(panel, /tabIndex=\{activeTab==='about'\?0:-1\}/, 'Only the active About tab should be in the tab sequence');
assert.match(panel, /role="tabpanel" id="profile-posts-panel"/, 'Posts tab must own a real posts panel');
assert.match(panel, /<PostFeed refreshKey=\{0\} profileId=\{profileId\} feedProfileId=\{profileId\} scope="profile"\/>/, 'Profile posts must continue using the real profile feed');
assert.match(panel, /role="tabpanel" id="profile-about-panel"/, 'About tab must own a real about panel');
assert.match(panel, /profile\.bio/, 'About must show the profile bio when provided');
assert.match(panel, /profile\.location/, 'About must show the profile location when provided');
assert.match(panel, /profile\.website/, 'About must show the profile website when provided');
assert.match(panel, /formatJoinedDate\(profile\.created_at\)/, 'About must show the real account join date');
assert.match(panel, /profile-social-counts/, 'Profile must display its compact social statistics');
assert.match(panel, /count:'exact',head:true/, 'Follower and following totals must come from live Supabase counts');
assert.match(panel, /eq\('following_id',profileId\)/, 'Follower count must target the viewed profile');
assert.match(panel, /eq\('follower_id',profileId\)/, 'Following count must target the viewed profile');
assert.match(panel, /target="_blank" rel="noopener noreferrer"/, 'External profile websites must open safely');
assert.match(panel, /@media\(max-width:360px\)/, 'Profile layout must have a narrow-phone treatment');
assert.match(panel, /--ws-visual-viewport-height,100dvh/, 'Profile editor must size itself to the visible viewport when the keyboard opens');
assert.match(panel, /window\.visualViewport/, 'Profile editor must read the browser visual viewport');
assert.match(panel, /viewport\?\.addEventListener\('resize',update\)/, 'Profile editor must recalculate height when the keyboard resizes the viewport');
assert.match(panel, /viewport\?\.addEventListener\('scroll',update\)/, 'Profile editor must follow visual viewport offset changes');
assert.match(panel, /removeEventListener\('resize',update\)/, 'Profile editor must clean up viewport listeners');
assert.match(panel, /removeProperty\(property\)/, 'Profile editor must restore its global viewport CSS variable on unmount');
assert.match(panel, /position:sticky;bottom:0;z-index:25/, 'Profile edit actions must remain visible while the form scrolls');
assert.match(panel, /max-height:calc\(var\(--ws-visual-viewport-height,100dvh\) - 88px - env\(safe-area-inset-bottom,0px\)\)/, 'Profile settings scroll area must reserve space above the bottom navigation');
assert.match(panel, /safe-area-inset-bottom/, 'Profile edit actions must respect the device safe area');
assert.match(panel, /prefers-reduced-motion:reduce/, 'Profile motion must respect reduced-motion preferences');

// Preserve profile data, privacy, social actions, and permissions.
assert.match(panel, /getProfile\(profileId\)/, 'Profile must load from the existing profile API');
assert.match(panel, /updateProfile\(profileId,normalized\)/, 'Profile edits must use the existing validated update API');
assert.match(panel, /supabase\.from\('user_settings'\)/, 'Privacy settings must retain their real persistence path');
assert.match(panel, /className="[^"]*profile-settings-accordion[^"]*"/, 'Owner settings must use the compact two-section accordion');
assert.match(panel, /Profile Settings/, 'Profile editing must have its own accordion section');
assert.match(panel, /Privacy Settings/, 'Privacy controls must have their own accordion section');
assert.match(panel, /aria-controls="profile-settings-content"/, 'Profile settings accordion must expose its controlled panel');
assert.match(panel, /aria-controls="privacy-settings-content"/, 'Privacy settings accordion must expose its controlled panel');
assert.match(panel, /const \[settingsPanelOpen,setSettingsPanelOpen\]=useState\(false\)/, 'Owner settings panel must start with both accordion sections collapsed');
assert.match(panel, /setSettingsPanelOpen\(true\);setEditing\(false\);setPrivacySettingsOpen\(false\)/, 'Opening Profile & Privacy Settings must show both sections collapsed');
assert.match(panel, /if\(editing\)\{setEditing\(false\);\}else\{setPrivacySettingsOpen\(false\);setEditing\(true\);\}/, 'Profile accordion must be independently collapsible');
assert.match(panel, /if\(privacySettingsOpen\)\{setPrivacySettingsOpen\(false\);\}else\{setEditing\(false\);void openPrivacySettings\(\);\}/, 'Privacy accordion must be independently collapsible');
assert.match(panel, /privacySettingsOpen&&<div className="settings-section-content[^"]*"/, 'Privacy settings content must expand independently from profile fields');

assert.match(panel, /tag_privacy/, 'Tag privacy must remain available');
assert.match(panel, /show_online_status/, 'Online status privacy must remain available');
assert.match(panel, /supabase\.from\('follows'\)/, 'Follow and unfollow must retain their real persistence path');
assert.match(panel, /setSocialCounts\(current=>current\?\{\.\.\.current,followers:Math\.max\(0,current\.followers\+\(following\?-1:1\)\)\}:current\)/, 'Follower totals must update immediately after a successful follow toggle');
assert.doesNotMatch(panel, /window\.confirm/, 'Profile actions must not use a blocking native confirmation dialog');
assert.match(panel, /role="alertdialog" aria-modal="true" aria-labelledby="profile-block-title"/, 'Blocking another profile must use the accessible in-app confirmation dialog');
assert.match(panel, /profile-confirm-actions/, 'Block confirmation must provide explicit in-app Cancel and Block actions');
assert.match(panel, /event\.key==='Escape'/, 'Block confirmation must close on Escape when no block request is running');
assert.match(panel, /supabase\.from\('friends'\)/, 'Friendship state must remain connected');
assert.match(panel, /supabase\.from\('friend_requests'\)/, 'Friend requests must remain connected');
assert.match(panel, /create_direct_conversation/, 'Profile chat must retain its real conversation RPC');
assert.match(panel, /get_block_status/, 'Block visibility checks must remain connected');
assert.match(panel, /block_user/, 'Block action must retain its RPC');
assert.match(panel, /unblock_user/, 'Unblock action must retain its RPC');
assert.match(page, /<ProfilePanel profileId=\{profileId\} viewerId=\{viewerId\} \/>/, 'Profile page must keep its shared owner/public profile panel');
assert.match(page, /signOut\(\)/, 'Owner sign-out must remain available');
assert.match(avatar, /const BUCKET = 'avatars'/, 'Avatar uploads must keep the existing storage bucket');
assert.match(avatar, /storage\.from\(BUCKET\)/, 'Avatar uploads must use the configured storage bucket');
assert.match(avatar, /MAX_FILE_SIZE = 10 \* 1024 \* 1024/, 'Avatar upload must retain its 10 MB limit');
assert.match(avatar, /updateAvatar\(userId,\s*data\.publicUrl\)/, 'Avatar upload must persist the real public URL');
assert.match(profileApi, /website must be a valid HTTP or HTTPS URL/i, 'Profile website validation must remain intact');

console.log('Profile Soft Colorful Premium regression checks passed.');
