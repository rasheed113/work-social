import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '../../lib/supabase/client';
import { showBrowserNotification, startCallRingtone, stopCallRingtone } from '../services/notificationAudio';

type Kind = 'audio' | 'video';
type Profile = { id: string; display_name: string | null; avatar_url: string | null };
type Signal = { callId: string; from: string; to: string; kind: Kind; type: 'offer' | 'answer' | 'ice' | 'hangup' | 'reject'; sdp?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit; conversationId: string };

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
    { urls: 'stun:stun.cloudflare.com:3478' },
    { urls: 'turn:openrelay.metered.ca:80', username: 'openrelayproject', credential: 'openrelayproject' },
    { urls: 'turn:openrelay.metered.ca:443', username: 'openrelayproject', credential: 'openrelayproject' },
    { urls: 'turn:openrelay.metered.ca:443?transport=tcp', username: 'openrelayproject', credential: 'openrelayproject' },
  ],
};

const CALL_TIMEOUT_MS = 60_000;
const Icon = ({ t }: { t: string }) => <svg aria-hidden="true" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
 {t==='phone'||t==='end'?<><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.2 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.9.34 1.78.65 2.62a2 2 0 0 1-.45 2.11L8 9.76a16 16 0 0 0 6 6l1.31-1.31a2 2 0 0 1 2.11-.45c.84.31 1.72.53 2.62.65A2 2 0 0 1 22 16.92Z" transform={t==='end'?'rotate(135 12 12)':undefined}/></>:null}
 {t==='video'?<><rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3z"/></>:null}
 {t==='mic'?<><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5m-4 0h8"/></>:null}
 {t==='camera'?<><rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3z"/></>:null}
 {t==='camera-switch'?<><path d="M20 7h-5l2-2"/><path d="M15 5l2 2-2 2"/><path d="M4 17h5l-2 2"/><path d="M9 19l-2-2 2-2"/><rect x="7" y="9" width="10" height="6" rx="1.5"/></>:null}
 {t==='speaker'?<><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7m3-10a9 9 0 0 1 0 13"/></>:null}
 </svg>;
async function updateCallSession(callId:string,status:'connected'|'missed'|'rejected'|'ended'|'failed',extra:Record<string,unknown>={}) {
  // The database lifecycle trigger makes terminal states immutable. Constrain
  // the UPDATE itself so late ICE/peer events cannot race a finished call.
  let query = supabase.from('call_sessions').update({status,...extra}).eq('call_id',callId);
  query = status === 'connected' ? query.eq('status','ringing') : query.in('status',['ringing','connected']);
  const {error}=await query;
  if(error) console.warn('[Work Social] call history update failed:',error.message);
}

export function StableInboxCallControls({ profileId }: { profileId: string }) {
  const [cid, setCid] = useState<string | null>(() => new URLSearchParams(location.search).get('conversation'));
  const [peer, setPeer] = useState<Profile | null>(null);
  const [incoming, setIncoming] = useState<Signal | null>(null);
  const [active, setActive] = useState<{ id: string; kind: Kind; outgoing: boolean } | null>(null);
  const [connected, setConnected] = useState(false);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [speaker, setSpeaker] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [header, setHeader] = useState<HTMLElement | null>(null);

  const peerRef = useRef<Profile | null>(null);
  const activeRef = useRef(active);
  const incomingRef = useRef(incoming);
  const cidRef = useRef(cid);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localRef = useRef<MediaStream | null>(null);
  const remoteRef = useRef<MediaStream | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);
  const timerRef = useRef<number | null>(null);
  const seenRef = useRef(new Set<string>());
  const acceptingCallRef = useRef<string | null>(null);
  const expiredIncomingCallIdsRef = useRef(new Set<string>());
  const signalChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const outboundChannelsRef = useRef(new Map<string, ReturnType<typeof supabase.channel>>());
  const outboundReadyRef = useRef(new Map<string, Promise<void>>());

  useEffect(() => { peerRef.current = peer; }, [peer]);
  useEffect(() => { activeRef.current = active; }, [active]);
  useEffect(() => { incomingRef.current = incoming; }, [incoming]);
  useEffect(() => {
    const fullscreen = !!active || !!incoming;
    document.body.classList.toggle('ws-call-fullscreen-active', fullscreen);
    return () => document.body.classList.remove('ws-call-fullscreen-active');
  }, [active, incoming]);
  useEffect(() => { cidRef.current = cid; }, [cid]);

  useEffect(() => {
    const find = () => setHeader(document.querySelector('.premium-chat-page section>header'));
    find();
    const observer = new MutationObserver(find);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  const stopMedia = useCallback(() => {
    localRef.current?.getTracks().forEach(t => t.stop());
    localRef.current = null;
    remoteRef.current = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteAudioRef.current) remoteAudioRef.current.srcObject = null;
  }, []);

  const cleanup = useCallback(() => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = null;
    activeRef.current = null;
    incomingRef.current = null;
    stopCallRingtone();
    pcRef.current?.close();
    pcRef.current = null;
    stopMedia();
    pendingIceRef.current = [];
    setActive(null);
    setIncoming(null);
    setConnected(false);
    setMuted(false);
    setCameraOff(false);
    setSpeaker(false);
  }, [stopMedia]);

  const loadPeer = useCallback(async (id: string) => {
    const { data } = await supabase.from('profiles').select('id,display_name,avatar_url').eq('id', id).maybeSingle();
    return data as Profile | null;
  }, []);

  const getOutboundChannel = useCallback(async (recipientId: string) => {
    const existing = outboundChannelsRef.current.get(recipientId);
    if (existing) {
      const pending = outboundReadyRef.current.get(recipientId);
      if (pending) await pending;
      return existing;
    }
    const channel = supabase.channel(`call-signals:${recipientId}`);
    outboundChannelsRef.current.set(recipientId, channel);
    const readyPromise = new Promise<void>((resolve, reject) => {
      channel.subscribe(status => {
        if (status === 'SUBSCRIBED') resolve();
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') reject(new Error(`Call signaling channel ${status.toLowerCase()}`));
      });
    });
    outboundReadyRef.current.set(recipientId, readyPromise);
    try { await readyPromise; return channel; }
    catch (e) {
      outboundChannelsRef.current.delete(recipientId);
      outboundReadyRef.current.delete(recipientId);
      void supabase.removeChannel(channel);
      throw e;
    }
  }, []);

  const send = useCallback(async (s: Signal) => {
    const channel = await getOutboundChannel(s.to);
    const broadcastResult = await channel.send({ type: 'broadcast', event: 'call-signal', payload: s });
    if (broadcastResult !== 'ok') throw new Error(`Call signaling channel failed: ${broadcastResult}`);
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) throw new Error('Authenticated session is unavailable for calling');
    if (authData.user.id !== s.from) throw new Error('Authenticated caller identity does not match the call session');
    const { error: dbError } = await supabase.from('call_signals').insert({ call_id: s.callId, conversation_id: s.conversationId, sender_id: authData.user.id, recipient_id: s.to, kind: s.kind, signal_type: s.type, sdp: s.sdp ?? null, candidate: s.candidate ?? null });
    if (dbError) console.warn('[Work Social] call signal persistence failed:', dbError.message);
    else if (s.type === 'offer') {
      void supabase.functions.invoke('call-push-dispatch', { body: { call_id: s.callId } })
        .then(({ error }) => { if (error) console.warn('[Work Social] incoming-call push dispatch failed:', error.message); })
        .catch(error => console.warn('[Work Social] incoming-call push dispatch failed:', error));
    }
  }, [getOutboundChannel]);

  const receive = useCallback(async (row: any) => {
    const s: Signal = row && row.callId ? row as Signal : { callId: row.call_id, from: row.sender_id, to: row.recipient_id, kind: row.kind, type: row.signal_type, sdp: row.sdp || undefined, candidate: row.candidate || undefined, conversationId: row.conversation_id };
    if (s.to !== profileId || s.from === profileId || !s.callId) return;
    const createdAt = row?.created_at;
    if (createdAt && Date.now() - new Date(createdAt).getTime() > CALL_TIMEOUT_MS) return;
    const signalPayloadKey = s.type === 'ice' ? JSON.stringify(s.candidate ?? {}) : s.type === 'offer' || s.type === 'answer' ? JSON.stringify(s.sdp ?? {}) : '';
    const key = `${s.callId}:${s.from}:${s.type}:${signalPayloadKey}`;
    if (seenRef.current.has(key)) return;
    seenRef.current.add(key);
    try {
      if (s.type === 'offer' && s.sdp) {
        if (expiredIncomingCallIdsRef.current.has(s.callId)) return;
        if (activeRef.current || incomingRef.current) return;
        const p = peerRef.current?.id === s.from ? peerRef.current : await loadPeer(s.from);
        if (!p) throw new Error('Caller profile could not be loaded');
        if (expiredIncomingCallIdsRef.current.has(s.callId)) return;
        peerRef.current = p; setPeer(p); setCid(s.conversationId);
        setError(null); setIncoming(s); startCallRingtone();
        timerRef.current = window.setTimeout(() => {
          if (incomingRef.current?.callId !== s.callId) return;
          expiredIncomingCallIdsRef.current.add(s.callId);
          void updateCallSession(s.callId,'missed',{ended_at:new Date().toISOString()});
          cleanup();
          setError('Incoming call timed out.');
        }, CALL_TIMEOUT_MS);
        showBrowserNotification(`Incoming ${s.kind === 'video' ? 'video' : 'voice'} call`, `${p.display_name?.trim() || 'Someone'} is calling you`, `call:${s.callId}`);
        return;
      }
      if ((s.type === 'hangup' || s.type === 'reject') && (activeRef.current?.id === s.callId || incomingRef.current?.callId === s.callId)) { void updateCallSession(s.callId,s.type==='reject'?'rejected':'ended',{ended_at:new Date().toISOString()}); cleanup(); return; }
      if (s.type === 'answer' && s.sdp && activeRef.current?.id === s.callId && pcRef.current) {
        const pc = pcRef.current;
        // The answer is delivered over both Realtime broadcast and the persisted
        // signal row. Apply it only once, while this peer still has a local offer.
        // A second delivery arrives after the first answer moves signalingState
        // to "stable" and must be ignored rather than surfaced as a call error.
        if (pc.signalingState !== 'have-local-offer' || pc.remoteDescription) return;
        await pc.setRemoteDescription(s.sdp);
        for (const c of pendingIceRef.current.splice(0)) await pc.addIceCandidate(c);
        return;
      }
      if (s.type === 'ice' && s.candidate && (activeRef.current?.id === s.callId || incomingRef.current?.callId === s.callId)) {
        if (pcRef.current?.remoteDescription) await pcRef.current.addIceCandidate(s.candidate); else pendingIceRef.current.push(s.candidate);
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Signaling error'); }
  }, [cleanup, loadPeer, profileId]);

  useEffect(() => {
    let alive = true;
    const channel = supabase.channel(`call-signals:${profileId}`).on('broadcast', { event: 'call-signal' }, payload => void receive(payload.payload)).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'call_signals', filter: `recipient_id=eq.${profileId}` }, payload => void receive(payload.new));
    signalChannelRef.current = channel;
    const recoverPendingOffers = async () => {
      const since = new Date(Date.now() - CALL_TIMEOUT_MS).toISOString();
      const { data, error } = await supabase.from('call_signals')
        .select('id,call_id,conversation_id,sender_id,recipient_id,kind,signal_type,sdp,candidate,created_at')
        .eq('recipient_id', profileId).eq('signal_type', 'offer')
        .gte('created_at', since).order('created_at', { ascending: false }).limit(5);
      if (error) { console.warn('[Work Social] pending incoming calls could not be recovered:', error.message); return; }
      if (alive) for (const row of data ?? []) void receive(row);
    };
    channel.subscribe(status => {
      if (!alive) return;
      setReady(status === 'SUBSCRIBED');
      if (status === 'SUBSCRIBED') void recoverPendingOffers();
    });
    return () => { alive = false; setReady(false); signalChannelRef.current = null; for (const channel of outboundChannelsRef.current.values()) void supabase.removeChannel(channel); outboundChannelsRef.current.clear(); outboundReadyRef.current.clear(); void supabase.removeChannel(channel); };
  }, [profileId, receive]);

  useEffect(() => {
    const sync = () => setCid(new URLSearchParams(location.search).get('conversation'));
    addEventListener('popstate', sync); addEventListener('work-social:navigation', sync); addEventListener('work-social-location', sync); sync();
    return () => { removeEventListener('popstate', sync); removeEventListener('work-social:navigation', sync); removeEventListener('work-social-location', sync); };
  }, []);

  useEffect(() => {
    let off = false;
    (async () => {
      if (!cid) { setPeer(null); return; }
      const { data, error: e } = await supabase.from('conversation_members').select('profile_id').eq('conversation_id', cid).neq('profile_id', profileId).limit(1);
      if (e) { if (!off) setError(e.message); return; }
      const id = data?.[0]?.profile_id;
      if (!id) { if (!off) setError('This conversation has no callable contact'); return; }
      const p = await loadPeer(id); if (!off) setPeer(p);
    })();
    return () => { off = true; };
  }, [cid, profileId, loadPeer]);

  const setup = async (kind: Kind, id: string, conversationId: string, target: Profile, offer?: RTCSessionDescriptionInit) => {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) throw new Error('Calling requires HTTPS and microphone/camera permission');
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: kind === 'video' }); }
    catch (e) {
      const name = e instanceof DOMException ? e.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') throw new Error('Microphone/camera permission was denied. Allow microphone access and try again.');
      if (name === 'NotFoundError') throw new Error(kind === 'video' ? 'No microphone/camera was found on this device.' : 'No microphone was found on this device.');
      throw new Error(e instanceof Error ? e.message : 'Could not access microphone/camera');
    }
    localRef.current = stream;
    const pc = new RTCPeerConnection(RTC_CONFIG); pcRef.current = pc; remoteRef.current = new MediaStream();
    stream.getTracks().forEach(track => pc.addTrack(track, stream));
    pc.ontrack = event => { remoteRef.current = event.streams[0] || remoteRef.current!; if (remoteVideoRef.current) { remoteVideoRef.current.srcObject = remoteRef.current; void remoteVideoRef.current.play().catch(() => undefined); } if (remoteAudioRef.current) { remoteAudioRef.current.srcObject = remoteRef.current; void remoteAudioRef.current.play().catch(() => undefined); } setConnected(true); };
    pc.onicecandidate = event => { if (event.candidate) void send({ callId: id, from: profileId, to: target.id, kind, type: 'ice', candidate: event.candidate.toJSON(), conversationId }).catch(e => setError(e instanceof Error ? e.message : 'ICE signaling failed')); };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'connected') { setConnected(true); void updateCallSession(id,'connected',{connected_at:new Date().toISOString()}); setError(null); if (timerRef.current !== null) window.clearTimeout(timerRef.current); timerRef.current = null; } else if (pc.connectionState === 'failed') { setError('Call connection failed: ICE could not establish a network path.'); void updateCallSession(id,'failed',{ended_at:new Date().toISOString()}); } else if (pc.connectionState === 'disconnected') setError('Call network disconnected. Trying to recover…'); };
    pc.oniceconnectionstatechange = () => { if (pc.iceConnectionState === 'failed') setError('ICE failed. TURN relay could not establish a network path.'); };
    if (offer) await pc.setRemoteDescription(offer);
    for (const c of pendingIceRef.current.splice(0)) await pc.addIceCandidate(c);
    if (kind === 'video' && localVideoRef.current) localVideoRef.current.srcObject = stream;
    if (!offer) { const o = await pc.createOffer(); await pc.setLocalDescription(o); const local = pc.localDescription; if (!local) throw new Error('WebRTC local offer was not created'); await send({ callId: id, from: profileId, to: target.id, kind, type: 'offer', sdp: { type: local.type, sdp: local.sdp || '' }, conversationId }); }
  };

  const start = async (kind: Kind) => {
    const target = peerRef.current; const conversationId = cidRef.current;
    if (!target || !conversationId || activeRef.current || incomingRef.current || !ready) return;
    const id = crypto.randomUUID(); setError(null); const { error: historyError } = await supabase.from('call_sessions').insert({ call_id:id, conversation_id:conversationId, caller_id:profileId, recipient_id:target.id, kind, status:'ringing' }); if (historyError) { setError('Call history could not be saved; call not started: '+historyError.message); return; } activeRef.current = { id, kind, outgoing: true }; setActive(activeRef.current); try { await setup(kind, id, conversationId, target); timerRef.current = window.setTimeout(() => { if (activeRef.current?.id === id && pcRef.current?.connectionState !== 'connected') { setError('No connection established after '+(CALL_TIMEOUT_MS/1000)+' seconds.'); void updateCallSession(id,'missed',{ended_at:new Date().toISOString()}); cleanup(); } }, CALL_TIMEOUT_MS); } catch (e) { setError(e instanceof Error ? e.message : 'Could not start call'); void updateCallSession(id,'failed',{ended_at:new Date().toISOString()}); pcRef.current?.close(); pcRef.current = null; stopMedia(); setConnected(false); activeRef.current = null; setActive(null); }
  };

  const accept = async () => {
    const s = incomingRef.current;
    const target = peerRef.current;
    if (!s || !target || acceptingCallRef.current === s.callId) return;

    // Keep the incoming-call UI alive until media permission, WebRTC setup,
    // and the answer signal all succeed. Notification-click auto-answer can
    // lose browser media permission context; the user must still be able to
    // tap Accept in the app instead of the call disappearing.
    acceptingCallRef.current = s.callId;
    // Stop the incoming ringtone as soon as the user accepts. If setup fails,
    // the catch path below restores it while the incoming call is still active.
    stopCallRingtone();
    setError(null);
    try {
      await setup(s.kind, s.callId, s.conversationId, target, s.sdp);
      if (incomingRef.current?.callId !== s.callId || !pcRef.current) {
        throw new Error('Incoming call is no longer active');
      }

      const pc = pcRef.current;
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      const local = pc.localDescription;
      if (!local) throw new Error('WebRTC local answer was not created');
      if (incomingRef.current?.callId !== s.callId) {
        throw new Error('Incoming call ended before answer was sent');
      }

      await send({
        callId: s.callId,
        from: profileId,
        to: s.from,
        kind: s.kind,
        type: 'answer',
        sdp: { type: local.type, sdp: local.sdp || '' },
        conversationId: s.conversationId,
      });

      if (incomingRef.current?.callId !== s.callId || !pcRef.current) {
        throw new Error('Incoming call ended before answer completed');
      }

      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = null;
      incomingRef.current = null;
      activeRef.current = { id: s.callId, kind: s.kind, outgoing: false };
      setIncoming(null);
      setActive(activeRef.current);
      timerRef.current = window.setTimeout(() => {
        if (activeRef.current?.id === s.callId && pcRef.current?.connectionState !== 'connected') {
          setError(`No connection established after ${CALL_TIMEOUT_MS / 1000} seconds.`);
          void updateCallSession(s.callId, 'missed', { ended_at: new Date().toISOString() });
          cleanup();
        }
      }, CALL_TIMEOUT_MS);
    } catch (e) {
      pcRef.current?.close();
      pcRef.current = null;
      stopMedia();
      pendingIceRef.current = [];
      setConnected(false);
      if (incomingRef.current?.callId === s.callId) {
        setError((e instanceof Error ? e.message : 'Could not accept call') + '. Incoming call is still available — allow microphone/camera access, then tap Accept again.');
        startCallRingtone();
      } else {
        setError(e instanceof Error ? e.message : 'Could not accept call');
      }
    } finally {
      if (acceptingCallRef.current === s.callId) acceptingCallRef.current = null;
    }
  };

  useEffect(() => {
    if (!incoming) return;
    const url = new URL(window.location.href);
    if (url.searchParams.get('call_action') !== 'answer' || url.searchParams.get('call_id') !== incoming.callId) return;
    url.searchParams.delete('call_action');
    url.searchParams.delete('call_id');
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
    void accept();
  }, [incoming?.callId]);

  const decline = async () => {
    const s = incomingRef.current;
    if (!s) return;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = null;
    incomingRef.current = null;
    stopCallRingtone();
    await send({ ...s, from: profileId, to: s.from, type: 'reject' }).catch(() => undefined);
    void updateCallSession(s.callId,'rejected',{ended_at:new Date().toISOString()});
    cleanup();
  };

  const hangup = async () => { const a = activeRef.current; const p = peerRef.current; const conversationId = cidRef.current; if (a && p && conversationId) { await send({ callId: a.id, from: profileId, to: p.id, kind: a.kind, type: 'hangup', conversationId }).catch(() => undefined); void updateCallSession(a.id,'ended',{ended_at:new Date().toISOString()}); } cleanup(); };
  const mute = () => { const tracks = localRef.current?.getAudioTracks() || []; if (tracks.length) { const on = !tracks.every(t => t.enabled); tracks.forEach(t => { t.enabled = on; }); setMuted(!on); } };
  const camera = () => { const tracks = localRef.current?.getVideoTracks() || []; if (tracks.length) { const on = !tracks.every(t => t.enabled); tracks.forEach(t => { t.enabled = on; }); setCameraOff(!on); } };
  const toggleSpeaker = () => { setSpeaker(v => !v); if (remoteAudioRef.current && 'setSinkId' in remoteAudioRef.current) { const audio = remoteAudioRef.current as HTMLAudioElement & { setSinkId: (id: string) => Promise<void> }; void audio.setSinkId('').catch(() => undefined); } };

  const [cameraFacing, setCameraFacing] = useState<'user' | 'environment'>('user');
  const switchingCameraRef = useRef(false);
  const switchCamera = async () => {
    if (switchingCameraRef.current || activeRef.current?.kind !== 'video') return;
    const pc = pcRef.current;
    const currentStream = localRef.current;
    const sender = pc?.getSenders().find(item => item.track?.kind === 'video');
    if (!pc || !currentStream || !sender) { setError('Camera is not ready to switch yet.'); return; }
    switchingCameraRef.current = true;
    const nextFacing: 'user' | 'environment' = cameraFacing === 'user' ? 'environment' : 'user';
    const previousTracks = currentStream.getVideoTracks();
    let replacement: MediaStreamTrack | null = null;
    try {
      // Android devices may not allow two cameras to be open concurrently.
      // Stop and detach the old track before requesting the opposite camera.
      previousTracks.forEach(track => {
        track.stop();
        currentStream.removeTrack(track);
      });
      const cameraStream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { exact: nextFacing } },
      });
      replacement = cameraStream.getVideoTracks()[0] ?? null;
      if (!replacement) throw new Error('The selected camera did not provide a video track.');
      await sender.replaceTrack(replacement);
      const nextStream = new MediaStream([...currentStream.getAudioTracks(), replacement]);
      localRef.current = nextStream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = nextStream;
        await localVideoRef.current.play().catch(() => undefined);
      }
      setCameraFacing(nextFacing);
      setError(null);
    } catch (e) {
      replacement?.stop();
      // Best-effort recovery keeps local video available after a failed flip.
      try {
        const restoreStream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: cameraFacing } },
        });
        const restoredTrack = restoreStream.getVideoTracks()[0];
        if (restoredTrack) {
          await sender.replaceTrack(restoredTrack);
          const restored = new MediaStream([...currentStream.getAudioTracks(), restoredTrack]);
          localRef.current = restored;
          if (localVideoRef.current) localVideoRef.current.srcObject = restored;
        }
      } catch {
        await sender.replaceTrack(null).catch(() => undefined);
      }
      setError(e instanceof Error ? 'Could not switch camera: ' + e.message : 'Could not switch camera.');
    } finally {
      switchingCameraRef.current = false;
    }
  };

  useEffect(() => () => cleanup(), [cleanup]);
  if (!cid || !peer) return null;
  const name = peer.display_name?.trim() || 'Contact';
  const toolbar = <div className="inbox-call-toolbar"><button type="button" aria-label="Start voice call" onClick={() => void start('audio')} disabled={!ready || !!active || !!incoming}><Icon t="phone" /></button><button type="button" aria-label="Start video call" onClick={() => void start('video')} disabled={!ready || !!active || !!incoming}><Icon t="video" /></button></div>;

  return <>
    <style>{`.premium-chat-page,.premium-chat-page>div,.premium-chat-page section{width:100%!important;max-width:100%!important;min-width:0!important;box-sizing:border-box!important}.premium-chat-page{overflow-x:hidden!important}.premium-chat-page>div{overflow:hidden!important}.premium-chat-page section{overflow:hidden!important}.premium-chat-page section>header{overflow:visible!important;width:100%!important;max-width:100%!important;min-width:0!important;box-sizing:border-box!important}.premium-chat-page section>header>div{min-width:0!important;max-width:100%!important;flex:1 1 auto!important;overflow:hidden!important}.premium-chat-page section>header .inbox-call-toolbar{position:static!important;top:auto!important;right:auto!important;transform:none!important;flex:0 0 74px!important;width:74px!important;min-width:74px!important;max-width:74px!important;height:40px!important;margin-left:auto!important;z-index:20;display:flex;align-items:center;gap:4px;padding:3px;box-sizing:border-box;border-radius:12px;background:rgba(255,255,255,.82);box-shadow:0 4px 12px rgba(15,23,42,.08);backdrop-filter:blur(8px);overflow:visible}.premium-chat-page section>header [data-ws-group-header-action]{position:static!important;top:auto!important;right:auto!important;transform:none!important;flex:0 0 42px!important;width:42px!important;max-width:42px!important;height:42px!important;margin-left:0!important;z-index:12}.premium-chat-page section>div[style*="overflow-y"]{width:100%!important;max-width:100%!important;min-width:0!important;box-sizing:border-box!important}.premium-chat-page section>div:last-child{width:100%!important;max-width:100%!important;min-width:0!important;box-sizing:border-box!important;overflow-x:hidden!important;flex-shrink:0!important}.inbox-call-toolbar button{width:32px;height:32px;min-width:32px;flex:0 0 32px;box-sizing:border-box;border:1px solid rgba(109,93,252,.14);border-radius:10px;background:#fff;font-size:15px;display:grid;place-items:center;padding:0;line-height:1}.inbox-call-toolbar button:disabled{opacity:.55}.inbox-call-stage{position:fixed!important;inset:0!important;width:100vw!important;height:100dvh!important;min-height:100dvh!important;z-index:100000!important;display:flex!important;align-items:stretch!important;justify-content:stretch!important;padding:0!important;background:#020617!important;overflow:hidden!important}.inbox-call-card{display:flex!important;flex-direction:column!important;width:100vw!important;height:100dvh!important;max-height:100dvh!important;max-width:100vw!important;overflow:hidden!important;border-radius:0!important;background:#0b1220!important;color:#fff!important}.inbox-call-media{flex:1 1 auto!important;width:100%!important;height:auto!important;min-height:0!important;position:relative;background:#020617;display:grid;place-items:center;overflow:hidden!important}.inbox-call-media video{width:100%;height:100%;max-height:100%;object-fit:contain}.inbox-call-local{position:absolute!important;right:10px;top:10px;width:120px!important;height:82px!important;object-fit:cover!important;border-radius:12px}.inbox-call-info{display:flex;align-items:center;justify-content:space-between;padding:9px 11px calc(10px + env(safe-area-inset-bottom))}.inbox-call-actions{display:flex;gap:6px}.inbox-call-actions button{width:42px;height:42px;border:0;border-radius:50%;background:#334155;color:#fff;font-size:17px}.inbox-call-actions .end{background:#ef4444}.inbox-call-actions .active{background:#2563eb}.inbox-incoming{text-align:center;padding:26px}.inbox-incoming img{width:70px;height:70px;border-radius:50%;object-fit:cover}.inbox-incoming-actions{display:flex;justify-content:center;gap:8px}.inbox-incoming-actions button{padding:11px 24px;border:0;border-radius:12px;color:#fff;font-weight:800}.accept{background:#22c55e}.decline{background:#ef4444}.premium-chat-page [role="dialog"][aria-modal="true"]{z-index:3000!important}.premium-chat-page [role="dialog"][aria-modal="true"]>button{z-index:3001!important;position:absolute!important;top:12px!important;right:12px!important;width:42px!important;height:42px!important;display:grid!important;place-items:center!important;border:0!important;border-radius:50%!important;background:rgba(255,255,255,.18)!important;color:#fff!important;font-size:28px!important;line-height:1!important;cursor:pointer!important;box-shadow:0 4px 18px rgba(0,0,0,.35)!important}body.ws-call-fullscreen-active .ws-chat-tabs{display:none!important}body.ws-call-fullscreen-active{overflow:hidden!important}@media(max-width:767px){.premium-chat-page section>header{overflow:visible!important}.premium-chat-page section>header .inbox-call-toolbar{flex-basis:70px!important;width:70px!important;min-width:70px!important;max-width:70px!important;gap:3px;padding:2px}.premium-chat-page section>header [data-ws-group-header-action]{flex-basis:42px!important;width:42px!important;max-width:42px!important}.inbox-call-toolbar button{width:30px;height:30px;min-width:30px;flex-basis:30px;font-size:14px}.inbox-call-stage{padding:0}.inbox-call-card{width:100vw!important;max-height:100dvh!important}.inbox-call-media{height:auto!important;min-height:0!important}.inbox-call-local{width:100px!important;height:70px!important}.inbox-call-actions button{width:40px;height:40px}}`}</style>
    {header && createPortal(toolbar, header)}
    {incoming && <div className="inbox-call-stage"><div className="inbox-call-card"><div className="inbox-incoming"><img src={peer.avatar_url || ''} alt=""/><h3>{name}</h3><p>Incoming {incoming.kind === 'video' ? 'video' : 'voice'} call</p><div className="inbox-incoming-actions"><button type="button" className="decline" onClick={() => void decline()}>Decline</button><button type="button" className="accept" onClick={() => void accept()}>Accept</button></div></div></div></div>}
    {active && <div className="inbox-call-stage"><div className="inbox-call-card"><div className="inbox-call-media">{active.kind === 'video' ? <><video ref={remoteVideoRef} autoPlay playsInline/><video ref={localVideoRef} className="inbox-call-local" autoPlay muted playsInline/></> : <><audio ref={remoteAudioRef} autoPlay/><Icon t="phone"/></>}</div><div className="inbox-call-info"><div><b>{name}</b><small style={{display:'block',color:'#94a3b8'}}>{connected ? 'Connected' : 'Connecting…'} · {active.kind === 'video' ? 'Video' : 'Voice'}</small>{error && <small style={{display:'block',color:'#fca5a5',maxWidth:360}}>{error}</small>}</div><div className="inbox-call-actions"><button type="button" className={muted ? 'active' : ''} onClick={mute}><Icon t="mic" /></button>{active.kind === 'video' && <button type="button" className={cameraOff ? 'active' : ''} onClick={camera}><Icon t="camera" /></button>}{active.kind === 'video' && <button type="button" aria-label="Switch camera" title={cameraFacing === 'user' ? 'Switch to back camera' : 'Switch to front camera'} onClick={() => void switchCamera()} disabled={cameraOff}><Icon t="camera-switch" /></button>}<button type="button" className={speaker ? 'active' : ''} onClick={toggleSpeaker}><Icon t="speaker" /></button><button type="button" className="end" onClick={() => void hangup()}><Icon t="end" /></button></div></div></div></div>}
  </>;
}
