import { supabase } from '../../lib/supabase/client';

export type AccountMode = 'social' | 'salary_person' | 'contract' | 'contractor';
export type WorkAccountMode = Exclude<AccountMode, 'social'>;

const STORAGE_PREFIX = 'work-social:last-account-mode:';
function storageKey(profileId: string) { return `${STORAGE_PREFIX}${profileId}`; }

export function getLastAccountMode(profileId: string): AccountMode | null {
  if (typeof window === 'undefined' || !profileId) return null;
  const value = window.localStorage.getItem(storageKey(profileId));
  return value === 'social' || value === 'salary_person' || value === 'contract' || value === 'contractor' ? value : null;
}

export function setLastAccountMode(profileId: string, mode: AccountMode) {
  if (typeof window === 'undefined' || !profileId) return;
  window.localStorage.setItem(storageKey(profileId), mode);
  window.dispatchEvent(new CustomEvent('work-social:account-mode-changed', { detail: { profileId, mode } }));
}

export async function getSavedAccountMode(profileId: string): Promise<WorkAccountMode | null> {
  if (!profileId) return null;
  const { data, error } = await supabase.from('user_settings').select('work_mode').eq('profile_id', profileId).maybeSingle<{ work_mode: WorkAccountMode | null }>();
  if (error) return null;
  const mode = data?.work_mode;
  return mode === 'salary_person' || mode === 'contract' || mode === 'contractor' ? mode : null;
}

export async function saveAccountMode(profileId: string, mode: WorkAccountMode) {
  if (!profileId) return { error: new Error('Authenticated profile is unavailable.') };
  const { error } = await supabase.from('user_settings').upsert(
    { profile_id: profileId, work_mode: mode, email_notifications: true, is_private_account: false, updated_at: new Date().toISOString() },
    { onConflict: 'profile_id' },
  );
  return { error };
}

export function accountModePath(mode: AccountMode): string {
  if (mode === 'contractor') return '/work/contractor?view=overview';
  if (mode === 'salary_person' || mode === 'contract') return '/work';
  return '/';
}
