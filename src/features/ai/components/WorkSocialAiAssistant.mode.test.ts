import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const assistant = readFileSync('src/features/ai/components/WorkSocialAiAssistant.tsx', 'utf8');
const modeBridge = readFileSync('src/features/ai/components/WorkSocialAiAssistantWithMode.tsx', 'utf8');

assert.match(assistant, /interface Props \{ profileId: string; mode: AiRoutingMode; accountMode:/);
assert.match(assistant, /export function WorkSocialAiAssistant\(\{ profileId: _profileId, mode, accountMode(?:, embedded = false, active = true)? \}: Props\)/);
assert.match(assistant, /const \[open, setOpen\] = useState\(embedded && active\)/);
assert.match(assistant, /sendAiMessage\(trimmed, conversationIdRef\.current, mode, undefined, onOfflineToken, accountMode\)/);
assert.match(assistant, /confirmAiAction\(action\.id, accountMode\)/);
assert.match(modeBridge, /BaseWorkSocialAiAssistant[\s\S]*mode="online"[\s\S]*accountMode=\{accountMode\}[\s\S]*embedded=\{embedded\}[\s\S]*active=\{active\}/);
assert.doesNotMatch(modeBridge, /AiChatModeBridge|\\bOFFLINE\\b|\\bAUTO\\b|Switch to Offline|\\boffline\\b/i);
assert.match(modeBridge, /key=\{\x60\$\{profileId\}:\$\{accountMode\}\x60\}/);

console.log('AI online-only routing and Account / Work Mode propagation contract passed.');
