import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase/client';
import { isPresenceOnline } from './presenceTime';
import { runPresenceHeartbeat } from './presenceHeartbeat';

export type OnlinePresence = { lastSeenAt: string | null; online: boolean };
type PresenceRow = { profile_id: string; last_seen_at: string | null };

export function useMyOnlinePresence(profileId: string) {
  useEffect(() => {
    if (!profileId) return;
    let active = true;
    let timer: ReturnType<typeof setInterval> | undefined;
    let channel: ReturnType<typeof supabase.channel> | undefined;

    // The RPC owns the visibility check. A separate user_settings SELECT here
    // could fail under RLS and silently prevent every heartbeat from running.
    const heartbeat = async () => {
      if (!active) return;
      await runPresenceHeartbeat(
        () => supabase.rpc('touch_my_presence'),
        (error) => {
          if (!active) return;
          const detail = error && typeof error === 'object'
            ? { code: 'code' in error ? error.code : undefined, message: 'message' in error ? error.message : String(error) }
            : { message: String(error) };
          console.error('[presence] touch_my_presence failed', detail);
        },
      );
    };

    channel = supabase
      .channel(`my-online-visibility:${profileId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'user_settings',
        filter: `profile_id=eq.${profileId}`,
      }, () => { void heartbeat(); })
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          console.warn('[presence] settings realtime subscription status', status);
        }
      });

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
        console.error('[presence] get_visible_presence failed', {
          code: error.code,
          message: error.message,
        });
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
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          console.warn('[presence] visibility realtime subscription status', status);
        }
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
