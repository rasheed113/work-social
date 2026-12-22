import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('./pages/MarketplacePage.tsx', import.meta.url), 'utf8');
const social = readFileSync(new URL('./components/MarketplaceListingSocial.tsx', import.meta.url), 'utf8');
const api = readFileSync(new URL('./api/marketplace.ts', import.meta.url), 'utf8');
const migration = readFileSync(new URL('../../../supabase/migrations/20261222130000_marketplace_listing_social_interactions.sql', import.meta.url), 'utf8');

assert.match(page, /MarketplaceListingSocial listingId=\{listing\.id\}/, 'listing cards must render the real social interaction component');
assert.match(page, /create_direct_conversation/, 'Marketplace Chat must use the existing direct-conversation RPC');
assert.match(page, /navigate\('\/inbox\?conversation='/, 'seller chat must open the matching Inbox conversation');
assert.match(page, /hidden_marketplace_listings/, 'the listing options menu must persist hide actions');
assert.match(page, /Copy listing link/, 'the listing options menu must expose link sharing');
assert.match(social, /marketplace_listing_reactions/, 'reactions must read/write the Marketplace reaction table');
assert.match(social, /marketplace_listing_comments/, 'comments must read/write the Marketplace comment table');
assert.match(social, /onConflict: 'listing_id,profile_id'/, 'a profile must have one reaction per listing');
assert.match(social, /Choose reaction/, 'the six-reaction picker must be accessible');
assert.match(migration, /enable row level security/i, 'Marketplace interaction tables must have RLS enabled');
assert.match(migration, /marketplace_listing_comments_insert_own/, 'comment creation must be owner-authenticated');
assert.match(migration, /marketplace_listing_reactions_insert_own/, 'reaction creation must be owner-authenticated');
assert.match(api, /hidden_marketplace_listings/, 'hidden listings must be filtered from the browse feed');
assert.match(api, /profiles!marketplace_listings_profile_id_fkey\(/, 'listing profile embeds must name the exact foreign-key relationship');
assert.match(social, /profiles!marketplace_listing_comments_profile_id_fkey\(/, 'comment profile embeds must name the exact foreign-key relationship');

console.log('Marketplace social interaction regression checks passed.');
