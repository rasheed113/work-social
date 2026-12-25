import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const account = read('./pages/ContractorAccountPage.tsx');
const overview = read('./pages/ContractorOverviewPage.tsx');
const personal = read('./components/ContractorPersonalDashboard.tsx');
const trash = read('./pages/ContractorTrashPage.tsx');

assert.match(account, /import \{ ContractorTrashPage \} from '\.\/ContractorTrashPage'/);
assert.match(account, /view==='trash'\)return <ContractorTrashPage profileId=\{profile\.id\}\/>/);
assert.doesNotMatch(account, /document\.querySelectorAll<HTMLElement>\('\.co-team'\)/);

assert.match(overview, /onClick=\{event=>\{if\(\(event\.target as HTMLElement\)\.closest/);
assert.match(overview, /view=team-dashboard&team=\$\{team\.team_number\}/);
assert.match(overview, /onKeyDown=\{event=>\{if\(event\.target!==event\.currentTarget\)return/);
assert.match(overview, /view=trash/);
assert.doesNotMatch(overview, /Personal Dashboard/);

assert.doesNotMatch(personal, /initialTrashOpen/);
assert.match(personal, /teamNumber\?: string \| null/);
assert.match(trash, /\.eq\('profile_id', profileId\)/);
assert.match(trash, /restore_contractor_work_entry_from_trash/);
assert.match(trash, /permanently_delete_contractor_work_entry_from_trash/);
assert.match(trash, /role="alertdialog"/);

console.log('Contractor Mode P2 Trash extraction and explicit Overview navigation contracts passed.');
