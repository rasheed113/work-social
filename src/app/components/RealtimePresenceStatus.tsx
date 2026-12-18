import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '../../lib/supabase/client';
import { useOnlinePresence } from '../../features/presence/useOnlinePresence';
import { OnlineStatusLabel } from '../../features/presence/OnlineStatusLabel';

export function RealtimePresenceStatus({ profileId }: { profileId: string }) {
  const [peerId, setPeerId] = useState<string | null>(null);
  const [host, setHost] = useState<HTMLElement | null>(null);
  const statuses = useOnlinePresence(profileId, peerId ? [peerId] : []);

  useEffect(() => {
    const conversationId = new URLSearchParams(window.location.search).get('conversation');
    let active = true;
    const loadPeer = async () => {
      if (!conversationId) { setPeerId(null); return; }
      const { data, error } = await supabase
        .from('conversation_members')
        .select('profile_id')
        .eq('conversation_id', conversationId)
        .neq('profile_id', profileId)
        .limit(1);
      if (!active || error) return;
      setPeerId(data?.[0]?.profile_id ?? null);
    };
    void loadPeer();
    return () => { active = false; };
  }, [profileId]);

  useEffect(() => {
    const updateHost = () => setHost(document.querySelector('.inbox-call-actions'));
    updateHost();
    const observer = new MutationObserver(updateHost);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  if (!host || !peerId) return null;
  return createPortal(<OnlineStatusLabel status={statuses[peerId]} />, host);
}
