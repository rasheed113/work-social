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


assert.match(assistant, /if \(voiceActiveRef\.current\) stopVoiceMode\(\); else setVoice\('IDLE'\)/);
assert.match(assistant, /if \(event\.error === 'no-speech'\) \{ stopVoiceMode\(\); return; \}/);
assert.match(assistant, /if \(voiceTranscriptRef\.current\.trim\(\)\) armVoiceSilenceTimer\(sessionId\); else stopVoiceMode\(\)/);
assert.match(assistant, /if \(voiceActiveRef\.current\) \{ const sessionId = voiceSessionRef\.current; clearRestartTimer\(\); clearVoiceSilenceTimer\(\); stopRecognition\(\); voiceTranscriptRef\.current = ''; setVoice\('PROCESSING'\); await submitText\(text, sessionId, true\); return; \}/);

console.log('AI online-only routing, account-mode propagation, and voice-stop lifecycle contracts passed.');
