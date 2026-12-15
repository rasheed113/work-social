import { useEffect, useRef, useState } from 'react';
import {
  confirmAiAction,
  listAiConversations,
  listAiMessages,
  sendAiMessage,
  type AiConversation,
  type AiMessage,
  type AiPendingAction,
} from '../api/workSocialAi';
import type { AiProviderId, AiProviderMode, AiRoutingMode } from '../providers/contracts';
import { offlineAiTrace } from '../runtime/localAiDiagnostics';
import { getUserFacingErrorMessage } from '../../../lib/errors/userFacingError';

interface Props { profileId: string; mode: AiRoutingMode; accountMode: 'salary_person' | 'contract' | 'contractor'; embedded?: boolean; active?: boolean; }
type UiMessage = Pick<AiMessage, 'id' | 'role' | 'content'> & { provider?: AiProviderId; mode?: AiProviderMode };
function readMessageProvenance(message: AiMessage): Pick<UiMessage, 'provider' | 'mode'> { const metadata = message.metadata ?? {}; const provider = metadata.provider === 'local' || metadata.provider === 'gemini' ? metadata.provider : undefined; const mode = metadata.mode === 'offline' || metadata.mode === 'online' ? metadata.mode : undefined; return { provider, mode }; }
type VoiceState = 'IDLE' | 'LISTENING' | 'PROCESSING' | 'SPEAKING' | 'STOPPING';
type SpeechRecognitionLike = {
  lang: string; continuous: boolean; interimResults: boolean;
  onstart: (() => void) | null; onend: (() => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onresult: ((event: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  start: () => void; stop: () => void;
};
type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;
declare global { interface Window { SpeechRecognition?: SpeechRecognitionConstructor; webkitSpeechRecognition?: SpeechRecognitionConstructor; } }

const VOICE_SILENCE_DELAY_MS = 5000;

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(date);
}

function speechLocale(text: string) { return /[\u0600-\u06ff]/.test(text) ? 'ur-PK' : 'en-US'; }
function isVoiceConfirmation(text: string) {
  return /^(?:haan|han|yes|yep|yeah|ok|okay|kar do|kr do|confirm|confirmed|جی ہاں|ہاں|کر دو|کر دیں|ٹھیک ہے|ٹھیک|yes please)\b/i.test(text.trim());
}
function isVoiceCancellation(text: string) {
  return /^(?:nahi|nahin|no|nope|cancel|cancel it|don't|dont|mat karo|مت کرو|نہیں|منسوخ)\b/i.test(text.trim());
}

export function WorkSocialAiAssistant({ profileId: _profileId, mode, accountMode, embedded = false, active = true }: Props) {
  const [open, setOpen] = useState(embedded && active);
  useEffect(() => { if (embedded) setOpen(active); }, [embedded, active]);
  const [conversations, setConversations] = useState<AiConversation[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [pendingActions, setPendingActions] = useState<AiPendingAction[]>([]);
  const [draft, setDraft] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [sending, setSending] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [voiceState, setVoiceState] = useState<VoiceState>('IDLE');
  const [voiceAvailable, setVoiceAvailable] = useState(true);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const endRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef(0);
  const voiceStateRef = useRef<VoiceState>('IDLE');
  const voiceActiveRef = useRef(false);
  const recognitionCtorRef = useRef<SpeechRecognitionConstructor | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const speechRef = useRef<SpeechSynthesisUtterance | null>(null);
  const restartTimerRef = useRef<number | null>(null);
  const voiceSilenceTimerRef = useRef<number | null>(null);
  const voiceTranscriptRef = useRef('');
  const voiceSessionRef = useRef(0);
  const speechTokenRef = useRef(0);
  const conversationIdRef = useRef<string | null>(null);
  const pendingActionsRef = useRef<AiPendingAction[]>([]);
  const sendingRef = useRef(false);
  const streamBufferRef = useRef('');
  const streamFrameRef = useRef<number | null>(null);
  const streamMessageIdRef = useRef<string | null>(null);

  const setVoice = (next: VoiceState) => { voiceStateRef.current = next; setVoiceState(next); };
  useEffect(() => { conversationIdRef.current = conversationId; }, [conversationId]);
  useEffect(() => { pendingActionsRef.current = pendingActions; }, [pendingActions]);
  useEffect(() => { sendingRef.current = sending; }, [sending]);
  useEffect(() => () => { if (streamFrameRef.current !== null) window.cancelAnimationFrame(streamFrameRef.current); }, []);

  useEffect(() => {
    requestRef.current += 1;
    if (streamFrameRef.current !== null) { window.cancelAnimationFrame(streamFrameRef.current); streamFrameRef.current = null; }
    streamMessageIdRef.current = null;
    streamBufferRef.current = '';
    conversationIdRef.current = null;
    pendingActionsRef.current = [];
    sendingRef.current = false;
    setConversationId(null);
    setMessages([]);
    setPendingActions([]);
    setConversations([]);
    setDraft('');
    setSending(false);
    setConfirming(null);
    setError(null);
  }, [accountMode]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoadingHistory(true); setError(null);
    void listAiConversations(accountMode).then((items) => { if (active) setConversations(items); }).catch((reason) => {
      if (active) setError(reason instanceof Error ? reason.message : 'Could not load AI history.');
    }).finally(() => { if (active) setLoadingHistory(false); });
    return () => { active = false; };
  }, [open, _profileId, accountMode]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'auto', block: 'nearest' }); const latest = messages[messages.length - 1]; if (latest?.role === 'assistant') offlineAiTrace('RESPONSE_RENDERED', { provider: latest.provider ?? null, mode: latest.mode ?? null, provenanceKnown: Boolean(latest.provider && latest.mode) }); }, [messages]);

  useEffect(() => {
    const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!Recognition) { setVoiceAvailable(false); return; }
    recognitionCtorRef.current = Recognition;
    return () => {
      voiceActiveRef.current = false; voiceSessionRef.current += 1;
      if (restartTimerRef.current !== null) window.clearTimeout(restartTimerRef.current);
      if (voiceSilenceTimerRef.current !== null) window.clearTimeout(voiceSilenceTimerRef.current);
      restartTimerRef.current = null; voiceSilenceTimerRef.current = null;
      try { recognitionRef.current?.stop(); } catch { /* already stopped */ }
      recognitionRef.current = null; window.speechSynthesis?.cancel(); speechRef.current = null; setVoice('IDLE');
    };
  }, []);
  useEffect(() => () => { window.speechSynthesis?.cancel(); }, []);

  const stopRecognition = () => {
    const current = recognitionRef.current; recognitionRef.current = null;
    if (current) { current.onresult = null; current.onstart = null; current.onerror = null; current.onend = null; try { current.stop(); } catch { /* already stopped */ } }
  };
  const clearRestartTimer = () => { if (restartTimerRef.current !== null) window.clearTimeout(restartTimerRef.current); restartTimerRef.current = null; };
  const clearVoiceSilenceTimer = () => { if (voiceSilenceTimerRef.current !== null) window.clearTimeout(voiceSilenceTimerRef.current); voiceSilenceTimerRef.current = null; };

  const speakVoiceResponse = (text: string, sessionId: number, messageId: string) => {
    if (!voiceActiveRef.current || sessionId !== voiceSessionRef.current) return;
    const clean = text.trim();
    if (!clean) { stopVoiceMode(); return; }
    if (!('speechSynthesis' in window)) { stopVoiceMode(); return; }
    speechTokenRef.current += 1; const token = speechTokenRef.current; window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean); utterance.lang = speechLocale(clean); utterance.rate = 0.96; utterance.pitch = 1;
    speechRef.current = utterance; setSpeakingId(messageId); setVoice('SPEAKING');
    utterance.onstart = () => { if (!voiceActiveRef.current || token !== speechTokenRef.current || sessionId !== voiceSessionRef.current) return; setSpeakingId(messageId); };
    const finish = () => { if (token !== speechTokenRef.current || sessionId !== voiceSessionRef.current) return; speechRef.current = null; setSpeakingId(null); if (voiceActiveRef.current) stopVoiceMode(); else setVoice('IDLE'); };
    utterance.onend = finish; utterance.onerror = finish; window.speechSynthesis.speak(utterance);
  };

  const scheduleListening = (sessionId: number, delay: number) => {
    clearRestartTimer(); if (!voiceActiveRef.current || sessionId !== voiceSessionRef.current) return;
    setVoice('LISTENING'); restartTimerRef.current = window.setTimeout(() => { restartTimerRef.current = null; if (!voiceActiveRef.current || sessionId !== voiceSessionRef.current) return; startListeningSegment(sessionId); }, delay);
  };

  const submitAccumulatedVoice = (sessionId: number) => {
    if (!voiceActiveRef.current || sessionId !== voiceSessionRef.current) return;
    const text = voiceTranscriptRef.current.trim();
    if (!text || sendingRef.current) return;
    clearVoiceSilenceTimer(); clearRestartTimer(); stopRecognition(); voiceTranscriptRef.current = '';
    setDraft(''); setVoice('PROCESSING'); void submitText(text, sessionId, true);
  };

  const armVoiceSilenceTimer = (sessionId: number) => {
    clearVoiceSilenceTimer();
    if (!voiceActiveRef.current || sessionId !== voiceSessionRef.current || !voiceTranscriptRef.current.trim()) return;
    voiceSilenceTimerRef.current = window.setTimeout(() => { voiceSilenceTimerRef.current = null; submitAccumulatedVoice(sessionId); }, VOICE_SILENCE_DELAY_MS);
  };

  const startListeningSegment = (sessionId: number) => {
    const Recognition = recognitionCtorRef.current;
    if (!Recognition || !voiceActiveRef.current || sessionId !== voiceSessionRef.current || recognitionRef.current) return;
    const recognition = new Recognition(); recognitionRef.current = recognition; recognition.lang = 'ur-PK'; recognition.continuous = false; recognition.interimResults = true;
    let segmentFinalHandled = false;
    recognition.onstart = () => { if (!voiceActiveRef.current || sessionId !== voiceSessionRef.current) return; setVoice('LISTENING'); };
    recognition.onresult = (event) => {
      if (!voiceActiveRef.current || sessionId !== voiceSessionRef.current) return;
      let segmentFinal = ''; let interim = '';
      for (let i = 0; i < event.results.length; i += 1) { const result = event.results[i]; const text = result[0]?.transcript ?? ''; if (result.isFinal) segmentFinal += `${text} `; else interim += text; }
      if (segmentFinal.trim() && !segmentFinalHandled) { segmentFinalHandled = true; voiceTranscriptRef.current = `${voiceTranscriptRef.current} ${segmentFinal.trim()}`.trim(); }
      const visible = `${voiceTranscriptRef.current} ${interim}`.trim(); if (visible) setDraft(visible);
      if (visible) armVoiceSilenceTimer(sessionId);
    };
    recognition.onerror = (event) => {
      if (recognitionRef.current === recognition) recognitionRef.current = null;
      if (!voiceActiveRef.current || sessionId !== voiceSessionRef.current) return;
      if (event.error === 'aborted') return;
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') { voiceActiveRef.current = false; clearVoiceSilenceTimer(); setVoice('IDLE'); setError('Microphone permission is required.'); return; }
      if (event.error === 'no-speech') { stopVoiceMode(); return; }
      setError('Voice input could not be heard. Voice Chat will retry.'); scheduleListening(sessionId, 500);
    };
    recognition.onend = () => { if (recognitionRef.current === recognition) recognitionRef.current = null; if (!voiceActiveRef.current || sessionId !== voiceSessionRef.current) return; if (voiceTranscriptRef.current.trim()) armVoiceSilenceTimer(sessionId); else stopVoiceMode(); };
    try { recognition.start(); } catch { if (recognitionRef.current === recognition) recognitionRef.current = null; if (voiceActiveRef.current && sessionId === voiceSessionRef.current) scheduleListening(sessionId, 300); }
  };

  const stopVoiceMode = () => { voiceActiveRef.current = false; voiceSessionRef.current += 1; setVoice('STOPPING'); clearRestartTimer(); clearVoiceSilenceTimer(); stopRecognition(); voiceTranscriptRef.current = ''; speechTokenRef.current += 1; window.speechSynthesis?.cancel(); speechRef.current = null; setSpeakingId(null); setDraft(''); setVoice('IDLE'); };
  const startVoiceMode = () => { if (!voiceAvailable || !recognitionCtorRef.current) { setError('Voice input is not supported by this browser.'); return; } if (voiceActiveRef.current) return; setError(null); voiceTranscriptRef.current = ''; clearVoiceSilenceTimer(); voiceActiveRef.current = true; const sessionId = ++voiceSessionRef.current; setVoice('LISTENING'); scheduleListening(sessionId, 0); };

  async function selectConversation(id: string) {
    if (sending || id === conversationId) return; setError(null);
    try { const items = await listAiMessages(id); setConversationId(id); conversationIdRef.current = id; setMessages(items.filter((item) => item.role === 'user' || item.role === 'assistant').map((item) => ({ id: item.id, role: item.role, content: item.content, ...readMessageProvenance(item) }))); setPendingActions([]); pendingActionsRef.current = []; }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not load that conversation.'); }
  }
  function newConversation() { if (sending) return; setConversationId(null); conversationIdRef.current = null; setMessages([]); setPendingActions([]); pendingActionsRef.current = []; setError(null); setDraft(''); }

  async function submitText(text: string, voiceSessionId?: number, fromVoice = false) {
    const trimmed = text.trim(); if (!trimmed || sendingRef.current) return;
    const activeVoiceSession = fromVoice && voiceActiveRef.current && voiceSessionId === voiceSessionRef.current; const requestId = ++requestRef.current; const assistantId = `assistant-stream-${requestId}`;
    streamBufferRef.current = ''; streamMessageIdRef.current = assistantId;
    setError(null); setSending(true); sendingRef.current = true; setMessages((current) => [...current, { id: `local-${requestId}`, role: 'user', content: trimmed }]);
    const flushStream = () => {
      streamFrameRef.current = null;
      const nextText = streamBufferRef.current;
      const messageId = streamMessageIdRef.current;
      if (!messageId || requestId !== requestRef.current) return;
      setMessages((current) => {
        const index = current.findIndex((message) => message.id === messageId);
        if (index < 0) return [...current, { id: messageId, role: 'assistant', content: nextText }];
        if (current[index].content === nextText) return current;
        const updated = [...current]; updated[index] = { ...updated[index], content: nextText }; return updated;
      });
    };
    const onOfflineToken = (token: string) => {
      if (requestId !== requestRef.current || mode === 'online') return;
      streamBufferRef.current += token;
      if (streamFrameRef.current === null) streamFrameRef.current = window.requestAnimationFrame(flushStream);
    };
    try {
      const reply = await sendAiMessage(trimmed, conversationIdRef.current, mode, undefined, onOfflineToken, accountMode);
      if (requestId !== requestRef.current) return;
      if (streamFrameRef.current !== null) { window.cancelAnimationFrame(streamFrameRef.current); streamFrameRef.current = null; }
      if (typeof reply.message !== 'string' || !reply.message.trim()) throw new Error('Work Social AI returned an empty reply. Please try again.');
      if (reply.provider !== (reply.mode === 'offline' ? 'local' : 'gemini')) throw new Error(`AI response provenance mismatch: provider=${reply.provider}, mode=${reply.mode}`);
      if (mode === 'offline' && (reply.provider !== 'local' || reply.mode !== 'offline')) throw new Error(`OFFLINE_ROUTE_VIOLATION: provider=${reply.provider}, mode=${reply.mode}`);
      setConversationId(reply.conversation_id); conversationIdRef.current = reply.conversation_id;
      setMessages((current) => { const index = current.findIndex((message) => message.id === assistantId); const finalMessage: UiMessage = { id: assistantId, role: 'assistant', content: reply.message, provider: reply.provider, mode: reply.mode }; if (index < 0) return [...current, finalMessage]; const updated = [...current]; updated[index] = finalMessage; return updated; });
      streamMessageIdRef.current = null; streamBufferRef.current = '';
      setPendingActions(reply.pending_actions); pendingActionsRef.current = reply.pending_actions;
      setConversations((current) => { const existing = current.find((item) => item.id === reply.conversation_id); if (existing) return current.map((item) => item.id === existing.id ? { ...item, updated_at: new Date().toISOString() } : item); return [{ id: reply.conversation_id, title: trimmed.slice(0, 80), status: 'active', created_at: new Date().toISOString(), updated_at: new Date().toISOString() }, ...current].slice(0, 30); });
      if (activeVoiceSession) speakVoiceResponse(reply.message, voiceSessionId!, assistantId);
    } catch (reason) { if (requestId === requestRef.current) { if (streamFrameRef.current !== null) { window.cancelAnimationFrame(streamFrameRef.current); streamFrameRef.current = null; } setMessages((current) => current.filter((message) => message.id !== assistantId)); streamMessageIdRef.current = null; streamBufferRef.current = ''; setError(getUserFacingErrorMessage(reason, 'Work Social AI could not complete the request.')); if (activeVoiceSession) stopVoiceMode(); } }
    finally { if (requestId === requestRef.current) { setSending(false); sendingRef.current = false; } }
  }
  async function submit() { const text = draft.trim(); if (!text || sending) return; setDraft(''); if (voiceActiveRef.current) { const sessionId = voiceSessionRef.current; clearRestartTimer(); clearVoiceSilenceTimer(); stopRecognition(); voiceTranscriptRef.current = ''; setVoice('PROCESSING'); await submitText(text, sessionId, true); return; } await submitText(text); }

  async function handleVoiceConfirmation(text: string, sessionId: number) {
    const action = pendingActionsRef.current[0]; if (!action) { await submitText(text, sessionId, true); return; }
    if (isVoiceCancellation(text)) { await submitText(text, sessionId, true); return; }
    if (isVoiceConfirmation(text)) {
      setVoice('PROCESSING');
      try { setConfirming(action.id); const result = await confirmAiAction(action.id, accountMode); if (!result.success) throw new Error('The action was not completed.'); setPendingActions((current) => current.filter((item) => item.id !== action.id)); pendingActionsRef.current = pendingActionsRef.current.filter((item) => item.id !== action.id); const message = 'Done — the confirmed Work Social action was completed successfully.'; const messageId = `confirmed-${action.id}`; setMessages((current) => [...current, { id: messageId, role: 'assistant', content: message }]); speakVoiceResponse(message, sessionId, messageId); }
      catch (reason) { setError(getUserFacingErrorMessage(reason, 'The action could not be confirmed.')); scheduleListening(sessionId, 400); } finally { setConfirming(null); }
      return;
    }
    await submitText(text, sessionId, true);
  }
  async function confirm(action: AiPendingAction) {
    if (confirming || sending) return; setConfirming(action.id); setError(null);
    try { const result = await confirmAiAction(action.id, accountMode); if (!result.success) throw new Error('The action was not completed.'); setPendingActions((current) => current.filter((item) => item.id !== action.id)); pendingActionsRef.current = pendingActionsRef.current.filter((item) => item.id !== action.id); setMessages((current) => [...current, { id: `confirmed-${action.id}`, role: 'assistant', content: 'Done — the confirmed Work Social action was completed successfully.' }]); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'The action could not be confirmed.'); } finally { setConfirming(null); }
  }
  function toggleVoiceMode() { if (voiceActiveRef.current) stopVoiceMode(); else startVoiceMode(); }
  function toggleSpeak(message: UiMessage) {
    if (!('speechSynthesis' in window)) { setError('Speaker playback is not supported by this browser.'); return; }
    if (speakingId === message.id) { speechTokenRef.current += 1; window.speechSynthesis.cancel(); setSpeakingId(null); return; }
    speechTokenRef.current += 1; window.speechSynthesis.cancel(); const utterance = new SpeechSynthesisUtterance(message.content); utterance.lang = speechLocale(message.content); utterance.rate = 0.96; utterance.pitch = 1; utterance.onstart = () => setSpeakingId(message.id); utterance.onend = () => setSpeakingId(null); utterance.onerror = () => setSpeakingId(null); setSpeakingId(message.id); window.speechSynthesis.speak(utterance);
  }

  const voiceLabel = voiceState === 'LISTENING' ? 'Listening…' : voiceState === 'PROCESSING' ? 'Thinking…' : voiceState === 'SPEAKING' ? 'Speaking…' : voiceState === 'STOPPING' ? 'Stopping…' : 'Voice Chat';
  const voiceIcon = voiceState === 'SPEAKING' ? '🔊' : voiceState === 'PROCESSING' ? '⏳' : voiceState === 'LISTENING' ? '●' : '🎙️';

  return (
    <>
      <style>{`
.ws-ai-launcher{position:fixed;right:20px;bottom:84px;z-index:1500;width:44px;height:44px;display:grid;place-items:center;border:1px solid #1D4ED8;border-radius:12px;background:#2563EB;color:#fff;font:700 20px/1 var(--font,'Poppins',sans-serif);cursor:pointer;box-shadow:0 6px 18px rgba(37,99,235,.22);transition:transform .18s ease,box-shadow .18s ease}
.ws-ai-launcher:hover{transform:translateY(-2px);background:#1D4ED8}
.ws-ai-panel{position:fixed;right:20px;bottom:144px;z-index:1499;width:min(920px,calc(100vw - 40px));height:min(720px,calc(100dvh - 184px));display:grid;grid-template-columns:224px minmax(0,1fr);overflow:hidden;box-sizing:border-box;border:1px solid #E5E7EB;border-radius:12px;background:#FFFFFF;color:#111827;font-family:var(--font,'Poppins',sans-serif);box-shadow:0 18px 48px rgba(17,24,39,.16)}
.ws-ai-panel.embedded{position:relative;inset:auto;width:100%;height:100%;min-height:420px;max-height:none;z-index:1;border:0;border-radius:0;box-shadow:none}.ws-ai-panel *{box-sizing:border-box}
.ws-ai-history{min-width:0;min-height:0;border-right:1px solid #E5E7EB;padding:16px 12px;overflow:auto;background:#F8F9FA}
.ws-ai-history-title{font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#4B5563;margin:2px 8px 12px}
.ws-ai-new{width:100%;min-height:40px;padding:9px 11px;margin-bottom:12px;border:1px solid #BFDBFE;border-radius:8px;background:#EFF6FF;color:#1D4ED8;font:600 12px/1.3 var(--font,'Poppins',sans-serif);cursor:pointer;text-align:left}
.ws-ai-new:hover{background:#DBEAFE}
.ws-ai-conversation{display:block;width:100%;min-height:42px;padding:9px 10px;margin:4px 0;border:1px solid transparent;border-radius:8px;background:transparent;color:#374151;font:500 12px/1.4 var(--font,'Poppins',sans-serif);text-align:left;cursor:pointer;overflow:hidden}
.ws-ai-conversation:hover{background:#F3F4F6}
.ws-ai-conversation.active{background:#EFF6FF;border-color:#BFDBFE;color:#1D4ED8}
.ws-ai-conversation-title{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;font-weight:600}
.ws-ai-conversation-date{display:block;margin-top:3px;font-size:10px;color:#6B7280}
.ws-ai-main{min-width:0;min-height:0;display:flex;flex-direction:column;height:100%;overflow:hidden;background:#FFFFFF}
.ws-ai-header{position:relative;display:flex;align-items:center;gap:10px;flex:0 0 auto;min-height:68px;padding:12px 16px;border-bottom:1px solid #E5E7EB;background:#FFFFFF;color:#111827}
.ws-ai-orb{width:38px;height:38px;display:grid;place-items:center;flex:0 0 38px;border-radius:8px;background:#2563EB;color:#FFFFFF;font-size:16px}
.ws-ai-header-copy{min-width:0;flex:1}
.ws-ai-header-title{font-weight:700;font-size:14px;line-height:1.35;color:#111827}
.ws-ai-header-sub{font-size:11px;line-height:1.4;color:#6B7280;margin-top:3px}
.ws-ai-close{width:36px;height:36px;flex:0 0 36px;border:1px solid transparent;border-radius:8px;background:transparent;color:#4B5563;font:400 22px/1 var(--font,'Poppins',sans-serif);cursor:pointer;padding:0}
.ws-ai-close:hover{border-color:#E5E7EB;background:#F8F9FA;color:#111827}
.ws-ai-panel button:focus-visible,.ws-ai-input:focus-visible{outline:2px solid #2563EB;outline-offset:2px}
.ws-ai-new:disabled,.ws-ai-conversation:disabled,.ws-ai-speaker:disabled,.ws-ai-voice:disabled,.ws-ai-send:disabled{cursor:not-allowed}
.ws-ai-messages:focus-visible{outline:2px solid #2563EB;outline-offset:-2px}

.ws-ai-messages{flex:1 1 auto;min-height:0;overflow:auto;padding:20px;display:flex;flex-direction:column;gap:14px;overscroll-behavior:contain;background:#F8F9FA}
.ws-ai-welcome{width:min(100%,560px);margin:auto;text-align:center;padding:28px 20px}
.ws-ai-welcome h2{margin:0 0 8px;font-size:21px;line-height:1.3;font-weight:700;letter-spacing:-.02em;color:#111827}
.ws-ai-welcome p{margin:0;color:#4B5563;font-size:13px;line-height:1.7}
.ws-ai-message-row{align-self:flex-start;width:fit-content;max-width:min(82%,680px);display:flex;flex-direction:column;align-items:flex-start;gap:6px;min-width:0}
.ws-ai-bubble{max-width:100%;padding:11px 14px;border-radius:12px;font-size:14px;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere;word-break:normal}
.ws-ai-bubble.user{align-self:flex-end;margin-left:auto;background:#2563EB;color:#FFFFFF!important;-webkit-text-fill-color:#FFFFFF!important;border:1px solid #1D4ED8;border-bottom-right-radius:4px}
.ws-ai-bubble.assistant{display:block;min-height:22px;background:#FFFFFF;border:1px solid #E5E7EB;color:#111827!important;-webkit-text-fill-color:#111827!important;opacity:1!important;visibility:visible!important;font-size:14px!important;line-height:1.7!important;font-weight:400;border-bottom-left-radius:4px;box-shadow:0 1px 3px rgba(17,24,39,.06)}
.ws-ai-bubble-text{display:block;min-height:1em;color:#111827!important;-webkit-text-fill-color:#111827!important;opacity:1!important;visibility:visible!important;white-space:pre-wrap;overflow-wrap:anywhere;font:400 14px/1.7 var(--font,'Poppins',sans-serif)}
.ws-ai-provenance{display:inline-flex;align-items:center;gap:6px;margin-left:2px;padding:4px 8px;border:1px solid #BFDBFE;border-radius:999px;background:#EFF6FF;color:#1D4ED8;font-size:10px;font-weight:600}
.ws-ai-speaker{display:inline-flex;align-items:center;gap:6px;min-height:32px;margin-left:2px;padding:5px 9px;border:1px solid #E5E7EB;border-radius:8px;background:#FFFFFF;color:#4B5563;font:500 11px/1.2 var(--font,'Poppins',sans-serif);cursor:pointer}
.ws-ai-speaker:hover,.ws-ai-speaker.playing{color:#1D4ED8;border-color:#BFDBFE;background:#EFF6FF}
.ws-ai-action{align-self:flex-start;width:min(90%,620px);padding:14px;border:1px solid #FDE68A;border-radius:12px;background:#FFFBEB;color:#78350F}
.ws-ai-action-title{font-size:10px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#92400E}
.ws-ai-action-summary{margin:7px 0 12px;white-space:pre-wrap;font-size:13px;line-height:1.6;color:#1F2937}
.ws-ai-confirm{min-height:36px;border:1px solid #B45309;border-radius:8px;padding:7px 11px;background:#B45309;color:#FFFFFF;font:600 12px/1.2 var(--font,'Poppins',sans-serif);cursor:pointer}
.ws-ai-confirm:hover:not(:disabled){background:#92400E}
.ws-ai-confirm:disabled{opacity:.55;cursor:wait}
.ws-ai-error{flex:0 0 auto;display:flex;align-items:flex-start;gap:8px;margin:0 16px 10px;padding:11px 13px;border:1px solid #FDE68A;border-radius:10px;background:#FFFBEB;color:#78350F;font-size:12px;line-height:1.55}
.ws-ai-composer{display:flex;flex:0 0 auto;min-height:68px;width:100%;position:relative;z-index:2;gap:8px;padding:12px 14px;border-top:1px solid #E5E7EB;background:#FFFFFF}
.ws-ai-input-wrap{display:flex;align-items:flex-end;min-width:0;flex:1 1 auto;gap:5px;padding:4px 6px;border:1px solid #D1D5DB;border-radius:8px;background:#FFFFFF}
.ws-ai-input-wrap:focus-within{border-color:#2563EB;box-shadow:0 0 0 3px rgba(37,99,235,.12)}
.ws-ai-input{display:block;min-width:0;min-height:42px;flex:1 1 auto;resize:none;max-height:120px;padding:9px 8px;border:0!important;outline:none!important;background:transparent!important;color:#111827!important;-webkit-text-fill-color:#111827!important;font:400 14px/1.5 var(--font,'Poppins',sans-serif)}
.ws-ai-input::placeholder{color:#6B7280!important;-webkit-text-fill-color:#6B7280!important;opacity:1}
.ws-ai-voice{width:38px;height:38px;flex:0 0 38px;border:1px solid transparent;border-radius:8px;background:transparent;color:#4B5563;font-size:17px;cursor:pointer;display:grid;place-items:center}
.ws-ai-voice:hover{border-color:#E5E7EB;background:#F8F9FA;color:#1F2937}
.ws-ai-voice.listening{background:#ECFDF5;border-color:#A7F3D0;color:#047857;animation:ws-ai-mic-pulse 1.2s infinite}
.ws-ai-voice.processing{background:#EFF6FF;border-color:#BFDBFE;color:#1D4ED8}
.ws-ai-voice.speaking{background:#F5F3FF;border-color:#DDD6FE;color:#6D28D9}
.ws-ai-voice:disabled{opacity:.45;cursor:not-allowed}
.ws-ai-send{width:44px;min-width:44px;min-height:44px;flex:0 0 44px;border:1px solid #1D4ED8;border-radius:8px;background:#2563EB;color:#FFFFFF;font:700 17px/1 var(--font,'Poppins',sans-serif);cursor:pointer}
.ws-ai-send:hover:not(:disabled){background:#1D4ED8}
.ws-ai-send:disabled{opacity:.48;cursor:not-allowed}
.ws-ai-voice-status{position:absolute;left:16px;bottom:68px;padding:6px 10px;border:1px solid #BFDBFE;border-radius:8px;background:#EFF6FF;color:#1E40AF;font-size:11px;font-weight:600;box-shadow:0 4px 12px rgba(15,23,42,.08)}
.ws-ai-loading{align-self:flex-start;display:inline-flex;align-items:center;gap:4px;color:#1D4ED8;background:#EFF6FF;border:1px solid #BFDBFE;border-radius:999px;font-size:12px;font-weight:600;padding:8px 12px}
.ws-ai-dot{display:inline-block;color:#2563EB;animation:ws-ai-pulse 1s infinite}
.ws-ai-dot:nth-child(2){animation-delay:.15s}.ws-ai-dot:nth-child(3){animation-delay:.3s}
@keyframes ws-ai-pulse{50%{opacity:.28}}@keyframes ws-ai-mic-pulse{50%{transform:scale(.94);opacity:.72}}
@media(max-width:760px){.ws-ai-panel{right:10px;bottom:calc(78px + env(safe-area-inset-bottom));width:calc(100vw - 20px);height:calc(100dvh - 102px - env(safe-area-inset-bottom));grid-template-columns:1fr;border-radius:12px}.ws-ai-history{display:none}.ws-ai-launcher{right:14px;bottom:calc(76px + env(safe-area-inset-bottom))}.ws-ai-message-row{max-width:90%}.ws-ai-messages{padding:16px 12px;gap:12px}.ws-ai-composer{min-height:64px;padding:9px}.ws-ai-input{min-height:42px}.ws-ai-send{width:44px;min-width:44px;flex-basis:44px}}
@media(max-width:380px){.ws-ai-header{gap:7px;padding:10px}.ws-ai-header-sub{font-size:10px}.ws-ai-messages{padding:12px 9px}.ws-ai-bubble,.ws-ai-bubble-text{font-size:13px}.ws-ai-composer{gap:6px;padding:8px}.ws-ai-voice{width:34px;flex-basis:34px}}
@media(prefers-reduced-motion:reduce){.ws-ai-panel *,.ws-ai-panel *::before,.ws-ai-panel *::after{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.001ms!important;scroll-behavior:auto!important}}
`}</style>
      {!embedded && <button className="ws-ai-launcher" type="button" aria-label={open ? 'Close Work Social AI' : 'Open Work Social AI'} onClick={() => setOpen((value) => !value)}>{open ? '×' : '✦'}</button>}
      {open && <section className={`ws-ai-panel${embedded ? ' embedded' : ''}`} aria-label="Work Social AI Assistant">
        <aside className="ws-ai-history"><div className="ws-ai-history-title">Conversations</div><button className="ws-ai-new" type="button" onClick={newConversation}>＋ New conversation</button>{loadingHistory ? <div style={{ fontSize: 11, color: '#64748b', padding: 8 }}>Loading history…</div> : null}{conversations.map((item) => <button key={item.id} className={`ws-ai-conversation${item.id === conversationId ? ' active' : ''}`} type="button" onClick={() => void selectConversation(item.id)}><span className="ws-ai-conversation-title">{item.title || 'Untitled conversation'}</span><span className="ws-ai-conversation-date">{formatDate(item.updated_at)}</span></button>)}</aside>
        <div className="ws-ai-main"><header className="ws-ai-header"><div className="ws-ai-orb">✦</div><div className="ws-ai-header-copy"><div className="ws-ai-header-title">Work Social AI</div><div className="ws-ai-header-sub">Authenticated · private to your Work Social account</div></div>{!embedded && <button className="ws-ai-close" type="button" aria-label="Close" onClick={() => setOpen(false)}>×</button>}</header>
          <div className="ws-ai-messages">
            {!messages.length && !sending ? <div className="ws-ai-welcome"><h2>Your work companion.</h2><p>Ask about your profile, posts, notifications, or Work Identity entries. AI can prepare consequential actions for your confirmation before anything is written.</p></div> : null}
            {messages.map((message) => message.role === 'assistant' ? <div className="ws-ai-message-row" key={message.id}><div className="ws-ai-bubble assistant" aria-label="Work Social AI reply"><span className="ws-ai-bubble-text">{message.content}</span></div>{message.provider && message.mode ? <span className="ws-ai-provenance" aria-label={`Generated by ${message.provider === 'local' ? 'Local Wllama' : 'WS AI'} in ${message.mode} mode`}>{message.provider === 'local' ? 'Local Wllama' : 'WS AI'} · {message.mode === 'offline' ? 'Offline' : 'Online'}</span> : null}<button className={`ws-ai-speaker${speakingId === message.id ? ' playing' : ''}`} type="button" onClick={() => toggleSpeak(message)} aria-label={speakingId === message.id ? 'Stop reading this reply' : 'Read this reply aloud'}>{speakingId === message.id ? '■' : '🔊'} <span>{speakingId === message.id ? 'Stop' : 'Listen'}</span></button></div> : <div key={message.id} className="ws-ai-bubble user">{message.content}</div>)}
            {pendingActions.map((action) => <div className="ws-ai-action" key={action.id}><div className="ws-ai-action-title">Confirmation required</div><div className="ws-ai-action-summary">{action.display_summary}</div><button className="ws-ai-confirm" type="button" disabled={confirming !== null || sending} onClick={() => void confirm(action)}>{confirming === action.id ? 'Confirming…' : 'Confirm action'}</button></div>)}
            {sending ? <div className="ws-ai-loading">Work Social AI is thinking <span className="ws-ai-dot">·</span><span className="ws-ai-dot">·</span><span className="ws-ai-dot">·</span></div> : null}<div ref={endRef} />
          </div>
          {error ? <div className="ws-ai-error" role="alert">{error}</div> : null}
          <form className="ws-ai-composer" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
            <div className="ws-ai-input-wrap"><textarea className="ws-ai-input" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Ask Work Social AI…" maxLength={12000} rows={1} disabled={sending} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void submit(); } }} /><button className={`ws-ai-voice${voiceState === 'LISTENING' ? ' listening' : voiceState === 'PROCESSING' ? ' processing' : voiceState === 'SPEAKING' ? ' speaking' : ''}`} type="button" disabled={!voiceAvailable || voiceState === 'STOPPING'} onClick={toggleVoiceMode} aria-pressed={voiceState !== 'IDLE'} aria-label={voiceActiveRef.current ? `Voice Chat ${voiceLabel}` : 'Start Voice Chat'} title={voiceAvailable ? voiceLabel : 'Voice input is not supported'}>{voiceIcon}</button></div>
            <button className="ws-ai-send" type="submit" disabled={sending || !draft.trim()} aria-label="Send">➤</button>
            {voiceState !== 'IDLE' ? <div className="ws-ai-voice-status" role="status">Voice Chat · {voiceLabel}</div> : null}
          </form>
        </div>
      </section>}
    </>
  );
}
