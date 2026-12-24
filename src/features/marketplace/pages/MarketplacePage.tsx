import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { navigate } from '../../../app/navigationHistory';
import { useLanguage } from '../../../i18n/LanguageProvider';
import type { MessageKey } from '../../../i18n/messages';
import { supabase } from '../../../lib/supabase/client';
import { MarketplaceListingSocial } from '../components/MarketplaceListingSocial';
import {
  createMarketplaceListing, deleteMarketplaceListing, listMarketplaceListings, listMyMarketplaceResponses, respondToMarketplaceListing,
  updateMarketplaceListing, updateMarketplaceStatus, type MarketplaceCategory, type MarketplaceKind, type MarketplaceListing,
  type MarketplaceStatus, type SaleSource,
} from '../api/marketplace';

interface MarketplacePageProps { profileId: string; }
type View = 'browse' | 'mine' | 'applications';
const categories: Array<{ id: MarketplaceCategory | 'all'; label: string; icon: string }> = [
  { id: 'all', label: 'All Marketplace', icon: '✦' },
  { id: 'jobs', label: 'Jobs & Hiring', icon: '♙' },
  { id: 'machinery', label: 'Machinery', icon: '⚙' },
  { id: 'factory_space', label: 'Factory & Space', icon: '▦' },
  { id: 'products_materials', label: 'Products & Materials', icon: '▤' },
  { id: 'services', label: 'Business Services', icon: '◇' },
  { id: 'business_opportunities', label: 'Business Opportunities', icon: '↗' },
];
const categoryLabelKeys: Record<MarketplaceCategory | 'all', MessageKey> = {"all":"categoryAllMarketplace","jobs":"categoryJobsHiring","machinery":"categoryMachinery","factory_space":"categoryFactorySpace","products_materials":"categoryProductsMaterials","services":"categoryBusinessServices","business_opportunities":"categoryBusinessOpportunities"};
const kindLabelKeys: Record<MarketplaceKind, MessageKey> = {"job":"listingKindJob","sale":"listingKindSale","wanted":"listingKindWanted","rental":"listingKindRental","service":"listingKindService","business_opportunity":"listingKindOpportunity"};
const statusLabelKeys: Record<MarketplaceStatus, MessageKey> = {"available":"statusAvailable","sold":"statusSold","rented_out":"statusRentedOut","filled":"statusFilled","completed":"statusCompleted","closed":"statusClosed","availability_unconfirmed":"statusAvailabilityUnconfirmed"};
const card: React.CSSProperties = { border: '1px solid rgba(148,183,220,.28)', borderRadius: 20, background: 'linear-gradient(150deg,rgba(255,255,255,.98),rgba(245,251,255,.92))', boxShadow: '0 10px 26px rgba(31,76,128,.065),inset 0 1px 0 rgba(255,255,255,.96)', backdropFilter: 'blur(12px)' };
const control: React.CSSProperties = { width: '100%', minHeight: 46, boxSizing: 'border-box', border: '1px solid rgba(37,99,235,.16)', borderRadius: 13, background: 'rgba(255,255,255,.9)', color: '#111827', boxShadow: 'inset 0 1px 3px rgba(15,23,42,.03)', padding: '10px 13px', fontSize: 13, outlineColor: '#2563EB' };
const primary: React.CSSProperties = { minHeight: 46, padding: '0 17px', border: '1px solid #1D4ED8', borderRadius: 12, background: '#2563EB', color: '#FFFFFF', fontSize: 13, fontWeight: 800, cursor: 'pointer' };
const secondary: React.CSSProperties = { minHeight: 42, padding: '0 14px', border: '1px solid rgba(37,99,235,.15)', borderRadius: 12, background: 'linear-gradient(135deg,#FFFFFF,#F4FAFF)', color: '#344054', boxShadow: '0 3px 10px rgba(37,99,235,.045)', fontSize: 12, fontWeight: 750, cursor: 'pointer' };

function MarketplaceDropdown({ value, onChange, options, label }: { value: string; onChange: (value: string) => void; options: Array<{ value: string; label: string }>; label: string }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value)?.label ?? options[0]?.label ?? t('selectPricePeriod');
  return <div className="ws-marketplace-dropdown">
    <button type="button" style={{ ...control, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, textAlign: 'left', cursor: 'pointer' }} aria-label={label} aria-expanded={open} onClick={() => setOpen((current) => !current)}>
      <span>{selected}</span><span aria-hidden="true" style={{ color: '#6B7280', fontSize: 11 }}>{open ? '▴' : '▾'}</span>
    </button>
    {open && <div className="ws-marketplace-dropdown-menu" role="listbox" aria-label={label}>
      {options.map((option) => <button key={option.value} type="button" role="option" aria-selected={option.value === value} onClick={() => { onChange(option.value); setOpen(false); }} style={{ display: 'block', width: '100%', minHeight: 42, padding: '10px 12px', border: 0, borderBottom: '1px solid #F3F4F6', background: option.value === value ? '#EFF6FF' : '#FFFFFF', color: option.value === value ? '#1D4ED8' : '#111827', textAlign: 'left', fontSize: 13, fontWeight: option.value === value ? 800 : 600, cursor: 'pointer' }}>{option.label}</button>)}
    </div>}
  </div>;
}

function MarketplaceSelectedPhoto({ file, index, onRemove }: { file: File; index: number; onRemove: () => void }) {
  const { t } = useLanguage();
  const [previewUrl, setPreviewUrl] = useState('');
  useEffect(() => {
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return <div style={{ position: 'relative', minWidth: 0, border: '1px solid #E5EAF2', borderRadius: 13, overflow: 'hidden', background: '#F8FAFC' }}>
    {previewUrl && <img src={previewUrl} alt={file.name} style={{ display: 'block', width: '100%', height: 92, objectFit: 'cover' }} />}
    <button type="button" onClick={onRemove} aria-label={t('removePhoto') + ' ' + file.name} style={{ position: 'absolute', top: 6, right: 6, width: 27, height: 27, border: '1px solid rgba(255,255,255,.8)', borderRadius: 999, background: 'rgba(17,24,39,.78)', color: '#FFFFFF', fontSize: 15, cursor: 'pointer' }}>×</button>
    <span title={file.name} style={{ display: 'block', padding: '6px 7px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#475467', fontSize: 10 }}>{index + 1}. {file.name}</span>
  </div>;
}

function MarketplacePhotoGallery({ media, title }: { media: MarketplaceListing['media']; title: string }) {
  const { t } = useLanguage();
  const [activeIndex, setActiveIndex] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);
  const viewerHistoryRef = useRef(false);
  const move = useCallback((step: number) => setActiveIndex((current) => (current + step + media.length) % media.length), [media.length]);
  useEffect(() => {
    if (!viewerOpen) return;
    window.history.pushState({ ...(window.history.state ?? {}), wsMarketplacePhotoViewer: true }, '', window.location.href);
    viewerHistoryRef.current = true;
    const handleBack = () => { viewerHistoryRef.current = false; setViewerOpen(false); };
    const handleKey = (event: KeyboardEvent) => { if (event.key === 'Escape') closeViewer(); else if (event.key === 'ArrowLeft') move(-1); else if (event.key === 'ArrowRight') move(1); };
    window.addEventListener('popstate', handleBack);
    window.addEventListener('keydown', handleKey);
    return () => { window.removeEventListener('popstate', handleBack); window.removeEventListener('keydown', handleKey); };
  }, [viewerOpen, move]);
  function closeViewer() {
    if (viewerHistoryRef.current && window.history.state?.wsMarketplacePhotoViewer) { viewerHistoryRef.current = false; window.history.back(); }
    else setViewerOpen(false);
  }
  if (!media.length) return <div className="ws-marketplace-placeholder" aria-hidden="true">✦</div>;
  return <div className="ws-marketplace-gallery">
    <div className="ws-marketplace-gallery-main"><button type="button" className="ws-marketplace-gallery-open" onClick={() => setViewerOpen(true)} aria-label={t('viewPhotoOf') + ' ' + (activeIndex + 1) + ' / ' + media.length + ' · ' + title}><img className="ws-marketplace-image" src={media[activeIndex]?.public_url} alt={title} /></button>
      {media.length > 1 && <><button type="button" className="ws-marketplace-gallery-arrow ws-marketplace-gallery-prev" onClick={() => move(-1)} aria-label={t('previousPhoto')}>‹</button><button type="button" className="ws-marketplace-gallery-arrow ws-marketplace-gallery-next" onClick={() => move(1)} aria-label={t('nextPhoto')}>›</button><span className="ws-marketplace-gallery-count">{activeIndex + 1} / {media.length}</span></>}</div>
    {media.length > 1 && <div className="ws-marketplace-thumbnails" aria-label={t('listingPhotos')}>{media.map((photo, index) => <button type="button" key={photo.id} className={index === activeIndex ? 'is-active' : ''} onClick={() => setActiveIndex(index)} aria-label={t('showPhoto') + ' ' + (index + 1)} aria-pressed={index === activeIndex}><img src={photo.public_url} alt={title + ' photo ' + (index + 1)} /></button>)}</div>}
    {viewerOpen && <div className="ws-marketplace-photo-viewer" role="dialog" aria-modal="true" aria-label={t('photosForListing') + ': ' + title} onClick={closeViewer}><button type="button" className="ws-marketplace-viewer-close" onClick={(event) => { event.stopPropagation(); closeViewer(); }} aria-label={t('closePhotoViewer')}>✕</button>{media.length > 1 && <><button type="button" className="ws-marketplace-viewer-zone ws-marketplace-viewer-zone-left" onClick={(event) => { event.stopPropagation(); move(-1); }} aria-label={t('previousPhoto')}></button><button type="button" className="ws-marketplace-viewer-zone ws-marketplace-viewer-zone-right" onClick={(event) => { event.stopPropagation(); move(1); }} aria-label={t('nextPhoto')}></button><span className="ws-marketplace-viewer-hint ws-marketplace-viewer-hint-left" aria-hidden="true">‹</span><span className="ws-marketplace-viewer-hint ws-marketplace-viewer-hint-right" aria-hidden="true">›</span></>}<img src={media[activeIndex]?.public_url} alt={title} onClick={(event) => event.stopPropagation()} /><span className="ws-marketplace-viewer-count">{activeIndex + 1} / {media.length}</span>{media.length > 1 && <div className="ws-marketplace-viewer-dots" onClick={(event) => event.stopPropagation()}>{media.map((photo, index) => <button key={photo.id} type="button" className={index === activeIndex ? 'is-active' : ''} onClick={() => setActiveIndex(index)} aria-label={'Go to photo ' + (index + 1)} aria-current={index === activeIndex ? 'true' : undefined}></button>)}</div>}</div>}
  </div>;
}
const pricePeriodLabelKeys: Record<string, MessageKey> = { one_time: 'oneTime', hour: 'perHour', day: 'perDay', week: 'perWeek', month: 'perMonth' };
function money(item: MarketplaceListing, t: (key: MessageKey) => string) {
  if (item.price_amount === null) return item.kind === 'job' ? t('salaryNegotiable') : t('contactForPrice');
  return new Intl.NumberFormat('en-PK', { style: 'currency', currency: item.currency, maximumFractionDigits: 0 }).format(item.price_amount)
    + (item.price_period && item.price_period !== 'one_time' ? ` / ${t(pricePeriodLabelKeys[item.price_period] ?? 'notSpecified')}` : '');
}
function dateLabel(value: string, language: 'en' | 'ur') { return new Date(value).toLocaleDateString(language === 'ur' ? 'ur-PK' : 'en-PK', { day: 'numeric', month: 'short', year: 'numeric' }); }

export function MarketplacePage({ profileId }: MarketplacePageProps) {
  const { t, language } = useLanguage();
  const kindLabels = Object.fromEntries(Object.entries(kindLabelKeys).map(([key, messageKey]) => [key, t(messageKey)])) as Record<MarketplaceKind, string>;
  const statusLabels = Object.fromEntries(Object.entries(statusLabelKeys).map(([key, messageKey]) => [key, t(messageKey)])) as Record<MarketplaceStatus, string>;
  const [view, setView] = useState<View>('browse');
  const [category, setCategory] = useState<MarketplaceCategory | 'all'>('all');
  const [search, setSearch] = useState('');
  const [listings, setListings] = useState<MarketplaceListing[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showComposer, setShowComposer] = useState(false);
  const [composerViewport, setComposerViewport] = useState<{ top: number; height: number } | null>(null);
  const [editingListing, setEditingListing] = useState<MarketplaceListing | null>(null);
  const [responseListing, setResponseListing] = useState<MarketplaceListing | null>(null);
  const [responseMessage, setResponseMessage] = useState('');
  const [saleListing, setSaleListing] = useState<MarketplaceListing | null>(null);
  const [confirmDeleteListing, setConfirmDeleteListing] = useState<MarketplaceListing | null>(null);
  const [openListingMenuId, setOpenListingMenuId] = useState<string | null>(null);
  const [saleSource, setSaleSource] = useState<SaleSource>('work_social');
  const [kind, setKind] = useState<MarketplaceKind>('sale');
  const [newCategory, setNewCategory] = useState<MarketplaceCategory>('machinery');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [price, setPrice] = useState('');
  const [pricePeriod, setPricePeriod] = useState('');
  const [condition, setCondition] = useState('');
  const [phone, setPhone] = useState('');
  const [images, setImages] = useState<File[]>([]);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    if (view === 'applications') {
      const result = await listMyMarketplaceResponses(profileId);
      if (result.error) setError(result.error.message);
      else setApplications(result.data ?? []);
      setListings([]);
    } else {
      const result = await listMarketplaceListings({ profileId, mine: view === 'mine', category: view === 'mine' ? 'all' : category, search });
      if (result.error) setError(result.error.message);
      else setListings(result.data ?? []);
    }
    setLoading(false);
  }, [profileId, view, category, search]);

  useEffect(() => { void load(); }, [load]);

  // Track the visible viewport while the composer is open so Android's
  // on-screen keyboard cannot cover its Cancel / Publish actions.
  useEffect(() => {
    if (!showComposer) {
      setComposerViewport(null);
      return;
    }
    const viewport = window.visualViewport;
    const updateVisibleViewport = () => {
      const next = {
        top: Math.max(0, Math.round(viewport?.offsetTop ?? 0)),
        height: Math.max(0, Math.round(viewport?.height ?? window.innerHeight)),
      };
      setComposerViewport((current) => current?.top === next.top && current.height === next.height ? current : next);
    };
    updateVisibleViewport();
    viewport?.addEventListener('resize', updateVisibleViewport);
    viewport?.addEventListener('scroll', updateVisibleViewport);
    window.addEventListener('resize', updateVisibleViewport);
    return () => {
      viewport?.removeEventListener('resize', updateVisibleViewport);
      viewport?.removeEventListener('scroll', updateVisibleViewport);
      window.removeEventListener('resize', updateVisibleViewport);
    };
  }, [showComposer]);

  useEffect(() => {
    const listingId = new URLSearchParams(window.location.search).get('listing');
    if (!listingId || loading) return;
    document.getElementById('ws-marketplace-listing-' + listingId)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [loading, listings]);

  const counts = useMemo(() => categories.map((item) => ({ ...item, label: t(categoryLabelKeys[item.id]), count: item.id === 'all' ? listings.length : listings.filter((listing) => listing.category === item.id).length })), [listings, language]);

  async function openSellerChat(listing: MarketplaceListing) {
    setOpenListingMenuId(null); setError('');
    const { data, error: chatError } = await supabase.rpc('create_direct_conversation', { target_profile: listing.profile_id });
    if (chatError || !data) { setError(chatError?.message ?? t('couldNotOpenSellerChat')); return; }
    navigate('/inbox?conversation=' + encodeURIComponent(data as string));
  }

  async function hideListing(listing: MarketplaceListing) {
    setOpenListingMenuId(null); setError('');
    const { error: hideError } = await supabase.from('hidden_marketplace_listings').insert({ profile_id: profileId, listing_id: listing.id });
    if (hideError) { setError(hideError.message); return; }
    setListings((current) => current.filter((item) => item.id !== listing.id));
    setNotice(t('listingHiddenNotice'));
  }

  async function copyListingLink(listing: MarketplaceListing) {
    setOpenListingMenuId(null);
    const url = window.location.origin + '/marketplace?listing=' + encodeURIComponent(listing.id);
    try { await navigator.clipboard.writeText(url); setNotice(t('listingLinkCopied')); }
    catch { setError(t('couldNotCopyListingLink')); }
  }
  function openEditListing(listing: MarketplaceListing) {
    setEditingListing(listing); setKind(listing.kind); setNewCategory(listing.category); setTitle(listing.title);
    setDescription(listing.description ?? ''); setLocation(listing.location ?? ''); setPrice(listing.price_amount === null ? '' : String(listing.price_amount));
    setPricePeriod(listing.price_period ?? ''); setCondition(listing.condition ?? ''); setPhone(listing.contact_phone ?? '');
    setImages([]); setSubmitAttempted(false); setError(''); setSaleListing(null); setShowComposer(true);
  }

  async function removeListing(listing: MarketplaceListing) {
    setSaving(true); setError('');
    const result = await deleteMarketplaceListing(listing.id, profileId);
    setSaving(false);
    if (result.error) { setError(result.error.message); return; }
    setConfirmDeleteListing(null); setSaleListing(null); setNotice(t('listingAndPhotosDeleted')); await load();
  }

  async function submitListing() {
    setSubmitAttempted(true);
    if (title.trim().length < 4) {
      setError(t('listingTitleRequired'));
      titleInputRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      titleInputRef.current?.focus({ preventScroll: true });
      return;
    }
    setSaving(true); setError(''); setNotice('');
    let result;
    try {
      const input = { kind, category: newCategory, title, description, location, priceAmount: price ? Number(price) : null, pricePeriod, condition, contactPhone: phone, images };
      result = editingListing ? await updateMarketplaceListing(editingListing.id, profileId, input) : await createMarketplaceListing(profileId, input);
    } catch (cause) {
      setError(cause instanceof TypeError && cause.message === 'Failed to fetch'
        ? t('networkRequestFailed')
        : cause instanceof Error ? cause.message : t('listingPublishFailed'));
      setSaving(false);      return;
    }
    setSaving(false);
    if (result.error) {
      setError(result.error instanceof TypeError && result.error.message === 'Failed to fetch'
        ? t('networkRequestFailed')
        : result.error.message);
      return;
    }
    setTitle(''); setDescription(''); setLocation(''); setPrice(''); setPricePeriod(''); setCondition(''); setPhone(''); setImages([]); setSubmitAttempted(false);
    setShowComposer(false); setEditingListing(null); setView('mine'); setNotice(editingListing ? t('listingUpdated') : t('listingPublished'));
    await load();
  }

  async function submitResponse() {
    if (!responseListing || responseMessage.trim().length < 2) return;
    setSaving(true); setError('');
    const responseType = responseListing.kind === 'job' ? 'application' : 'inquiry';
    const result = await respondToMarketplaceListing(responseListing.id, profileId, responseType, responseMessage);
    setSaving(false);
    if (result.error) { setError(result.error.message); return; }
    setResponseListing(null); setResponseMessage(''); setNotice(responseType === 'application' ? t('jobApplicationSent') : t('inquirySent'));
    if (view === 'applications') await load();
  }

  async function changeStatus(listing: MarketplaceListing, status: MarketplaceStatus, source?: SaleSource) {
    setSaving(true); setError('');
    const result = await updateMarketplaceStatus(listing.id, profileId, status, source);
    setSaving(false);
    if (result.error) { setError(result.error.message); return; }
    setSaleListing(null); setNotice(t('listingStatusUpdated') + statusLabels[status] + '.');
    await load();
  }

  return <main className="ws-marketplace" style={{ width: '100%', maxWidth: 1240, margin: '0 auto', padding: 'clamp(12px,2.4vw,28px) clamp(12px,2.4vw,24px) 110px', boxSizing: 'border-box', color: '#111827' }}>
    <style>{`
      .ws-marketplace *{box-sizing:border-box}.ws-marketplace button:focus-visible,.ws-marketplace input:focus-visible,.ws-marketplace select:focus-visible,.ws-marketplace textarea:focus-visible{outline:2px solid #2563EB;outline-offset:2px}
      .ws-marketplace{--ws-marketplace-ink:#101828;--ws-marketplace-muted:#667085;--ws-marketplace-line:#E7ECF3;--ws-marketplace-blue:#2563EB;--ws-marketplace-soft:#F4F7FC}
      .ws-marketplace-header{position:relative;overflow:hidden!important;border:1px solid rgba(37,99,235,.18)!important;border-radius:22px!important;background:linear-gradient(125deg,rgba(255,255,255,.98),rgba(239,248,255,.94) 62%,rgba(236,254,255,.90))!important;box-shadow:0 14px 34px rgba(37,99,235,.09),0 2px 8px rgba(15,23,42,.035),inset 0 1px 0 rgba(255,255,255,.98)!important;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);padding:clamp(18px,3vw,28px)!important}
      .ws-marketplace-header:after{content:'';position:absolute;width:190px;height:190px;right:-65px;top:-95px;border-radius:50%;background:radial-gradient(circle,rgba(37,99,235,.10),rgba(37,99,235,0));pointer-events:none}
      .ws-marketplace-header h1{font-size:clamp(26px,4vw,34px)!important;letter-spacing:-.045em!important}
      .ws-marketplace-header p{font-size:13px!important;line-height:1.55!important;max-width:520px}
      .ws-marketplace-header button{position:relative;z-index:1;min-height:46px!important;padding:0 18px!important;border-radius:13px!important;box-shadow:0 5px 14px rgba(37,99,235,.17)}
      .ws-marketplace-tabs{display:flex;gap:5px;width:max-content;max-width:100%;padding:5px;border:1px solid rgba(148,183,220,.32);border-radius:15px;background:linear-gradient(145deg,rgba(255,255,255,.90),rgba(239,246,255,.82));box-shadow:0 6px 18px rgba(37,99,235,.055),inset 0 1px 0 #fff;backdrop-filter:blur(10px);margin-bottom:16px;overflow-x:auto}
      .ws-marketplace-tabs button{min-height:40px!important;padding:0 15px!important;border:0!important;border-radius:11px!important;background:transparent!important;color:#667085!important;font-size:12px!important;font-weight:750!important}
      .ws-marketplace-tabs button[aria-pressed=true]{background:#FFFFFF!important;color:#1D4ED8!important;box-shadow:0 2px 8px rgba(16,24,40,.09)!important}
      .ws-marketplace-search-panel{padding:13px!important;border:1px solid rgba(148,183,220,.32)!important;border-radius:18px!important;background:linear-gradient(145deg,rgba(255,255,255,.94),rgba(245,250,255,.88))!important;box-shadow:0 9px 24px rgba(37,99,235,.065),inset 0 1px 0 #fff!important;backdrop-filter:blur(12px)}
      .ws-marketplace-search-panel input{min-height:48px!important;padding:0 15px!important;border:1px solid #E4EAF2!important;border-radius:13px!important;background:#F9FAFC!important;font-size:13px!important}
      .ws-marketplace-cat{min-height:40px!important;padding:0 14px!important;border-radius:12px!important;font-size:11.5px!important;transition:background .16s ease,border-color .16s ease,color .16s ease}
      .ws-marketplace-cat[aria-pressed=true]{border-color:#C7D9FF!important;background:#EFF5FF!important;color:#1D4ED8!important}
      .ws-marketplace-card{border:1px solid rgba(148,183,220,.32)!important;border-radius:19px!important;background:linear-gradient(150deg,rgba(255,255,255,.97),rgba(245,250,255,.91))!important;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);box-shadow:0 9px 24px rgba(31,76,128,.075),inset 0 1px 0 rgba(255,255,255,.98)!important;transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease,filter .18s ease;-webkit-tap-highlight-color:transparent}
      .ws-marketplace-card:hover{transform:translateY(-2px);border-color:rgba(0,180,220,.38)!important;box-shadow:0 14px 30px rgba(37,99,235,.12),inset 0 1px 0 #fff!important}.ws-marketplace-card:active{transform:scale(.985) translateY(1px);border-color:rgba(37,99,235,.50)!important;box-shadow:inset 0 2px 8px rgba(37,99,235,.10),0 0 0 2px rgba(0,229,255,.12),0 6px 16px rgba(37,99,235,.13)!important;filter:saturate(1.08)}
      .ws-marketplace-image{height:190px!important;background:#F1F4F9!important}
      .ws-marketplace-placeholder{height:160px!important;background:linear-gradient(135deg,#EFF5FF,#F7F9FC)!important}
      .ws-marketplace-dialog{border:1px solid #E7ECF3!important;border-radius:20px!important;box-shadow:0 28px 90px rgba(16,24,40,.24)!important}
      .ws-marketplace-dialog--composer{height:auto!important;max-height:90dvh!important;overflow-y:auto!important}
      .ws-marketplace-dialog--composer .ws-marketplace-dialog-header{padding:20px 22px 15px!important;background:linear-gradient(110deg,#FFFFFF,#F8FAFF)!important}
      .ws-marketplace-dialog--composer .ws-marketplace-dialog-body{flex:0 0 auto!important;overflow:visible!important;padding:16px 22px 20px!important;scroll-padding-bottom:24px}
      .ws-marketplace-dialog--composer .ws-marketplace-dialog-footer{position:static!important;bottom:auto!important;box-shadow:none!important;background:#FFFFFF!important;padding:14px 22px calc(16px + env(safe-area-inset-bottom))!important}
      .ws-marketplace-dialog--composer input,.ws-marketplace-dialog--composer textarea{min-height:46px!important;border-color:#E1E7F0!important;border-radius:12px!important;background:#FFFFFF!important;font-size:13px!important}
      .ws-marketplace-dialog--composer label{font-size:12px!important;color:#344054!important}
      .ws-marketplace-dialog--composer .ws-marketplace-dialog-header h2{font-size:21px!important;letter-spacing:-.035em}
      .ws-marketplace-dialog--composer .ws-marketplace-dialog-footer button{min-height:46px!important;border-radius:12px!important}
      .ws-marketplace-modal{overflow-y:auto!important;place-items:start center!important;padding:clamp(10px,3vh,28px) 12px!important}
      .ws-marketplace-required-empty{border-color:#DC2626!important;background:#FFF8F8!important}
      .ws-marketplace-optional-empty{border-color:#DCE5F1!important;background:#FFFFFF!important}
      .ws-marketplace .ws-marketplace-card h2{letter-spacing:-.02em}
      @media(hover:none){.ws-marketplace-card:hover{transform:none;box-shadow:0 3px 14px rgba(16,24,40,.045)!important}}
      @media(max-width:560px){.ws-marketplace-header{padding:18px!important;border-radius:18px!important}.ws-marketplace-header button{width:100%}.ws-marketplace-tabs{width:100%;display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}.ws-marketplace-tabs button{padding:0 8px!important;font-size:11px!important}.ws-marketplace-search-panel{padding:10px!important}.ws-marketplace-grid{gap:12px!important}.ws-marketplace-image{height:220px!important}.ws-marketplace-dialog--composer{width:100%;max-height:calc(100dvh - 20px)!important;border-radius:18px!important}.ws-marketplace-dialog--composer .ws-marketplace-dialog-header{padding:16px 16px 12px!important}.ws-marketplace-dialog--composer .ws-marketplace-dialog-body{padding:14px 16px 18px!important}.ws-marketplace-dialog--composer .ws-marketplace-dialog-footer{padding:12px 16px calc(14px + env(safe-area-inset-bottom))!important}}
      @media(min-width:561px) and (max-width:820px){.ws-marketplace-image{height:170px!important}}@media(prefers-reduced-motion:reduce){.ws-marketplace-card{transition:none!important}}
      
      .ws-marketplace-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.ws-marketplace-cats{display:flex;gap:7px;overflow-x:auto;padding:2px 0 8px;scrollbar-width:thin}
      .ws-marketplace-cat{flex:0 0 auto;min-height:38px;padding:0 12px;border:1px solid #E5E7EB;border-radius:999px;background:#FFFFFF;color:#4B5563;font-size:12px;font-weight:750;white-space:nowrap;cursor:pointer}
      .ws-marketplace-cat[aria-pressed=true]{border-color:#BFDBFE;background:#EFF6FF;color:#1D4ED8}
      .ws-marketplace-card{min-width:0;overflow:hidden;border:1px solid #E5E7EB;border-radius:14px;background:#FFFFFF;box-shadow:0 2px 8px rgba(17,24,39,.045)}
      .ws-marketplace-image{width:100%;height:174px;object-fit:cover;display:block;background:#F3F4F6}.ws-marketplace-gallery-main{position:relative}.ws-marketplace-gallery-open{display:block;width:100%;padding:0;border:0;background:#F3F4F6;cursor:zoom-in}.ws-marketplace-gallery-arrow{position:absolute;top:50%;transform:translateY(-50%);width:32px;height:36px;border:0;border-radius:8px;background:rgba(17,24,39,.62);color:#fff;font-size:26px;line-height:1;cursor:pointer}.ws-marketplace-gallery-prev{left:8px}.ws-marketplace-gallery-next{right:8px}.ws-marketplace-gallery-count{position:absolute;right:9px;bottom:9px;padding:4px 7px;border-radius:999px;background:rgba(17,24,39,.72);color:#fff;font-size:10px;font-weight:800}.ws-marketplace-thumbnails{display:flex;gap:6px;overflow-x:auto;padding:7px;background:#fff;scrollbar-width:thin}.ws-marketplace-thumbnails button{flex:0 0 48px;width:48px;height:42px;padding:2px;border:1px solid #E5E7EB;border-radius:7px;background:#fff;cursor:pointer}.ws-marketplace-thumbnails button.is-active{border:2px solid #2563EB}.ws-marketplace-thumbnails img{width:100%;height:100%;object-fit:cover;border-radius:4px}.ws-marketplace-photo-viewer{position:fixed;inset:0;z-index:1500;display:flex;align-items:center;justify-content:center;gap:14px;padding:56px 16px 44px;background:rgba(0,0,0,.94)}.ws-marketplace-photo-viewer>img{display:block;width:auto!important;height:auto!important;max-width:calc(100vw - 24px)!important;max-height:calc(100dvh - 140px)!important;min-width:0;min-height:0;object-fit:contain!important;object-position:center;flex:0 1 auto;margin:auto}.ws-marketplace-viewer-close{position:absolute;top:14px;right:14px;z-index:4;width:40px;height:40px;border:1px solid rgba(255,255,255,.25);border-radius:50%;background:rgba(255,255,255,.12);color:#fff;font-size:19px;cursor:pointer;backdrop-filter:blur(12px)}.ws-marketplace-viewer-zone{position:absolute;top:58px;bottom:66px;z-index:2;width:50%;min-width:0;min-height:0;padding:0!important;border:0!important;border-radius:0!important;background:transparent!important;background-color:transparent!important;background-image:none!important;box-shadow:none!important;appearance:none;-webkit-appearance:none;-webkit-tap-highlight-color:transparent;outline:none!important;opacity:1;cursor:pointer;touch-action:manipulation}.ws-marketplace-viewer-zone:focus,.ws-marketplace-viewer-zone:focus-visible,.ws-marketplace-viewer-zone:active{background:transparent!important;background-color:transparent!important;background-image:none!important;box-shadow:none!important;outline:none!important}.ws-marketplace-viewer-zone-left{left:0}.ws-marketplace-viewer-zone-right{right:0}.ws-marketplace-viewer-hint{position:absolute;top:50%;z-index:3;transform:translateY(-50%);display:grid;place-items:center;width:38px;height:58px;border:1px solid rgba(255,255,255,.16);border-radius:14px;background:rgba(255,255,255,.10);color:rgba(255,255,255,.8);font-size:30px;pointer-events:none;backdrop-filter:blur(10px)}.ws-marketplace-viewer-hint-left{left:14px}.ws-marketplace-viewer-hint-right{right:14px}.ws-marketplace-viewer-count{position:absolute;bottom:43px;left:50%;transform:translateX(-50%);color:rgba(255,255,255,.8);font-size:11px;font-weight:750}.ws-marketplace-viewer-dots{position:absolute;bottom:15px;left:50%;z-index:4;transform:translateX(-50%);display:flex;align-items:center;justify-content:center;gap:7px;max-width:80vw;padding:8px 12px;border:1px solid rgba(255,255,255,.14);border-radius:999px;background:rgba(255,255,255,.10);backdrop-filter:blur(14px)}.ws-marketplace-viewer-dots button{width:7px;height:7px;min-width:7px;padding:0;border:0;border-radius:50%;background:rgba(255,255,255,.42);cursor:pointer;transition:width .18s ease,background .18s ease}.ws-marketplace-viewer-dots button.is-active{width:20px;border-radius:999px;background:#fff}.ws-marketplace-placeholder{height:120px;display:grid;place-items:center;background:linear-gradient(135deg,#EFF6FF,#F8FAFC);color:#2563EB;font-size:36px}
      .ws-marketplace-modal{position:fixed;inset:0;z-index:1300;display:grid;place-items:center;padding:12px;background:rgba(17,24,39,.48);overflow:hidden}
      .ws-marketplace-dialog{width:min(620px,100%);max-height:min(88dvh,900px);overflow:auto;padding:18px;border:1px solid #E5E7EB;border-radius:16px;background:#FFFFFF;box-shadow:0 24px 70px rgba(17,24,39,.24)}
      .ws-marketplace-dialog--composer{height:min(90dvh,900px);max-height:90dvh;display:flex;flex-direction:column;overflow:hidden;padding:0}
      .ws-marketplace-dialog--composer .ws-marketplace-dialog-header{flex:0 0 auto;padding:16px 18px 12px;border-bottom:1px solid #F3F4F6;background:#FFFFFF}
      .ws-marketplace-dialog--composer .ws-marketplace-dialog-body{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:4px 18px 14px;scroll-padding-bottom:18px}
      .ws-marketplace-dialog--composer .ws-marketplace-dialog-footer{position:sticky;bottom:0;z-index:5;flex:0 0 auto;display:flex;justify-content:flex-end;gap:8px;padding:12px 18px calc(12px + env(safe-area-inset-bottom));border-top:1px solid #E5E7EB;background:rgba(255,255,255,.98);box-shadow:0 -5px 14px rgba(17,24,39,.05)}
      .ws-marketplace-required-empty{border:1.5px solid #DC2626!important;background:#FFF7F7!important;box-shadow:0 0 0 3px rgba(220,38,38,.09)}
      .ws-marketplace-optional-empty{border-color:#93C5FD!important;background:#F8FBFF!important}
      .ws-marketplace-form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.ws-marketplace-dropdown{position:relative;min-width:0}.ws-marketplace-dropdown-menu{position:absolute;top:calc(100% + 5px);left:0;right:0;z-index:20;max-height:220px;overflow-y:auto;border:1px solid #D1D5DB;border-radius:10px;background:#FFFFFF;box-shadow:0 12px 30px rgba(17,24,39,.16)}
      @media(max-width:820px){.ws-marketplace-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
      @media(max-width:560px){.ws-marketplace-grid{grid-template-columns:1fr}.ws-marketplace-image{height:210px}.ws-marketplace-form-grid{grid-template-columns:1fr}.ws-marketplace-dialog{padding:14px}.ws-marketplace-dialog--composer{width:100%;height:min(86dvh,900px);max-height:86dvh;padding:0;border-radius:16px 16px 12px 12px}.ws-marketplace-dialog--composer .ws-marketplace-dialog-header{padding:14px 14px 10px}.ws-marketplace-dialog--composer .ws-marketplace-dialog-body{padding:4px 14px 12px}.ws-marketplace-dialog--composer .ws-marketplace-dialog-footer{padding:10px 14px calc(10px + env(safe-area-inset-bottom))}.ws-marketplace-header{align-items:flex-start!important;flex-direction:column}}
      /* Full Light Glass 2027 treatment for Marketplace's nested and conditional surfaces */
      .ws-marketplace .ws-marketplace-card{border:1px solid rgba(148,183,220,.32)!important;border-radius:19px!important;background:linear-gradient(150deg,rgba(255,255,255,.97),rgba(245,250,255,.91))!important;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);box-shadow:0 9px 24px rgba(31,76,128,.075),inset 0 1px 0 #fff!important}
      .ws-marketplace .ws-marketplace-card>div:not(.ws-marketplace-gallery){background:transparent}
      .ws-marketplace .ws-marketplace-card button:not(.ws-marketplace-gallery-arrow):not(.ws-marketplace-gallery-open):not(.ws-marketplace-viewer-zone){transition:transform .15s ease,box-shadow .15s ease,border-color .15s ease;-webkit-tap-highlight-color:transparent}
      .ws-marketplace .ws-marketplace-card button:active{transform:scale(.975)}
      .ws-marketplace-dialog{border:1px solid rgba(148,183,220,.40)!important;border-radius:22px!important;background:linear-gradient(150deg,rgba(255,255,255,.99),rgba(242,249,255,.97) 68%,rgba(236,254,255,.94))!important;box-shadow:0 24px 64px rgba(15,35,65,.22),inset 0 1px 0 #fff!important;backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px)}
      .ws-marketplace-modal{background:rgba(17,32,54,.38)!important;backdrop-filter:blur(10px)!important;-webkit-backdrop-filter:blur(10px)!important}
      .ws-marketplace-dialog-header{border-bottom-color:rgba(148,183,220,.25)!important;background:linear-gradient(120deg,rgba(255,255,255,.96),rgba(239,248,255,.92))!important}
      .ws-marketplace-dialog-body{background:transparent!important}
      .ws-marketplace-dialog-footer{border-top-color:rgba(148,183,220,.28)!important;background:rgba(248,251,255,.94)!important;box-shadow:0 -5px 18px rgba(37,99,235,.045)!important}
      .ws-marketplace-dialog input:not([type=file]),.ws-marketplace-dialog textarea,.ws-marketplace-dialog select,.ws-marketplace-dropdown>button{border:1px solid rgba(148,183,220,.42)!important;border-radius:12px!important;background:rgba(255,255,255,.92)!important;color:#111827!important;box-shadow:inset 0 1px 2px rgba(15,23,42,.025),0 4px 12px rgba(37,99,235,.035)!important}
      .ws-marketplace-dialog input:focus,.ws-marketplace-dialog textarea:focus,.ws-marketplace-dialog select:focus,.ws-marketplace-dropdown>button:focus{outline:3px solid rgba(37,99,235,.12)!important;border-color:#93C5FD!important}
      .ws-marketplace-dropdown-menu{border:1px solid rgba(148,183,220,.42)!important;border-radius:14px!important;background:linear-gradient(145deg,#fff,#F1F8FF)!important;box-shadow:0 16px 34px rgba(37,99,235,.14)!important;backdrop-filter:blur(16px)}
      .ws-marketplace-dropdown-menu button{border-radius:9px!important}
      .ws-marketplace-dropdown-menu button[aria-selected=true],.ws-marketplace-dropdown-menu button:hover{background:#EFF6FF!important;color:#1D4ED8!important}
      .ws-marketplace-cat{border-color:rgba(148,183,220,.38)!important;background:linear-gradient(145deg,#fff,#F3F8FF)!important;box-shadow:0 3px 9px rgba(37,99,235,.035)!important}
      .ws-marketplace-cat[aria-pressed=true]{border-color:rgba(37,99,235,.28)!important;background:linear-gradient(120deg,#EFF6FF,#ECFEFF)!important;box-shadow:0 4px 12px rgba(37,99,235,.08)!important}
      .ws-marketplace-gallery,.ws-marketplace-thumbnails{background:linear-gradient(145deg,#F7FAFF,#EFF8FF)!important}
      .ws-marketplace-thumbnails button{border-color:rgba(148,183,220,.40)!important;border-radius:9px!important}
      .ws-marketplace-thumbnails button.is-active{border-color:#2563EB!important;box-shadow:0 0 0 2px rgba(0,229,255,.14)!important}
      .ws-marketplace-photo-viewer{background:rgba(8,18,34,.94)!important}
      .ws-marketplace-viewer-dots{border-color:rgba(255,255,255,.20)!important;background:rgba(255,255,255,.12)!important}
      .ws-marketplace-dialog button{-webkit-tap-highlight-color:transparent}
      .ws-marketplace-dialog button:active{transform:scale(.975)}
      .ws-marketplace-dialog button:disabled{filter:saturate(.65)}
      @media(prefers-reduced-motion:reduce){.ws-marketplace .ws-marketplace-card,.ws-marketplace .ws-marketplace-card button,.ws-marketplace-dialog button{transition:none!important}}


      /* Soft Colorful Premium 2027 — aligned with the approved Social Home visual language. */
      .ws-marketplace{padding:12px 12px calc(108px + env(safe-area-inset-bottom))!important;background:radial-gradient(ellipse at 0% 0%,rgba(221,214,254,.58),transparent 28rem),radial-gradient(ellipse at 100% 8%,rgba(186,230,253,.62),transparent 25rem),linear-gradient(180deg,#F7F5FF 0%,#F8FAFC 46%,#F8FAFC 100%);border-radius:0;color:#211B4B!important}
      .ws-marketplace-header{isolation:isolate!important;min-height:142px!important;padding:18px 16px 16px!important;border:1px solid rgba(255,255,255,.72)!important;border-radius:25px!important;background:linear-gradient(118deg,#6D5AE6 0%,#8B70E8 48%,#5796E8 100%)!important;box-shadow:0 15px 32px rgba(91,75,190,.20),inset 0 1px 0 rgba(255,255,255,.42)!important}
      .ws-marketplace-header:before{content:"";position:absolute;z-index:-1;width:190px;height:190px;right:62px;top:-116px;border-radius:50%;background:rgba(255,255,255,.16);pointer-events:none}
      .ws-marketplace-header:after{width:145px!important;height:145px!important;right:-40px!important;top:auto!important;bottom:-88px!important;background:rgba(186,230,253,.28)!important;box-shadow:-82px -22px 0 -45px rgba(255,255,255,.24)}
      .ws-marketplace-header>div{position:relative;z-index:1}
      .ws-marketplace-header>div>div:first-child{color:#F5F3FF!important;font-size:9px!important;letter-spacing:.13em!important}
      .ws-marketplace-header h1{color:#fff!important;font-size:clamp(29px,6vw,36px)!important;line-height:1.04!important;letter-spacing:-.05em!important;text-shadow:0 2px 10px rgba(43,34,112,.12)}
      .ws-marketplace-header p{color:rgba(255,255,255,.9)!important;font-size:12px!important;line-height:1.4!important}
      .ws-marketplace-header>button{min-height:48px!important;padding:7px 12px!important;border:1px solid rgba(255,255,255,.62)!important;border-radius:16px!important;background:linear-gradient(138deg,#FFF9E8 0%,#FFECC2 52%,#FBE2D5 100%)!important;color:#765019!important;box-shadow:0 10px 20px rgba(40,31,104,.16),inset 0 1px 0 #fff!important;font-weight:850!important}
      .ws-marketplace-tabs{width:100%!important;gap:5px!important;margin:0 0 13px!important;padding:5px!important;border:1px solid rgba(196,181,253,.55)!important;border-radius:17px!important;background:linear-gradient(112deg,rgba(255,255,255,.96),rgba(246,242,255,.96) 52%,rgba(239,247,255,.96))!important;box-shadow:0 8px 20px rgba(75,58,145,.09),inset 0 1px 0 #fff!important}
      .ws-marketplace-tabs button{min-height:42px!important;padding:0 9px!important;border:1px solid transparent!important;border-radius:12px!important;color:#6B6685!important;font-size:11px!important;font-weight:850!important}
      .ws-marketplace-tabs button[aria-pressed=true]{border-color:rgba(255,255,255,.55)!important;color:#fff!important;background:linear-gradient(135deg,#725CE7 0%,#8D70E8 52%,#659CEB 100%)!important;box-shadow:0 6px 14px rgba(104,83,198,.22),inset 0 1px 0 rgba(255,255,255,.24)!important}
      .ws-marketplace-search-panel{padding:12px!important;border:1px solid #DED7FB!important;border-radius:20px!important;background:linear-gradient(108deg,#FFFFFF 0%,#F2EDFF 48%,#E8F4FF 100%)!important;box-shadow:0 12px 27px rgba(105,83,194,.10),0 3px 8px rgba(15,23,42,.025),inset 0 1px 0 #fff!important}
      .ws-marketplace-search-panel input{min-height:46px!important;border:1px solid #E2DDF8!important;border-radius:14px!important;background:rgba(255,255,255,.94)!important;color:#211B4B!important;box-shadow:0 3px 10px rgba(91,75,190,.045)!important}
      .ws-marketplace-cats{gap:7px!important;padding:3px 0 7px!important;scrollbar-width:none!important}
      .ws-marketplace-cat{min-height:38px!important;padding:0 12px!important;border:1px solid rgba(196,181,253,.55)!important;border-radius:13px!important;background:rgba(255,255,255,.86)!important;color:#625A83!important;box-shadow:0 3px 9px rgba(91,75,190,.045)!important;font-size:11px!important;font-weight:800!important}
      .ws-marketplace-cat[aria-pressed=true]{border-color:#A99AEF!important;background:linear-gradient(120deg,#EDE9FE,#E8F4FF)!important;color:#5140A2!important;box-shadow:0 4px 12px rgba(105,83,194,.12)!important}
      .ws-marketplace-grid{gap:13px!important}
      .ws-marketplace-card{border:1px solid rgba(196,181,253,.45)!important;border-radius:20px!important;background:linear-gradient(150deg,rgba(255,255,255,.98),rgba(246,244,255,.94) 62%,rgba(239,248,255,.92))!important;box-shadow:0 10px 24px rgba(91,75,145,.075),inset 0 1px 0 #fff!important;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
      .ws-marketplace-card>div:first-child{padding:11px 12px 0!important}
      .ws-marketplace-card>div:last-child{padding:12px!important}
      .ws-marketplace-card h2{color:#282052!important;font-size:15px!important;letter-spacing:-.025em!important}
      .ws-marketplace-card p{color:#66708A!important}
      .ws-marketplace-image{height:184px!important;background:linear-gradient(135deg,#F0EBFF,#EAF4FF)!important}
      .ws-marketplace-gallery-open{background:linear-gradient(135deg,#F0EBFF,#EAF4FF)!important}
      .ws-marketplace-gallery-arrow{width:36px!important;height:40px!important;border:1px solid rgba(255,255,255,.35)!important;border-radius:13px!important;background:rgba(62,53,117,.62)!important;backdrop-filter:blur(10px)}
      .ws-marketplace-gallery-count{border:1px solid rgba(255,255,255,.22)!important;border-radius:999px!important;background:rgba(62,53,117,.62)!important;backdrop-filter:blur(10px)}
      .ws-marketplace-thumbnails{padding:8px 12px 11px!important;background:linear-gradient(135deg,#F6F2FF,#EEF7FF)!important}
      .ws-marketplace-thumbnails button{border:2px solid rgba(196,181,253,.55)!important;border-radius:11px!important}
      .ws-marketplace-thumbnails button.is-active{border-color:#8068E9!important;box-shadow:0 0 0 2px rgba(128,104,233,.15)!important}
      .ws-marketplace-placeholder{background:linear-gradient(135deg,#F0EBFF,#EAF4FF)!important;color:#8068E9!important}
      .ws-marketplace-dropdown-menu{border:1px solid rgba(196,181,253,.7)!important;border-radius:15px!important;background:linear-gradient(145deg,#fff,#F5F2FF)!important;box-shadow:0 16px 34px rgba(91,75,145,.16)!important}
      .ws-marketplace-dropdown-menu button[aria-selected=true],.ws-marketplace-dropdown-menu button:hover{background:#EEEAFE!important;color:#5140A2!important}
      .ws-marketplace-modal{background:rgba(43,35,83,.34)!important;backdrop-filter:blur(12px)!important;-webkit-backdrop-filter:blur(12px)!important}
      .ws-marketplace-dialog{border:1px solid rgba(196,181,253,.62)!important;border-radius:22px!important;background:linear-gradient(150deg,rgba(255,255,255,.99),rgba(246,244,255,.98) 62%,rgba(239,248,255,.97))!important;box-shadow:0 24px 64px rgba(43,35,83,.22),inset 0 1px 0 #fff!important}
      .ws-marketplace-dialog--composer{max-height:calc(100dvh - 20px)!important}
      .ws-marketplace-dialog--composer .ws-marketplace-dialog-header{background:linear-gradient(110deg,#FFFFFF,#F2EDFF 55%,#EAF4FF)!important;border-bottom-color:#E6E0FA!important}
      .ws-marketplace-dialog--composer .ws-marketplace-dialog-header h2,.ws-marketplace-dialog h2{color:#282052!important;letter-spacing:-.035em!important}
      .ws-marketplace-dialog--composer .ws-marketplace-dialog-body{padding-bottom:24px!important}
      .ws-marketplace-dialog--composer .ws-marketplace-dialog-footer{position:static!important;bottom:auto!important;background:rgba(255,255,255,.96)!important;box-shadow:none!important;border-top-color:#E6E0FA!important}
      .ws-marketplace-dialog input:not([type=file]),.ws-marketplace-dialog textarea,.ws-marketplace-dialog select,.ws-marketplace-dropdown>button{border:1px solid rgba(180,168,229,.48)!important;border-radius:12px!important;background:rgba(255,255,255,.96)!important;color:#211B4B!important}
      .ws-marketplace-dialog input:focus,.ws-marketplace-dialog textarea:focus,.ws-marketplace-dropdown>button:focus{outline:3px solid rgba(128,104,233,.13)!important;border-color:#A99AEF!important}
      .ws-marketplace-dialog button:active,.ws-marketplace-card button:active{transform:scale(.98)}
      .ws-marketplace button:focus-visible,.ws-marketplace input:focus-visible,.ws-marketplace select:focus-visible,.ws-marketplace textarea:focus-visible{outline:2px solid #725CE7!important;outline-offset:3px}
      .ws-marketplace button:disabled{cursor:not-allowed!important;opacity:.58}
      @media(max-width:560px){
        .ws-marketplace{padding:10px 11px calc(104px + env(safe-area-inset-bottom))!important}
        .ws-marketplace-header{min-height:130px!important;gap:8px!important;margin-bottom:12px!important;padding:15px 12px 13px!important;border-radius:21px!important}
        .ws-marketplace-header h1{font-size:29px!important}
        .ws-marketplace-header p{max-width:190px!important;font-size:11px!important}
        .ws-marketplace-header>button{min-height:44px!important;width:auto!important;padding:0 10px!important;font-size:11px!important}
        .ws-marketplace-tabs{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important}
        .ws-marketplace-tabs button{padding:0 5px!important;font-size:10px!important}
        .ws-marketplace-search-panel{padding:10px!important}
        .ws-marketplace-grid{grid-template-columns:1fr!important;gap:12px!important}
        .ws-marketplace-image{height:220px!important}
        .ws-marketplace-dialog--composer{width:100%!important;max-height:calc(100dvh - 16px)!important;border-radius:19px!important}
        .ws-marketplace-dialog--composer .ws-marketplace-dialog-header{padding:15px 15px 12px!important}
        .ws-marketplace-dialog--composer .ws-marketplace-dialog-body{padding:13px 15px 22px!important}
        .ws-marketplace-dialog--composer .ws-marketplace-dialog-footer{padding:12px 15px calc(14px + env(safe-area-inset-bottom))!important}
      }
      @media(max-width:380px){.ws-marketplace-header{gap:7px!important;padding:14px 11px 12px!important}.ws-marketplace-header p{max-width:160px!important}.ws-marketplace-header>button{font-size:10px!important;padding-inline:8px!important}.ws-marketplace-tabs button{font-size:9.5px!important}}
      @media(prefers-reduced-motion:reduce){.ws-marketplace-card,.ws-marketplace-card button,.ws-marketplace button{transition:none!important;animation:none!important}}

      /* Marketplace create/edit composer — complete Soft Colorful Premium treatment. */
      .ws-marketplace-field-counter{align-self:flex-end;color:#9690AA!important;font-size:9px!important;font-weight:700!important}
      .ws-marketplace-composer-intro{display:flex;align-items:center;gap:11px;margin:0 0 15px;padding:12px;border:1px solid #E3DDF9;border-radius:17px;background:linear-gradient(112deg,#F4F0FF 0%,#EEF5FF 58%,#EDFCFA 100%)}
      .ws-marketplace-composer-mark{display:grid;place-items:center;flex:0 0 42px;width:42px;height:42px;border-radius:14px;background:linear-gradient(140deg,#725CE7,#5796E8);color:#fff;font-size:21px;box-shadow:0 6px 13px rgba(105,83,194,.2)}
      .ws-marketplace-composer-intro strong{display:block;color:#30275D;font-size:13px;font-weight:900;letter-spacing:-.02em}
      .ws-marketplace-composer-intro small{display:block;margin-top:3px;color:#77718F;font-size:10px;line-height:1.45}
      .ws-marketplace-composer-steps{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 15px}
      .ws-marketplace-composer-steps span{display:inline-flex;align-items:center;gap:5px;min-height:27px;padding:0 9px;border:1px solid #E7E1F8;border-radius:999px;background:#fff;color:#6B638C;font-size:9px;font-weight:850}
      .ws-marketplace-composer-steps b{display:grid;place-items:center;width:16px;height:16px;border-radius:50%;background:#EEEAFE;color:#5946B5;font-size:9px}
      .ws-marketplace-form-section{margin-top:14px;padding:13px;border:1px solid #EAE5F8;border-radius:16px;background:linear-gradient(145deg,rgba(255,255,255,.98),rgba(249,247,255,.92) 65%,rgba(243,249,255,.92));box-shadow:0 4px 12px rgba(91,75,145,.035)}
      .ws-marketplace-form-section-title{display:flex;align-items:center;gap:8px;margin:0 0 11px;color:#352B69;font-size:12px;font-weight:900;letter-spacing:-.01em}
      .ws-marketplace-form-section-title span{display:grid;place-items:center;flex:0 0 27px;width:27px;height:27px;border-radius:9px;background:linear-gradient(135deg,#EEEAFE,#E8F4FF);color:#6653C1;font-size:14px}
      .ws-marketplace-form-section-title small{margin-left:auto;color:#9992B0;font-size:9px;font-weight:700;letter-spacing:0}
      .ws-marketplace-dialog--composer label{gap:6px!important;color:#403765!important;font-size:11px!important;font-weight:850!important}
      .ws-marketplace-dialog--composer label>span{color:#8A83A5!important;font-size:10px!important}
      .ws-marketplace-dialog--composer input:not([type=file]),.ws-marketplace-dialog--composer textarea{transition:border-color .16s ease,box-shadow .16s ease,background .16s ease!important}
      .ws-marketplace-dialog--composer input:not([type=file]):focus,.ws-marketplace-dialog--composer textarea:focus{border-color:#9B8BEA!important;box-shadow:0 0 0 3px rgba(128,104,233,.12),0 4px 12px rgba(91,75,190,.06)!important}
      .ws-marketplace-dialog--composer .ws-marketplace-dropdown>button{color:#51477A!important;font-size:12px!important;font-weight:750!important}
      .ws-marketplace-dialog--composer .ws-marketplace-dropdown-menu{border:1px solid #DED7F6!important;background:linear-gradient(145deg,#fff,#F6F3FF)!important}
      .ws-marketplace-dialog--composer .ws-marketplace-dropdown-menu button{min-height:43px!important;font-size:12px!important}
      .ws-marketplace-dialog--composer .ws-marketplace-dialog-header{position:relative!important;align-items:flex-start!important}
      .ws-marketplace-dialog--composer .ws-marketplace-dialog-header p{max-width:520px!important;color:#716B8A!important}
      .ws-marketplace-dialog--composer .ws-marketplace-dialog-header>button{flex:0 0 40px!important;width:40px!important;min-width:40px!important;min-height:40px!important;padding:0!important;border:1px solid #E4DDF7!important;border-radius:13px!important;background:linear-gradient(135deg,#fff,#F3F0FF)!important;color:#6556A9!important;font-size:15px!important}
      .ws-marketplace-dialog--composer .ws-marketplace-dialog-footer{align-items:center!important;flex-wrap:wrap!important}
      .ws-marketplace-dialog--composer .ws-marketplace-dialog-footer button:last-child{border:1px solid #6654C7!important;background:linear-gradient(125deg,#725CE7,#806BE8 50%,#5796E8)!important;color:#fff!important;box-shadow:0 7px 16px rgba(105,83,194,.22),inset 0 1px 0 rgba(255,255,255,.22)!important}
      .ws-marketplace-dialog--composer .ws-marketplace-dialog-footer button:first-child{border:1px solid #E2DDF0!important;background:linear-gradient(135deg,#fff,#F7F5FC)!important;color:#665F7D!important}
      .ws-marketplace-dialog--composer [style*="border: 1.5px dashed"]{justify-content:flex-start!important;min-height:104px!important;border:1.5px dashed #AA9AE9!important;background:linear-gradient(112deg,#F5F0FF,#EEF6FF 60%,#EDFCF8)!important}
      .ws-marketplace-dialog--composer [style*="border: 1.5px dashed"]>span:first-child{background:linear-gradient(140deg,#725CE7,#5796E8)!important;color:#fff!important}
      .ws-marketplace-dialog--composer .ws-marketplace-optional-empty{background:linear-gradient(110deg,#fff,#FAF8FF)!important}
      .ws-marketplace-dialog--composer .ws-marketplace-required-empty{border-color:#E88B9C!important;background:#FFF7F9!important}
      .ws-marketplace-dialog--composer [role="alert"]{border:1px solid #F3C6CE!important;background:linear-gradient(110deg,#FFF3F5,#FFF9F1)!important;color:#A63B53!important}
      @media(max-width:560px){
        .ws-marketplace-composer-intro{padding:10px;border-radius:14px}
        .ws-marketplace-composer-mark{width:38px;height:38px;flex-basis:38px}
        .ws-marketplace-form-section{margin-top:11px;padding:11px;border-radius:14px}
        .ws-marketplace-form-section-title{margin-bottom:9px}
        .ws-marketplace-composer-steps{gap:5px}
        .ws-marketplace-composer-steps span{padding:0 7px;font-size:8px}
        .ws-marketplace-dialog--composer .ws-marketplace-dialog-footer{gap:7px!important}
        .ws-marketplace-dialog--composer .ws-marketplace-dialog-footer button{min-height:45px!important;font-size:11px!important}
      }
      @media(prefers-reduced-motion:reduce){.ws-marketplace-dialog--composer input,.ws-marketplace-dialog--composer textarea{transition:none!important}}



      /* Listing/post cards and every nested Marketplace surface share one 2027 card system. */
      .ws-marketplace-grid{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(min(100%,290px),1fr))!important;align-items:stretch!important;gap:15px!important}
      .ws-marketplace-card{display:flex!important;flex-direction:column!important;min-width:0!important;overflow:hidden!important;border:1px solid rgba(196,181,253,.52)!important;border-radius:22px!important;background:linear-gradient(155deg,#FFFFFF 0%,#FBFAFF 54%,#F1F8FF 100%)!important;box-shadow:0 12px 28px rgba(91,75,145,.085),inset 0 1px 0 #fff!important;transition:transform .18s ease,box-shadow .18s ease!important}
      .ws-marketplace-card>div:first-child{padding:13px 14px 0!important}
      .ws-marketplace-card>div:last-child{display:flex!important;flex:1 1 auto!important;flex-direction:column!important;padding:13px 14px 14px!important}
      .ws-marketplace-card>div:last-child>div:last-child{margin-top:auto!important;padding-top:12px!important;border-top:1px solid #EAE6F8!important}
      .ws-marketplace-card>div:first-child>button{min-height:42px!important;border-radius:13px!important}
      .ws-marketplace-card>div:first-child img,.ws-marketplace-card>div:first-child button>span:first-of-type{box-shadow:0 0 0 3px #F0ECFF!important}
      .ws-marketplace-card h2{font-size:16px!important;line-height:1.3!important}
      .ws-marketplace-card strong{letter-spacing:-.02em}
      .ws-marketplace-card>div:last-child>div:first-child>span:first-child{padding:5px 8px!important;border-radius:8px!important;background:#EEEAFE!important;color:#5946B5!important}
      .ws-marketplace-card>div:last-child>div:first-child>span:last-child{padding:5px 9px!important;border:1px solid rgba(16,185,129,.12)!important}
      .ws-marketplace-card>div:last-child>div:last-child button{min-height:39px!important;padding-inline:14px!important;border-radius:12px!important;font-size:11px!important;font-weight:850!important}
      .ws-marketplace-card button:focus-visible{outline-offset:3px!important}
      .ws-marketplace-photo-viewer{background:rgba(26,21,55,.96)!important;backdrop-filter:blur(16px)!important}
      .ws-marketplace-photo-viewer button{border:1px solid rgba(255,255,255,.18)!important;border-radius:14px!important;background:rgba(255,255,255,.12)!important;color:#fff!important}
      .ws-marketplace-dialog{display:flex!important;flex-direction:column!important;min-width:0!important;max-height:min(92dvh,900px)!important;overflow:hidden!important}
      .ws-marketplace-dialog--composer{width:min(100% - 24px,680px)!important}
      .ws-marketplace-dialog--composer .ws-marketplace-dialog-header{flex:0 0 auto!important;gap:12px!important;padding:17px 19px 14px!important}      .ws-marketplace-dialog--composer .ws-marketplace-dialog-header h2{font-size:21px!important;line-height:1.15!important}
      .ws-marketplace-dialog--composer .ws-marketplace-dialog-header p{font-size:11px!important;line-height:1.5!important}
      .ws-marketplace-dialog--composer .ws-marketplace-dialog-body{flex:1 1 auto!important;min-height:0!important;overflow-y:auto!important;overscroll-behavior:contain!important;padding:15px 19px 20px!important;scrollbar-width:thin;scrollbar-color:#C7BDF1 transparent}
      .ws-marketplace-dialog--composer .ws-marketplace-dialog-footer{flex:0 0 auto!important;display:flex!important;justify-content:flex-end!important;gap:9px!important;padding:12px 19px calc(13px + env(safe-area-inset-bottom))!important;border-top:1px solid #E8E2FA!important}
      .ws-marketplace-dialog--composer .ws-marketplace-dialog-footer button{min-width:112px!important;min-height:46px!important;border-radius:13px!important;font-weight:850!important}
      .ws-marketplace-form-grid{gap:11px!important}
      .ws-marketplace-dialog--composer label{color:#39315F!important;font-size:11px!important;font-weight:850!important;line-height:1.45!important}
      .ws-marketplace-dialog--composer label>span{font-size:10px!important;font-weight:650!important}
      .ws-marketplace-dialog--composer input:not([type=file]),.ws-marketplace-dialog--composer textarea{width:100%!important;min-width:0!important;min-height:47px!important;padding:11px 13px!important;border:1px solid #E2DDF8!important;border-radius:13px!important;background:linear-gradient(180deg,#FFFFFF,#FCFBFF)!important;color:#211B4B!important;font-size:13px!important;box-shadow:0 3px 9px rgba(91,75,190,.035)!important}
      .ws-marketplace-dialog--composer textarea{min-height:112px!important;line-height:1.55!important}
      .ws-marketplace-dialog--composer input::placeholder,.ws-marketplace-dialog--composer textarea::placeholder{color:#9B96B1!important}
      .ws-marketplace-dialog--composer .ws-marketplace-optional-empty{background:linear-gradient(110deg,#FFFFFF,#F8F6FF)!important}
      .ws-marketplace-dialog--composer .ws-marketplace-required-empty{border-color:#F0A6B4!important;background:#FFF8FA!important}
      .ws-marketplace-dialog--composer .ws-marketplace-dropdown>button{min-height:47px!important;padding:0 12px!important;border-radius:13px!important;background:#fff!important}
      .ws-marketplace-dialog--composer .ws-marketplace-dropdown-menu{z-index:30!important;max-height:230px!important;overflow:auto!important}
      .ws-marketplace-dialog--composer [style*="border: 1.5px dashed"]{min-height:104px!important;border:1.5px dashed #B7A9F1!important;border-radius:17px!important;background:linear-gradient(115deg,#F7F3FF 0%,#F0F7FF 100%)!important;box-shadow:inset 0 1px 0 #fff!important}
      .ws-marketplace-dialog--composer [style*="grid-template-columns: repeat(3"]{gap:9px!important}
      .ws-marketplace-dialog--composer [role="alert"]{border-radius:13px!important;background:linear-gradient(110deg,#FFF4F5,#FFF8F0)!important}
      .ws-marketplace-dialog:not(.ws-marketplace-dialog--composer){width:min(100% - 28px,460px)!important;padding:20px!important;gap:10px!important}
      .ws-marketplace-dialog:not(.ws-marketplace-dialog--composer)>h2{font-size:19px!important;line-height:1.2!important}
      .ws-marketplace-dialog:not(.ws-marketplace-dialog--composer)>p{line-height:1.55!important}
      .ws-marketplace-dialog:not(.ws-marketplace-dialog--composer) button{min-height:42px!important;padding:0 13px!important;border-radius:12px!important;font-weight:800!important}
      .ws-marketplace-modal{z-index:1000!important;padding:12px!important}
      @media(hover:hover){.ws-marketplace-card:hover{transform:translateY(-2px)!important;box-shadow:0 17px 34px rgba(91,75,145,.13),inset 0 1px 0 #fff!important}}
      @media(max-width:560px){
        .ws-marketplace-grid{grid-template-columns:minmax(0,1fr)!important;gap:13px!important}
        .ws-marketplace-card{border-radius:19px!important}
        .ws-marketplace-card>div:first-child{padding:12px 12px 0!important}
        .ws-marketplace-card>div:last-child{padding:12px!important}
        .ws-marketplace-image{height:218px!important}
        .ws-marketplace-dialog--composer{width:100%!important;max-height:calc(100dvh - 12px)!important;border-radius:20px!important}
        .ws-marketplace-dialog--composer .ws-marketplace-dialog-header{padding:15px 14px 12px!important}
        .ws-marketplace-dialog--composer .ws-marketplace-dialog-body{padding:12px 14px 18px!important}
        .ws-marketplace-dialog--composer .ws-marketplace-dialog-footer{padding:10px 14px calc(12px + env(safe-area-inset-bottom))!important}
        .ws-marketplace-dialog--composer .ws-marketplace-dialog-footer button{flex:1 1 0!important;min-width:0!important}
        .ws-marketplace-form-grid{grid-template-columns:1fr!important;gap:10px!important}
      }
      @media(max-height:620px){.ws-marketplace-dialog--composer{max-height:calc(100dvh - 8px)!important}.ws-marketplace-dialog--composer .ws-marketplace-dialog-header{padding-top:10px!important;padding-bottom:9px!important}.ws-marketplace-dialog--composer .ws-marketplace-dialog-body{padding-top:9px!important;padding-bottom:12px!important}.ws-marketplace-dialog--composer .ws-marketplace-dialog-footer{padding-top:8px!important;padding-bottom:calc(8px + env(safe-area-inset-bottom))!important}}
      @media(prefers-reduced-motion:reduce){.ws-marketplace-card{transition:none!important}.ws-marketplace-card:hover{transform:none!important}}


      /* Mobile viewport contract: constrain every Marketplace row while keeping
         category chips and media thumbnails as intentional horizontal scrollers. */
      .ws-marketplace{width:100%!important;max-width:100vw!important;min-width:0!important;box-sizing:border-box!important;overflow-x:clip!important}
      .ws-marketplace :where(*, *::before, *::after){box-sizing:border-box}
      .ws-marketplace>*{min-width:0!important;max-width:100%!important}
      .ws-marketplace-header{width:100%!important;max-width:100%!important;min-width:0!important}
      .ws-marketplace-header>div{min-width:0!important;max-width:100%!important;flex:1 1 0!important}
      .ws-marketplace-header>button{flex:0 1 auto!important;min-width:0!important;max-width:100%!important;white-space:normal!important}
      .ws-marketplace-tabs{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;width:100%!important;max-width:100%!important;min-width:0!important}
      .ws-marketplace-tabs>button{min-width:0!important;max-width:100%!important;white-space:normal!important;overflow-wrap:anywhere!important;padding-inline:clamp(2px,1.8vw,9px)!important}
      .ws-marketplace-search-panel{width:100%!important;max-width:100%!important;min-width:0!important}
      .ws-marketplace-search-panel :where(input,button){min-width:0!important;max-width:100%!important}
      .ws-marketplace-cats{display:flex!important;flex-wrap:nowrap!important;width:100%!important;max-width:100%!important;min-width:0!important;overflow-x:auto!important;overflow-y:hidden!important;overscroll-behavior-x:contain!important;-webkit-overflow-scrolling:touch!important}
      .ws-marketplace-cat{flex:0 0 auto!important;max-width:none!important;white-space:nowrap!important}
      .ws-marketplace-grid{width:100%!important;max-width:100%!important;min-width:0!important;grid-template-columns:minmax(0,1fr)!important}
      .ws-marketplace-card{width:100%!important;max-width:100%!important;min-width:0!important}
      .ws-marketplace-card>div:first-child{display:flex!important;align-items:center!important;width:100%!important;max-width:100%!important;min-width:0!important;gap:8px!important}
      .ws-marketplace-card>div:first-child>button:first-child{flex:1 1 0!important;width:auto!important;max-width:calc(100% - 44px)!important;min-width:0!important}
      .ws-marketplace-card>div:first-child>button[aria-label={t('listingOptions')}]{flex:0 0 36px!important;width:36px!important;max-width:36px!important}
      .ws-marketplace-card>div:last-child{width:100%!important;max-width:100%!important;min-width:0!important}
      .ws-marketplace-card>div:last-child>div:last-child{display:flex!important;flex-wrap:wrap!important;align-items:center!important;min-width:0!important;max-width:100%!important;gap:7px!important}
      .ws-marketplace-card>div:last-child>div:last-child>span{flex:1 1 100px!important;min-width:0!important;max-width:100%!important}
      .ws-marketplace-card>div:last-child>div:last-child>div{flex:0 1 auto!important;min-width:0!important;max-width:100%!important}
      .ws-marketplace-card :where(button,input,textarea,select){min-width:0!important;max-width:100%!important}
      .ws-marketplace-dialog{min-width:0!important;max-width:calc(100vw - 16px)!important;box-sizing:border-box!important}
      @media(max-width:560px){.ws-marketplace{padding-left:max(9px,env(safe-area-inset-left))!important;padding-right:max(9px,env(safe-area-inset-right))!important}.ws-marketplace-header{gap:9px!important}.ws-marketplace-tabs>button{font-size:clamp(8px,2.55vw,10px)!important;line-height:1.15!important}.ws-marketplace-card>div:first-child{padding-inline:10px!important}.ws-marketplace-card>div:last-child{padding-inline:10px!important}}
      @media(max-width:360px){.ws-marketplace{padding-left:8px!important;padding-right:8px!important}.ws-marketplace-tabs{gap:3px!important;padding:4px!important}.ws-marketplace-tabs>button{padding-inline:2px!important;font-size:8px!important}}

      /* Mobile viewport hardening: no header, grid, composer or nested field may
         establish an inline size wider than the device. */
      .ws-marketplace{width:100%!important;max-width:1240px!important;min-width:0!important;margin-inline:auto!important;overflow-x:clip!important}
      .ws-marketplace>*{min-width:0!important;max-width:100%!important}
      .ws-marketplace-header>div{min-width:0!important;flex:1 1 auto!important}
      .ws-marketplace-card,.ws-marketplace-grid,.ws-marketplace-search-panel,.ws-marketplace-form-grid{min-width:0!important;max-width:100%!important}
      .ws-marketplace-dialog{box-sizing:border-box!important;min-width:0!important}
      .ws-marketplace-dialog--composer{width:min(680px,calc(100vw - 24px))!important;max-width:calc(100vw - 24px)!important}
      @media(max-width:560px){
        .ws-marketplace{width:100%!important;max-width:100%!important;padding-left:max(10px,env(safe-area-inset-left))!important;padding-right:max(10px,env(safe-area-inset-right))!important}
        .ws-marketplace-header{width:100%!important;max-width:100%!important;display:flex!important;flex-direction:column!important;align-items:stretch!important;gap:11px!important}
        .ws-marketplace-header>div{width:100%!important;max-width:100%!important;min-width:0!important}
        .ws-marketplace-header h1,.ws-marketplace-header p{max-width:100%!important;overflow-wrap:anywhere!important}
        .ws-marketplace-header>button{width:100%!important;max-width:100%!important}
        .ws-marketplace-tabs{width:100%!important;max-width:100%!important;grid-template-columns:repeat(3,minmax(0,1fr))!important}
        .ws-marketplace-tabs button{min-width:0!important;white-space:normal!important;overflow-wrap:anywhere!important;line-height:1.2!important}
        .ws-marketplace-search-panel,.ws-marketplace-search-panel input{width:100%!important;max-width:100%!important;min-width:0!important}
        .ws-marketplace-grid{width:100%!important;grid-template-columns:minmax(0,1fr)!important}
        .ws-marketplace-card{width:100%!important;max-width:100%!important}
        .ws-marketplace-card :where(button,input,textarea,select){max-width:100%!important;min-width:0}
        .ws-marketplace-dialog--composer{width:calc(100vw - 16px)!important;max-width:calc(100vw - 16px)!important}
      }
      @media(max-width:360px){
        .ws-marketplace{padding-left:9px!important;padding-right:9px!important}
        .ws-marketplace-header{padding:13px 11px!important}
        .ws-marketplace-tabs button{padding-inline:3px!important;font-size:9px!important}
      }

      /* Marketplace search visual refresh — presentation only; existing search/category state is unchanged. */
      .ws-marketplace-search-panel{position:relative!important;display:grid!important;gap:10px!important;padding:15px!important;border:1px solid rgba(177,163,235,.52)!important;border-radius:22px!important;background:linear-gradient(125deg,rgba(255,255,255,.98),rgba(244,240,255,.97) 54%,rgba(235,247,255,.97))!important;box-shadow:0 13px 28px rgba(91,75,145,.10),inset 0 1px 0 #fff!important}
      .ws-marketplace-search-heading{display:flex!important;align-items:center!important;gap:10px!important;min-width:0!important}
      .ws-marketplace-search-heading-icon{display:grid!important;place-items:center!important;flex:0 0 36px!important;width:36px!important;height:36px!important;border:1px solid rgba(255,255,255,.8)!important;border-radius:12px!important;background:linear-gradient(140deg,#7660E8,#5B9CEB)!important;color:#fff!important;font-size:25px!important;line-height:1!important;box-shadow:0 5px 12px rgba(105,83,194,.20)!important}
      .ws-marketplace-search-heading>span:last-child{display:grid!important;gap:2px!important;min-width:0!important}
      .ws-marketplace-search-heading strong{color:#30275D!important;font-size:13px!important;font-weight:900!important;letter-spacing:-.02em!important}
      .ws-marketplace-search-heading small{color:#77718F!important;font-size:10px!important;font-weight:600!important;line-height:1.35!important}
      .ws-marketplace-search-field{position:relative!important;display:flex!important;align-items:center!important;min-width:0!important}
      .ws-marketplace-search-field input{width:100%!important;min-width:0!important;min-height:49px!important;padding:0 14px 0 43px!important;border:1px solid #DCD5F5!important;border-radius:15px!important;background:linear-gradient(180deg,#fff,#FCFBFF)!important;color:#29234F!important;font-size:12px!important;font-weight:650!important;box-shadow:0 5px 14px rgba(91,75,145,.065),inset 0 1px 0 #fff!important;transition:border-color .16s ease,box-shadow .16s ease!important}
      .ws-marketplace-search-field input::placeholder{color:#9A94B2!important;font-weight:500!important}
      .ws-marketplace-search-field input:focus{border-color:#9B8BEA!important;outline:3px solid rgba(128,104,233,.13)!important;box-shadow:0 7px 18px rgba(105,83,194,.10)!important}
      .ws-marketplace-search-icon{position:absolute!important;left:14px!important;z-index:1!important;color:#7664CE!important;font-size:23px!important;line-height:1!important;pointer-events:none!important}
      .ws-marketplace-search-panel .ws-marketplace-cats{margin-top:0!important;padding:1px 0 2px!important}
      @media(max-width:560px){.ws-marketplace-search-panel{gap:9px!important;padding:12px!important;border-radius:19px!important}.ws-marketplace-search-heading-icon{width:33px!important;height:33px!important;flex-basis:33px!important}.ws-marketplace-search-heading strong{font-size:12px!important}.ws-marketplace-search-heading small{font-size:9px!important}.ws-marketplace-search-field input{min-height:47px!important;font-size:11px!important;padding-left:40px!important}.ws-marketplace-search-icon{left:12px!important}}
      @media(prefers-reduced-motion:reduce){.ws-marketplace-search-field input{transition:none!important}}

       /* Keep the composer inside the actual visible viewport when Android keyboard opens. */
       .ws-marketplace-composer-modal{display:flex!important;align-items:center!important;justify-content:center!important;overflow:hidden!important;padding:6px 8px!important}
       .ws-marketplace-composer-modal .ws-marketplace-dialog--composer{height:min(calc(var(--ws-marketplace-visible-height, 100dvh) - 12px),900px)!important;max-height:calc(var(--ws-marketplace-visible-height, 100dvh) - 12px)!important;min-height:0!important;overflow:hidden!important}
       .ws-marketplace-composer-modal .ws-marketplace-dialog--composer .ws-marketplace-dialog-header{flex:0 0 auto!important}
       .ws-marketplace-composer-modal .ws-marketplace-dialog--composer .ws-marketplace-dialog-body{flex:1 1 auto!important;min-height:0!important;overflow-y:auto!important;overscroll-behavior:contain!important;-webkit-overflow-scrolling:touch!important;scroll-padding-bottom:24px!important}
       .ws-marketplace-composer-modal .ws-marketplace-dialog--composer .ws-marketplace-dialog-footer{position:static!important;inset:auto!important;flex:0 0 auto!important;display:flex!important;flex-wrap:wrap!important;justify-content:flex-end!important;gap:8px!important;padding:10px 14px max(10px,env(safe-area-inset-bottom))!important;box-shadow:none!important}
       .ws-marketplace-composer-modal .ws-marketplace-dialog--composer .ws-marketplace-dialog-footer button{flex:1 1 112px!important;min-width:0!important;min-height:44px!important}
    `}</style>
    <header className="ws-marketplace-header" style={{ ...card, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, padding: '17px 18px', marginBottom: 13 }}>
      <div><div style={{ color: '#2563EB', fontSize: 10, fontWeight: 900, letterSpacing: '.13em', textTransform: 'uppercase' }}>WORK SOCIAL / SOCIAL</div><h1 style={{ margin: '5px 0 3px', fontSize: 'clamp(23px,4vw,31px)', lineHeight: 1.1, fontWeight: 900, letterSpacing: '-.035em' }}    >{t('marketplace')}</h1><p style={{ margin: 0, color: '#6B7280', fontSize: 12 }}>{t('marketplaceDescription')}</p></div>
      <button type="button" style={primary} onClick={() => { setEditingListing(null); setShowComposer(true); setError(''); }}>＋ {t('postAnAd')}</button>
    </header>
    <div className="ws-marketplace-tabs">
      {([{ id: 'browse', label: t('exploreMarketplace') }, { id: 'mine', label: t('myListings') }, { id: 'applications', label: t('myApplications') }] as const).map((tab) => <button key={tab.id} type="button" onClick={() => setView(tab.id)} aria-pressed={view === tab.id} style={{ ...secondary, borderColor: view === tab.id ? '#BFDBFE' : '#E5E7EB', background: view === tab.id ? '#EFF6FF' : '#FFFFFF', color: view === tab.id ? '#1D4ED8' : '#4B5563', whiteSpace: 'nowrap' }}>{tab.label}</button>)}
    </div>
    {view === 'browse' && <>
      <div className="ws-marketplace-search-panel">
        <div className="ws-marketplace-search-heading"><span className="ws-marketplace-search-heading-icon" aria-hidden="true">⌕</span><span><strong>{t('findWhatYouNeed')}</strong><small>{t('searchMarketplaceDescription')}</small></span></div>
        <div className="ws-marketplace-search-field">
          <span className="ws-marketplace-search-icon" aria-hidden="true">⌕</span>
          <input aria-label={t('searchMarketplace')} value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('marketplaceSearchPlaceholder')} style={control}/>
        </div>
        <div className="ws-marketplace-cats" style={{ marginTop: 12 }}>
          {counts.map((item) => <button key={item.id} type="button" className="ws-marketplace-cat" aria-pressed={category === item.id} onClick={() => setCategory(item.id)}>{item.icon} {item.label}</button>)}
        </div>
      </div>
    </>}
    {notice && <p role="status" style={{ margin: '0 0 10px', padding: '10px 12px', border: '1px solid #A7F3D0', borderRadius: 9, background: '#ECFDF5', color: '#047857', fontSize: 12, fontWeight: 750 }}>{notice}</p>}
    {error && <p role="alert" style={{ margin: '0 0 10px', padding: '10px 12px', border: '1px solid #FECACA', borderRadius: 9, background: '#FEF2F2', color: '#B91C1C', fontSize: 12, fontWeight: 700 }}>{error}</p>}
    {loading ? <div style={{ ...card, padding: 30, textAlign: 'center', color: '#6B7280', fontSize: 13 }}>{t('loadingMarketplace')}</div>
      : view === 'applications' ? <section style={{ display: 'grid', gap: 9 }}>{applications.length ? applications.map((item) => <article key={item.id} style={{ ...card, padding: 14 }}><div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}><strong style={{ fontSize: 14 }}>{item.marketplace_listings?.title ?? t('marketplaceListing')}</strong><span style={{ color: '#1D4ED8', fontSize: 11, fontWeight: 800, textTransform: 'capitalize' }}>{item.status}</span></div><p style={{ margin: '6px 0', color: '#6B7280', fontSize: 12 }}>{item.response_type === 'application' ? t('jobApplication') : t('listingInquiry')} · {dateLabel(item.created_at, language)}</p><p style={{ margin: 0, fontSize: 13 }}>{item.message}</p></article>) : <div style={{ ...card, padding: 28, textAlign: 'center', color: '#6B7280', fontSize: 13 }}>{t('noApplicationsYet')}</div>}</section>
      : listings.length ? <section className="ws-marketplace-grid">{listings.map((listing) => {
        const mine = listing.profile_id === profileId;
        const label = listing.profiles?.display_name || listing.profiles?.username || t('workSocialMember');
        return <article className="ws-marketplace-card" id={'ws-marketplace-listing-' + listing.id} key={listing.id}>
          <div style={{ padding: '12px 13px 0', position: 'relative' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button type="button" onClick={() => navigate('/profile/' + encodeURIComponent(listing.profile_id))} aria-label={t('openProfileOf') + ' ' + label} style={{ display: 'flex', alignItems: 'center', gap: 9, width: '100%', minWidth: 0, margin: '0 0 11px', padding: 0, border: 0, background: 'transparent', color: '#111827', textAlign: 'left', cursor: 'pointer' }}>
            {listing.profiles?.avatar_url ? <img src={listing.profiles.avatar_url} alt="" width={36} height={36} style={{ width: 36, height: 36, flex: '0 0 36px', borderRadius: '50%', objectFit: 'cover', border: '1px solid #E5E7EB' }} /> : <span aria-hidden="true" style={{ width: 36, height: 36, flex: '0 0 36px', display: 'grid', placeItems: 'center', borderRadius: '50%', background: '#EFF6FF', color: '#2563EB', fontSize: 15, fontWeight: 850 }}>{label.slice(0,1).toUpperCase()}</span>}
            <span style={{ minWidth: 0, display: 'grid', gap: 2 }}><strong style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 12, fontWeight: 850 }}>{label}</strong><span style={{ color: '#6B7280', fontSize: 10 }}>{t('viewPublicProfile')} ↗</span></span>
          </button>
          <button type="button" aria-label={t('listingOptions')} aria-haspopup="menu" aria-expanded={openListingMenuId === listing.id} onClick={() => setOpenListingMenuId(openListingMenuId === listing.id ? null : listing.id)} style={{ width: 36, height: 36, flex: '0 0 36px', border: '1px solid #E6E2F2', borderRadius: 12, background: 'linear-gradient(135deg,#FFFFFF,#F3F0FF)', color: '#62558F', fontSize: 21, fontWeight: 800, cursor: 'pointer' }}>⋯</button>
          </div>
          {openListingMenuId === listing.id && <div role="menu" aria-label={t('listingActions')} style={{ position: 'absolute', right: 12, top: 54, zIndex: 25, width: 'min(220px, calc(100vw - 48px))', display: 'grid', gap: 4, padding: 8, border: '1px solid #E8E2F4', borderRadius: 16, background: 'rgba(255,255,255,.98)', boxShadow: '0 16px 38px rgba(48,38,90,.18)', backdropFilter: 'blur(14px)' }}>
            {mine ? <button role="menuitem" type="button" onClick={() => { setOpenListingMenuId(null); setSaleListing(listing); }} style={{ border: 0, borderRadius: 10, padding: '10px 11px', background: '#F1F0FF', color: '#5145A5', textAlign: 'left', fontSize: 12, fontWeight: 800, cursor: 'pointer' }}>⚙ {t('manageListing')}</button> : <>
              <button role="menuitem" type="button" onClick={() => void openSellerChat(listing)} style={{ border: 0, borderRadius: 10, padding: '10px 11px', background: '#EEF5FF', color: '#1D4ED8', textAlign: 'left', fontSize: 12, fontWeight: 800, cursor: 'pointer' }}>💬 {t('messageSeller')}</button>
              <button role="menuitem" type="button" onClick={() => void hideListing(listing)} style={{ border: 0, borderRadius: 10, padding: '10px 11px', background: 'transparent', color: '#374151', textAlign: 'left', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>🙈 {t('hideThisListing')}</button>
            </>}
            <button role="menuitem" type="button" onClick={() => void copyListingLink(listing)} style={{ border: 0, borderRadius: 10, padding: '10px 11px', background: 'transparent', color: '#374151', textAlign: 'left', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>🔗 {t('copyListingLink')}</button>
          </div>}
          </div>
          <MarketplacePhotoGallery media={listing.media} title={listing.title} />
          <div style={{ padding: 13 }}>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}><span style={{ color: '#1D4ED8', fontSize: 10, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '.04em' }}>{kindLabels[listing.kind]}</span><span style={{ color: listing.status === 'availability_unconfirmed' ? '#92400E' : '#047857', background: listing.status === 'availability_unconfirmed' ? '#FEF3C7' : '#ECFDF5', borderRadius: 999, padding: '4px 7px', fontSize: 9, fontWeight: 850 }}>{statusLabels[listing.status]}</span></div>
            <h2 style={{ margin: '0 0 6px', fontSize: 15, lineHeight: 1.3, fontWeight: 850, overflowWrap: 'anywhere' }}>{listing.title}</h2>
            <p style={{ margin: '0 0 9px', minHeight: 38, color: '#6B7280', fontSize: 11.5, lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{listing.description}</p>
            <strong style={{ display: 'block', marginBottom: 7, color: '#111827', fontSize: 14 }}>{money(listing, t)}</strong>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, color: '#6B7280', fontSize: 10.5 }}><span>{listing.location || t('locationNotSpecified')}</span><span>{dateLabel(listing.created_at, language)}</span></div>
            <MarketplaceListingSocial listingId={listing.id} profileId={profileId} />
            <div style={{ marginTop: 10, paddingTop: 9, borderTop: '1px solid #F3F4F6', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}><span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#4B5563', fontSize: 11, fontWeight: 700 }}>{label}</span>
              {mine ? <button type="button" style={secondary} onClick={() => setSaleListing(listing)} >{t('manageListing')}</button> : <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}><button type="button" style={{ ...secondary, minHeight: 34, padding: '0 9px', fontSize: 10 }} onClick={() => void openSellerChat(listing)} >{t('messageSeller')}</button><button type="button" style={{ ...primary, minHeight: 34, padding: '0 10px', fontSize: 11 }} onClick={() => { setResponseListing(listing); setResponseMessage(''); }}> {listing.kind === 'job' ? 'Apply' : 'Contact'} </button></div>}
            </div>
          </div>
        </article>;
      })}</section> : <div style={{ ...card, padding: 32, textAlign: 'center' }}><div style={{ fontSize: 30, color: '#2563EB' }}>✦</div><h2 style={{ margin: '8px 0 5px', fontSize: 17 }}>{t('noListingsFound')}</h2><p style={{ margin: '0 0 14px', color: '#6B7280', fontSize: 12 }}>{t('firstMarketplaceListing')}</p><button type="button" style={primary} onClick={() => { setEditingListing(null); setShowComposer(true); }}>＋ {t('createFirstListing')}</button></div>}
    {showComposer && <div className="ws-marketplace-modal ws-marketplace-composer-modal" role="presentation" style={composerViewport ? { top: composerViewport.top + "px", bottom: "auto", left: 0, right: 0, height: composerViewport.height + "px", ["--ws-marketplace-visible-height" as string]: composerViewport.height + "px" } as React.CSSProperties : undefined} onMouseDown={(event) => { if (event.target === event.currentTarget) setShowComposer(false); }}><section className="ws-marketplace-dialog ws-marketplace-dialog--composer" role="dialog" aria-modal="true" aria-labelledby="ws-marketplace-create-title">
      <header className="ws-marketplace-dialog-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}><div><div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 6, padding: '4px 8px', border: '1px solid #E4DDF7', borderRadius: 999, background: 'linear-gradient(110deg,#F0EBFF,#EAF4FF)', color: '#6250B5', fontSize: 9, fontWeight: 900, letterSpacing: '.08em' }}>✦ WORK SOCIAL MARKETPLACE</div><h2 id="ws-marketplace-create-title" style={{ margin: 0, fontSize: 21 }}>{editingListing ? t('editYourListing') : t('createMarketplacePost')}</h2><p style={{ margin: '4px 0 0', color: '#6B7280', fontSize: 11 }}>{editingListing ? t('updateListingDetails') : t('shareMarketplaceOpportunity')}</p></div><button type="button" style={secondary} onClick={() => setShowComposer(false)} aria-label={t('closeMarketplaceDialog')}>✕</button></header>
      <div className="ws-marketplace-dialog-body">
      <div className="ws-marketplace-composer-intro"><span className="ws-marketplace-composer-mark" aria-hidden="true">✦</span><div><strong>{editingListing ? t('keepListingUpdated') : t('bringOpportunity')}</strong><small>{editingListing ? t('reviewSaveChanges') : t('addClearListingDetails')}</small></div></div>
      <div className="ws-marketplace-composer-steps"><span><b >1</b> {t('details')}</span><span><b >2</b> {t('priceAndLocation')}</span><span><b >3</b> {t('photos')}</span></div>
      <div className="ws-marketplace-form-grid">
        <label style={{ display: 'grid', gap: 5, color: '#374151', fontSize: 11, fontWeight: 800 }}  >{t('listingType')}<MarketplaceDropdown label={t('listingType')} value={kind} onChange={(value) => setKind(value as MarketplaceKind)} options={Object.entries(kindLabels).map(([value, label]) => ({ value, label }))}/></label>
        <label style={{ display: 'grid', gap: 5, color: '#374151', fontSize: 11, fontWeight: 800 }} >{t('category')}<MarketplaceDropdown label={t('category')} value={newCategory} onChange={(value) => setNewCategory(value as MarketplaceCategory)} options={categories.filter((item) => item.id !== 'all').map((item) => ({ value: item.id, label: t(categoryLabelKeys[item.id]) }))}/></label>
      </div>
      <label style={{ display: 'grid', gap: 5, marginTop: 10, color: '#374151', fontSize: 11, fontWeight: 800 }}>{t('marketplaceTitle')} <span style={{ color: '#B91C1C' }}>* {t('requiredField')}</span><input ref={titleInputRef} className={submitAttempted && title.trim().length < 4 ? 'ws-marketplace-required-empty' : ''} style={control} maxLength={140} value={title} onChange={(event) => { setTitle(event.target.value); if (event.target.value.trim().length >= 4) setError(''); }} placeholder={t('titlePlaceholder')}/><span className="ws-marketplace-field-counter">{title.length}/140 {t('characters')}</span></label>
      <label style={{ display: 'grid', gap: 5, marginTop: 10, color: '#374151', fontSize: 11, fontWeight: 800 }}>{t('marketplaceDescriptionField')} <span style={{ color: '#9CA3AF', fontWeight: 500 }}>· {t('optionalField')}</span><textarea className={!description ? 'ws-marketplace-optional-empty' : ''} style={{ ...control, minHeight: 100, resize: 'vertical' }} maxLength={5000} value={description} onChange={(event) => setDescription(event.target.value)} placeholder={t('descriptionPlaceholder')}/><span className="ws-marketplace-field-counter">{description.length}/5,000 {t('characters')}</span></label>
      <div className="ws-marketplace-form-section"><h3 className="ws-marketplace-form-section-title"><span>⌖</span> {t('pricingAndLocation')} <small>{t('optionalDetails')}</small></h3><div className="ws-marketplace-form-grid">
        <label style={{ display: 'grid', gap: 5, color: '#374151', fontSize: 11, fontWeight: 800 }}  >{t('marketplaceLocation')} <span style={{ color: '#9CA3AF', fontWeight: 500 }}>· {t('optionalField')}</span><input className={!location ? 'ws-marketplace-optional-empty' : ''} style={control} maxLength={200} value={location} onChange={(event) => setLocation(event.target.value)} placeholder={t('cityArea')}/></label>
        <label style={{ display: 'grid', gap: 5, color: '#374151', fontSize: 11, fontWeight: 800 }}>{t('priceSalaryRent')} <span style={{ color: '#9CA3AF', fontWeight: 500 }}>· {t('optionalField')}</span><input className={!price ? 'ws-marketplace-optional-empty' : ''} style={control} type="number" min="0" value={price} onChange={(event) => setPrice(event.target.value)} placeholder={t('negotiablePrice')}/></label>
        <label style={{ display: 'grid', gap: 5, color: '#374151', fontSize: 11, fontWeight: 800 }}>{t('pricePeriod')} <span style={{ color: '#9CA3AF', fontWeight: 500 }}>· {t('optionalField')}</span><MarketplaceDropdown label={t('pricePeriod')} value={pricePeriod} onChange={setPricePeriod} options={[{ value: '', label: t('notSpecified') }, { value: 'one_time', label: t('oneTime') }, { value: 'hour', label: t('perHour') }, { value: 'day', label: t('perDay') }, { value: 'week', label: t('perWeek') }, { value: 'month', label: t('perMonth') }]}/></label>
        <label style={{ display: 'grid', gap: 5, color: '#374151', fontSize: 11, fontWeight: 800 }}>{t('conditionOptional')}<input className={!condition ? 'ws-marketplace-optional-empty' : ''} style={control} value={condition} onChange={(event) => setCondition(event.target.value)} placeholder={t('conditionPlaceholder')}/></label>
      </div></div>
      <div className="ws-marketplace-form-section"><h3 className="ws-marketplace-form-section-title"><span>☎</span> {t('contactDetails')} <small>{t('optionalField')}</small></h3>
      <label style={{ display: 'grid', gap: 5, color: '#374151', fontSize: 11, fontWeight: 800 }} >{t('contactPhone')} <span style={{ color: '#9CA3AF', fontWeight: 500 }}>· {t('optionalField')}</span><input className={!phone ? 'ws-marketplace-optional-empty' : ''} style={control} value={phone} onChange={(event) => setPhone(event.target.value)} placeholder={t('phoneWhatsapp')}/></label>
      </div>
      <div className="ws-marketplace-form-section" style={{ marginTop: 14 }}>
      <h3 className="ws-marketplace-form-section-title"><span>▧</span> {t('photosGallery')} <small>{t('upToTenImages')}</small></h3>
      <div style={{ display: 'grid', gap: 9 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ color: '#1F2937', fontSize: 12, fontWeight: 850 }}>{t('addListingPhotos')} <span style={{ color: '#98A2B3', fontWeight: 600 }}>· {t('optionalField')}</span></span>
          <span style={{ color: '#667085', fontSize: 10, fontWeight: 750 }}>{(editingListing?.media.length ?? 0) + images.length} / 10</span>
        </div>
        <input ref={photoInputRef} type="file" accept="image/jpeg,image/png,image/webp" multiple aria-label={t('chooseMarketplacePhotos')} style={{ position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0,0,0,0)', whiteSpace: 'nowrap', border: 0 }} onChange={(event) => { const selected = Array.from(event.target.files ?? []); const remaining = 10 - (editingListing?.media.length ?? 0) - images.length; if (selected.length > remaining) setError(t('tooManyPhotos') + remaining + t('morePhotosCanBeAdded')); else { setError(''); setImages((current) => [...current, ...selected]); } event.target.value = ''; }} />
        <button type="button" onClick={() => photoInputRef.current?.click()} disabled={(editingListing?.media.length ?? 0) + images.length >= 10} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); photoInputRef.current?.click(); } }} style={{ display: 'flex', alignItems: 'center', gap: 13, width: '100%', minHeight: 112, padding: '16px', border: '1.5px dashed #AFC7F5', borderRadius: 16, background: 'linear-gradient(135deg,#F8FBFF 0%,#EFF5FF 100%)', color: '#1D4ED8', textAlign: 'left', cursor: (editingListing?.media.length ?? 0) + images.length >= 10 ? 'not-allowed' : 'pointer', opacity: (editingListing?.media.length ?? 0) + images.length >= 10 ? .55 : 1 }}>
          <span aria-hidden="true" style={{ display: 'grid', placeItems: 'center', flex: '0 0 48px', width: 48, height: 48, borderRadius: 14, background: '#FFFFFF', boxShadow: '0 2px 10px rgba(37,99,235,.10)', fontSize: 25, fontWeight: 500 }}>＋</span>
          <span style={{ display: 'grid', gap: 4 }}><strong style={{ color: '#1747A6', fontSize: 13 }}>{t('addPhotos')}</strong><span style={{ color: '#667085', fontSize: 11, fontWeight: 500, lineHeight: 1.45 }}>{t('openCameraGallery')}</span></span>
        </button>
        {images.length > 0 && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 8 }}>{images.map((file, index) => <MarketplaceSelectedPhoto key={file.name + file.lastModified + index} file={file} index={index} onRemove={() => setImages((current) => current.filter((_, fileIndex) => fileIndex !== index))} />)}</div>}
        {editingListing && <p style={{ margin: 0, color: '#667085', fontSize: 10 }}>{editingListing.media.length} {t('existingPhotosKept')}</p>}
      </div>
      </div>
      {error && <p role="alert" style={{ margin: '12px 0 0', padding: '10px 12px', border: '1px solid #FECACA', borderRadius: 9, background: '#FEF2F2', color: '#B91C1C', fontSize: 12, fontWeight: 750 }}>{error}</p>}
      </div>
      <div className="ws-marketplace-dialog-footer"><button type="button" style={secondary} onClick={() => { setShowComposer(false); setEditingListing(null); }} >{t('cancel')}</button><button type="button" style={primary} disabled={saving} onClick={() => void submitListing()}>{saving ? (editingListing ? t('saving') : t('publishingListing')) : (editingListing ? t('saveMarketplaceChanges') : t('publishListing'))}</button></div>
    </section></div>}
    {responseListing && <div className="ws-marketplace-modal"><section className="ws-marketplace-dialog" role="dialog" aria-modal="true" aria-labelledby="ws-marketplace-response-title"><h2 id="ws-marketplace-response-title" style={{ margin: '0 0 5px', fontSize: 18 }}>{responseListing.kind === 'job' ? t('applyForJob') : t('contactListingOwner')}</h2><p style={{ margin: '0 0 12px', color: '#6B7280', fontSize: 12 }}>{responseListing.title}</p><textarea style={{ ...control, minHeight: 110 }} value={responseMessage} onChange={(event) => setResponseMessage(event.target.value)} placeholder={responseListing.kind === 'job' ? t('introduceExperience') : t('writeQuestionOffer')}/><div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}><button type="button" style={secondary} onClick={() => setResponseListing(null)} >{t('cancel')}</button><button type="button" style={primary} disabled={saving || responseMessage.trim().length < 2} onClick={() => void submitResponse()}>{saving ? t('sending') : t('send')}</button></div></section></div>}
    {saleListing && <div className="ws-marketplace-modal"><section className="ws-marketplace-dialog" role="dialog" aria-modal="true" aria-labelledby="ws-marketplace-manage-title"><h2 id="ws-marketplace-manage-title" style={{ margin: '0 0 5px', fontSize: 18 }} >{t('manageListing')}</h2><p style={{ margin: '0 0 14px', color: '#6B7280', fontSize: 12 }}>{saleListing.title}</p><div style={{ display: 'grid', gap: 9 }}>
      <button type="button" style={{ ...secondary, borderColor: '#BFDBFE', color: '#1D4ED8' }} disabled={saving} onClick={() => openEditListing(saleListing)}>✎ {t('editListing')}</button>
      <button type="button" style={{ ...secondary, borderColor: '#FECACA', color: '#B91C1C' }} disabled={saving} onClick={() => setConfirmDeleteListing(saleListing)}>{t('deleteListing')}</button>
      {saleListing.status !== 'available' && <button type="button" style={{ ...secondary, borderColor: '#A7F3D0', color: '#047857' }} disabled={saving} onClick={() => void changeStatus(saleListing, 'available')}>✓ {t('confirmStillAvailable')}</button>}
      {(saleListing.status === 'available' || saleListing.status === 'availability_unconfirmed') && saleListing.kind === 'sale' && <button type="button" style={{ ...secondary, borderColor: '#FECACA', color: '#B91C1C' }} onClick={() => setSaleListing({ ...saleListing, status: 'sold' })}>{t('markAsSold')}</button>}
      {saleListing.status === 'sold' && <><p style={{ margin: 0, color: '#374151', fontSize: 12, fontWeight: 800 }}>{t('whereSold')}</p><MarketplaceDropdown label={t('saleSource')} value={saleSource} onChange={(value) => setSaleSource(value as SaleSource)} options={[{ value: 'work_social', label: 'Work Social' }, { value: 'local_offline', label: t('localOffline') }, { value: 'other_platform', label: t('otherPlatform') }]}/><button type="button" style={primary} disabled={saving} onClick={() => void changeStatus(saleListing, 'sold', saleSource)}>{t('confirmSold')}</button></>}
      {saleListing.kind === 'rental' && <button type="button" style={secondary} disabled={saving} onClick={() => void changeStatus(saleListing, 'rented_out')}>{t('markRentedOut')}</button>}
      {saleListing.kind === 'job' && <button type="button" style={secondary} disabled={saving} onClick={() => void changeStatus(saleListing, 'filled')}>{t('markPositionFilled')}</button>}
      {(saleListing.kind === 'wanted' || saleListing.kind === 'service' || saleListing.kind === 'business_opportunity') && <button type="button" style={secondary} disabled={saving} onClick={() => void changeStatus(saleListing, 'completed')}>{t('markCompleted')}</button>}
      {saleListing.status !== 'closed' && <button type="button" style={secondary} disabled={saving} onClick={() => void changeStatus(saleListing, 'closed')}>{t('closeListing')}</button>}
    </div><div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}><button type="button" style={secondary} onClick={() => setSaleListing(null)}>{t('doneMarketplace')}</button></div></section></div>}
    {confirmDeleteListing && <div className="ws-marketplace-modal" role="presentation"><section className="ws-marketplace-dialog" role="alertdialog" aria-modal="true" aria-labelledby="ws-marketplace-delete-title" aria-describedby="ws-marketplace-delete-description"><div style={{ display:'grid',placeItems:'center',width:46,height:46,marginBottom:12,borderRadius:15,background:'linear-gradient(145deg,#FFE4E6,#FCE7F3)',color:'#BE123C',fontSize:22 }}>!</div><h2 id="ws-marketplace-delete-title" style={{ margin:'0 0 7px',fontSize:18 }}>{t('deleteListingQuestion')}</h2><p id="ws-marketplace-delete-description" style={{ margin:'0 0 18px',color:'#667085',fontSize:13,lineHeight:1.55 }}>“{confirmDeleteListing.title}”{t('deleteListingDescription')}</p><div style={{ display:'flex',justifyContent:'flex-end',gap:8,flexWrap:'wrap' }}><button type="button" style={secondary} disabled={saving} onClick={() => setConfirmDeleteListing(null)}>{t('keepListing')}</button><button type="button" style={{ ...primary,background:'linear-gradient(135deg,#E11D48,#BE123C)',borderColor:'#BE123C' }} disabled={saving} onClick={() => void removeListing(confirmDeleteListing)}>{saving ? t('deletingListing') : t('deletePermanently')}</button></div></section></div>}
  </main>;
}