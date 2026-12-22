import { supabase } from '../../../lib/supabase/client';

export type MarketplaceKind = 'job' | 'sale' | 'wanted' | 'rental' | 'service' | 'business_opportunity';
export type MarketplaceStatus = 'available' | 'sold' | 'rented_out' | 'filled' | 'completed' | 'closed' | 'availability_unconfirmed';
export type SaleSource = 'work_social' | 'local_offline' | 'other_platform';
export type MarketplaceCategory = 'jobs' | 'machinery' | 'factory_space' | 'products_materials' | 'services' | 'business_opportunities';

export interface MarketplaceListing {
  id: string;
  profile_id: string;
  kind: MarketplaceKind;
  category: MarketplaceCategory;
  title: string;
  description: string;
  location: string | null;
  price_amount: number | null;
  price_period: string | null;
  currency: string;
  condition: string | null;
  contact_phone: string | null;
  status: MarketplaceStatus;
  sale_source: SaleSource | null;
  created_at: string;
  availability_confirmed_at: string;
  availability_prompted_at: string | null;
  profiles: { display_name: string; username: string; avatar_url: string | null } | null;
  media: Array<{ id: string; storage_path: string; public_url: string }>;
}

export interface ListingInput {
  kind: MarketplaceKind;
  category: MarketplaceCategory;
  title: string;
  description: string;
  location?: string;
  priceAmount?: number | null;
  pricePeriod?: string;
  currency?: string;
  condition?: string;
  contactPhone?: string;
  images?: File[];
}

export async function listMarketplaceListings(options: { profileId: string; mine?: boolean; category?: MarketplaceCategory | 'all'; search?: string }) {
  let query = supabase.from('marketplace_listings')
    .select('id,profile_id,kind,category,title,description,location,price_amount,price_period,currency,condition,contact_phone,status,sale_source,created_at,availability_confirmed_at,availability_prompted_at,profiles!marketplace_listings_profile_id_fkey(display_name,username,avatar_url)')
    .order('created_at', { ascending: false });
  if (options.mine) query = query.eq('profile_id', options.profileId);
  else query = query.in('status', ['available', 'availability_unconfirmed']);
  if (options.category && options.category !== 'all') query = query.eq('category', options.category);
  if (options.search?.trim()) query = query.ilike('search_text', `%${options.search.trim().replace(/[%_]/g, '\\$&')}%`);
  const { data, error } = await query.limit(100);
  if (error || !data) return { data: null, error };
  let visibleRows = data;
  if (!options.mine && data.length) {
    const { data: hiddenRows, error: hiddenError } = await supabase.from('hidden_marketplace_listings').select('listing_id').eq('profile_id', options.profileId);
    if (hiddenError) return { data: null, error: hiddenError };
    const hiddenIds = new Set((hiddenRows ?? []).map((row) => row.listing_id));
    visibleRows = data.filter((item) => !hiddenIds.has(item.id));
  }
  const ids = visibleRows.map((item) => item.id);
  const { data: media, error: mediaError } = ids.length
    ? await supabase.from('marketplace_listing_media').select('id,listing_id,storage_path').in('listing_id', ids).order('created_at')
    : { data: [], error: null };
  if (mediaError) return { data: null, error: mediaError };
  const mediaByListing = new Map<string, MarketplaceListing['media']>();
  for (const item of media ?? []) {
    const current = mediaByListing.get(item.listing_id) ?? [];
    const { data: url } = supabase.storage.from('marketplace-media').getPublicUrl(item.storage_path);
    current.push({ id: item.id, storage_path: item.storage_path, public_url: url.publicUrl });
    mediaByListing.set(item.listing_id, current);
  }
  return {
    data: visibleRows.map((item) => ({
      ...item,
      profiles: Array.isArray(item.profiles) ? item.profiles[0] ?? null : item.profiles ?? null,
      media: mediaByListing.get(item.id) ?? [],
    })) as MarketplaceListing[],
    error: null,
  };
}

export async function createMarketplaceListing(profileId: string, input: ListingInput) {
  if ((input.images?.length ?? 0) > 10) return { error: new Error('A Marketplace listing can contain a maximum of 10 photos.') };
  const { data: listing, error } = await supabase.from('marketplace_listings').insert({
    profile_id: profileId, kind: input.kind, category: input.category, title: input.title.trim(),
    description: input.description?.trim() || '', location: input.location?.trim() || null,
    price_amount: input.priceAmount ?? null, price_period: input.pricePeriod || null,
    currency: input.currency || 'PKR', condition: input.condition || null,
    contact_phone: input.contactPhone?.trim() || null,
  }).select('id').single();
  if (error || !listing) return { error: error ?? new Error('Listing could not be created.') };
  const uploaded: string[] = [];
  for (const file of input.images ?? []) {
    if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
      await supabase.from('marketplace_listings').delete().eq('id', listing.id).eq('profile_id', profileId);
      return { error: new Error('Marketplace photos must be JPG, PNG or WebP and no larger than 10 MB each.') };
    }
  }
  try {
    for (const file of input.images ?? []) {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-');
      const path = `${profileId}/${listing.id}/${crypto.randomUUID()}-${safeName}`;
      const { error: uploadError } = await supabase.storage.from('marketplace-media').upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) throw uploadError;
      uploaded.push(path);
    }
    if (uploaded.length) {
      const { error: mediaError } = await supabase.from('marketplace_listing_media').insert(uploaded.map((storage_path) => ({ listing_id: listing.id, profile_id: profileId, storage_path })));
      if (mediaError) throw mediaError;
    }
    return { error: null };
  } catch (uploadError) {
    if (uploaded.length) await supabase.storage.from('marketplace-media').remove(uploaded);
    await supabase.from('marketplace_listings').delete().eq('id', listing.id).eq('profile_id', profileId);
    return { error: uploadError instanceof Error ? uploadError : new Error('Listing media could not be uploaded.') };
  }
}

export async function updateMarketplaceStatus(listingId: string, profileId: string, status: MarketplaceStatus, saleSource?: SaleSource) {
  const updates: Record<string, unknown> = { status };
  if (status === 'sold') { updates.sale_source = saleSource ?? null; updates.sold_at = new Date().toISOString(); }
  if (status === 'available') { updates.sale_source = null; updates.sold_at = null; updates.availability_confirmed_at = new Date().toISOString(); updates.availability_prompted_at = null; }
  const { error } = await supabase.from('marketplace_listings').update(updates).eq('id', listingId).eq('profile_id', profileId);
  return { error };
}

export async function respondToMarketplaceListing(listingId: string, profileId: string, responseType: 'application' | 'inquiry', message: string) {
  const { error } = await supabase.from('marketplace_responses').insert({
    listing_id: listingId, profile_id: profileId, response_type: responseType, message: message.trim(),
  });
  return { error };
}

export async function listMyMarketplaceResponses(profileId: string) {
  return supabase.from('marketplace_responses')
    .select('id,listing_id,response_type,message,status,created_at,marketplace_listings(title,kind,category,profile_id)')
    .eq('profile_id', profileId).order('created_at', { ascending: false }).limit(100);
}


export async function updateMarketplaceListing(listingId: string, profileId: string, input: ListingInput) {
  const { data: existingMedia, error: existingMediaError } = await supabase.from('marketplace_listing_media').select('id').eq('listing_id', listingId).eq('profile_id', profileId);
  if (existingMediaError) return { error: existingMediaError };
  if ((existingMedia?.length ?? 0) + (input.images?.length ?? 0) > 10) return { error: new Error('A Marketplace listing can contain a maximum of 10 photos total, including existing photos.') };
  const { error } = await supabase.from('marketplace_listings').update({ kind: input.kind, category: input.category, title: input.title.trim(), description: input.description?.trim() || '', location: input.location?.trim() || null, price_amount: input.priceAmount ?? null, price_period: input.pricePeriod || null, currency: input.currency || 'PKR', condition: input.condition?.trim() || null, contact_phone: input.contactPhone?.trim() || null, updated_at: new Date().toISOString(), availability_confirmed_at: new Date().toISOString(), availability_prompted_at: null }).eq('id', listingId).eq('profile_id', profileId);
  if (error) return { error };
  const uploaded: string[] = [];
  try {
    for (const file of input.images ?? []) {
      if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) throw new Error('Marketplace photos must be JPG, PNG or WebP and no larger than 10 MB each.');
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-');
      const path = profileId + '/' + listingId + '/' + crypto.randomUUID() + '-' + safeName;
      const { error: uploadError } = await supabase.storage.from('marketplace-media').upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) throw uploadError;
      uploaded.push(path);
    }
    if (uploaded.length) {
      const { error: mediaError } = await supabase.from('marketplace_listing_media').insert(uploaded.map((storage_path) => ({ listing_id: listingId, profile_id: profileId, storage_path })));
      if (mediaError) throw mediaError;
    }
    return { error: null };
  } catch (cause) {
    if (uploaded.length) await supabase.storage.from('marketplace-media').remove(uploaded);
    return { error: cause instanceof Error ? cause : new Error('Listing update failed.') };
  }
}

export async function deleteMarketplaceListing(listingId: string, profileId: string) {
  const { data: media, error: mediaError } = await supabase.from('marketplace_listing_media').select('storage_path').eq('listing_id', listingId).eq('profile_id', profileId);
  if (mediaError) return { error: mediaError };
  const paths = (media ?? []).map((item) => item.storage_path);
  if (paths.length) {
    const { error: storageError } = await supabase.storage.from('marketplace-media').remove(paths);
    if (storageError) return { error: storageError };
  }
  const { error } = await supabase.from('marketplace_listings').delete().eq('id', listingId).eq('profile_id', profileId);
  return { error };
}
