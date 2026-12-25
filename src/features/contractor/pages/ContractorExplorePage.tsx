import { useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase/client';
import { useLanguage } from '../../../i18n/LanguageProvider';
import { contractorCopy } from '../../../i18n/contractorMessages';
import { ContractorTeamDashboardPage } from './ContractorTeamDashboardPage';
import { ContractorTeamPage } from './ContractorTeamPage';
import { ContractorTeamFinancePage } from './ContractorTeamFinancePage';
import { ContractorTeamSettingsPage } from './ContractorTeamSettingsPage';
import { ContractorAddMembersWorkflow } from '../components/ContractorAddMembersWorkflow';
import { getNextExpandedTeamId } from '../contractorTeamAccordion';

type Team = { team_id: number; team_number: number; team_name: string; active_workers: number };
type TeamScreen = 'dashboard' | 'workers' | 'finance' | 'distribution' | 'members' | 'settings';

const teamScreens: { key: TeamScreen; title: string; description: string }[] = [
  { key: 'dashboard', title: 'Contractor Team Dashboard', description: 'Contractor-side team work, entry management and existing team history.' },
  { key: 'workers', title: 'Team Workers Dashboard', description: 'Worker work monitor, entry reports and currently permitted work actions.' },
  { key: 'finance', title: 'Team Finance', description: 'The existing team finance screen for worker earnings and payment records.' },
  { key: 'distribution', title: 'Team Payment Distribution', description: 'The existing team payment-distribution panel nested in Team Finance.' },
  { key: 'members', title: 'Team Members', description: 'The existing team workspace and add-members workflow.' },
  { key: 'settings', title: 'Team Settings', description: 'The existing team settings and management screen.' },
];

function TeamFinanceWorkspace({ teamNumber, initialSection, onBack }: { teamNumber: string; initialSection?: 'payment-distribution'; onBack: () => void }) {
  const [teamId, setTeamId] = useState<number | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    const resolve = async () => {
      const result = await supabase.rpc('get_contractor_team_context_by_number', { p_team_number: Number(teamNumber) });
      if (!active) return;
      if (result.error || !result.data?.[0]) {
        setError(result.error?.message || 'This Team Finance workspace is unavailable or unauthorized.');
        return;
      }
      setTeamId(Number(result.data[0].team_id));
    };
    void resolve();
    return () => { active = false; };
  }, [teamNumber]);
  if (error) return <div role="alert" className="cx-screen-error">{error}</div>;
  if (!teamId) return <div role="status" className="cx-screen-loading">Loading real Team Finance…</div>;
  return <ContractorTeamFinancePage teamNumber={String(teamId)} inlineMode initialSection={initialSection} onBack={onBack} />;
}

function TeamScreenContent({ screen, profileId, teamNumber, onCollapse }: { screen: TeamScreen; profileId: string; teamNumber: string; onCollapse: () => void }) {
  const { language } = useLanguage();
  const c = (source: string) => contractorCopy(language, source);
  const [addMembersOpen, setAddMembersOpen] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);
  if (screen === 'dashboard') return <ContractorTeamDashboardPage profileId={profileId} displayName={null} teamNumber={teamNumber} />;
  if (screen === 'workers') return <>
    <ContractorTeamPage profileId={profileId} teamNumber={teamNumber} onOpenAddMembers={() => setAddMembersOpen(true)} onOpenMembers={() => setMembersOpen(true)} />
    <ContractorAddMembersWorkflow profileId={profileId} teamNumber={teamNumber} initialAddOpen={addMembersOpen} initialMembersOpen={membersOpen} onCloseAddMembers={() => setAddMembersOpen(false)} onCloseMembers={() => setMembersOpen(false)} />
  </>;
  if (screen === 'finance') return <TeamFinanceWorkspace teamNumber={teamNumber} onBack={onCollapse} />;
  if (screen === 'distribution') return <TeamFinanceWorkspace teamNumber={teamNumber} initialSection="payment-distribution" onBack={onCollapse} />;
  if (screen === 'members') return <>
    <div className="cx-member-actions">
      <button type="button" onClick={() => setMembersOpen(true)}>{c('Team Members')}</button>
      <button type="button" onClick={() => setAddMembersOpen(true)}>{c('Add')}</button>
    </div>
    <ContractorAddMembersWorkflow profileId={profileId} teamNumber={teamNumber} initialAddOpen={addMembersOpen} initialMembersOpen={membersOpen} onCloseAddMembers={() => setAddMembersOpen(false)} onCloseMembers={() => setMembersOpen(false)} />
  </>;
  return <ContractorTeamSettingsPage profileId={profileId} teamNumber={teamNumber} />;
}

export function ContractorExplorePage({ profileId }: { profileId: string }) {
  const { language } = useLanguage();
  const c = (source: string) => contractorCopy(language, source);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedTeamId, setExpandedTeamId] = useState<number | null>(null);
  const [expandedScreenKey, setExpandedScreenKey] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError('');
    const result = await supabase.rpc('get_contractor_overview_phase4');
    if (result.error) {
      console.error('Contractor Explore team inventory failed', result.error);
      setError(c('We could not load your contractor teams. Please try again.'));
      setLoading(false);
      return;
    }
    const payload = result.data as { teams?: Team[] } | null;
    setTeams(Array.isArray(payload?.teams) ? payload!.teams! : []);
    setLoading(false);
  };

  useEffect(() => { void load(); }, [profileId]);

  const toggleTeam = (teamId: number) => {
    setExpandedTeamId(getNextExpandedTeamId(expandedTeamId, teamId));
    setExpandedScreenKey(null);
  };

  return (
    <div className="cx-page">
      <style>{`
        .cx-page{min-height:100dvh;box-sizing:border-box;padding:14px 11px 34px;background:linear-gradient(180deg,#F5F8FF 0%,#F8FAFC 38%,#F8F9FA 100%);color:#111827;font-family:'Poppins',sans-serif}
        .cx-shell{width:min(820px,100%);margin:0 auto;display:grid;gap:13px}
        .cx-header{position:relative;overflow:hidden;padding:18px 16px;border:1px solid #DCE8FF;border-radius:18px;background:radial-gradient(circle at 92% 8%,rgba(37,99,235,.12),transparent 34%),linear-gradient(135deg,#EFF6FF 0%,#FFFFFF 72%);box-shadow:0 8px 24px rgba(37,99,235,.055)}
        .cx-eyebrow{font-size:9px;font-weight:950;letter-spacing:.16em;color:#2563EB}
        .cx-header h1{margin:6px 0;font-size:clamp(23px,6vw,29px);line-height:1.08;letter-spacing:-.045em}
        .cx-header p{max-width:580px;margin:6px 0 0;color:#526078;font-size:11px;line-height:1.55}
        .cx-section{padding:13px;display:grid;gap:10px;border:1px solid #E3E8F0;border-radius:16px;background:rgba(255,255,255,.94);box-shadow:0 8px 22px rgba(15,23,42,.045)}
        .cx-section h2{margin:0;font-size:14px;font-weight:950;letter-spacing:-.02em}
        .cx-section-note{margin:3px 0 0;color:#718096;font-size:10px;line-height:1.5}
        .cx-team{overflow:hidden;border:1px solid #E2E8F0;border-radius:14px;background:#FFFFFF;box-shadow:0 2px 7px rgba(15,23,42,.035);transition:border-color .18s ease,box-shadow .18s ease}
        .cx-team[open]{border-color:#B9D0FF;box-shadow:0 7px 18px rgba(37,99,235,.075)}
        .cx-team-head{min-height:64px;padding:10px 12px;display:flex;align-items:center;justify-content:space-between;gap:10px;list-style:none;cursor:pointer}
        .cx-team-head::-webkit-details-marker,.cx-screen-head::-webkit-details-marker{display:none}
        .cx-team-head:focus-visible,.cx-screen-head:focus-visible{outline:3px solid #BFDBFE;outline-offset:-3px}
        .cx-team-identity{display:flex;align-items:center;gap:10px;min-width:0}
        .cx-team-mark{width:38px;height:38px;flex:0 0 38px;display:grid;place-items:center;border:1px solid #DCE8FF;border-radius:12px;background:linear-gradient(145deg,#EFF6FF,#F8FAFF);color:#2563EB;font-size:14px;font-weight:950}
        .cx-team-name{display:block;overflow:hidden;color:#172033;font-size:12px;font-weight:950;text-overflow:ellipsis;white-space:nowrap}
        .cx-team-meta{display:block;margin-top:3px;color:#738096;font-size:9px;font-weight:650}
        .cx-team-chevron,.cx-screen-chevron{width:27px;height:27px;flex:0 0 27px;display:grid;place-items:center;border:1px solid #E5EAF2;border-radius:9px;background:#F8FAFC;color:#526078;font-size:14px;transition:transform .2s ease,background .2s ease}
        .cx-team[open]>.cx-team-head .cx-team-chevron,.cx-screen[open] .cx-screen-chevron{transform:rotate(180deg);background:#EFF6FF;color:#2563EB;border-color:#D5E4FF}
        .cx-team-screens{border-top:1px solid #EEF2F7;padding:10px;display:grid;gap:8px;background:#F8FAFC}
        .cx-screen{overflow:hidden;border:1px solid #E2E8F0;border-radius:12px;background:#FFFFFF}
        .cx-screen-head{min-height:48px;padding:8px 10px;display:flex;align-items:center;justify-content:space-between;gap:10px;list-style:none;cursor:pointer;color:#172033;font-size:11px;font-weight:900}
        .cx-screen[open]{border-color:#B9D0FF;box-shadow:0 4px 12px rgba(37,99,235,.06)}
        .cx-screen-content{padding:10px;border-top:1px solid #EEF2F7;background:#FFFFFF}
        .cx-member-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px}
        .cx-member-actions button{min-height:42px;border:1px solid #BFDBFE;border-radius:10px;background:#EFF6FF;color:#1D4ED8;font:inherit;font-size:11px;font-weight:900}
        .cx-screen-description{margin:0 0 9px;color:#718096;font-size:10px;line-height:1.5}
        .cx-screen-error,.cx-screen-loading{padding:13px;border-radius:10px;background:#F8FAFC;border:1px solid #E5E7EB;color:#526078;font-size:11px;line-height:1.5}
        .cx-screen-error{border-color:#FECACA;background:#FEF2F2;color:#991B1B}
        .cx-empty,.cx-error{padding:14px;color:#526078;font-size:11px;line-height:1.5}
        .cx-error{border-color:#FECACA;background:#FEF2F2;color:#991B1B}
        .cx-error button{min-height:35px;margin-top:8px;padding:0 12px;border:0;border-radius:9px;background:#2563EB;color:#fff;font:inherit;font-size:10px;font-weight:900}
        @media(max-width:420px){.cx-section{padding:10px}.cx-team-head{min-height:60px;padding:9px}.cx-screen-head{min-height:46px}}
        @media(prefers-reduced-motion:reduce){.cx-team,.cx-screen,.cx-team-chevron,.cx-screen-chevron{transition:none}}
      `}</style>
      <div className="cx-shell">
        <header className="cx-header">
          <div className="cx-eyebrow">{c('CONTRACTOR WORKSPACE')}</div>
          <h1>{c('Explore Contractor Mode')}</h1>
          <p>{c('Expand a team to see its existing pages. Expand any page name to open that screen here.')}</p>
        </header>
        <section className="cx-section">
          <div>
            <h2>{c('Team workspaces')}</h2>
            <p className="cx-section-note">{c('Each team lists its existing dashboard, worker monitor, finance, payment distribution, members and settings pages. Only one team and one page stay expanded at a time.')}</p>
          </div>
          {loading ? <div className="cx-empty" role="status">{c('Loading your teams…')}</div> : error ? (
            <div className="cx-error" role="alert"><strong>{c('Team inventory unavailable')}</strong><p>{error}</p><button type="button" onClick={() => void load()}>{c('Retry')}</button></div>
          ) : teams.length ? teams.map(team => (
            <details className="cx-team" key={team.team_id} open={expandedTeamId === team.team_id}>
              <summary className="cx-team-head" onClick={event => { event.preventDefault(); toggleTeam(team.team_id); }}>
                <span className="cx-team-identity">
                  <span className="cx-team-mark" aria-hidden="true">⌂</span>
                  <span style={{minWidth:0}}>
                    <strong className="cx-team-name">{team.team_name}</strong>
                    <small className="cx-team-meta">{c('Team')} {team.team_number} · {team.active_workers} {c('active workers')}</small>
                  </span>
                </span>
                <span className="cx-team-chevron" aria-hidden="true">⌄</span>
              </summary>
              {expandedTeamId === team.team_id && <div className="cx-team-screens">
                {teamScreens.map(screen => {
                  const key = `${team.team_id}:${screen.key}`;
                  const expanded = expandedScreenKey === key;
                  return <details className="cx-screen" key={key} open={expanded}>
                    <summary className="cx-screen-head" onClick={event => { event.preventDefault(); setExpandedScreenKey(current => current === key ? null : key); }}>
                      <span>{c(screen.title)}</span><span className="cx-screen-chevron" aria-hidden="true">⌄</span>
                    </summary>
                    {expanded && <div className="cx-screen-content">
                      <p className="cx-screen-description">{c(screen.description)}</p>
                      <TeamScreenContent screen={screen.key} profileId={profileId} teamNumber={String(team.team_number)} onCollapse={() => setExpandedScreenKey(null)} />
                    </div>}
                  </details>;
                })}
              </div>}
            </details>
          )) : <div className="cx-empty">{c('No owned teams are available yet. Create a team to see its existing workspace routes here.')}</div>}
        </section>
      </div>
    </div>
  );
}
