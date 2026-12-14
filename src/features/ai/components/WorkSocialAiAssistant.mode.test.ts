import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const assistant = readFileSync('src/features/ai/components/WorkSocialAiAssistant.tsx', 'utf8');
const modeBridge = readFileSync('src/features/ai/components/WorkSocialAiAssistantWithMode.tsx', 'utf8');

assert.match(assistant, /interface Props \{ profileId: string; mode: AiRoutingMode; accountMode:/);
assert.match(assistant, /export function WorkSocialAiAssistant\(\{ profileId: _profileId, mode, accountMode \}: Props\)/);
assert.match(assistant, /sendAiMessage\(trimmed, conversationIdRef\.current, mode, undefined, onOfflineToken, accountMode\)/);
assert.match(assistant, /confirmAiAction\(action\.id, accountMode\)/);
assert.match(modeBridge, /BaseWorkSocialAiAssistant key=\{\x60\$\{profileId\}:\$\{accountMode\}\x60\} profileId=\{profileId\} mode=\{mode\} accountMode=\{accountMode\}/);
assert.match(modeBridge, /AiChatModeBridge mode=\{mode\} onModeChange=\{setMode\}/);

console.log('AI routing and Account / Work Mode propagation contract passed.');
