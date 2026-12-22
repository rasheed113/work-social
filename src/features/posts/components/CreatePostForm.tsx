import { useEffect, useRef, useState } from 'react';
import { createPost, type PostAttachmentInput, type PostLocationInput } from '../api/createPost';
import { supabase } from '../../../lib/supabase/client';

interface CreatePostFormProps { profileId: string; onCreated?: () => void; initialContent?: string; fullScreen?: boolean; onExit?: () => void; }
type SelectedFile = PostAttachmentInput & { preview: string };
type TagProfile = { id: string; display_name: string | null; avatar_url: string | null };
type AuthorProfile = { display_name: string | null; username: string | null; avatar_url: string | null };

const cardStyle: React.CSSProperties = { position: 'relative', overflow: 'hidden', padding: 14, border: '1px solid rgba(148,183,220,.32)', borderRadius: 20, background: 'linear-gradient(145deg,rgba(255,255,255,.98),rgba(242,249,255,.93))', boxShadow: '0 12px 30px rgba(37,99,235,.075),inset 0 1px 0 #fff', backdropFilter: 'blur(13px)' };
const actionStyle: React.CSSProperties = { minHeight: 42, padding: '0 12px', border: '1px solid rgba(148,183,220,.38)', borderRadius: 12, background: 'linear-gradient(145deg,rgba(255,255,255,.98),rgba(239,247,255,.92))', color: '#36516F', boxShadow: '0 4px 12px rgba(37,99,235,.045)', fontWeight: 700, fontSize: 12, cursor: 'pointer', transition: 'transform .15s ease,box-shadow .15s ease,border-color .15s ease' };

export function CreatePostForm({ profileId, onCreated, initialContent = '', fullScreen = false, onExit }: CreatePostFormProps) {
  const [content, setContent] = useState('');
  const [authorProfile, setAuthorProfile] = useState<AuthorProfile | null>(null);
  const [isComposerOpen, setIsComposerOpen] = useState(true);
  const [selectedFiles, setSelectedFiles] = useState<SelectedFile[]>([]);
  const [location, setLocation] = useState<PostLocationInput | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [createdPostId, setCreatedPostId] = useState<string | null>(null);
  const [showTagPrompt, setShowTagPrompt] = useState(false);
  const [showTagPicker, setShowTagPicker] = useState(false);
  const [tagFriends, setTagFriends] = useState<TagProfile[]>([]);
  const [tagEveryone, setTagEveryone] = useState<TagProfile[]>([]);
  const [tagScope, setTagScope] = useState<'friends' | 'everyone'>('friends');
  const [taggedProfileIds, setTaggedProfileIds] = useState<string[]>([]);
  const [tagLoading, setTagLoading] = useState(false);
  const [tagSubmitting, setTagSubmitting] = useState(false);
  const mediaInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const selectedFilesRef = useRef<SelectedFile[]>([]);

  useEffect(() => { selectedFilesRef.current = selectedFiles; }, [selectedFiles]);
  useEffect(() => {
    let active = true;
    void supabase.from('profiles').select('display_name, username, avatar_url').eq('id', profileId).maybeSingle().then(({ data }) => {
      if (active && data) setAuthorProfile(data as AuthorProfile);
    });
    return () => { active = false; };
  }, [profileId]);
  useEffect(() => () => selectedFilesRef.current.forEach((item) => URL.revokeObjectURL(item.preview)), []);
  useEffect(() => { if (initialContent) { setContent(initialContent); setIsComposerOpen(true); } }, [initialContent]);
  useEffect(() => {
    if (!fullScreen) return;
    const viewport = window.visualViewport;
    const updateViewportHeight = () => {
      const height = viewport?.height ?? window.innerHeight;
      document.documentElement.style.setProperty('--ws-create-post-viewport-height', `${Math.round(height)}px`);
    };
    updateViewportHeight();
    viewport?.addEventListener('resize', updateViewportHeight);
    window.addEventListener('resize', updateViewportHeight);
    return () => {
      viewport?.removeEventListener('resize', updateViewportHeight);
      window.removeEventListener('resize', updateViewportHeight);
      document.documentElement.style.removeProperty('--ws-create-post-viewport-height');
    };
  }, [fullScreen]);

  function chooseMedia() { mediaInputRef.current?.click(); }
  function chooseFile() { fileInputRef.current?.click(); }
  function addFiles(event: React.ChangeEvent<HTMLInputElement>, kind: 'image' | 'video' | 'file') {
    const next = Array.from(event.target.files ?? []).map((file) => ({ file, kind, preview: URL.createObjectURL(file) }));
    setSelectedFiles((current) => [...current, ...next]); event.target.value = '';
  }
  function onMedia(event: React.ChangeEvent<HTMLInputElement>) {
    const next = Array.from(event.target.files ?? []).map((file) => ({ file, kind: file.type.startsWith('video/') ? 'video' as const : 'image' as const, preview: URL.createObjectURL(file) }));
    setSelectedFiles((current) => [...current, ...next]); event.target.value = '';
  }
  function removeSelectedFile(index: number) {
    const item = selectedFiles[index];
    if (item) URL.revokeObjectURL(item.preview);
    setSelectedFiles((current) => current.filter((_, currentIndex) => currentIndex !== index));
  }
  function getLocation() {
    if (!navigator.geolocation) return setError('Location is not supported by this browser.');
    setLocationLoading(true); setError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => { setLocation({ latitude: position.coords.latitude, longitude: position.coords.longitude }); setLocationLoading(false); },
      (geoError) => { setError(geoError.message || 'Unable to get your location.'); setLocationLoading(false); },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }
  async function submit() {
    if (saving) return;
    setSaving(true); setError(null); setFeedback(null);
    const { data: createdPost, error: createError } = await createPost(profileId, content, selectedFiles.map(({ file, kind }) => ({ file, kind })), location);
    if (createError || !createdPost) { setError(createError?.message ?? 'Post could not be created.'); setSaving(false); return; }
    selectedFiles.forEach((item) => URL.revokeObjectURL(item.preview));
    setSelectedFiles([]); setLocation(null); setContent(''); setIsComposerOpen(false);
    setCreatedPostId(createdPost.id);
    setShowTagPrompt(true);
    setShowTagPicker(false);
    setTaggedProfileIds([]);
    setTagScope('friends');
    setSaving(false);
    onCreated?.();
  }
  async function openTagPicker() {
    if (!createdPostId || tagLoading) return;
    setTagLoading(true); setError(null);
    const [{ data: friendRows, error: friendError }, { data: everyoneRows, error: everyoneError }] = await Promise.all([
      supabase.rpc('get_tag_eligible_profiles'),
      supabase.rpc('get_post_tag_everyone_profiles'),
    ]);
    setTagLoading(false);
    if (friendError || everyoneError) {
      setError(friendError?.message ?? everyoneError?.message ?? 'Could not load people to tag.');
      return;
    }
    setTagFriends((friendRows ?? []) as TagProfile[]);
    setTagEveryone((everyoneRows ?? []) as TagProfile[]);
    setTagScope('friends');
    setTaggedProfileIds([]);
    setShowTagPrompt(false);
    setShowTagPicker(true);
  }
  function chooseTagScope(scope: 'friends' | 'everyone') {
    setTagScope(scope);
    if (scope === 'everyone') setTaggedProfileIds(tagEveryone.map((person) => person.id));
    else setTaggedProfileIds([]);
  }
  async function sendTagRequests() {
    if (!createdPostId || !taggedProfileIds.length || tagSubmitting) return;
    setTagSubmitting(true); setError(null);
    const { error: tagError } = await supabase.rpc('request_post_tags', {
      p_post_id: createdPostId,
      p_tagged_profile_ids: taggedProfileIds,
    });
    setTagSubmitting(false);
    if (tagError) { setError(tagError.message); return; }
    setShowTagPicker(false); setCreatedPostId(null); setTaggedProfileIds([]);
    setFeedback('Tag requests sent. People will appear on the post after they accept.');
    onExit?.();
  }
  function skipTagging() {
    setShowTagPrompt(false); setShowTagPicker(false); setCreatedPostId(null); setTaggedProfileIds([]);
    onExit?.();
  }
  const canPost = Boolean(content.trim() || selectedFiles.length || location);
  const visibleTagPeople = tagScope === 'friends' ? tagFriends : tagEveryone;
  return <section className={fullScreen ? 'ws-create-post-screen ws-create-post-composer' : 'ws-create-post-composer'} style={fullScreen ? { height: 'var(--ws-create-post-viewport-height, 100dvh)', minHeight: 'var(--ws-create-post-viewport-height, 100dvh)', maxHeight: 'var(--ws-create-post-viewport-height, 100dvh)', width: '100%', maxWidth: 900, margin: '0 auto', boxSizing: 'border-box', padding: 0, background: 'linear-gradient(145deg,#FFFFFF,#F2F8FF 68%,#ECFEFF)', color: '#111827', border: '1px solid rgba(148,183,220,.36)', borderRadius: 24, overflowX: 'hidden', overflowY: 'auto', WebkitOverflowScrolling: 'touch', overscrollBehaviorY: 'contain', boxShadow: '0 18px 55px rgba(15,23,42,.07)' } : cardStyle}>
    <style>{`
      .ws-create-post-composer{border-color:rgba(148,183,220,.34)!important;background:linear-gradient(145deg,rgba(255,255,255,.99),rgba(242,249,255,.96) 68%,rgba(236,254,255,.92))!important;box-shadow:0 14px 34px rgba(37,99,235,.08),inset 0 1px 0 #fff!important;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
      .ws-create-post-composer button{-webkit-tap-highlight-color:transparent;transition:transform .15s ease,box-shadow .15s ease,border-color .15s ease}
      .ws-create-post-composer button:active{transform:scale(.975)}
      .ws-create-post-composer textarea,.ws-create-post-composer input{border-color:rgba(148,183,220,.42)!important;border-radius:13px!important;background:rgba(255,255,255,.92)!important;box-shadow:inset 0 1px 2px rgba(15,23,42,.025),0 4px 12px rgba(37,99,235,.035)!important}
      .ws-create-post-composer .ws-create-post-author,.ws-create-post-composer .ws-create-post-tools{border-color:rgba(148,183,220,.30)!important;background:linear-gradient(145deg,rgba(255,255,255,.88),rgba(239,248,255,.82))!important;box-shadow:0 7px 18px rgba(37,99,235,.04),inset 0 1px 0 #fff!important}
      .ws-create-post-composer .ws-create-post-audience{border-color:rgba(37,99,235,.20)!important;background:linear-gradient(120deg,#EFF6FF,#ECFEFF)!important}
      .ws-create-post-composer .ws-create-post-tools button{border-color:rgba(148,183,220,.36)!important;background:linear-gradient(145deg,#fff,#F1F8FF)!important;box-shadow:0 4px 12px rgba(37,99,235,.045)!important}
      .ws-create-post-composer .ws-create-post-publish{border-top-color:rgba(148,183,220,.28)!important}
      .ws-create-post-composer [role=dialog]>div{border-color:rgba(148,183,220,.40)!important;background:linear-gradient(145deg,#fff,#F1F8FF 72%,#ECFEFF)!important;box-shadow:0 22px 60px rgba(15,35,65,.20),inset 0 1px 0 #fff!important}
      .ws-create-post-composer .ws-destructive-action{color:#B91C1C!important}
      .ws-create-post-composer .ws-create-post-top{position:relative;isolation:isolate;overflow:hidden;border-bottom:1px solid rgba(196,181,253,.38)!important;background:linear-gradient(112deg,#F4F0FF 0%,#EEF4FF 58%,#E9FAFF 100%)}
      .ws-create-post-composer .ws-create-post-top:after{content:"";position:absolute;z-index:-1;width:180px;height:180px;right:-58px;top:-116px;border-radius:50%;background:rgba(167,139,250,.18);box-shadow:-92px 72px 0 -48px rgba(125,211,252,.24);pointer-events:none}
      .ws-create-post-composer .ws-create-post-mark{border:1px solid rgba(255,255,255,.72)!important;background:linear-gradient(145deg,#8068E9,#5A91E8)!important;color:#fff!important;box-shadow:0 7px 16px rgba(91,75,190,.22),inset 0 1px 0 rgba(255,255,255,.35)}
      .ws-create-post-composer .ws-create-post-eyebrow{display:inline-flex;align-items:center;width:max-content;margin:0 0 5px;padding:4px 7px;border:1px solid rgba(124,102,214,.15);border-radius:999px;background:rgba(255,255,255,.66);color:#6655B4}
      .ws-create-post-composer .ws-create-post-title{color:#282052!important}
      .ws-create-post-composer .ws-create-post-close{border-color:#DED7FB!important;background:rgba(255,255,255,.84)!important;color:#6250B5!important;box-shadow:0 4px 12px rgba(91,75,190,.08)}
      .ws-create-post-composer .ws-create-post-body{scroll-padding-bottom:calc(150px + env(safe-area-inset-bottom));background:radial-gradient(ellipse at 100% 0%,rgba(186,230,253,.16),transparent 22rem)}
      .ws-create-post-composer .ws-create-post-author{border-color:#DED7FB!important;border-radius:18px!important;background:linear-gradient(110deg,#F7F3FF,#F1F6FF 62%,#EFFBFF)!important}
      .ws-create-post-composer .ws-create-post-author-icon{padding:3px;box-sizing:border-box;border:2px solid #fff;background:linear-gradient(145deg,#8068E9,#62A4E8)!important;color:#fff!important;box-shadow:0 0 0 2px rgba(167,139,250,.32),0 5px 13px rgba(91,75,190,.16)}
      .ws-create-post-composer .ws-create-post-author-icon img{border-radius:50%}
      .ws-create-post-composer .ws-create-post-audience{border-color:#D9D2FB!important;background:linear-gradient(110deg,#EDE9FE,#EAF4FF)!important;color:#57469A!important}
      .ws-create-post-composer .ws-create-post-screen textarea{min-height:210px!important;border-color:#DCD6F6!important;border-radius:19px!important;background:linear-gradient(145deg,#fff,#FCFBFF)!important;box-shadow:0 8px 22px rgba(91,75,190,.055),inset 0 1px 0 #fff!important;color:#252044!important}
      .ws-create-post-composer .ws-create-post-screen textarea::placeholder{color:#9290A8}
      .ws-create-post-composer .ws-create-post-tools{border-color:#DED7FB!important;border-radius:18px!important;background:linear-gradient(110deg,rgba(247,243,255,.94),rgba(239,247,255,.94))!important}
      .ws-create-post-composer .ws-create-post-tools button{border-color:#DED7FB!important;border-radius:13px!important;background:linear-gradient(145deg,#fff,#F6F3FF)!important;color:#55469B!important;box-shadow:0 4px 11px rgba(91,75,190,.07)!important}
      .ws-create-post-composer .ws-create-post-tools button:hover{border-color:#B9A9F2!important;background:linear-gradient(120deg,#F0EAFE,#EAF4FF)!important;color:#4D3C9A!important}
      .ws-create-post-composer .ws-create-post-tools button:nth-of-type(1){border:1px solid #C9B8FA!important;background:linear-gradient(125deg,#EEE7FF,#DCD2FF)!important;color:#5941A5!important;box-shadow:0 5px 13px rgba(124,94,210,.14),inset 0 1px 0 rgba(255,255,255,.8)!important}
      .ws-create-post-composer .ws-create-post-tools button:nth-of-type(2){border:1px solid #B9D8FA!important;background:linear-gradient(125deg,#E4F1FF,#CDE5FF)!important;color:#245D9E!important;box-shadow:0 5px 13px rgba(63,137,210,.13),inset 0 1px 0 rgba(255,255,255,.8)!important}
      .ws-create-post-composer .ws-create-post-tools button:nth-of-type(3){border:1px solid #AEE8D8!important;background:linear-gradient(125deg,#E0FAF1,#C8F1E4)!important;color:#18765D!important;box-shadow:0 5px 13px rgba(40,160,125,.12),inset 0 1px 0 rgba(255,255,255,.8)!important}
      .ws-create-post-composer .ws-create-post-audience{border-color:#C8B9F5!important;background:linear-gradient(110deg,#E8DFFF,#DDEBFF)!important;color:#59449C!important;box-shadow:0 3px 9px rgba(117,91,196,.10)}
      .ws-create-post-composer .ws-create-post-publish button:first-child{border:1px solid #D3C5F6!important;background:linear-gradient(120deg,#F0E9FF,#E7F0FF)!important;color:#65529E!important;box-shadow:0 5px 12px rgba(108,86,174,.10)!important}
      .ws-create-post-composer .ws-create-post-publish button:last-child{background:linear-gradient(110deg,#7357D8 0%,#8B69E8 48%,#438FE0 100%)!important;color:#fff!important;box-shadow:0 9px 20px rgba(103,78,193,.27),inset 0 1px 0 rgba(255,255,255,.28)!important}
      .ws-create-post-composer .ws-create-post-publish button:last-child:disabled{background:linear-gradient(110deg,#D8D1EC,#D6E1EF)!important;color:#77728B!important;box-shadow:none!important}
      .ws-create-post-composer .ws-create-post-tools button:focus-visible,.ws-create-post-composer .ws-create-post-publish button:focus-visible{outline:3px solid rgba(124,94,210,.25)!important;outline-offset:2px}

      .ws-create-post-composer .ws-create-post-publish{scroll-margin-bottom:calc(150px + env(safe-area-inset-bottom));padding-top:16px!important;border-top-color:#DED7FB!important}
      .ws-create-post-composer .ws-create-post-publish button:first-child{border-color:#DDD7EF!important;border-radius:13px!important;background:rgba(255,255,255,.92)!important;color:#625B78!important;box-shadow:0 4px 12px rgba(38,32,76,.045)!important}
      .ws-create-post-composer .ws-create-post-publish button:last-child{border:1px solid rgba(255,255,255,.45)!important;border-radius:13px!important;background:linear-gradient(115deg,#765FE5 0%,#8A6FE8 48%,#568FE5 100%)!important;color:#fff!important;box-shadow:0 8px 18px rgba(105,83,198,.23),inset 0 1px 0 rgba(255,255,255,.25)!important}
      .ws-create-post-composer .ws-create-post-publish button:last-child:disabled{background:#D8D5E7!important;color:#77738B!important;box-shadow:none!important}
      .ws-create-post-composer [role=dialog]>div{border-color:#DED7FB!important;border-radius:22px!important}
      @media(max-width:560px){.ws-create-post-composer .ws-create-post-top{padding:15px 16px!important}.ws-create-post-composer .ws-create-post-body{padding:18px 15px calc(48px + env(safe-area-inset-bottom))!important}.ws-create-post-composer .ws-create-post-screen textarea{min-height:190px!important}.ws-create-post-composer .ws-create-post-publish{padding-bottom:calc(12px + env(safe-area-inset-bottom))!important;gap:9px!important}.ws-create-post-composer .ws-create-post-publish button{min-height:48px!important;flex:1 1 120px!important}}
      @media(max-height:620px) and (max-width:560px){.ws-create-post-composer .ws-create-post-body{padding-top:12px!important}.ws-create-post-composer .ws-create-post-screen textarea{min-height:115px!important}.ws-create-post-composer .ws-create-post-author{margin-bottom:12px!important;padding:9px 11px!important}.ws-create-post-composer .ws-create-post-tools{margin-top:11px!important;padding:10px!important}.ws-create-post-composer .ws-create-post-publish{margin-top:12px!important}}
      @media(prefers-reduced-motion:reduce){.ws-create-post-composer button{transition:none!important}}
    `}</style>
    {fullScreen && <style>{`\
      .ws-create-post-screen{font-family:inherit;color:#111827;scrollbar-gutter:stable}\
      .ws-create-post-top{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:20px 24px;border-bottom:1px solid #EEF0F4}\
      .ws-create-post-brand{display:flex;align-items:center;gap:11px;min-width:0}\
      .ws-create-post-mark{width:42px;height:42px;display:grid;place-items:center;flex:0 0 42px;border-radius:14px;background:#EFF6FF;color:#2563EB;font-size:21px;font-weight:900}\
      .ws-create-post-eyebrow{margin:0 0 3px;color:#64748B;font-size:10px;font-weight:850;letter-spacing:.14em;text-transform:uppercase}\
      .ws-create-post-title{margin:0;color:#111827;font-size:clamp(20px,3vw,25px);line-height:1.15;font-weight:850;letter-spacing:-.04em}\
      .ws-create-post-close{width:42px;height:42px;display:grid;place-items:center;border:1px solid #E5E7EB;border-radius:13px;background:#FFFFFF;color:#475569;font-size:22px;cursor:pointer}\
      .ws-create-post-body{padding:clamp(18px,3.5vw,32px)}\
      .ws-create-post-author{display:flex;align-items:center;gap:11px;margin-bottom:20px;padding:13px 15px;border:1px solid #E8EDF5;border-radius:16px;background:#F8FAFC}\
       .ws-create-post-author-icon{width:42px;height:42px;display:grid;place-items:center;flex:0 0 42px;overflow:hidden;border-radius:50%;background:#DBEAFE;color:#1D4ED8;font-size:16px;font-weight:850}.ws-create-post-author-icon img{width:100%;height:100%;object-fit:cover}\
      .ws-create-post-audience{display:inline-flex;align-items:center;gap:6px;margin-top:4px;padding:4px 9px;border:1px solid #DBEAFE;border-radius:999px;background:#EFF6FF;color:#1D4ED8;font-size:11px;font-weight:750}\
      .ws-create-post-screen textarea{min-height:190px!important;padding:18px!important;border:1px solid #E2E8F0!important;border-radius:17px!important;background:#FFFFFF!important;font-size:16px!important;line-height:1.65!important;resize:vertical}\
      .ws-create-post-screen textarea:focus{outline:3px solid rgba(37,99,235,.12)!important;border-color:#93C5FD!important}\
      .ws-create-post-tools{display:flex;flex-wrap:wrap;gap:9px;margin-top:17px;padding:14px;border:1px solid #E8EDF5;border-radius:16px;background:#FAFBFD}\
      .ws-create-post-tools button{min-height:44px!important;padding:0 14px!important;border:1px solid #E2E8F0!important;border-radius:12px!important;background:#FFFFFF!important;color:#334155!important;font-size:12px!important;font-weight:750!important}\
      .ws-create-post-tools button:hover{border-color:#BFDBFE!important;background:#EFF6FF!important;color:#1D4ED8!important}\
      .ws-create-post-publish{display:flex;justify-content:flex-end;gap:10px;margin-top:20px;padding-top:18px;border-top:1px solid #EEF0F4}\
      .ws-create-post-publish button{min-height:46px!important;padding:0 20px!important;border-radius:12px!important;font-size:13px!important;font-weight:800!important}\
      .ws-create-post-publish button:last-child{background:#2563EB!important;box-shadow:0 5px 14px rgba(37,99,235,.18)}\
      @media(max-width:560px){.ws-create-post-screen{height:var(--ws-create-post-viewport-height,100dvh)!important;min-height:var(--ws-create-post-viewport-height,100dvh)!important;max-height:var(--ws-create-post-viewport-height,100dvh)!important;overflow-y:auto!important;border:0!important;border-radius:0!important;box-shadow:none!important}.ws-create-post-top{padding:14px 16px}.ws-create-post-body{padding:20px 16px calc(26px + env(safe-area-inset-bottom))}.ws-create-post-screen textarea{min-height:210px!important}.ws-create-post-publish{flex-wrap:wrap}.ws-create-post-publish button{flex:1 1 120px}}\
      @media(min-width:561px){.ws-create-post-screen{margin-top:clamp(22px,5vh,56px)!important;margin-bottom:32px!important}}\

       /* Full-screen Create Post must use the device content box, not a desktop max-width. */
       .ws-create-post-screen{width:min(100%,900px)!important;max-width:100%!important;min-width:0!important;margin-inline:auto!important;box-sizing:border-box!important}
       .ws-create-post-screen>*{min-width:0;max-width:100%;box-sizing:border-box}
       .ws-create-post-screen textarea,.ws-create-post-screen input{width:100%;max-width:100%;min-width:0;box-sizing:border-box}
       .ws-create-post-screen .ws-create-post-author>div{min-width:0}
       .ws-create-post-screen .ws-create-post-tools,.ws-create-post-screen .ws-create-post-publish{min-width:0;max-width:100%;flex-wrap:wrap}
       @media(max-width:560px){
         .ws-create-post-screen{width:100%!important;max-width:100%!important;min-width:0!important;margin:0!important;border-radius:0!important;padding-left:env(safe-area-inset-left)!important;padding-right:env(safe-area-inset-right)!important}
         .ws-create-post-screen .ws-create-post-top{width:100%;min-width:0;gap:8px;padding:13px 12px!important}
         .ws-create-post-screen .ws-create-post-brand{min-width:0;flex:1 1 auto}
         .ws-create-post-screen .ws-create-post-body{width:100%;min-width:0;padding:14px 12px calc(24px + env(safe-area-inset-bottom))!important}
         .ws-create-post-screen .ws-create-post-author{width:100%;min-width:0;padding:10px 11px!important}
         .ws-create-post-screen textarea{min-height:160px!important;padding:13px!important;font-size:16px!important}
         .ws-create-post-screen .ws-create-post-tools{gap:7px!important;padding:10px!important}
         .ws-create-post-screen .ws-create-post-tools button{flex:1 1 105px;min-width:0!important;padding-inline:8px!important}
         .ws-create-post-screen .ws-create-post-publish{gap:8px!important;padding-top:12px!important}
         .ws-create-post-screen .ws-create-post-publish button{flex:1 1 0!important;min-width:0!important;padding-inline:10px!important}
       }
    `}</style>}
    {fullScreen && <><div className="ws-create-post-top"><div className="ws-create-post-brand"><span className="ws-create-post-mark" aria-hidden="true">＋</span><div><p className="ws-create-post-eyebrow">WORK SOCIAL · NEW UPDATE</p><h1 className="ws-create-post-title">Create a post</h1></div></div><button type="button" className="ws-create-post-close" onClick={() => onExit?.()} disabled={saving} aria-label="Close and return Home">×</button></div><div className="ws-create-post-author"><span className="ws-create-post-author-icon" aria-hidden="true">{authorProfile?.avatar_url ? <img src={authorProfile.avatar_url} alt="" /> : (authorProfile?.display_name ?? authorProfile?.username ?? 'U').slice(0, 1).toUpperCase()}</span><div><strong style={{display:'block',fontSize:13,color:'#0F172A'}}>{authorProfile?.display_name ?? authorProfile?.username ?? 'Your profile'}</strong><span className="ws-create-post-audience">● Public feed</span></div></div></>}
    <div className={fullScreen ? 'ws-create-post-body' : undefined}>
    {!fullScreen && !isComposerOpen ? <button
      type="button"
      onClick={() => setIsComposerOpen(true)}
      aria-label="Create a post"
      style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', minHeight: 54, padding: '4px 2px', border: 0, background: 'transparent', textAlign: 'left', cursor: 'pointer' }}
    >
      <span aria-hidden="true" style={{ width: 42, height: 42, flexShrink: 0, display: 'grid', placeItems: 'center', borderRadius: '50%', background: '#EFF6FF', color: '#2563EB', fontSize: 19, fontWeight: 700 }}>＋</span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <strong style={{ display: 'block', color: '#111827', fontSize: 14, fontWeight: 750 }}>Create a post</strong>
        <small style={{ display: 'block', marginTop: 3, color: '#6B7280', fontSize: 12 }}>Share something with your community</small>
      </span>
      <span aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 36, padding: '0 13px', borderRadius: 11, background: '#2563EB', color: '#FFFFFF', fontSize: 12, fontWeight: 750 }}>Create</span>
    </button> : <>
      {!fullScreen && <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12 }}>
        <div style={{ minWidth: 0 }}>
          <h2 style={{ margin: 0, color: '#111827', fontSize: 16, lineHeight: 1.25, fontWeight: 750, letterSpacing: '-.02em' }}>Create a post</h2>
          <p style={{ margin: '3px 0 0', color: '#6B7280', fontSize: 12 }}>Share something with your community</p>
        </div>
        <button type="button" onClick={() => onExit ? onExit() : setIsComposerOpen(false)} disabled={saving} style={{ width: 36, height: 36, flexShrink: 0, border: '1px solid #E5E7EB', borderRadius: 11, background: '#FFFFFF', color: '#6B7280', fontSize: 20, cursor: 'pointer' }} aria-label="Close composer">×</button>
      </header>}
      <textarea
        value={content}
        onChange={(event) => setContent(event.target.value)}
        placeholder="What's happening?"
        disabled={saving}
        style={{ display: 'block', width: '100%', minHeight: 112, boxSizing: 'border-box', resize: 'vertical', padding: '13px 14px', border: '1px solid #E5E7EB', borderRadius: 14, outline: 'none', background: '#F9FAFB', color: '#111827', fontSize: 14, lineHeight: 1.5 }}
      />
      <input ref={mediaInputRef} type="file" accept="image/*,video/*" multiple hidden onChange={onMedia} />
      <input ref={fileInputRef} type="file" hidden onChange={(event) => addFiles(event, 'file')} />
      {selectedFiles.length > 0 && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))', gap: 8, marginTop: 10 }}>
        {selectedFiles.map((item, index) => <div key={item.file.name + '-' + index} style={{ position: 'relative', minWidth: 0, overflow: 'hidden', border: '1px solid #E5E7EB', borderRadius: 12, background: '#F9FAFB' }}>
          {item.kind === 'image' ? <img src={item.preview} alt={item.file.name} style={{ display: 'block', width: '100%', height: 112, objectFit: 'cover' }} /> : item.kind === 'video' ? <video src={item.preview} controls style={{ display: 'block', width: '100%', height: 112, objectFit: 'cover' }} /> : <div style={{ minHeight: 70, display: 'flex', alignItems: 'center', padding: 9, color: '#374151', fontSize: 11, overflowWrap: 'anywhere' }}>📎 {item.file.name}</div>}
          <button type="button" className="ws-destructive-action" onClick={() => removeSelectedFile(index)} disabled={saving} style={{ display: 'block', width: '100%', minHeight: 34, border: 0, borderTop: '1px solid #E5E7EB', background: '#FFFFFF', color: '#B91C1C', fontSize: 11, fontWeight: 750, cursor: 'pointer' }}>Remove</button>
        </div>)}
      </div>}
      <div className={fullScreen ? 'ws-create-post-tools' : undefined} style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 7, marginTop: 11 }}>
        <button type="button" onClick={chooseMedia} disabled={saving} style={actionStyle}>＋ Photo / Video</button>
        <button type="button" onClick={chooseFile} disabled={saving} style={actionStyle}>＋ File</button>
        <button type="button" onClick={getLocation} disabled={saving || locationLoading} style={actionStyle}>{locationLoading ? 'Getting location…' : '＋ Location'}</button>
        <span style={{ flex: '1 1 auto' }} />
      </div>
      <div className={fullScreen ? 'ws-create-post-publish' : undefined} style={fullScreen ? undefined : { display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
        <button type="button" onClick={() => onExit ? onExit() : setIsComposerOpen(false)} disabled={saving} style={{ ...actionStyle, minWidth: 76 }}>{fullScreen ? 'Discard' : 'Cancel'}</button>
        <button type="button" onClick={() => void submit()} disabled={saving || !canPost} style={{ minHeight: 42, padding: '0 18px', border: 0, borderRadius: 12, color: '#FFFFFF', fontWeight: 750, fontSize: 13, background: saving || !canPost ? '#9CA3AF' : '#2563EB', cursor: saving || !canPost ? 'not-allowed' : 'pointer' }}>{saving ? 'Publishing…' : 'Publish post'}</button>
      </div>
      {location && <p style={{ margin: '10px 0 0', padding: '9px 11px', borderRadius: 11, background: '#ECFDF5', color: '#047857', fontSize: 12, fontWeight: 650 }}>Location attached ({location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}) <button type="button" onClick={() => setLocation(null)} disabled={saving} style={{ marginLeft: 6, border: 0, background: 'transparent', color: '#047857', fontWeight: 800, cursor: 'pointer' }}>Remove</button></p>}
    </>}
    {feedback && <p role="status" style={{ margin: '10px 0 0', padding: '10px 12px', borderRadius: 11, background: '#ECFDF5', color: '#047857', fontSize: 12, fontWeight: 700 }}>{feedback}</p>}
    {error && <p role="alert" style={{ margin: '10px 0 0', padding: '10px 12px', borderRadius: 11, background: '#FEF2F2', color: '#B91C1C', fontSize: 12, fontWeight: 700 }}>{error}</p>}
    {showTagPrompt && <div role="dialog" aria-modal="true" aria-labelledby="tag-anyone-title" style={{ position: 'fixed', inset: 0, zIndex: 1300, display: 'grid', placeItems: 'center', padding: 18, boxSizing: 'border-box', background: 'rgba(10,18,32,.48)', backdropFilter: 'blur(6px)' }}>
      <div style={{ width: 'min(380px, calc(100vw - 36px))', padding: 20, boxSizing: 'border-box', borderRadius: 20, background: '#FFFFFF', border: '1px solid #E5E7EB', boxShadow: '0 18px 48px rgba(17,24,39,.2)' }}>
        <h3 id="tag-anyone-title" style={{ margin: 0, color: '#111827', fontSize: 19 }}>Tag anyone?</h3>
        <p style={{ margin: '7px 0 16px', color: '#6B7280', fontSize: 13, lineHeight: 1.45 }}>Your post is published. You can now tag friends, or skip this step.</p>
        {error && <p role="alert" style={{ margin: '0 0 12px', color: '#B91C1C', fontSize: 12, fontWeight: 700 }}>{error}</p>}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button type="button" onClick={skipTagging} style={{ ...actionStyle, minHeight: 40, padding: '0 15px' }}>Skip</button>
          <button type="button" onClick={() => void openTagPicker()} disabled={tagLoading} style={{ minHeight: 40, padding: '0 15px', border: 0, borderRadius: 10, background: '#2563EB', color: '#FFFFFF', fontSize: 13, fontWeight: 850 }}>{tagLoading ? 'Loading…' : 'Tag people'}</button>
        </div>
      </div>
    </div>}
    {showTagPicker && <div role="dialog" aria-modal="true" aria-labelledby="tag-people-title" style={{ position: 'fixed', inset: 0, zIndex: 1300, display: 'grid', placeItems: 'center', padding: 18, boxSizing: 'border-box', background: 'rgba(10,18,32,.48)', backdropFilter: 'blur(6px)' }}>
      <div style={{ width: 'min(440px, calc(100vw - 36px))', maxHeight: 'min(650px, calc(100dvh - 36px))', display: 'flex', flexDirection: 'column', padding: 18, boxSizing: 'border-box', borderRadius: 20, background: '#FFFFFF', border: '1px solid #E5E7EB', boxShadow: '0 18px 48px rgba(17,24,39,.2)' }}>
        <h3 id="tag-people-title" style={{ margin: 0, color: '#111827', fontSize: 18 }}>Tag people</h3>
        <p style={{ margin: '6px 0 12px', color: '#6B7280', fontSize: 12 }}>Only friends and followers are available here. Each person must approve the tag.</p>
        {error && <p role="alert" style={{ margin: '0 0 10px', color: '#B91C1C', fontSize: 12, fontWeight: 700 }}>{error}</p>}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7, padding: 4, borderRadius: 12, background: '#F3F4F6' }}>
          <button type="button" onClick={() => chooseTagScope('friends')} style={{ minHeight: 36, border: 0, borderRadius: 9, background: tagScope === 'friends' ? '#FFFFFF' : 'transparent', color: tagScope === 'friends' ? '#1D4ED8' : '#4B5563', fontSize: 12, fontWeight: 850 }}>Friends</button>
          <button type="button" onClick={() => chooseTagScope('everyone')} style={{ minHeight: 36, border: 0, borderRadius: 9, background: tagScope === 'everyone' ? '#FFFFFF' : 'transparent', color: tagScope === 'everyone' ? '#1D4ED8' : '#4B5563', fontSize: 12, fontWeight: 850 }}>Everyone ({tagEveryone.length})</button>
        </div>
        <div style={{ flex: 1, minHeight: 90, overflowY: 'auto', marginTop: 8 }}>
          {visibleTagPeople.length ? visibleTagPeople.map(person => <label key={person.id} style={{ display: 'flex', alignItems: 'center', gap: 9, minHeight: 42, padding: '5px 2px', borderBottom: '1px solid #F3F4F6', color: '#111827', fontSize: 13 }}>
            <input type="checkbox" checked={taggedProfileIds.includes(person.id)} disabled={tagSubmitting || tagScope === 'everyone'} onChange={event => setTaggedProfileIds(current => event.target.checked ? [...current, person.id] : current.filter(id => id !== person.id))} />
            {person.avatar_url ? <img src={person.avatar_url} alt="" width={30} height={30} style={{ borderRadius: '50%', objectFit: 'cover' }} /> : <span aria-hidden="true" style={{ width: 30, height: 30, display: 'grid', placeItems: 'center', borderRadius: '50%', background: '#F3F4F6' }}>👤</span>}
            <span>{person.display_name ?? 'Work Social friend'}</span>
          </label>) : <p style={{ padding: 12, color: '#6B7280', fontSize: 12, textAlign: 'center' }}>No eligible people available.</p>}
        </div>
        <small style={{ marginTop: 8, color: '#64748B', fontSize: 11 }}>{tagScope === 'everyone' ? 'Everyone selects all eligible friends and followers — not all app users.' : taggedProfileIds.length + ' selected'}</small>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 13 }}>
          <button type="button" disabled={tagSubmitting} onClick={() => { setShowTagPicker(false); setShowTagPrompt(true); }} style={{ ...actionStyle, minHeight: 40, padding: '0 13px' }}>Back</button>
          <button type="button" disabled={tagSubmitting || !taggedProfileIds.length} onClick={() => void sendTagRequests()} style={{ minHeight: 40, padding: '0 15px', border: 0, borderRadius: 10, background: tagSubmitting || !taggedProfileIds.length ? '#E5E7EB' : '#2563EB', color: tagSubmitting || !taggedProfileIds.length ? '#6B7280' : '#FFFFFF', fontSize: 12, fontWeight: 850 }}>{tagSubmitting ? 'Sending…' : 'Send tag requests'}</button>
        </div>
      </div>
    </div>}
    </div>
  </section>;
}
