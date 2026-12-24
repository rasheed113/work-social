import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('./pages/MarketplacePage.tsx', import.meta.url), 'utf8');
const notifications = readFileSync(new URL('../../app/pages/NotificationsPage.tsx', import.meta.url), 'utf8');
const social = readFileSync(new URL('./components/MarketplaceListingSocial.tsx', import.meta.url), 'utf8');
const home = readFileSync(new URL('../posts/components/PostFeed.tsx', import.meta.url), 'utf8');
const api = readFileSync(new URL('./api/marketplace.ts', import.meta.url), 'utf8');
const migration = readFileSync(new URL('../../../supabase/migrations/20261222130000_marketplace_listing_social_interactions.sql', import.meta.url), 'utf8');
const threadsMigration = readFileSync(new URL('../../../supabase/migrations/20261222140000_marketplace_comment_threads_mentions.sql', import.meta.url), 'utf8');
const commentReactionsMigration = readFileSync(new URL('../../../supabase/migrations/20261222150000_comment_reactions_dislike_laugh_marketplace.sql', import.meta.url), 'utf8');
const pageSocial = readFileSync(new URL('../../app/pages/PagePostSocial.tsx', import.meta.url), 'utf8');
const pageProfile = readFileSync(new URL('../../app/pages/PageProfilePage.tsx', import.meta.url), 'utf8');
const pageSocialMigration = readFileSync(new URL('../../../supabase/migrations/20261222160000_page_post_social_interactions.sql', import.meta.url), 'utf8');
const reactionModal = readFileSync(new URL('../posts/components/ReactionPickerModal.tsx', import.meta.url), 'utf8');

assert.match(page, /MarketplaceListingSocial listingId=\{listing\.id\}/, 'listing cards must render the real social interaction component');
assert.match(page, /create_direct_conversation/, 'Marketplace Chat must use the existing direct-conversation RPC');
assert.match(page, /navigate\('\/inbox\?conversation='/, 'seller chat must open the matching Inbox conversation');
assert.match(page, /hidden_marketplace_listings/, 'the listing options menu must persist hide actions');
assert.match(page, /t\('copyListingLink'\)/, 'the listing options menu must expose translated link sharing');
assert.match(social, /marketplace_listing_reactions/, 'reactions must read/write the Marketplace reaction table');
assert.match(social, /marketplace_listing_comments/, 'comments must read/write the Marketplace comment table');
assert.match(social, /onConflict: 'listing_id,profile_id'/, 'a profile must have one reaction per listing');
assert.match(social, /ReactionPickerModal/, 'Marketplace post reactions must use the dedicated modal');
assert.match(migration, /enable row level security/i, 'Marketplace interaction tables must have RLS enabled');
assert.match(migration, /marketplace_listing_comments_insert_own/, 'comment creation must be owner-authenticated');
assert.match(migration, /marketplace_listing_reactions_insert_own/, 'reaction creation must be owner-authenticated');
assert.match(api, /hidden_marketplace_listings/, 'hidden listings must be filtered from the browse feed');
assert.match(api, /profiles!marketplace_listings_profile_id_fkey\(/, 'listing profile embeds must name the exact foreign-key relationship');
assert.match(social, /profiles!marketplace_listing_comments_profile_id_fkey\(/, 'comment profile embeds must name the exact foreign-key relationship');

assert.match(social, /parent_comment_id/, 'Marketplace comments must load and submit threaded replies');
assert.match(social, /t\('seeMoreRepliesCount'\)/, 'reply threads must expose a translated More replies action after the first two replies');
assert.match(social, /replyMention/, 'reply composer must support the automatic author mention');
assert.match(social, /replyMentionLabel/, 'reply mention chip must display the author profile name instead of their username/email');
assert.match(social, /author\.display_name\?\.trim\(\) \|\| t\('member'\)/, 'reply mention display label must prefer the profile display name and use the translated Member fallback');
assert.match(social, /setReplyAnchorId\(row\.id\)/, 'reply composer must anchor to the exact comment selected, including an existing reply');
assert.match(social, /replyAnchorId === row\.id && replyToId/, 'reply composer must render below the selected comment instead of only the root comment');
assert.match(social, /submitComment\(replyToId\)/, 'reply to an existing reply must persist against the top-level root comment');
assert.match(social, /setReplyAnchorId\(null\)/, 'canceling a reply must clear its visual anchor');
assert.ok(social.includes("navigate('/profile/' + encodeURIComponent(mentioned.id))"), 'resolved comment mentions must link to member profiles');
assert.match(threadsMigration, /marketplace_listing_comments_parent_comment_id_fkey/, 'reply parent relationship must be enforced by the database');
assert.match(threadsMigration, /support replies to top-level comments only/, 'database must prevent comment nesting beyond two levels');
assert.match(threadsMigration, /notify_marketplace_listing_comment/, 'Marketplace comments must create notifications');
assert.match(threadsMigration, /mention_comment/, 'Marketplace mentions must use the existing mention notification type');
assert.ok(notifications.includes("navigate('/marketplace?listing='+encodeURIComponent(item.metadata.listing_id))"), 'Marketplace comment/mention notifications must open the correct listing');

assert.match(social, /marketplace_listing_comment_reactions/, 'Marketplace comments and replies must load and persist their own reactions');
assert.match(social, /commentOptions/, 'Marketplace comments and replies must expose the six comment reactions');
assert.match(social, /reactToComment/, 'each Marketplace comment and reply must react independently');
assert.match(social, /visibleReactionTypes = showMoreCommentReactions/, 'Marketplace comment reaction summaries must be limited with a More control');
assert.match(social, /title=\{t\('reactToComment'\)\}/, 'Marketplace comment reactions must use a translated dedicated modal title');
assert.match(social, /t\('viewComments'\)/, 'Marketplace listing social footer must expose a translated View comments action');
assert.match(home, /showMoreCommentReactions/, 'Home comment reaction summaries must be limited with a More control');
assert.match(home, /ReactionPickerModal/, 'Home post and comment reactions must use dedicated modals');
assert.match(home, /commentReactionOptions/, 'Home comments and replies must use the dedicated six-reaction set');
for (const reaction of ['like', 'dislike', 'angry', 'love', 'sad', 'laugh']) {
  assert.match(home, new RegExp(`value: '${reaction}'`), `Home comment reactions must include ${reaction}`);
  assert.match(social, new RegExp(`value: '${reaction}'`), `Marketplace comment reactions must include ${reaction}`);
}
assert.match(commentReactionsMigration, /marketplace_listing_comment_reactions/, 'Marketplace comment reactions must have isolated storage');
assert.match(commentReactionsMigration, /enable row level security/i, 'Marketplace comment reaction storage must enforce RLS');
assert.match(commentReactionsMigration, /comment_reactions_reaction_check/, 'Home comment reaction constraint must be updated');
assert.match(commentReactionsMigration, /when 'haha' then 'laugh' when 'wow' then 'like'/, 'existing Home comment reactions must be migrated without violating the new constraint');

assert.match(pageProfile, /PagePostSocial pageId=\{page\.id\} postId=\{post\.id\}/, 'Page post cards must mount real social interactions');
assert.match(pageSocial, /page_post_reactions/, 'Page post reactions must persist in isolated Page storage');
assert.match(pageSocial, /page_post_comments/, 'Page post comments and replies must persist in isolated Page storage');
assert.match(pageSocial, /page_post_comment_reactions/, 'Page comment and reply reactions must persist in isolated Page storage');
assert.match(pageSocialMigration, /enable row level security/i, 'Page social interaction tables must enforce RLS');
assert.match(pageSocialMigration, /Replies must belong to the same Page post/, 'Page replies must be constrained to the same post and one nesting level');
assert.match(reactionModal, /role=\"dialog\"/, 'reaction picker must be an accessible dedicated dialog');
assert.match(reactionModal, /t\('moreReactions'\)/, 'reaction picker must expose a translated expanded reaction collection');
assert.match(reactionModal, /aria-modal=\"true\"/, 'reaction picker must use modal accessibility semantics');

console.log('Marketplace and cross-module social interaction regression checks passed.');
