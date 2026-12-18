import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase/client';
import { isPresenceOnline } from './presenceTime';

export type OnlinePresence = { lastSeenAt: string | null; online: boolean };
type PresenceRow = { profile_id: string; last_seen_at: string | null };

export function useMyOnlinePresence(profileId: string) {
  useEffect(() => {
    if (!profileId) return;
    let active = true;
    let timer: ReturnType<typeof setInterval> | undefined;
    let channel: ReturnType<typeof supabase.channel> | undefined;

    const heartbeat = async () => {
      const { data: setting, error } = await supabase
        .from('user_settings')
        .select('show_online_status')
        .eq('profile_id', profileId)
        .maybeSingle();
      if (!active || error) return;
      // Missing settings rows use the database default (visible).
      if (setting?.show_online_status === false) {
        await supabase.rpc('touch_my_presence');
        return;
      }
      await supabase.rpc('touch_my_presence');
    };

    channel = supabase
      .channel(`my-online-visibility:${profileId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'user_settings',
        filter: `profile_id=eq.${profileId}`,
      }, () => { void heartbeat(); })
      .subscribe();

    const onVisible = () => {
      if (document.visibilityState === 'visible') void heartbeat();
    };
    document.addEventListener('visibilitychange', onVisible);
    void heartbeat();
    timer = setInterval(() => { void heartbeat(); }, 30_000);

    return () => {
      active = false;
      if (timer) clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [profileId]);
}

export function useOnlinePresence(viewerId: string | null | undefined, profileIds: string[]) {
  const [statuses, setStatuses] = useState<Record<string, OnlinePresence>>({});
  const idsKey = [...new Set(profileIds.filter(Boolean))].sort().join(',');

  useEffect(() => {
    if (!viewerId || !idsKey) {
      setStatuses({});
      return;
    }
    let active = true;
    const ids = idsKey.split(',');
    let timer: ReturnType<typeof setInterval> | undefined;
    let channel: ReturnType<typeof supabase.channel> | undefined;

    const refresh = async () => {
      const { data, error } = await supabase.rpc('get_visible_presence', {
        p_profile_ids: ids,
      });
      if (!active) return;
      if (error) {
        setStatuses({});
        return;
      }
      const next: Record<string, OnlinePresence> = {};
      for (const row of (data ?? []) as PresenceRow[]) {
        next[row.profile_id] = {
          lastSeenAt: row.last_seen_at,
          online: isPresenceOnline(row.last_seen_at),
        };
      }
      setStatuses(next);
    };

    channel = supabase
      .channel(`visible-online-status:${viewerId}:${ids.length}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'user_presence',
      }, () => { void refresh(); })
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'user_settings',
        filter: `profile_id=eq.${viewerId}`,
      }, () => { void refresh(); })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') void refresh();
      });

    void refresh();
    timer = setInterval(() => { void refresh(); }, 30_000);
    return () => {
      active = false;
      if (timer) clearInterval(timer);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [viewerId, idsKey]);

  return statuses;
}
