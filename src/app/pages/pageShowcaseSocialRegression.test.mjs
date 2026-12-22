import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const profile=readFileSync(new URL('./PageProfilePage.tsx',import.meta.url),'utf8');
const social=readFileSync(new URL('./PageShowcaseSocial.tsx',import.meta.url),'utf8');
assert.match(profile,/ws-page-about-heading/);assert.match(profile,/page\.bio/);assert.match(profile,/page\.location/);assert.match(profile,/page\.whatsapp/);assert.match(profile,/wa\.me\//);assert.match(profile,/formatRate\(page\.rate\)/);
assert.match(profile,/create_direct_conversation/);assert.match(profile,/navigate\('\/inbox\?conversation=/);assert.match(profile,/<PageShowcaseSocial pageId=\{page\.id\} showcaseId=\{item\.id\}/);
assert.match(social,/page_showcase_reactions/);assert.match(social,/page_showcase_comments/);assert.match(social,/page_showcase_comment_reactions/);assert.match(social,/mention\.name/);assert.match(social,/@'\+mention\.username/);assert.match(social,/ReactionPickerModal/);assert.match(social,/navigate\('\/profile\//);
console.log('Page Showcase social and About/Inbox regression checks passed.');
