import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('./pages/MarketplacePage.tsx', import.meta.url), 'utf8');

assert.match(source, /ws-marketplace-dialog--composer/, 'Create/Edit composer must use its dedicated visual scope');
assert.match(source, /editingListing \? t\('editYourListing'\) : t\('createMarketplacePost'\)/, 'Create/Edit composer heading must use the account-language dictionary keys');
assert.match(source, /ws-marketplace-composer-intro/, 'Composer must include its colorful intro surface');
assert.match(source, /ws-marketplace-composer-steps/, 'Composer must communicate the details, pricing and photos flow');
assert.match(source, /ws-marketplace-form-section-title/, 'Composer must group pricing, contact and photo sections');
assert.match(source, /ws-marketplace-field-counter/, 'Title and description must show live character counts');
assert.match(source, /ws-marketplace-dialog-footer button:last-child/, 'Publish action must have a distinct premium primary treatment');
assert.match(source, /MarketplaceDropdown label=\{t\('listingType'\)\}/, 'Listing type must retain the custom dropdown with a localized label');
assert.match(source, /MarketplaceDropdown label=\{t\('category'\)\}/, 'Category must retain the custom dropdown with a localized label');
assert.match(source, /photoInputRef\.current\?\.click\(\)/, 'Photo picker must retain its real camera/gallery input entry');
assert.match(source, /createMarketplaceListing\(profileId, input\)/, 'Create must retain the real listing creation path');
assert.match(source, /updateMarketplaceListing\(editingListing\.id, profileId, input\)/, 'Edit must retain the real listing update path');
assert.match(source, /setShowComposer\(false\)/, 'Composer must retain its close/cancel exit');
assert.match(source, /setSaving\(false\)/, 'Composer must retain operation completion state');

console.log('Marketplace composer visual regression checks passed.');
