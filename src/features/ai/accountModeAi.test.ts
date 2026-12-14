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
const movableLauncher = readFileSync('src/features/ai/components/MovableAiLauncher.tsx', 'utf8');

assert.ok(!backend.includes(String.raw`/^\\d{4}-\\d{2}-\\d{2}$/`), 'Salary Person date validators must use real digit escapes, not literal backslash-d.');

for (const mode of ['salary_person', 'contract', 'contractor']) {
  assert.ok(api.includes(mode), `frontend API must support ${mode}`);
  assert.ok(backend.includes(mode), `backend must validate ${mode}`);
}
assert.match(shell, /WorkSocialAiAssistant profileId=\{session\.user\.id\} accountMode=\{accountMode\}/);
assert.match(movableLauncher, /new MutationObserver\(attachCurrentLauncher\)/, 'the draggable launcher must rebind when the AI button is replaced during account-mode remounts');
assert.match(movableLauncher, /launcher === attachedLauncher/);
assert.match(persistence, /work-social:account-mode-changed/);
assert.match(shell, /detail\.profileId !== profileId/);
assert.match(shell, /setAccountMode\(detail\.mode\)/, 'the app shell must apply the selected mode immediately without waiting for a database round-trip');
assert.match(shell, /modeSyncVersion !== modeSyncVersion|version !== modeSyncVersion/, 'a stale initial role lookup must not overwrite a newer user-selected mode');
assert.match(api, /account_mode: _options\?\.accountMode/);
assert.match(api, /body: \{ action: 'confirm', action_id: actionId, account_mode: accountMode \}/);
assert.match(api, /\.eq\('account_mode', accountMode\)/);
assert.match(assistant, /sendAiMessage\(trimmed, conversationIdRef\.current, mode, undefined, onOfflineToken, accountMode\)/);
assert.ok(assistant.includes('}, [accountMode]);'));
assert.match(assistant, /confirmAiAction\(action\.id, accountMode\)/);
assert.ok(assistant.includes('setConversationId(null);'));
assert.ok(assistant.includes('setPendingActions([]);'));
assert.match(backend, /validateAccountMode\(c,u,b\?\.account_mode\)/);
assert.match(backend, /assertModeToolAccess\(accountMode,name\)/);
assert.match(backend, /CONVERSATION_MODE_MISMATCH/);
assert.match(backend, /PENDING_ACTION_MODE_MISMATCH/);
assert.match(backend, /get_authorized_team_work_history/);
assert.match(backend, /get_worker_own_team_work_history/);
assert.ok(backend.includes('accountMode===\"contract\"?\"get_worker_own_team_work_history\"'));
assert.ok(backend.includes('accountMode===\"contractor\")candidates=candidates.filter'));
assert.ok(backend.includes('assertModeToolAccess(accountMode,a.tool_name)'));
assert.match(migration, /account_mode text not null default 'legacy'/);
assert.match(migration, /legacy rows are intentionally excluded/);
assert.ok(migration.includes('create or replace function public.get_worker_own_team_work_history'));
assert.ok(migration.includes('e.worker_profile_id=v_worker_id'));
assert.ok(localProvider.includes("options?.accountMode ?? 'contract'"));
assert.ok(localBridge.includes('ensureConversation(userId, conversationId, text, accountMode)'));
assert.ok(localBridge.includes("detection.kind !== 'not_action' && accountMode !== 'contract'"));
assert.ok(localBridge.includes("account_mode: 'contract'"));

console.log('Account-mode isolation contract passed.');
