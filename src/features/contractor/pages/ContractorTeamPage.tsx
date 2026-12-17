import { WorkSocialPremiumLoader } from '../../../app/components/WorkSocialPremiumLoader';
import { useEffect, useMemo, useState } from 'react';
import { navigate } from '../../../app/Router';
import { useOverlayBack } from '../../../app/navigationHistory';
import { supabase } from '../../../lib/supabase/client';
import { ContractorTeamTrash } from '../components/ContractorTeamTrash';

interface Props { profileId: string; teamNumber: string; }
type Team = { team_number: number; name: string; purpose: string; created_at: string };
type Profile = { display_name: string | null; username: string | null; avatar_url: string | null };
type SummaryCardProps = { label: string; value: string; caption: string; icon: string; onClick: () => void };
type HistoryPeriod = 'daily' | 'weekly' | 'monthly' | 'lifetime';
type TeamWorkTotals = { daily_total: number | string; weekly_total: number | string; monthly_total: number | string; lifetime_total: number | string; entry_count: number | string };
type TeamWorkEntry = { id:string; item_name:string; size:string[]|null; quantity:number|string; rate:number|string; total:number|string; special_note:string|null; occurred_at:string; updated_at:string; worker_profile_id:string; worker_display_name:string|null; worker_username:string|null; worker_avatar_url:string|null };
type EntryVersion = { id:string; revision_no:number; item_name:string; size:string[]|null; quantity:number|string; rate:number|string; total:number|string; special_note:string|null; recorded_at:string };
type TrashCount = { count: number | string };

function initials(name: string) { const value = name.trim(); return value ? value.split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join('').toUpperCase() : 'T'; }
function workerName(entry: TeamWorkEntry) { return entry.worker_display_name || entry.worker_username || 'Worker'; }
function money(value:number|string) { return `PKR ${Number(value || 0).toLocaleString('en-PK',{maximumFractionDigits:2})}`; }
function formatDate(value:string) { return new Intl.DateTimeFormat('en-PK',{timeZone:'Asia/Karachi',day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'}).format(new Date(value)); }
function SummaryCard({ label, value, caption, icon, onClick }: SummaryCardProps) { return <button type="button" className="ctd-summary-card" onClick={onClick}><div className="ctd-card-icon" aria-hidden="true">{icon}</div><div className="ctd-card-label">{label}</div><div className="ctd-card-value">{value}</div><div className="ctd-card-caption">{caption}</div><span className="ctd-card-open">VIEW HISTORY ›</span></button>; }

export function ContractorTeamPage({ profileId, teamNumber }: Props) {
  const [team, setTeam] = useState<Team | null>(null), [leader, setLeader] = useState<Profile | null>(null), [entries, setEntries] = useState<TeamWorkEntry[]>([]), [totals, setTotals] = useState<TeamWorkTotals | null>(null), [trashCount, setTrashCount] = useState(0), [trashAttention, setTrashAttention] = useState(false), [loading, setLoading] = useState(true), [workLoading, setWorkLoading] = useState(true), [error, setError] = useState(''), [workError, setWorkError] = useState(''), [membersOpen, setMembersOpen] = useState(false), [addMembersOpen, setAddMembersOpen] = useState(false), [trashOpen, setTrashOpen] = useState(false), [originalEntryId, setOriginalEntryId] = useState<string | null>(null), [originalEntry, setOriginalEntry] = useState<EntryVersion | null>(null), [originalLoading, setOriginalLoading] = useState(false), [reportEntry, setReportEntry] = useState<TeamWorkEntry | null>(null), [reportNote, setReportNote] = useState(''), [reportSubmitting, setReportSubmitting] = useState(false), [reportSuccess, setReportSuccess] = useState(false), [reportError, setReportError] = useState(''), [historyPeriod, setHistoryPeriod] = useState<HistoryPeriod | null>(null);
  useOverlayBack(membersOpen, () => { setMembersOpen(false); return true; });
  useOverlayBack(addMembersOpen, () => { setAddMembersOpen(false); return true; });
  useOverlayBack(Boolean(historyPeriod), () => { setHistoryPeriod(null); return true; });
  useOverlayBack(Boolean(reportEntry), () => { if (reportSubmitting) return false; setReportEntry(null); setReportNote(''); setReportError(''); setReportSuccess(false); return true; });
  const parsedTeamNumber = useMemo(() => Number(teamNumber), [teamNumber]);

  const loadTrashCount = async (markAttention = true) => {
    if (!Number.isSafeInteger(parsedTeamNumber) || parsedTeamNumber < 100001) return;
    const { data, error: countError } = await supabase.rpc('get_worker_team_work_trash',{p_team_number:parsedTeamNumber});
    if (countError) return;
    const nextCount = ((data ?? []) as TrashCount[]).length;
    setTrashCount(previous => {
      if (markAttention && nextCount > previous) setTrashAttention(true);
      return nextCount;
    });
  };

  const loadTeamWork = async () => {
    if (!Number.isSafeInteger(parsedTeamNumber) || parsedTeamNumber < 100001) return;
    setWorkLoading(true); setWorkError('');
    const now = new Date(), dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()), dayEnd = new Date(dayStart), weekStart = new Date(dayStart), weekEnd = new Date(dayStart), monthStart = new Date(now.getFullYear(),now.getMonth(),1), monthEnd = new Date(now.getFullYear(),now.getMonth()+1,1);
    dayEnd.setDate(dayEnd.getDate()+1); weekStart.setDate(weekStart.getDate()-((weekStart.getDay()+6)%7)); weekEnd.setTime(weekStart.getTime()); weekEnd.setDate(weekEnd.getDate()+7);
    const [totalsResult,entriesResult] = await Promise.all([
      supabase.rpc('get_contractor_team_work_totals',{p_team_number:parsedTeamNumber,p_day_start:dayStart.toISOString(),p_day_end:dayEnd.toISOString(),p_week_start:weekStart.toISOString(),p_week_end:weekEnd.toISOString(),p_month_start:monthStart.toISOString(),p_month_end:monthEnd.toISOString()}),
      supabase.rpc('get_contractor_team_work_entries',{p_team_number:parsedTeamNumber})
    ]);
    if (totalsResult.error || entriesResult.error) { setWorkError(totalsResult.error?.message || entriesResult.error?.message || 'Unable to load Team Work.'); setEntries([]); setTotals(null); setWorkLoading(false); return; }
    setTotals(((totalsResult.data ?? []) as TeamWorkTotals[])[0] ?? {daily_total:0,weekly_total:0,monthly_total:0,lifetime_total:0,entry_count:0}); setEntries((entriesResult.data ?? []) as TeamWorkEntry[]); setWorkLoading(false);
  };

  useEffect(() => { let active = true; const load = async () => { setLoading(true); setError(''); if (!Number.isSafeInteger(parsedTeamNumber) || parsedTeamNumber < 100001) { setError('Invalid Team ID.'); setLoading(false); return; } const { data, error: queryError } = await supabase.from('contractor_teams').select('team_number,name,purpose,created_at').eq('leader_profile_id',profileId).eq('team_number',parsedTeamNumber).maybeSingle<Team>(); if (!active) return; if (queryError) { setError(queryError.message); setLoading(false); return; } if (!data) { setError('This team could not be found in your Contractor workspace.'); setLoading(false); return; } setTeam(data); const { data: leaderData } = await supabase.from('profiles').select('display_name,username,avatar_url').eq('id',profileId).maybeSingle<Profile>(); if (active) { setLeader(leaderData ?? null); setLoading(false); void loadTeamWork(); void loadTrashCount(false); } }; void load(); return () => { active = false; }; }, [parsedTeamNumber, profileId]);

  useEffect(() => {
    if (!team) return;
    const interval = window.setInterval(() => { void loadTrashCount(true); }, 3000);
    return () => window.clearInterval(interval);
  }, [team?.team_number]);

  const openTrash = () => { setTrashAttention(false); setTrashOpen(true); void loadTrashCount(false); };
  const openHistory = (period: HistoryPeriod) => setHistoryPeriod(period);
  const historyEntries = useMemo(() => {
    if (!historyPeriod) return [];
    const now = new Date();
    const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(dayStart); weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const start = historyPeriod === 'daily' ? dayStart : historyPeriod === 'weekly' ? weekStart : historyPeriod === 'monthly' ? monthStart : null;
    return entries.filter(entry => { const when = new Date(entry.occurred_at); return !start || when >= start; }).sort((a,b) => new Date(b.occurred_at).getTime() - new Date(a.occurred_at).getTime());
  }, [entries, historyPeriod]);
  const historyTitle = historyPeriod === 'daily' ? 'Today History' : historyPeriod === 'weekly' ? 'Weekly History' : historyPeriod === 'monthly' ? 'Monthly History' : 'Complete Team History';

  const showOriginal = async (id: string) => {
    setOriginalEntryId(id); setOriginalEntry(null); setOriginalLoading(true);
    const result = await supabase.from('worker_team_work_entry_versions').select('id,revision_no,item_name,size,quantity,rate,total,special_note,recorded_at').eq('work_entry_id',id).eq('revision_no',1).maybeSingle<EntryVersion>();
    setOriginalLoading(false);
    if (result.error) { setOriginalEntryId(null); setWorkError(result.error.message); return; }
    setOriginalEntry(result.data ?? null);
  };

  const hideOriginal = () => { setOriginalEntryId(null); setOriginalEntry(null); };

  const moveEntryToContractorTrash = async (entry: TeamWorkEntry) => {
    const name = entry.item_name.replace(/ · REPORTED/g,'').replace(/ · Edited$/,'');
    if (!window.confirm(`Move "${name}" by ${workerName(entry)} to Contractor Trash? Its amount will be removed from Contractor Finance immediately. The Worker will keep the original entry and can dispute this action.`)) return;
    setWorkError('');
    setOriginalEntryId(null); setOriginalEntry(null);
    const result = await supabase.rpc('trash_contractor_team_work_entry',{p_entry_id:entry.id});
    if (result.error) { setWorkError(result.error.message); return; }
    if (!result.data) { setWorkError('This entry could not be moved. It may already have changed. Refresh and try again.'); return; }
    await Promise.all([loadTeamWork(),loadTrashCount(false)]);
  };
  const openReport = (entry: TeamWorkEntry) => { setReportEntry(entry); setReportNote(''); setReportError(''); setReportSuccess(false); };
  const closeReport = () => { if(reportSubmitting) return; setReportEntry(null); setReportNote(''); setReportError(''); setReportSuccess(false); };
  const submitReport = async () => {
    if (!reportEntry || reportSubmitting) return;
    const note = reportNote.trim();
    if (!note) { setReportError('Please explain why you are reporting this entry.'); return; }
    setReportSubmitting(true); setReportError('');
    const { error: rpcError } = await supabase.rpc('submit_contractor_team_work_entry_report',{p_entry_id:reportEntry.id,p_note:note});
    setReportSubmitting(false);
    if (rpcError) { setReportError(rpcError.message); return; }
    setReportSuccess(true);
    window.setTimeout(() => { setReportEntry(null); setReportNote(''); setReportSuccess(false); void loadTeamWork(); }, 1500);
  };

  return <main className="contractor-team-page"><style>{`.contractor-team-page{min-height:calc(100dvh - 82px);box-sizing:border-box;padding:14px 12px 104px;background:#fff;color:#111827;font-family:'Poppins',sans-serif}
.ctd-shell{width:min(760px,100%);margin:0 auto}
.ctd-top{display:flex;align-items:center;gap:9px;margin-bottom:11px;padding:5px 3px}
.ctd-back{width:38px;height:38px;border:1px solid #e5e7eb;border-radius:8px;background:#fff;color:#374151;font-size:21px;font-weight:950;cursor:pointer}
.ctd-kicker{display:inline-flex;padding:5px 9px;border-radius:999px;border:1px solid #bfdbfe;background:#eff6ff;font-size:10px;letter-spacing:.17em;font-weight:950;color:#1d4ed8;text-transform:uppercase}
.ctd-title{margin:6px 0 0;font-size:clamp(24px,6.5vw,34px);line-height:.98;font-weight:950;letter-spacing:-.05em;color:#111827}
.ctd-hero{position:relative;overflow:hidden;padding:17px;border-radius:12px;border:1px solid #e5e7eb;background:#fff;box-shadow:0 2px 8px rgba(17,24,39,.04)}
.ctd-hero-grid{display:flex;align-items:center;justify-content:space-between;gap:10px}
.ctd-identity{min-width:0;display:flex;align-items:center;gap:11px}
.ctd-avatar{width:54px;height:54px;flex:0 0 auto;border-radius:10px;display:grid;place-items:center;overflow:hidden;background:#eff6ff;color:#1d4ed8;font-size:18px;font-weight:950}
.ctd-avatar img{width:100%;height:100%;object-fit:cover}
.ctd-name{margin:0;font-size:clamp(20px,5.5vw,28px);line-height:1.03;font-weight:950;letter-spacing:-.04em;overflow-wrap:anywhere;color:#111827}
.ctd-id-line{margin-top:5px;color:#1d4ed8;font-size:10px;font-weight:950;letter-spacing:.06em}
.ctd-purpose{margin:5px 0 0;color:#4B5563;font-size:10px;line-height:1.4}
.ctd-actions{display:flex;gap:6px;flex:0 0 auto}
.ctd-action{width:40px;height:40px;border-radius:8px;border:1px solid #e5e7eb;background:#fff;color:#374151;font-size:18px;font-weight:950;cursor:pointer}
.ctd-add{min-height:40px;padding:0 11px;border:1px solid #2563eb;border-radius:8px;background:#2563eb;color:#fff;font:inherit;font-size:10px;font-weight:950;cursor:pointer}
.ctd-add:hover,.ctd-panel-primary:hover,.ctd-retry:hover,.ctd-report-submit:hover{background:#1d4ed8}
.ctd-leader{margin-top:12px;padding-top:10px;border-top:1px solid #e5e7eb;display:flex;gap:7px;color:#4b5563;font-size:10px;font-weight:800}
.ctd-section-kicker{margin:15px 3px 7px;color:#4b5563;font-size:10px;font-weight:950;letter-spacing:.16em;text-transform:uppercase}
.ctd-summary-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.ctd-summary-card{min-height:82px;box-sizing:border-box;padding:9px 10px;border-radius:12px;border:1px solid #e5e7eb;background:#fff;box-shadow:0 1px 4px rgba(17,24,39,.04);text-align:left;cursor:pointer;color:#111827;transition:transform .16s ease,border-color .16s ease}
.ctd-summary-card:hover{transform:translateY(-2px);border-color:#bfdbfe}
.ctd-summary-card:active{transform:translateY(0)}
.ctd-card-icon{width:27px;height:27px;display:grid;place-items:center;border-radius:8px;background:#eff6ff;color:#1d4ed8;font-size:12px}
.ctd-card-label{margin-top:8px;color:#4b5563;font-size:10px;font-weight:950;letter-spacing:.12em;text-transform:uppercase}
.ctd-card-value{margin-top:2px;color:#111827;font-size:17px;font-weight:950}
.ctd-card-caption{margin-top:2px;color:#4B5563;font-size:10px;font-weight:700;line-height:1.25}
.ctd-card-open{display:block;margin-top:5px;color:#2563eb;font-size:10px;font-weight:950;letter-spacing:.12em}
.ctd-work-error{margin-top:8px;padding:9px 11px;border-radius:8px;background:#fef2f2;border:1px solid #fecaca;color:#b91c1c;font-size:10px}
.ctd-work-list{display:grid;gap:8px;margin-top:9px}
.ctd-work-card{padding:11px 12px;border-radius:12px;border:1px solid #e5e7eb;background:#fff;box-shadow:0 1px 4px rgba(17,24,39,.04)}
.ctd-work-card.ctd-work-reported{border-color:#fecaca;background:#fffafa;box-shadow:0 2px 8px rgba(185,28,28,.06)}
.ctd-work-row{display:flex;justify-content:space-between;gap:10px}
.ctd-work-main{min-width:0}
.ctd-work-name-line{display:flex;align-items:center;gap:7px;flex-wrap:wrap;min-width:0}
.ctd-work-worker{display:flex;align-items:center;gap:7px;margin-top:5px;color:#4b5563;font-size:10px;font-weight:850;min-width:0}
.ctd-work-avatar{width:28px;height:28px;flex:0 0 28px;border-radius:8px;display:grid;place-items:center;overflow:hidden;background:#eff6ff;border:1px solid #dbeafe;color:#1d4ed8;font-size:10px;font-weight:950}
.ctd-work-avatar img{width:100%;height:100%;object-fit:cover}
.ctd-work-worker-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ctd-work-meta{margin-top:7px;color:#4B5563;font-size:10px;line-height:1.45}
.ctd-work-total{font-size:14px;font-weight:950;white-space:nowrap;color:#111827}
.ctd-work-note{margin-top:7px;padding:7px 8px;border-radius:8px;background:#f8f9fa;border:1px solid #e5e7eb;color:#4b5563;font-size:10px}
.ctd-edited-actions{display:flex;gap:6px;align-items:center;margin-top:8px;flex-wrap:wrap}
.ctd-edited-button,.ctd-report-button{min-height:28px;padding:0 9px;border:1px solid #bfdbfe;border-radius:8px;background:#eff6ff;color:#1d4ed8;font:inherit;font-size:10px;font-weight:950;cursor:pointer}
.ctd-report-button{border-color:#e5e7eb;color:#4b5563;background:#fff}
.ctd-report-badge{display:inline-flex;align-items:center;gap:5px;min-height:25px;padding:0 9px;border-radius:999px;border:1px solid #fecaca;background:#fef2f2;color:#b91c1c;font-size:10px;font-weight:950;letter-spacing:.1em;line-height:1;text-transform:uppercase;white-space:nowrap}
.ctd-report-badge::before{content:'✓';width:13px;height:13px;display:grid;place-items:center;border-radius:50%;background:#dc2626;color:#fff;font-size:10px;font-weight:950}
.ctd-report-badge small{font-size:10px;letter-spacing:.08em;color:#7f1d1d;opacity:.8}
.ctd-original{margin-top:9px;padding:9px;border-radius:8px;border:1px dashed #93c5fd;background:#eff6ff}
.ctd-original-label{font-size:10px;font-weight:950;letter-spacing:.1em;text-transform:uppercase;color:#1d4ed8}
.ctd-original-name{margin-top:4px;font-size:10px;font-weight:950;color:#111827}
.ctd-original-meta{margin-top:4px;color:#4B5563;font-size:10px;line-height:1.45}
.ctd-zero-state{margin-top:8px;padding:9px 11px;border-radius:8px;border:1px solid #e5e7eb;background:#f8f9fa;color:#4B5563;font-size:10px;text-align:center}
.ctd-trash-folder{width:100%;margin-top:9px;min-height:58px;padding:10px 12px;display:flex;align-items:center;gap:10px;text-align:left;border:1px solid #e5e7eb;border-radius:12px;background:#fff;box-shadow:0 1px 4px rgba(17,24,39,.04);color:#111827;cursor:pointer}
.ctd-trash-folder span:first-child{font-size:21px}
.ctd-trash-folder b{display:block;font-size:11px}
.ctd-trash-folder small{display:block;margin-top:2px;color:#4B5563;font-size:10px}
.ctd-trash-alert{border-color:#fecaca;background:#fffafa;box-shadow:0 2px 8px rgba(185,28,28,.07)}
.ctd-trash-alert .ctd-trash-count{background:#dc2626;color:#fff}
.ctd-trash-pulse{animation:none}
.ctd-trash-count{margin-left:auto;min-width:24px;height:24px;padding:0 7px;box-sizing:border-box;display:grid;place-items:center;border-radius:999px;background:#fef2f2;color:#b91c1c;font-size:10px;font-weight:950}
.ctd-trash-new{display:block;margin-top:2px;color:#b91c1c;font-size:10px;font-weight:950}
.ctd-state{padding:17px;border-radius:12px;background:#fff;border:1px solid #e5e7eb;box-shadow:0 2px 8px rgba(17,24,39,.04)}
.ctd-error{color:#b91c1c;font-size:11px}
.ctd-retry{margin-top:9px;min-height:36px;padding:0 11px;border:1px solid #2563eb;border-radius:8px;background:#2563eb;color:#fff;font-size:10px;font-weight:900;cursor:pointer}
.ctd-panel-backdrop{position:fixed;inset:0;z-index:1000;background:rgba(17,24,39,.38);backdrop-filter:blur(3px);display:grid;align-items:start;justify-items:center;padding:72px 14px 20px;box-sizing:border-box}
.ctd-panel{width:min(390px,100%);border:1px solid #e5e7eb;border-radius:12px;background:#fff;box-shadow:0 12px 32px rgba(17,24,39,.14);padding:15px}
.ctd-panel-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:11px}
.ctd-panel-title{font-size:11px;font-weight:950;letter-spacing:.12em;color:#1d4ed8}
.ctd-close{width:32px;height:32px;border:1px solid #e5e7eb;border-radius:8px;background:#fff;color:#475569;font-weight:950;cursor:pointer}
.ctd-member-empty{padding:16px 11px;border-radius:8px;background:#f8f9fa;border:1px dashed #d1d5db;text-align:center;color:#4B5563;font-size:10px;line-height:1.5}
.ctd-add-copy{color:#4b5563;font-size:10px;line-height:1.55;margin:0 0 12px}
.ctd-panel-primary{width:100%;min-height:40px;border:1px solid #2563eb;border-radius:8px;background:#2563eb;color:#fff;font:inherit;font-size:10px;font-weight:950;cursor:pointer}
.ctd-history-modal{width:min(560px,100%);max-height:min(78dvh,720px);overflow:hidden;padding:15px;border:1px solid #e5e7eb;border-radius:12px;background:#fff;box-shadow:0 12px 32px rgba(17,24,39,.14)}
.ctd-history-kicker{color:#2563eb;font-size:10px;font-weight:950;letter-spacing:.15em}
.ctd-history-title{margin-top:3px;color:#111827;font-size:18px;font-weight:950;letter-spacing:-.035em}
.ctd-history-total{margin:0 0 9px;padding:7px 9px;border-radius:8px;background:#eff6ff;color:#4b5563;font-size:10px;font-weight:800}
.ctd-history-list{display:grid;gap:7px;max-height:58dvh;overflow:auto;padding-right:2px}
.ctd-history-card{padding:9px 10px;border-radius:8px;border:1px solid #e5e7eb;background:#fff}
.ctd-history-reported{border-color:#fecaca;background:#fffafa}
.ctd-history-row{display:flex;justify-content:space-between;gap:8px}
.ctd-history-name{font-size:10px;font-weight:950;color:#111827}
.ctd-history-worker{margin-top:3px;color:#4b5563;font-size:10px;font-weight:850}
.ctd-history-row strong{font-size:10px;white-space:nowrap;color:#111827}
.ctd-history-meta{margin-top:5px;color:#4B5563;font-size:10px;line-height:1.4}
.ctd-history-note{margin-top:5px;padding:6px 7px;border-radius:8px;background:#f8f9fa;color:#4b5563;font-size:10px}
.ctd-history-tags{display:flex;gap:5px;margin-top:6px}
.ctd-history-tags span{padding:4px 6px;border-radius:999px;background:#eff6ff;color:#1d4ed8;font-size:10px;font-weight:950;letter-spacing:.08em}
.ctd-history-reported .ctd-history-tags span{background:#fef2f2;color:#b91c1c}
.ctd-report-modal{width:min(430px,100%);padding:18px;border:1px solid #e5e7eb;border-radius:12px;background:#fff;box-shadow:0 12px 32px rgba(17,24,39,.14)}
.ctd-report-kicker{display:inline-flex;padding:5px 9px;border-radius:999px;background:#eff6ff;color:#1d4ed8;font-size:10px;font-weight:950;letter-spacing:.14em}
.ctd-report-title{margin:9px 0 0;font-size:21px;font-weight:950;letter-spacing:-.04em;color:#111827}
.ctd-report-copy{margin:7px 0 0;color:#4b5563;font-size:10px;line-height:1.55}
.ctd-report-entry{margin-top:12px;padding:10px 11px;border-radius:8px;background:#f8f9fa;border:1px solid #e5e7eb}
.ctd-report-entry strong{display:block;font-size:11px;color:#111827}
.ctd-report-entry small{display:block;margin-top:4px;color:#4B5563;font-size:10px}
.ctd-report-label{display:block;margin-top:12px;color:#374151;font-size:10px;font-weight:950}
.ctd-report-textarea{width:100%;min-height:105px;box-sizing:border-box;margin-top:5px;padding:10px;border:1px solid #d1d5db;border-radius:8px;background:#fff;color:#111827;font:inherit;font-size:10px;resize:vertical}
.ctd-report-textarea:focus{outline:2px solid #93c5fd;outline-offset:1px;border-color:#2563eb}
.ctd-report-error{margin-top:7px;color:#b91c1c;font-size:10px}
.ctd-report-success{margin-top:12px;padding:12px;border-radius:8px;background:#ecfdf5;border:1px solid #a7f3d0;color:#047857;font-size:10px;font-weight:900}
.ctd-report-actions{display:flex;justify-content:flex-end;gap:7px;margin-top:11px}
.ctd-report-cancel,.ctd-report-submit{min-height:36px;padding:0 12px;border-radius:8px;font:inherit;font-size:10px;font-weight:950;cursor:pointer}
.ctd-report-cancel{border:1px solid #e5e7eb;background:#fff;color:#475569}
.ctd-report-submit{border:1px solid #2563eb;background:#2563eb;color:#fff}
.ctd-report-submit:disabled,.ctd-report-cancel:disabled{opacity:.5;cursor:not-allowed}
.ctd-back:focus-visible,.ctd-action:focus-visible,.ctd-add:focus-visible,.ctd-summary-card:focus-visible,.ctd-trash-folder:focus-visible,.ctd-retry:focus-visible,.ctd-close:focus-visible,.ctd-panel-primary:focus-visible,.ctd-report-cancel:focus-visible,.ctd-report-submit:focus-visible,.ctd-edited-button:focus-visible,.ctd-report-button:focus-visible{outline:2px solid #2563eb;outline-offset:2px}
@media (max-width:560px){.ctd-hero-grid{align-items:flex-start}.ctd-actions{flex-direction:column}.ctd-add{padding:0 9px}.ctd-work-row{align-items:flex-start}.ctd-work-total{font-size:12px}}
@media(prefers-reduced-motion:reduce){.contractor-team-page *{scroll-behavior:auto!important;transition:none!important;animation:none!important}}
/* Readable Team Dashboard cards and Premium Team History */
.ctd-panel-backdrop:has(.ctd-history-modal){align-items:center;padding:16px 14px}
.ctd-summary-card{min-height:112px;padding:13px 14px}
.ctd-card-icon{width:32px;height:32px;font-size:15px}
.ctd-card-label{font-size:10px;letter-spacing:.09em}
.ctd-card-value{font-size:clamp(19px,4vw,23px);line-height:1.2;overflow-wrap:anywhere}
.ctd-card-caption{font-size:10px;line-height:1.4}
.ctd-card-open{font-size:10px;letter-spacing:.08em}
.ctd-work-card{padding:14px}
.ctd-work-name{font-size:15px;line-height:1.35;font-weight:900;overflow-wrap:anywhere}
.ctd-work-worker{font-size:12px;line-height:1.35}
.ctd-work-meta{font-size:11px;line-height:1.55;overflow-wrap:anywhere}
.ctd-work-total{font-size:16px;line-height:1.3}
.ctd-work-note{font-size:11px;line-height:1.5}
.ctd-report-badge{font-size:10px}
.ctd-edited-button,.ctd-report-button{min-height:34px;padding:0 11px;font-size:10px}
.ctd-history-modal{width:min(680px,100%);max-height:88dvh;display:flex;flex-direction:column;box-sizing:border-box;padding:18px}
.ctd-history-modal .ctd-panel-head{flex:0 0 auto;align-items:flex-start;margin-bottom:12px}
.ctd-history-kicker{font-size:10px;letter-spacing:.13em}
.ctd-history-title{font-size:clamp(20px,4vw,24px);line-height:1.25}
.ctd-history-total{flex:0 0 auto;margin-bottom:12px;padding:10px 12px;font-size:12px;line-height:1.4}
.ctd-history-list{flex:1 1 auto;min-height:0;max-height:none;gap:10px;padding:0 3px 2px 0;overscroll-behavior:contain}
.ctd-history-card{padding:14px 15px;border-radius:10px}
.ctd-history-row{align-items:flex-start;gap:12px}
.ctd-history-name{font-size:16px;line-height:1.35;overflow-wrap:anywhere}
.ctd-history-worker{font-size:13px;line-height:1.4}
.ctd-history-row strong{font-size:15px;line-height:1.35;white-space:normal;text-align:right}
.ctd-history-meta{font-size:12px;line-height:1.55;overflow-wrap:anywhere}
.ctd-history-note{font-size:12px;line-height:1.5;padding:8px 9px;overflow-wrap:anywhere}
.ctd-history-tags{gap:7px;flex-wrap:wrap}
.ctd-history-tags span{padding:5px 8px;font-size:10px;line-height:1.3;letter-spacing:.06em}
.ctd-close{width:38px;height:38px;flex:0 0 38px;font-size:20px}
@media(max-width:560px){
 .ctd-panel-backdrop{padding:12px 10px;align-items:center}
 .ctd-history-modal{width:100%;max-height:92dvh;padding:14px}
 .ctd-history-card{padding:12px}
 .ctd-history-name{font-size:15px}
 .ctd-history-worker{font-size:12px}
 .ctd-history-row strong{font-size:14px}
 .ctd-history-meta,.ctd-history-note{font-size:11px}
 .ctd-history-tags span{font-size:10px}
 .ctd-summary-card{min-height:108px;padding:12px}
 .ctd-card-value{font-size:19px}
 .ctd-work-card{padding:12px}
 .ctd-work-name{font-size:14px}
 .ctd-work-total{font-size:14px}
}
@media(max-width:360px){
 .ctd-history-row{flex-direction:column;gap:4px}
 .ctd-history-row strong{text-align:left}
 .ctd-summary-grid{grid-template-columns:1fr}
}
`}</style>
  <div className="ctd-shell">
    <div className="ctd-top"><button type="button" className="ctd-back" onClick={() => navigate('/work/contractor?view=overview')} aria-label="Back to Contractor Overview">‹</button><div style={{minWidth:0,flex:1}}><div className="ctd-kicker">TEAM WORKSPACE</div><h1 className="ctd-title">Team Dashboard</h1></div><button type="button" onClick={() => navigate('/work/contractor?view=overview')} style={{minHeight:38,padding:"0 10px",border:"1px solid #BFDBFE",borderRadius:8,background:"#EFF6FF",color:"#1D4ED8",fontSize:11,fontWeight:900}}>Personal Overview</button></div>
    {loading ? <div className="ctd-state"><WorkSocialPremiumLoader title="Contractor Team" message="Loading Team Workspace…" /><WorkSocialPremiumLoader title="Contractor Team" message="Loading your real team identity…" /></div> : error ? <div className="ctd-state"><div className="ctd-error">{error}</div><button type="button" className="ctd-retry" onClick={() => window.location.reload()}>Retry</button></div> : team ? <>
      <section className="ctd-hero" aria-label="Team identity"><div className="ctd-hero-grid"><div className="ctd-identity"><div className="ctd-avatar">{leader?.avatar_url ? <img src={leader.avatar_url} alt="Team leader"/> : initials(team.name)}</div><div style={{minWidth:0}}><h2 className="ctd-name">{team.name}</h2><div className="ctd-id-line">Team ID · {team.team_number}</div><p className="ctd-purpose">{team.purpose}</p></div></div><div className="ctd-actions"><button type="button" className="ctd-add" onClick={() => setAddMembersOpen(true)}>＋ Add Members</button><button type="button" className="ctd-action" onClick={() => setMembersOpen(true)} aria-label="Open team members">⋮</button></div></div><div className="ctd-leader"><span aria-hidden="true">♛</span><span>Team Leader · <strong>{leader?.display_name || 'Current Contractor'}</strong></span></div></section>
      <button type="button" className={`ctd-trash-folder${trashAttention ? ' ctd-trash-alert ctd-trash-pulse' : trashCount ? ' ctd-trash-alert' : ''}`} onClick={openTrash} aria-label={`Open Team Work Trash${trashCount ? `, ${trashCount} deleted entries` : ''}`} aria-live="polite"><span aria-hidden="true">🗑️</span><span><b>Trash {trashCount ? `· ${trashCount}` : ''}</b><small>{trashAttention ? '⚠️ New deleted Team Work needs attention' : trashCount ? 'Deleted Team Work · Review' : 'Deleted Team Work'}</small>{trashAttention && <span className="ctd-trash-new">Worker deleted an entry</span>}</span>{trashCount > 0 && <span className="ctd-trash-count" aria-hidden="true">{trashCount}</span>}</button>
      <div className="ctd-section-kicker">TEAM WORK OVERVIEW</div>
      <section className="ctd-summary-grid" aria-label="Team work summary"><SummaryCard label="Today" value={money(totals?.daily_total ?? 0)} caption={totals?.entry_count ? `${totals.entry_count} active team entries` : 'No member work recorded yet'} icon="◷" onClick={() => openHistory('daily')}/><SummaryCard label="Weekly" value={money(totals?.weekly_total ?? 0)} caption="Active member Team Work" icon="▥" onClick={() => openHistory('weekly')}/><SummaryCard label="Monthly" value={money(totals?.monthly_total ?? 0)} caption="Active member Team Work" icon="◫" onClick={() => openHistory('monthly')}/><SummaryCard label="Grand Total" value={money(totals?.lifetime_total ?? 0)} caption="All active Team Work" icon="◆" onClick={() => openHistory('lifetime')}/></section>
      {workError ? <div className="ctd-work-error">{workError}</div> : workLoading ? <WorkSocialPremiumLoader title="Contractor Team" message="Loading real member Team Work…" /> : entries.length ? <section className="ctd-work-list" aria-label="Team Work entries">{entries.map(entry => { const isReported = entry.item_name.includes(' · REPORTED'); const isEdited = entry.item_name.endsWith(' · Edited'); const currentItemName = entry.item_name.replace(/ · REPORTED/g,'').replace(/ · Edited$/,''); const showingOriginal = originalEntryId === entry.id; return <article className={`ctd-work-card${isReported ? ' ctd-work-reported' : ''}`} key={entry.id}><div className="ctd-work-row"><div className="ctd-work-main"><div className="ctd-work-name-line"><div className="ctd-work-name">{currentItemName}</div>{isReported&&<span className="ctd-report-badge" aria-label="Reported by contractor">REPORTED <small>REVIEWED</small></span>}</div><div className="ctd-work-worker"><span className="ctd-work-avatar" aria-hidden="true">{entry.worker_avatar_url ? <img src={entry.worker_avatar_url} alt=""/> : initials(workerName(entry))}</span><span className="ctd-work-worker-name">{workerName(entry)}</span></div></div><div className="ctd-work-total">{money(entry.total)}</div></div><div className="ctd-work-meta">{entry.size?.join(' × ') || 'No size'} · {entry.quantity} pcs · {formatDate(entry.occurred_at)}</div>{entry.special_note&&<div className="ctd-work-note">{entry.special_note}</div>}<div className="ctd-edited-actions">{isEdited&&<button type="button" className="ctd-edited-button" onClick={() => showingOriginal ? hideOriginal() : void showOriginal(entry.id)} disabled={originalLoading && originalEntryId === entry.id}>{showingOriginal ? 'Hide Edit' : originalLoading && originalEntryId === entry.id ? 'Loading…' : 'Edited'}</button>}<button type="button" className="ctd-report-button" onClick={() => openReport(entry)}>Report this entry</button><button type="button" className="ctd-report-button ws-destructive-action" onClick={() => void moveEntryToContractorTrash(entry)}>Move to Contractor Trash</button></div>{showingOriginal&&<div className="ctd-original" aria-live="polite"><div className="ctd-original-label">Original Entry</div>{originalEntry ? <><div className="ctd-original-name">{originalEntry.item_name}</div><div className="ctd-original-meta">{originalEntry.size?.join(' × ') || 'No size'} · {originalEntry.quantity} pcs · {money(originalEntry.total)} · {formatDate(originalEntry.recorded_at)}</div>{originalEntry.special_note&&<div className="ctd-work-note">{originalEntry.special_note}</div>}</> : originalLoading ? <WorkSocialPremiumLoader title="Contractor Team" message="Loading original entry…" /> : <div className="ctd-original-meta">Original version is not available.</div>}</div>}</article>; })}</section> : <div className="ctd-zero-state">No active member Team Work entries yet.</div>}
    </> : null}
  </div>
  {trashOpen && <ContractorTeamTrash teamNumber={parsedTeamNumber} teamName={team?.name} onClose={() => { setTrashOpen(false); void loadTrashCount(false); }} />}
  {membersOpen && <div className="ctd-panel-backdrop" role="presentation" onMouseDown={e => { if(e.currentTarget===e.target)setMembersOpen(false); }}><section className="ctd-panel" role="dialog" aria-modal="true" aria-label="Team members"><div className="ctd-panel-head"><div className="ctd-panel-title">MY TEAM MEMBERS</div><button type="button" className="ctd-close" onClick={() => setMembersOpen(false)}>×</button></div><div className="ctd-member-empty">No team members yet. Add Members to start building this team.</div></section></div>}
  {addMembersOpen && <div className="ctd-panel-backdrop" role="presentation" onMouseDown={e => { if(e.currentTarget===e.target)setAddMembersOpen(false); }}><section className="ctd-panel" role="dialog" aria-modal="true" aria-label="Add team members"><div className="ctd-panel-head"><div className="ctd-panel-title">ADD MEMBERS</div><button type="button" className="ctd-close" onClick={() => setAddMembersOpen(false)}>×</button></div><p className="ctd-add-copy">The member invitation and membership workflow will be connected in the Team Members phase. No fake member records are created here.</p><button type="button" className="ctd-panel-primary" onClick={() => setAddMembersOpen(false)}>Close</button></section></div>}
  {historyPeriod && <div className="ctd-panel-backdrop" role="presentation" onMouseDown={e => { if(e.currentTarget===e.target)setHistoryPeriod(null); }}><section className="ctd-history-modal" role="dialog" aria-modal="true" aria-label={historyTitle}><div className="ctd-panel-head"><div><div className="ctd-history-kicker">PREMIUM TEAM HISTORY</div><div className="ctd-history-title">{historyTitle}</div></div><button type="button" className="ctd-close" onClick={() => setHistoryPeriod(null)}>×</button></div><div className="ctd-history-total">{historyEntries.length} real Team Work {historyEntries.length === 1 ? 'entry' : 'entries'}</div>{historyEntries.length ? <div className="ctd-history-list">{historyEntries.map(entry => { const isReported = entry.item_name.includes(' · REPORTED'); const isEdited = entry.item_name.endsWith(' · Edited'); const name = entry.item_name.replace(/ · REPORTED/g,'').replace(/ · Edited$/,''); return <article className={`ctd-history-card${isReported ? ' ctd-history-reported' : ''}`} key={entry.id}><div className="ctd-history-row"><div><div className="ctd-history-name">{name}</div><div className="ctd-history-worker">{workerName(entry)}</div></div><strong>{money(entry.total)}</strong></div><div className="ctd-history-meta">{entry.size?.join(' × ') || 'No size'} · {entry.quantity} pcs · {formatDate(entry.occurred_at)}</div>{entry.special_note&&<div className="ctd-history-note">{entry.special_note}</div>}<div className="ctd-history-tags">{isReported&&<span>REPORTED · REVIEWED</span>}{isEdited&&<span>EDITED</span>}</div></article>; })}</div> : <div className="ctd-member-empty">No Team Work entries in this history period.</div>}</section></div>}
  {reportEntry && <div className="ctd-panel-backdrop" role="presentation" onMouseDown={e => { if(e.currentTarget===e.target&&!reportSubmitting)closeReport(); }}><section className="ctd-report-modal" role="dialog" aria-modal="true" aria-labelledby="ctd-report-title"><div className="ctd-report-kicker">PREMIUM ENTRY REPORT</div>{reportSuccess ? <><h2 className="ctd-report-title" id="ctd-report-title">Report submitted</h2><div className="ctd-report-success">✓ {workerName(reportEntry)} has been notified.</div></> : <><h2 className="ctd-report-title" id="ctd-report-title">Report this entry</h2><p className="ctd-report-copy">Explain the issue clearly. The report is sent to the worker for review and does not change, delete, or alter the Team Work entry.</p><div className="ctd-report-entry"><strong>{reportEntry.item_name.replace(/ · REPORTED/g,'').replace(/ · Edited$/,'')}</strong><small>{workerName(reportEntry)} · {money(reportEntry.total)} · {reportEntry.quantity} pcs · {formatDate(reportEntry.occurred_at)}</small></div><label className="ctd-report-label" htmlFor="ctd-report-note">Report note</label><textarea id="ctd-report-note" className="ctd-report-textarea" value={reportNote} onChange={e=>setReportNote(e.target.value)} maxLength={4000} placeholder="Explain what is incorrect or needs attention…" autoFocus/>{reportError&&<div className="ctd-report-error">{reportError}</div>}<div className="ctd-report-actions"><button type="button" className="ctd-report-cancel" disabled={reportSubmitting} onClick={closeReport}>Cancel</button><button type="button" className="ctd-report-submit" disabled={reportSubmitting||!reportNote.trim()} onClick={()=>void submitReport()}>{reportSubmitting?'Submitting…':'Submit report'}</button></div></>}</section></div>}
</main>;
}
