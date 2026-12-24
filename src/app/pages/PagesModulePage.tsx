import { useLanguage } from '../../i18n/LanguageProvider';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { supabase } from '../../lib/supabase/client';

type PageCategory = 'Contractor' | 'Shop' | 'Job' | 'Community';
interface PageRow {
  id: string; owner_id: string; name: string; slug: string | null; category: PageCategory;
  bio: string | null; profile_photo_url: string | null; location: string | null;
  whatsapp: string | null; created_at: string; is_active: boolean;
}
interface PagesModulePageProps { profileId: string; onNavigate: (path: string) => void; }

const categories: PageCategory[] = ['Contractor', 'Shop', 'Job', 'Community'];
const MIGRATION_PENDING_MESSAGE = 'Pages table not available yet. Migration pending. Please try after PR #283 is merged.';

function isMissingPagesTable(error: { code?: string; message?: string } | null | undefined) {
  const message = error?.message?.toLowerCase() ?? '';
  return error?.code === 'PGRST205'
    || error?.code === '42P01'
    || (message.includes("could not find the table") && message.includes('public.pages'))
    || (message.includes('schema cache') && message.includes('pages'));
}

function FlagIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 21V4"/><path d="M5 4c5-3 9 3 14 0v11c-5 3-9-3-14 0"/></svg>;
}
function ChevronLeftIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>;
}
function SearchIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg>;
}
function PlusIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M12 5v14M5 12h14"/></svg>;
}
function ChevronDownIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>;
}

export function PagesModulePage({ profileId, onNavigate }: PagesModulePageProps) {
  const { t } = useLanguage();
  const [pages, setPages] = useState<PageRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<PageCategory>('Contractor');
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const myPagesRef = useRef<HTMLElement>(null);
  const createDialogRef = useRef<HTMLDialogElement>(null);
  const pageNameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const dialog = createDialogRef.current;
    if (!dialog) return;
    if (!showCreate) {
      if (dialog.open) dialog.close();
      return;
    }

    if (!dialog.open) dialog.showModal();

    // Android resizes the visual viewport when its on-screen keyboard opens.
    // Keep the dialog's usable height and top edge synced to that viewport so
    // the action footer remains above the keyboard instead of behind it.
    const viewport = window.visualViewport;
    const syncVisibleViewport = () => {
      const visibleHeight = viewport?.height ?? window.innerHeight;
      const visibleTop = viewport?.offsetTop ?? 0;
      dialog.style.setProperty('--ws-pages-viewport-height', `${Math.round(visibleHeight)}px`);
      dialog.style.setProperty('--ws-pages-viewport-top', `${Math.round(visibleTop)}px`);
    };
    syncVisibleViewport();
    window.addEventListener('resize', syncVisibleViewport);
    viewport?.addEventListener('resize', syncVisibleViewport);
    viewport?.addEventListener('scroll', syncVisibleViewport);

    window.requestAnimationFrame(() => {
      syncVisibleViewport();
      pageNameInputRef.current?.focus({ preventScroll: true });
    });

    return () => {
      window.removeEventListener('resize', syncVisibleViewport);
      viewport?.removeEventListener('resize', syncVisibleViewport);
      viewport?.removeEventListener('scroll', syncVisibleViewport);
      dialog.style.removeProperty('--ws-pages-viewport-height');
      dialog.style.removeProperty('--ws-pages-viewport-top');
    };
  }, [showCreate]);

  const loadPages = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const { data, error: queryError } = await supabase
        .from('pages')
        .select('id, owner_id, name, slug, category, bio, profile_photo_url, location, whatsapp, created_at, is_active')
        .eq('is_active', true)
        .order('created_at', { ascending: false });
      if (queryError) {
        setLoadError(t('couldNotLoadPageList'));
        return;
      }
      setPages((data ?? []) as PageRow[]);
    } catch {
      setLoadError(t('couldNotLoadPageList'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadPages(); }, []);

  const visiblePages = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    if (!term) return pages;
    return pages.filter(page => [page.name, page.category, page.location ?? '', page.bio ?? ''].join(' ').toLocaleLowerCase().includes(term));
  }, [pages, search]);

  const createPage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    setSuccess('');
    const slug = name.trim().toLocaleLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    try {
      const { error: insertError } = await supabase.from('pages').insert({
        owner_id: profileId,
        name: name.trim(),
        slug: slug || null,
        category,
        bio: bio.trim() || null,
        location: location.trim() || null,
        whatsapp: whatsapp.trim() || null,
      });
      if (insertError) {
        if (isMissingPagesTable(insertError)) setError(MIGRATION_PENDING_MESSAGE);
        else if (insertError.code === '23505') setError(t('duplicatePageName'));
        else setError(t('couldNotCreatePage'));
        return;
      }
      setName('');
      setCategory('Contractor');
      setCategoryOpen(false);
      setBio('');
      setLocation('');
      setWhatsapp('');
      setShowCreate(false);
      setSearch('');
      setSuccess(t('pageCreated'));
      await loadPages();
      window.requestAnimationFrame(() => myPagesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    } catch {
      setError(t('couldNotCreatePage'));
    } finally {
      setSaving(false);
    }
  };

  const openPage = (page: PageRow) => { const pageKey = page.slug?.trim() || page.id; console.log('Page clicked:', page.slug || page.id); onNavigate('/pages/' + encodeURIComponent(pageKey)); };

  const ownPages = visiblePages.filter(page => page.owner_id === profileId);
  const discoverPages = visiblePages.filter(page => page.owner_id !== profileId);

  return <main className="ws-pages" style={{ width: '100%', maxWidth: 900, margin: '0 auto', padding: '12px 12px 24px', boxSizing: 'border-box' }}>
    <style>{`
      .ws-pages{color:#111827}
      .ws-pages *{box-sizing:border-box}
      .ws-pages-head{display:flex;align-items:center;gap:12px;margin:2px 0 18px}
      .ws-pages-back{width:44px;height:44px;flex:0 0 44px;display:grid;place-items:center;border:1px solid #BFDBFE;border-radius:12px;background:#EFF6FF;color:#1D4ED8;cursor:pointer;transition:background .15s ease,transform .15s ease}
      .ws-pages-back:active,.ws-pages-create:active,.ws-pages-save:active{transform:scale(.985)}
      .ws-pages-title{margin:0;font-size:28px;line-height:1.12;font-weight:800;letter-spacing:-.025em;color:#111827}
      .ws-pages-sub{margin:5px 0 0;color:#6B7280;font-size:14px;line-height:1.4;font-weight:500}
      .ws-pages-create{width:100%;min-height:50px;display:flex;align-items:center;justify-content:center;gap:9px;padding:14px 16px;border:0;border-radius:12px;background:#2563EB;color:#fff;font-size:16px;line-height:1.2;font-weight:700;cursor:pointer;box-shadow:0 3px 8px rgba(37,99,235,.18);transition:background .15s ease,transform .15s ease}
      .ws-pages-create:hover,.ws-pages-save:hover{background:#1D4ED8}
      .ws-pages-create:disabled,.ws-pages-save:disabled{opacity:.65;cursor:wait}
      .ws-pages-input{display:block;width:100%;min-height:48px;padding:12px 13px;border:1px solid #D1D5DB;border-radius:10px;background:#fff;color:#111827;font-size:16px;font-weight:500;line-height:1.35;outline:none;transition:border-color .15s ease,box-shadow .15s ease}
      .ws-pages-input:focus{border-color:#60A5FA;box-shadow:0 0 0 3px #DBEAFE}
      .ws-pages-label{display:block;margin:0 0 7px;color:#374151;font-size:14px;line-height:1.3;font-weight:650}
      .ws-pages-search-wrap{position:relative;margin-top:18px}
      .ws-pages-search-icon{position:absolute;left:13px;top:calc(50% + 13px);display:grid;place-items:center;transform:translateY(-50%);color:#6B7280;pointer-events:none}
      .ws-pages-search{padding-left:42px}
      .ws-pages-section{margin:22px 0 10px;color:#111827;font-size:20px;line-height:1.25;font-weight:750;letter-spacing:-.01em}
      .ws-pages-card{display:flex;align-items:center;gap:12px;width:100%;min-height:76px;padding:11px 12px;border:1px solid #E5E7EB;border-radius:14px;background:#fff;text-align:left;color:#111827;box-shadow:0 2px 7px rgba(17,24,39,.035);cursor:pointer;transition:background .15s ease,border-color .15s ease,box-shadow .15s ease,transform .15s ease}.ws-pages-card:hover{background:#F3F4F6;border-color:#D1D5DB;box-shadow:0 3px 10px rgba(17,24,39,.07)}.ws-pages-card:active{background:#E5E7EB;transform:scale(.995)}.ws-pages-card:focus-visible{outline:3px solid rgba(37,99,235,.28);outline-offset:2px}
      .ws-pages-avatar{width:52px;height:52px;flex:0 0 52px;display:grid;place-items:center;overflow:hidden;border:2px solid #DBEAFE;border-radius:50%;background:#EFF6FF;color:#1D4ED8;font-size:21px;font-weight:800}
      .ws-pages-avatar img{width:100%;height:100%;object-fit:cover}
      .ws-pages-card-name{display:block;overflow:hidden;color:#111827;font-size:16px;line-height:1.3;font-weight:700;text-overflow:ellipsis;white-space:nowrap}
      .ws-pages-card-meta{display:block;margin-top:4px;color:#6B7280;font-size:13px;line-height:1.35;font-weight:500}
      .ws-pages-form{display:grid;gap:14px;margin:14px 0 16px;padding:16px;border:1px solid #DBEAFE;border-radius:16px;background:#F8FBFF;box-shadow:0 4px 14px rgba(37,99,235,.06)}
      .ws-pages-form-title{margin:0 0 2px;color:#111827;font-size:20px;line-height:1.25;font-weight:750}
      .ws-pages-save{width:100%;min-height:50px;padding:14px 16px;border:0;border-radius:11px;background:#2563EB;color:#fff;font-size:16px;font-weight:700;cursor:pointer;transition:background .15s ease,transform .15s ease}
      .ws-pages-cancel{width:100%;min-height:46px;padding:12px;border:1px solid #D1D5DB;border-radius:11px;background:#fff;color:#374151;font-size:15px;font-weight:650;cursor:pointer}
      .ws-pages-error{margin:0;color:#B91C1C;font-size:14px;line-height:1.45;font-weight:600}
      .ws-pages-notice{display:flex;align-items:center;gap:9px;margin:12px 0;padding:12px 14px;border:1px solid #BBF7D0;border-radius:12px;background:#F0FDF4;color:#166534;font-size:14px;line-height:1.4;font-weight:650}
      .ws-pages-empty{margin:0;padding:15px;border:1px dashed #D1D5DB;border-radius:12px;background:#FAFAFA;color:#6B7280;font-size:14px;line-height:1.5}
      .ws-pages-category{position:relative}
      .ws-pages-category-trigger{display:flex;align-items:center;justify-content:space-between;gap:12px;text-align:left;cursor:pointer}
      .ws-pages-category-trigger[aria-expanded="true"]{border-color:#60A5FA;box-shadow:0 0 0 3px #DBEAFE}
      .ws-pages-category-value{color:#111827;font-size:16px;font-weight:500}
      .ws-pages-category-chevron{display:grid;place-items:center;color:#6B7280;transition:transform .15s ease}
      .ws-pages-category-trigger[aria-expanded="true"] .ws-pages-category-chevron{transform:rotate(180deg)}
      .ws-pages-category-menu{position:absolute;z-index:30;top:calc(100% + 6px);left:0;right:0;display:grid;gap:3px;padding:6px;border:1px solid #D1D5DB;border-radius:12px;background:#fff;box-shadow:0 12px 28px rgba(17,24,39,.14)}
      .ws-pages-category-option{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:44px;padding:10px 12px;border:0;border-radius:8px;background:#fff;color:#374151;text-align:left;font-size:15px;font-weight:550;cursor:pointer}
      .ws-pages-category-option:hover{background:#F3F7FF}
      .ws-pages-category-option[aria-selected="true"]{background:#EFF6FF;color:#1D4ED8;font-weight:700}
      .ws-pages-category-option-mark{color:#2563EB;font-size:16px;font-weight:800}
      @media(max-width:420px){
        .ws-pages-head{gap:10px;margin-bottom:16px}
        .ws-pages-title{font-size:26px}
        .ws-pages-sub{font-size:13px}
        .ws-pages-form{gap:12px;padding:13px}
        .ws-pages-card{min-height:70px;padding:10px}
        .ws-pages-avatar{width:48px;height:48px;flex-basis:48px}
      }

      .ws-pages{color-scheme:light;background:#F8FAFC;min-height:100dvh;padding:16px 14px 36px!important}
      .ws-pages-head{padding:13px 14px;border:1px solid #E8EEF8;border-radius:17px;background:linear-gradient(135deg,#fff,#F4F8FF);box-shadow:0 4px 16px rgba(15,23,42,.04)}
      .ws-pages-title{font-size:25px;letter-spacing:-.03em}
      .ws-pages-create{min-height:48px;border-radius:13px;background:linear-gradient(135deg,#3478F6,#2563EB);box-shadow:0 5px 13px rgba(37,99,235,.17)}
      .ws-pages-input{min-height:49px;border-color:#D9E1EC;border-radius:12px;background:#fff;color:#111827;color-scheme:light;font-size:15px}
      .ws-pages-input:focus{border-color:#60A5FA;box-shadow:0 0 0 3px #EFF6FF}
      .ws-pages-label{color:#344054;font-size:13px;font-weight:700}
      .ws-pages-section{font-size:18px;letter-spacing:-.02em}
      .ws-pages-card{min-height:78px;padding:12px;border-color:#E7ECF3;border-radius:15px;box-shadow:0 3px 11px rgba(15,23,42,.035)}
      .ws-pages-card:hover{background:#F8FBFF;border-color:#BFDBFE}
      .ws-pages-avatar{border:0;background:linear-gradient(145deg,#EFF6FF,#DBEAFE);color:#1D4ED8}
      .ws-pages-form{padding:18px;border:1px solid #DCE8FA;border-radius:17px;background:linear-gradient(145deg,#fff,#F7FAFF);box-shadow:0 7px 22px rgba(37,99,235,.07)}
      .ws-pages-form-title{font-size:18px;letter-spacing:-.02em}
      .ws-pages-save{border-radius:12px;background:linear-gradient(135deg,#3478F6,#2563EB)}
      .ws-pages-cancel{border-color:#D9E1EC;border-radius:12px}
      .ws-pages-empty{border-color:#D8E1ED;border-radius:14px;background:#fff}
      .ws-pages-category-menu{border-color:#DCE5F0;border-radius:14px;padding:7px;box-shadow:0 16px 34px rgba(15,23,42,.15)}
      .ws-pages-category-option{border-radius:10px;color:#344054}
      .ws-pages-category-option[aria-selected=true]{background:#EFF6FF;color:#1D4ED8}
      @media(max-width:420px){.ws-pages{padding:10px 10px 30px!important}.ws-pages-head{padding:11px}.ws-pages-form{padding:14px}.ws-pages-title{font-size:23px}}
    

      /* Soft Colorful Premium 2027 — Pages directory and create flow */
      .ws-pages{background:#F8FAFC!important;color:#172033!important}
      .ws-pages-head{border:1px solid #E8E3F6!important;border-radius:19px!important;background:linear-gradient(128deg,#FFFFFF 0%,#F5F0FF 54%,#EEF5FF 100%)!important;box-shadow:0 7px 22px rgba(86,75,155,.075)!important}
      .ws-pages-back{border-color:#E1D9FA!important;background:#F1EDFF!important;color:#6654C7!important;border-radius:13px!important}
      .ws-pages-title{color:#20233A!important;font-size:24px!important;letter-spacing:-.035em!important}
      .ws-pages-sub{color:#68738A!important;font-size:13px!important}
      .ws-pages-create,.ws-pages-save{background:linear-gradient(112deg,#477CF0 0%,#665CE4 100%)!important;box-shadow:0 6px 15px rgba(91,103,218,.2)!important;border-radius:13px!important}
      .ws-pages-create:hover,.ws-pages-save:hover{filter:saturate(1.04) brightness(.98)}
      .ws-pages-section{margin-top:23px!important;color:#292D43!important;font-size:17px!important}
      .ws-pages-card{min-height:72px!important;border:1px solid #E9E8F2!important;border-radius:16px!important;background:#FFFFFF!important;box-shadow:0 3px 12px rgba(57,65,105,.045)!important}
      .ws-pages-card:hover{background:#FBFAFF!important;border-color:#DCD5F5!important;box-shadow:0 6px 16px rgba(86,75,155,.09)!important}
      .ws-pages-avatar{border:1px solid #E4DDFB!important;background:linear-gradient(145deg,#F0EAFF,#E7F1FF)!important;color:#6253C5!important}
      .ws-pages-card-name{color:#24283D!important;font-size:15px!important}
      .ws-pages-card-meta{color:#718096!important;font-size:12px!important}
      .ws-pages-form{gap:13px!important;border:1px solid #E8E0FA!important;border-radius:17px!important;background:linear-gradient(145deg,#FFFFFF 0%,#FAF8FF 100%)!important;box-shadow:0 8px 22px rgba(93,80,164,.075)!important;padding:15px!important}
      .ws-pages-form-title{color:#292D43!important;font-size:18px!important}
      .ws-pages-label{color:#47516A!important;font-size:12px!important;font-weight:750!important}
      .ws-pages-input{border:1px solid #E1E5EF!important;border-radius:12px!important;background:#FFFFFF!important;color:#20283A!important;font-size:15px!important}
      .ws-pages-input:focus{border-color:#9A8BEA!important;box-shadow:0 0 0 3px #F0ECFF!important}
      .ws-pages-category-menu{border-color:#E3DDF5!important;border-radius:14px!important;background:#FFFFFF!important;box-shadow:0 14px 30px rgba(55,52,95,.14)!important}
      .ws-pages-category-option{border-radius:10px!important;color:#46516A!important}
      .ws-pages-category-option[aria-selected=true]{background:#F1EDFF!important;color:#5D4CC3!important}
      .ws-pages-category-option-mark{color:#6656CF!important}
      .ws-pages-notice{border-color:#CDEEDD!important;background:#ECFAF2!important;color:#18764A!important;border-radius:13px!important}
      .ws-pages-error{color:#B4233B!important}
      .ws-pages-cancel{border-color:#E1E5EF!important;background:#FFFFFF!important;color:#526078!important;border-radius:12px!important}
      .ws-pages-empty{border-color:#E4E3EF!important;background:linear-gradient(135deg,#FFFFFF,#F8F6FF)!important;color:#718096!important}
      @media(max-width:420px){.ws-pages{padding:10px 10px 28px!important}.ws-pages-head{padding:11px 12px!important}.ws-pages-title{font-size:22px!important}.ws-pages-form{padding:13px!important}.ws-pages-card{min-height:68px!important}.ws-pages-avatar{width:46px!important;height:46px!important;flex-basis:46px!important}}
      @media(prefers-reduced-motion:reduce){.ws-pages *{transition:none!important;scroll-behavior:auto!important}}

      /* Directory refinement: colorful hero, compact list rows, search surface and coordinated actions. */
      .ws-pages-head{position:relative!important;isolation:isolate!important;overflow:hidden!important;min-height:116px!important;gap:13px!important;padding:17px 16px!important;border:1px solid #E7DFFC!important;border-radius:22px!important;background:linear-gradient(118deg,#FFF 0%,#F5F0FF 48%,#EDF5FF 100%)!important;box-shadow:0 10px 26px rgba(103,83,174,.09),inset 0 1px 0 #fff!important}
      .ws-pages-head:after{content:"";position:absolute;z-index:-1;right:-30px;top:-54px;width:176px;height:176px;border-radius:50%;background:radial-gradient(circle at 35% 35%,rgba(174,157,255,.33),rgba(179,216,255,.18) 58%,transparent 72%);pointer-events:none}
      .ws-pages-back{position:relative;z-index:1;width:46px!important;height:46px!important;flex-basis:46px!important;border:1px solid #E1D8FA!important;border-radius:15px!important;background:linear-gradient(145deg,#FFF,#F0EAFF)!important;color:#6553C8!important;box-shadow:0 4px 11px rgba(103,83,174,.09)!important}
      .ws-pages-hero-copy{position:relative;z-index:1;min-width:0}
      .ws-pages-eyebrow{display:inline-flex;align-items:center;gap:5px;margin-bottom:5px;color:#7565BE;font-size:9px;font-weight:900;letter-spacing:.13em}
      .ws-pages-title{color:#282442!important;font-size:27px!important;line-height:1.08!important}
      .ws-pages-sub{max-width:290px!important;color:#6F6A87!important;font-size:12px!important;line-height:1.45!important}
      .ws-pages-create{position:relative;overflow:hidden;min-height:51px!important;border:1px solid rgba(255,255,255,.65)!important;border-radius:15px!important;background:linear-gradient(105deg,#6E63DF 0%,#527FE8 54%,#4D9FE4 100%)!important;color:#fff!important;font-size:14px!important;font-weight:850!important;letter-spacing:.005em!important;box-shadow:0 8px 18px rgba(91,105,211,.22),inset 0 1px 0 rgba(255,255,255,.28)!important}
      .ws-pages-create svg{filter:drop-shadow(0 1px 1px rgba(28,31,88,.15))}
      .ws-pages-create:hover,.ws-pages-save:hover{filter:brightness(1.035) saturate(1.04)!important}
      .ws-pages-search-wrap{margin-top:17px!important;padding:13px!important;border:1px solid #E7E1F7!important;border-radius:19px!important;background:linear-gradient(125deg,#FFF 0%,#F8F5FF 58%,#F0F7FF 100%)!important;box-shadow:0 6px 18px rgba(93,80,164,.065),inset 0 1px 0 #fff!important}
      .ws-pages-search-wrap .ws-pages-label{display:block!important;margin:0 0 8px!important;color:#51477F!important;font-size:12px!important;font-weight:850!important}
      .ws-pages-search-icon{left:13px!important;top:calc(13px + 17px + 8px + 24px)!important;bottom:auto!important;transform:translateY(-50%)!important;color:#7969CE!important}
      .ws-pages-search{min-height:48px!important;padding-left:42px!important;border-color:#E1DAF5!important;border-radius:14px!important;background:rgba(255,255,255,.96)!important;box-shadow:0 3px 10px rgba(86,75,145,.045)!important;font-size:13px!important}
      .ws-pages-search:focus{border-color:#A99AEF!important;box-shadow:0 0 0 3px rgba(169,154,239,.16)!important}
      .ws-pages-section{display:flex!important;align-items:center!important;gap:8px!important;margin:21px 0 10px!important;color:#302B4C!important;font-size:16px!important;font-weight:900!important;letter-spacing:-.025em!important}
      .ws-pages-section:before{content:"";width:4px;height:18px;flex:0 0 4px;border-radius:9px;background:linear-gradient(180deg,#8A78E8,#68A8EA);box-shadow:0 2px 6px rgba(113,101,211,.2)}
      .ws-pages-card{position:relative!important;min-height:76px!important;gap:12px!important;padding:10px 12px!important;border:1px solid #E8E5F2!important;border-radius:17px!important;background:linear-gradient(110deg,#FFF 0%,#FEFDFF 72%,#F8FAFF 100%)!important;box-shadow:0 4px 13px rgba(65,63,112,.045),inset 0 1px 0 #fff!important}
      .ws-pages-card:before{content:"";position:absolute;left:0;top:13px;bottom:13px;width:3px;border-radius:0 5px 5px 0;background:linear-gradient(180deg,#A995F1,#8BC1F1);opacity:.8}
      .ws-pages-card:hover{transform:translateY(-1px)!important;border-color:#D8D0F2!important;background:linear-gradient(110deg,#FFF 0%,#FBF9FF 72%,#F1F7FF 100%)!important;box-shadow:0 8px 18px rgba(83,73,145,.085)!important}
      .ws-pages-card:active{transform:scale(.994)!important}
      .ws-pages-avatar{width:50px!important;height:50px!important;flex-basis:50px!important;border:1px solid #E4DDFB!important;background:linear-gradient(145deg,#F0EAFE,#E7F2FF)!important;color:#6253C5!important;font-size:20px!important;box-shadow:0 3px 9px rgba(101,83,197,.08)!important}
      .ws-pages-card:nth-child(2n) .ws-pages-avatar{border-color:#D8EDE8!important;background:linear-gradient(145deg,#E7F8F2,#E8F2FF)!important;color:#318A78!important}
      .ws-pages-card-name{color:#292642!important;font-size:14px!important;font-weight:850!important;letter-spacing:-.015em!important}
      .ws-pages-card-meta{display:flex!important;align-items:center!important;flex-wrap:wrap!important;gap:6px!important;margin-top:5px!important;color:#788197!important;font-size:11px!important}
      .ws-pages-category-pill{display:inline-flex!important;align-items:center!important;min-height:21px!important;padding:3px 8px!important;border:1px solid #E6DFFC!important;border-radius:999px!important;background:#F3EFFF!important;color:#6C58C3!important;font-size:10px!important;font-weight:800!important;line-height:1.2!important}
      .ws-pages-location{color:#778198!important;font-size:10px!important;font-weight:650!important}
      .ws-pages-card>span[aria-hidden=true]{display:grid!important;place-items:center!important;width:29px!important;height:29px!important;flex:0 0 29px!important;border:1px solid #E8E2F7!important;border-radius:10px!important;background:linear-gradient(145deg,#FFF,#F4F0FF)!important;color:#7665C8!important;font-size:21px!important}
      .ws-pages-empty{padding:17px 14px!important;border:1px dashed #DCD5F0!important;border-radius:16px!important;background:linear-gradient(125deg,#FFF,#F8F5FF 65%,#F3F8FF)!important;color:#77718E!important;font-size:12px!important;line-height:1.55!important}
      .ws-pages-notice{border-color:#CDEEDD!important;background:linear-gradient(110deg,#EDFAF3,#F1FBF8)!important;color:#18764A!important}
      .ws-pages-save{min-height:48px!important;border-radius:14px!important;background:linear-gradient(105deg,#6E63DF,#527FE8 65%,#4D9FE4)!important}
      .ws-pages-cancel{min-height:46px!important;border:1px solid #E4DFF0!important;border-radius:13px!important;background:linear-gradient(110deg,#FFF,#FAF9FF)!important;color:#655D80!important}
      .ws-pages-category-trigger{border-color:#E2DCF3!important;background:#FFF!important}
      .ws-pages-category-trigger[aria-expanded=true]{border-color:#A99AEF!important;box-shadow:0 0 0 3px rgba(169,154,239,.15)!important}
      .ws-pages-category-option[aria-selected=true]{background:linear-gradient(100deg,#F2EDFF,#EFF6FF)!important;color:#6253C5!important}
      .ws-pages-retry{min-height:43px!important;padding:0 15px!important;border:1px solid rgba(255,255,255,.6)!important;border-radius:13px!important;background:linear-gradient(105deg,#6E63DF,#527FE8)!important;color:#FFF!important;font-size:13px!important;font-weight:800!important;box-shadow:0 5px 12px rgba(91,105,211,.16)!important}
      @media(max-width:420px){
        .ws-pages-head{min-height:105px!important;padding:13px 12px!important;border-radius:19px!important}
        .ws-pages-title{font-size:25px!important}
        .ws-pages-sub{font-size:11px!important}
        .ws-pages-eyebrow{font-size:8px!important}
        .ws-pages-create{min-height:48px!important;font-size:13px!important}
        .ws-pages-search-wrap{padding:11px!important;border-radius:17px!important}.ws-pages-search-icon{top:calc(11px + 17px + 8px + 24px)!important}
        .ws-pages-card{min-height:70px!important;padding:9px 10px!important}
        .ws-pages-avatar{width:46px!important;height:46px!important;flex-basis:46px!important}
        .ws-pages-card-name{font-size:13px!important}
      }
      @media(prefers-reduced-motion:reduce){.ws-pages-card,.ws-pages-create,.ws-pages-back{transition:none!important}}
      /* Dedicated Create Page modal: soft-colorful, keyboard-aware and mobile-safe. */
      .ws-pages-create-dialog{position:fixed;inset-block-start:calc(var(--ws-pages-viewport-top,0px) + 8px);inset-inline:0;width:min(560px,calc(100vw - 24px));height:min(760px,calc(var(--ws-pages-viewport-height,100dvh) - 16px));max-width:560px;max-height:calc(var(--ws-pages-viewport-height,100dvh) - 16px);margin:0 auto;padding:0;display:flex;flex-direction:column;overflow:hidden;border:1px solid #E6DFF7;border-radius:24px;background:linear-gradient(145deg,#FFFFFF 0%,#FBF9FF 62%,#F4F8FF 100%);color:#24243D;box-shadow:0 24px 70px rgba(38,34,82,.25)}
      .ws-pages-create-dialog:not([open]){display:none}
      .ws-pages-create-dialog::backdrop{background:rgba(31,31,57,.42);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px)}
      .ws-pages-create-form{display:flex;flex:1 1 auto;flex-direction:column;min-height:0;height:100%;width:100%;max-height:100%;overflow:hidden;background:transparent}
      .ws-pages-modal-head{position:relative;display:flex;align-items:center;gap:13px;padding:19px 20px 15px;border-bottom:1px solid #EEEAF7;background:linear-gradient(115deg,#F5F0FF 0%,#F0F5FF 56%,#EEFAF8 100%)}
      .ws-pages-modal-icon{display:grid;place-items:center;width:48px;height:48px;flex:0 0 48px;border:1px solid #E2D9FA;border-radius:16px;background:linear-gradient(145deg,#FFFFFF,#EDE7FF);color:#6657C9;box-shadow:0 5px 13px rgba(103,83,174,.1)}
      .ws-pages-modal-icon svg{width:23px;height:23px}
      .ws-pages-modal-copy{min-width:0;flex:1}
      .ws-pages-modal-eyebrow{display:block;margin-bottom:4px;color:#7565BE;font-size:9px;font-weight:900;letter-spacing:.14em}
      .ws-pages-create-dialog .ws-pages-form-title{margin:0;color:#292642;font-size:21px;font-weight:900;letter-spacing:-.035em}
      .ws-pages-modal-subtitle{margin:4px 0 0;color:#74718B;font-size:12px;line-height:1.4}
      .ws-pages-modal-close{display:grid;place-items:center;width:38px;height:38px;flex:0 0 38px;border:1px solid #E4DDF4;border-radius:12px;background:rgba(255,255,255,.8);color:#71698D;font-size:22px;line-height:1;cursor:pointer}
      .ws-pages-modal-body{display:grid;flex:1 1 auto;gap:14px;min-height:0;padding:17px 20px 14px;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;scroll-padding-block:18px 120px}
      .ws-pages-modal-body>div{min-width:0}
      .ws-pages-modal-body .ws-pages-label{margin-bottom:7px;color:#514A70;font-size:12px;font-weight:800}
      .ws-pages-modal-body .ws-pages-input{min-height:49px;border:1px solid #E2E0ED;border-radius:13px;background:#FFFFFF;color:#24243D;font-size:16px;line-height:1.35;box-shadow:0 2px 7px rgba(65,63,112,.025);scroll-margin-block:18px 130px}
      .ws-pages-modal-body textarea.ws-pages-input{min-height:88px;padding-top:12px;resize:vertical}
      .ws-pages-modal-body .ws-pages-input:focus{border-color:#A99AEF;box-shadow:0 0 0 3px rgba(169,154,239,.17);outline:none}
      .ws-pages-modal-body .ws-pages-category-menu{z-index:40}
      .ws-pages-modal-footer{position:relative;flex:0 0 auto;z-index:5;display:grid;grid-template-columns:1fr 1.35fr;gap:10px;padding:13px 20px max(14px,env(safe-area-inset-bottom));border-top:1px solid #ECE8F5;background:rgba(255,255,255,.98);box-shadow:0 -7px 18px rgba(55,52,95,.045)}
      .ws-pages-modal-footer .ws-pages-cancel,.ws-pages-modal-footer .ws-pages-save{min-height:48px;margin:0;border-radius:13px;font-size:14px;font-weight:850}
      .ws-pages-modal-footer .ws-pages-cancel{border:1px solid #E3DFF0;background:linear-gradient(110deg,#FFFFFF,#F8F7FC);color:#625D79}
      .ws-pages-modal-footer .ws-pages-save{background:linear-gradient(105deg,#7565DF 0%,#527FE8 58%,#4B9DDF 100%);box-shadow:0 6px 14px rgba(91,105,211,.2)}
      .ws-pages-modal-error{padding:10px 12px;border:1px solid #F4CFD6;border-radius:12px;background:#FFF3F5;color:#B4233B;font-size:12px;line-height:1.45;font-weight:700}
      @media(max-width:520px){
         .ws-pages-create-dialog{width:calc(100vw - 16px);height:calc(var(--ws-pages-viewport-height,100dvh) - 16px);max-height:calc(var(--ws-pages-viewport-height,100dvh) - 16px);border-radius:21px}
         .ws-pages-create-form{height:100%;max-height:100%}
        .ws-pages-modal-head{padding:15px 14px 13px;gap:10px}
        .ws-pages-modal-icon{width:43px;height:43px;flex-basis:43px;border-radius:14px}
        .ws-pages-create-dialog .ws-pages-form-title{font-size:19px}
        .ws-pages-modal-subtitle{font-size:11px}
        .ws-pages-modal-body{gap:12px;padding:14px 14px 12px}
        .ws-pages-modal-body .ws-pages-input{min-height:48px;font-size:16px}
        .ws-pages-modal-footer{gap:8px;padding:11px 14px max(12px,env(safe-area-inset-bottom))}
      }
      @media(max-height:560px){
         .ws-pages-create-dialog{height:calc(var(--ws-pages-viewport-height,100dvh) - 10px);max-height:calc(var(--ws-pages-viewport-height,100dvh) - 10px)}
         .ws-pages-create-form{height:100%;max-height:100%}
        .ws-pages-modal-head{padding-top:10px;padding-bottom:9px}
        .ws-pages-modal-icon{width:38px;height:38px;flex-basis:38px}
        .ws-pages-modal-body{gap:10px;padding-top:10px;padding-bottom:9px}
        .ws-pages-modal-footer{padding-top:8px;padding-bottom:max(8px,env(safe-area-inset-bottom))}
      }
      @media(prefers-reduced-motion:reduce){.ws-pages-create-dialog *{scroll-behavior:auto!important;transition:none!important}}
`}
</style>
    <header className="ws-pages-head">
      <button className="ws-pages-back" type="button" aria-label={t('backToSocialHomeLabel')} onClick={() => onNavigate('/')}><ChevronLeftIcon /></button>
      <div className="ws-pages-hero-copy"><span className="ws-pages-eyebrow">WORK SOCIAL · COMMUNITY</span><h1 className="ws-pages-title">{t('pages')}</h1><p className="ws-pages-sub">{t('pagesDescription')}</p></div>
    </header>
    <button className="ws-pages-create" type="button" onClick={() => { setShowCreate(true); setCategoryOpen(false); setError(''); }}>
      {<><PlusIcon />{t('createPage')}</>}
    </button>
    {success && <p className="ws-pages-notice" role="status">{success}</p>}
    <dialog
      ref={createDialogRef}
      className="ws-pages-create-dialog"
      aria-labelledby="ws-page-create-title"
      onCancel={event => { event.preventDefault(); setShowCreate(false); setCategoryOpen(false); setError(''); }}
      onClick={event => { if (event.target === event.currentTarget) { setShowCreate(false); setCategoryOpen(false); setError(''); } }}
    >
      <form className="ws-pages-create-form" onSubmit={createPage}>
        <header className="ws-pages-modal-head">
          <span className="ws-pages-modal-icon" aria-hidden="true"><FlagIcon /></span>
          <div className="ws-pages-modal-copy"><span className="ws-pages-modal-eyebrow">WORK SOCIAL · YOUR BUSINESS</span><h2 className="ws-pages-form-title" id="ws-page-create-title">{t('createNewPage')}</h2><p className="ws-pages-modal-subtitle">{t('createPageDescription')}</p></div>
          <button className="ws-pages-modal-close" type="button" aria-label={t('closeCreatePage')} onClick={() => { setShowCreate(false); setCategoryOpen(false); setError(''); }}>×</button>
        </header>
        <div className="ws-pages-modal-body">
          <div><label className="ws-pages-label" htmlFor="ws-page-name">{t('pageName')}</label><input ref={pageNameInputRef} className="ws-pages-input" id="ws-page-name" value={name} onChange={event=>setName(event.target.value)} placeholder={t('pageNamePlaceholder')} autoComplete="organization" enterKeyHint="next" maxLength={80} required /></div>
          <div className="ws-pages-category">
            <span className="ws-pages-label" id="ws-page-category-label">{t('pageCategory')}</span>
            <button className="ws-pages-input ws-pages-category-trigger" type="button" id="ws-page-category" aria-labelledby="ws-page-category-label ws-page-category-value" aria-haspopup="listbox" aria-expanded={categoryOpen} aria-controls="ws-page-category-options" onClick={() => setCategoryOpen(open => !open)} onKeyDown={event => { if (event.key === 'Escape' && categoryOpen) { event.preventDefault(); event.stopPropagation(); setCategoryOpen(false); } }}>
              <span className="ws-pages-category-value" id="ws-page-category-value">{category}</span><span className="ws-pages-category-chevron"><ChevronDownIcon /></span>
            </button>
            {categoryOpen && <div className="ws-pages-category-menu" id="ws-page-category-options" role="listbox" aria-labelledby="ws-page-category-label">{categories.map(item => <button key={item} type="button" role="option" aria-selected={category === item} className="ws-pages-category-option" onClick={() => { setCategory(item); setCategoryOpen(false); }}><span>{t(item === 'Contractor' ? 'contractorCategory' : item === 'Shop' ? 'shopCategory' : item === 'Job' ? 'jobCategory' : 'communityCategory')}</span>{category === item && <span className="ws-pages-category-option-mark" aria-hidden="true">✓</span>}</button>)}</div>}
          </div>
          <div><label className="ws-pages-label" htmlFor="ws-page-bio">{t('about')}</label><textarea className="ws-pages-input" id="ws-page-bio" value={bio} onChange={event=>setBio(event.target.value)} placeholder={t('pageWorkPlaceholder')} rows={3} maxLength={500} enterKeyHint="next" /></div>
          <div><label className="ws-pages-label" htmlFor="ws-page-location">{t('cityArea')}</label><input className="ws-pages-input" id="ws-page-location" value={location} onChange={event=>setLocation(event.target.value)} placeholder={t('cityPlaceholder')} autoComplete="address-level2" enterKeyHint="next" maxLength={120} /></div>
          <div><label className="ws-pages-label" htmlFor="ws-page-whatsapp">{t('whatsappNumber')}</label><input className="ws-pages-input" id="ws-page-whatsapp" value={whatsapp} onChange={event=>setWhatsapp(event.target.value)} placeholder="03XXXXXXXXX" type="tel" inputMode="tel" autoComplete="tel" enterKeyHint="done" maxLength={30} /></div>
          {error && <p className="ws-pages-modal-error" role="alert">{error}</p>}
        </div>
        <footer className="ws-pages-modal-footer">
          <button className="ws-pages-cancel" type="button" onClick={()=>{setShowCreate(false);setCategoryOpen(false);setError('');}}>{t('cancel')}</button>
          <button className="ws-pages-save" type="submit" disabled={saving}>{saving ? t('creating') : t('createPageButton')}</button>
        </footer>
      </form>
    </dialog>
    <div className="ws-pages-search-wrap">
      <label className="ws-pages-label" htmlFor="ws-pages-search">{t('searchPages')}</label>
      <span className="ws-pages-search-icon"><SearchIcon /></span>
      <input className="ws-pages-input ws-pages-search" id="ws-pages-search" value={search} onChange={event=>setSearch(event.target.value)} placeholder={t('searchPagesPlaceholder')} />
    </div>
    {loading ? <p role="status" style={{padding:14,textAlign:'center',fontSize:14}}>{t('loadingPages')}</p> : loadError ? <div role="alert" style={{marginTop:12,padding:12,border:'1px solid #FECACA',borderRadius:10,background:'#FEF2F2',color:'#991B1B'}}>
      <p className="ws-pages-error">{t('couldNotLoadPages')}</p>
      <button className="ws-pages-retry" type="button" onClick={()=>void loadPages()} style={{display:'block',marginTop:9}}>{t('tryAgain')}</button>
    </div> : <>
      <section id="ws-my-pages" ref={myPagesRef}>
        <h2 className="ws-pages-section">{t('myPages')} ({ownPages.length})</h2>
        {ownPages.length ? <div style={{display:'grid',gap:8}}>{ownPages.map(page=><button className="ws-pages-card" type="button" key={page.id} onClick={() => openPage(page)} aria-label={t('openPage') + ": " + page.name}><span className="ws-pages-avatar">{page.profile_photo_url ? <img src={page.profile_photo_url} alt="" /> : page.name.charAt(0).toUpperCase()}</span><span style={{minWidth:0,flex:1}}><strong className="ws-pages-card-name">{page.name}</strong><small className="ws-pages-card-meta"><span className="ws-pages-category-pill">{t(page.category === 'Contractor' ? 'contractorCategory' : page.category === 'Shop' ? 'shopCategory' : page.category === 'Job' ? 'jobCategory' : 'communityCategory')}</span>{page.location && <span className="ws-pages-location">⌖ {page.location}</span>}</small></span><span aria-hidden="true" style={{color:"#9CA3AF",fontSize:24,lineHeight:1}}>›</span></button>)}</div> : <p className="ws-pages-empty">{t('noPagesCreated')}</p>}
      </section>
      <section>
        <h2 className="ws-pages-section">{t('explorePages')} ({discoverPages.length})</h2>
        {discoverPages.length ? <div style={{display:'grid',gap:8}}>{discoverPages.map(page=><button className="ws-pages-card" type="button" key={page.id} onClick={() => openPage(page)} aria-label={"Open Page: " + page.name}><span className="ws-pages-avatar">{page.profile_photo_url ? <img src={page.profile_photo_url} alt="" /> : page.name.charAt(0).toUpperCase()}</span><span style={{minWidth:0,flex:1}}><strong className="ws-pages-card-name">{page.name}</strong><small className="ws-pages-card-meta"><span className="ws-pages-category-pill">{page.category}</span>{page.location && <span className="ws-pages-location">⌖ {page.location}</span>}</small></span><span aria-hidden="true" style={{color:"#9CA3AF",fontSize:24,lineHeight:1}}>›</span></button>)}</div> : <p className="ws-pages-empty">{t('noPublicPages')}</p>}
      </section>
    </>}
  </main>;
}
