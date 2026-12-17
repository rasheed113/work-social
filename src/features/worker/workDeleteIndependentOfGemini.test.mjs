import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const api = read('./api/workEntries.ts');
const home = read('./components/WorkerHome.tsx');
const details = read('./components/WorkerWorkEntryDetails.tsx');
const edge = read('../../../supabase/functions/work-social-ai-smart/index.ts');
const migration = read('../../../supabase/migrations/20261215150000_trash_all_worker_work_entries.sql');

assert.match(api, /trashAllWorkerWorkEntries\(\)\s*\{\s*return supabase\.rpc\('trash_all_worker_work_entries'\)/);
assert.match(api, /trashWorkerWorkEntry\(entryId: string\)\s*\{\s*const result = await supabase\.rpc\('trash_worker_work_entry'[\s\S]*?if \(!result\.error\) notifyWorkerTrashChanged\(\);\s*return result;/);
assert.doesNotMatch(home, /Delete All \(Move to Trash\)/);
assert.match(home, /selectedEntryIds/);
assert.match(home, /moveRecentToTrash/);
assert.match(home, /trashWorkerWorkEntry/);

assert.match(home, /Selected Personal Work entries can be restored later/);
assert.match(home, /confirmRecentTrash/);
assert.match(details, /onTrash\(entry\.id\)/);
assert.match(migration, /security definer/i);
assert.match(migration, /auth\.uid\(\)/);
assert.match(migration, /work_context = 'my_work'/);
assert.match(migration, /lifecycle_state = 'trashed'/);
assert.match(migration, /grant execute on function public\.trash_all_worker_work_entries\(\) to authenticated/i);
assert.match(edge, /delete_all_my_work_entries/);
assert.match(edge, /trash_all_worker_work_entries/);
assert.match(edge, /directDeleteConfirm/);
assert.match(edge, /attempt<3/);
assert.match(edge, /AI busy hai\. Work House ya Work History mein entries ko long-press karke select karein, phir Move to Trash use karein\./);
console.log('Work deletion independent-of-Gemini regression checks passed.');
