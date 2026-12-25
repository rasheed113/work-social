import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const root = new URL('../../../../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const screenshot = read('src/app/components/user-guide/GuideScreenshot.tsx');
const guide = read('src/app/components/user-guide/WorkSocialUserGuide.tsx');
const css = read('src/app/components/user-guide/user-guide.css');

assert.match(guide, /useLanguage\(\)/);
assert.doesNotMatch(guide, /useState<GuideLanguage>/);
assert.match(guide, /setLanguage\('ur'\)/);
assert.match(guide, /setLanguage\('en'\)/);
assert.match(guide, /dir=\{urdu \? 'rtl' : 'ltr'\}/);
assert.match(screenshot, /ws-guide-collage--count-/);
assert.match(screenshot, /gallery\.map/);
assert.match(css, /ws-guide-collage--count-5/);
assert.match(css, /ws-guide-collage--count-4/);
assert.match(css, /ws-guide-dialog\[dir=rtl\]/);
assert.match(css, /border:2\.5px solid #facc15/);
assert.match(css, /background:#0f172a;color:#fef08a/);
assert.doesNotMatch(css, /0 0 0 999px rgba\(65,48,116/);

const galleries = [
  ['src/app/components/user-guide/slides/SocialMediaSlide.tsx', 5, ['social/Screenshot_20261223-123023.webp', 'social/Screenshot_20261223-123033.webp', 'social/Screenshot_20261223-123038.webp', 'social/Screenshot_20261223-123041.webp', 'social/Screenshot_20261223-123047.webp']],
  ['src/app/components/user-guide/slides/WorkSlide.tsx', 5, ['work/Screenshot_20261223-155832.webp', 'work/Screenshot_20261223-155839.webp', 'work/Screenshot_20261223-155842.jpg', 'work/Screenshot_20261223-155852.webp', 'work/Screenshot_20261223-155918.webp']],
  ['src/app/components/user-guide/slides/ExpenseManagerSlide.tsx', 4, ['expense/Screenshot_20261223-155926.webp', 'expense/Screenshot_20261223-155929.webp', 'expense/Screenshot_20261223-155938.webp', 'expense/Screenshot_20261223-155951.webp']],
  ['src/app/components/user-guide/slides/InboxAISlide.tsx', 2, ['inbox-ai/Screenshot_20261223-155803 (1).webp', 'inbox-ai/Screenshot_20261223-155817 (1).webp']],
  ['src/app/components/user-guide/slides/PersonalDiarySlide.tsx', 1, ['diary/Screenshot_20261223-162428.webp']],
];

for (const [file, expectedCount, assets] of galleries) {
  const source = read(file);
  assert.equal((source.match(/label: ur \?/g) || []).length, expectedCount, `${file} must define ${expectedCount} localized gallery labels`);
  assert.match(source, /language=\{language\}/, `${file} must pass the selected language into the gallery`);
  for (const asset of assets) assert.ok(existsSync(new URL(`public/guide/${asset}`, root)), `Missing real screenshot: ${asset}`);
  assert.match(source, /GuideSpotlight/, `${file} must retain screenshot highlights`);
  assert.match(source, /GuideCallout/, `${file} must retain explanatory action callouts`);
}

console.log('User Guide collage, real screenshot assets, bilingual controls and highlights regression passed.');
