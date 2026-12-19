import { supabase } from '../../../lib/supabase/client';

export type PostFeedScope = 'profile' | 'public';

export async function listPosts(profileId?: string, scope: PostFeedScope = 'profile') {
  const columns = 'id, profile_id, content, privacy, latitude, longitude, location_name, created_at, profiles(username, display_name, avatar_url)';
  let posts: any[] = [];

  if (scope === 'profile') {
    if (!profileId) return { data: null, error: new Error('profileId is required for profile post feeds.') };
    const [{ data: ownPosts, error: ownError }, { data: acceptedTags, error: tagError }, { data: acceptedTimelineTags, error: timelineTagError }] = await Promise.all([
      supabase.from('posts').select(columns).eq('profile_id', profileId),
      supabase.from('post_tags').select('post_id').eq('tagged_profile_id', profileId).eq('status', 'accepted'),
      supabase.from('post_timeline_tag_requests').select('post_id').eq('requester_profile_id', profileId).eq('status', 'accepted'),
    ]);
    if (ownError) return { data: null, error: ownError };
    if (tagError) return { data: null, error: tagError };
    const timelineTagTableNotReady = timelineTagError && (timelineTagError.code === '42P01' || timelineTagError.code === 'PGRST205');
    if (timelineTagError && !timelineTagTableNotReady) return { data: null, error: timelineTagError };
    posts = [...(ownPosts ?? [])];
    const ownIds = new Set(posts.map((post) => post.id));
    const timelineTaggedIds = new Set(timelineTagTableNotReady ? [] : (acceptedTimelineTags ?? []).map((tag) => tag.post_id));
    const taggedIds = [...new Set([...(acceptedTags ?? []).map((tag) => tag.post_id), ...timelineTaggedIds].filter((id) => !ownIds.has(id)))];
    if (taggedIds.length) {
      const { data: taggedPosts, error: taggedError } = await supabase.from('posts').select(columns).in('id', taggedIds);
      if (taggedError) return { data: null, error: taggedError };
      posts.push(...(taggedPosts ?? []).map((post) => ({ ...post, timelineTaggedForProfile: timelineTaggedIds.has(post.id) })));
    }
  } else {
    const { data, error } = await supabase.from('posts').select(columns).eq('privacy', 'public').order('created_at', { ascending: false });
    if (error) return { data: null, error };
    posts = data ?? [];
  }

  posts.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  if (!posts.length) return { data: posts, error: null };

  const postIds = posts.map((post) => post.id);
  const [{ data: attachments, error: attachmentError }, { data: tagRows, error: tagsError }] = await Promise.all([
    supabase.from('post_attachments').select('id, post_id, kind, storage_path, file_name, mime_type, file_size').in('post_id', postIds).order('created_at', { ascending: true }),
    supabase.from('post_tags').select('post_id, tagged_profile_id').in('post_id', postIds).eq('status', 'accepted'),
  ]);
  if (attachmentError) return { data: null, error: attachmentError };
  if (tagsError) return { data: null, error: tagsError };

  const taggedIds = [...new Set((tagRows ?? []).map((tag) => tag.tagged_profile_id))];
  const { data: taggedProfiles, error: profilesError } = taggedIds.length
    ? await supabase.from('profiles').select('id, display_name, username').in('id', taggedIds)
    : { data: [], error: null };
  if (profilesError) return { data: null, error: profilesError };

  const profileMap = new Map((taggedProfiles ?? []).map((profile) => [profile.id, profile]));
  const tagMap = new Map<string, any[]>();
  (tagRows ?? []).forEach((tag) => {
    const profile = profileMap.get(tag.tagged_profile_id);
    if (!profile) return;
    const current = tagMap.get(tag.post_id) ?? [];
    current.push(profile);
    tagMap.set(tag.post_id, current);
  });

  const attachmentMap = new Map<string, any[]>();
  (attachments ?? []).forEach((attachment) => {
    const current = attachmentMap.get(attachment.post_id) ?? [];
    const { data } = supabase.storage.from('post-media').getPublicUrl(attachment.storage_path);
    current.push({ ...attachment, public_url: data.publicUrl });
    attachmentMap.set(attachment.post_id, current);
  });

  return {
    data: posts.map((post) => ({ ...post, attachments: attachmentMap.get(post.id) ?? [], taggedProfiles: tagMap.get(post.id) ?? [] })),
    error: null,
  };
}
