import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const api = readFileSync('src/features/ai/api/workSocialAi.ts', 'utf8');
const assistant = readFileSync('src/features/ai/components/WorkSocialAiAssistant.tsx', 'utf8');
const shell = readFileSync('src/app/App.tsx', 'utf8');
const persistence = readFileSync('src/features/account/accountModePersistence.ts', 'utf8');
const backend = readFileSync('supabase/functions/work-social-ai-smart/index.ts', 'utf8');
const migration = readFileSync('supabase/migrations/20261214210800_ai_account_mode_isolation.sql', 'utf8');
const localBridge = readFileSync('src/features/ai/assistant/localActionBridge.ts', 'utf8');
const localProvider = readFileSync('src/features/ai/providers/localAiProvider.ts', 'utf8');

for (const mode of ['salary_person', 'contract', 'contractor']) {
  assert.ok(api.includes(mode), `frontend API must support ${mode}`);
  assert.ok(backend.includes(mode), `backend must validate ${mode}`);
}
assert.match(shell, /WorkSocialAiAssistant profileId=\{session\.user\.id\} accountMode=\{accountMode\}/);
assert.match(persistence, /work-social:account-mode-changed/);
assert.match(api, /account_mode: _options\?\.accountMode/);
assert.match(api, /body: \{ action: 'confirm', action_id: actionId, account_mode: accountMode \}/);
assert.match(api, /\.eq\('account_mode', accountMode\)/);
assert.match(assistant, /sendAiMessage\(trimmed, conversationIdRef\.current, mode, undefined, onOfflineToken, accountMode\)/);
assert.match(assistant, /confirmAiAction\(action\.id, accountMode\)/);
assert.match(backend, /validateAccountMode\(c,u,b\?\.account_mode\)/);
assert.match(backend, /assertModeToolAccess\(accountMode,name\)/);
assert.match(backend, /CONVERSATION_MODE_MISMATCH/);
assert.match(backend, /PENDING_ACTION_MODE_MISMATCH/);
assert.match(backend, /get_authorized_team_work_history/);
assert.match(backend, /get_worker_own_team_work_history/);
assert.match(backend, /accountMode === \\\"contract\\\"\\?\\\"get_worker_own_team_work_history\\\"/);
assert.match(backend, /accountMode===\\\"contractor\\\"\\)candidates=candidates.filter/);
assert.match(backend, /assertModeToolAccess\\(accountMode,a\\.tool_name\\)/);
assert.match(migration, /account_mode text not null default 'legacy'/);
assert.match(migration, /legacy rows are intentionally excluded/);
assert.match(migration, /create or replace function public\\.get_worker_own_team_work_history/);
assert.match(migration, /e\\.worker_profile_id=v_worker_id/);
assert.match(localProvider, /options\\?\\.accountMode \\?\\? 'contract'/);
assert.match(localBridge, /ensureConversation\\(userId, conversationId, text, accountMode\\)/);
assert.match(localBridge, /detection\\.kind !== 'not_action' && accountMode !== 'contract'/);
assert.match(localBridge, /account_mode: 'contract'/);

console.log('Account-mode isolation contract passed.');
