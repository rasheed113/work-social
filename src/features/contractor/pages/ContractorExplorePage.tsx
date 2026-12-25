import { useEffect, useState } from 'react';
import { navigate } from '../../../app/Router';
import { supabase } from '../../../lib/supabase/client';
import { useLanguage } from '../../../i18n/LanguageProvider';
import { contractorCopy } from '../../../i18n/contractorMessages';

type Team = { team_id: number; team_number: number; team_name: string; active_workers: number };

export function ContractorExplorePage({ profileId }: { profileId: string }) {
  const { language } = useLanguage();
  const c = (source: string) => contractorCopy(language, source);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedTeamId, setExpandedTeamId] = useState<number | null>(null);
  const [expandedRouteKey, setExpandedRouteKey] = useState<string | null>(null);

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

  const open = (view: string, teamNumber?: number, section?: string) => {
    const query = new URLSearchParams({ view });
    if (teamNumber !== undefined) query.set('team', String(teamNumber));
    if (section) query.set('section', section);
    navigate(`/work/contractor?${query.toString()}`);
  };

  const item = (title: string, description: string, view: string, teamNumber: number, icon: string, section?: string) => {
    const key = `${teamNumber}-${view}-${section ?? 'main'}`;
    const expanded = expandedRouteKey === key;
    return (
      <details className="cx-route-item" key={key} open={expanded}>
        <summary className="cx-route-head" onClick={event => {
          event.preventDefault();
          setExpandedRouteKey(current => current === key ? null : key);
        }}>
          <span className="cx-route-icon" aria-hidden="true">{icon}</span>
          <span className="cx-route-copy"><strong>{c(title)}</strong></span>
          <span className="cx-route-chevron" aria-hidden="true">⌄</span>
        </summary>
        <div className="cx-route-expanded">
          <p>{c(description)}</p>
          <button className="cx-route-open" type="button" onClick={() => open(view, teamNumber, section)}>{c('Open screen')} <span aria-hidden="true">↗</span></button>
        </div>
      </details>
    );
  };

  return (
    <main className="cx-page">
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
        .cx-team-head::-webkit-details-marker{display:none}
        .cx-team-head:focus-visible{outline:3px solid #BFDBFE;outline-offset:-3px}
        .cx-team-identity{display:flex;align-items:center;gap:10px;min-width:0}
        .cx-team-mark{width:38px;height:38px;flex:0 0 38px;display:grid;place-items:center;border:1px solid #DCE8FF;border-radius:12px;background:linear-gradient(145deg,#EFF6FF,#F8FAFF);color:#2563EB;font-size:14px;font-weight:950}
        .cx-team-name{display:block;overflow:hidden;color:#172033;font-size:12px;font-weight:950;text-overflow:ellipsis;white-space:nowrap}
        .cx-team-meta{display:block;margin-top:3px;color:#738096;font-size:9px;font-weight:650}
        .cx-team-chevron{width:27px;height:27px;flex:0 0 27px;display:grid;place-items:center;border:1px solid #E5EAF2;border-radius:9px;background:#F8FAFC;color:#526078;font-size:14px;transition:transform .2s ease,background .2s ease}
        .cx-team[open] .cx-team-chevron{transform:rotate(180deg);background:#EFF6FF;color:#2563EB;border-color:#D5E4FF}
        .cx-team-routes{display:grid;gap:7px;padding:9px 9px 10px;border-top:1px solid #EEF2F7}
        .cx-route-item{overflow:hidden;border:1px solid #E8EDF4;border-radius:11px;background:#FFFFFF;transition:border-color .18s ease,background .18s ease}
        .cx-route-item[open]{border-color:#C6D8FF;background:#F9FBFF}
        .cx-route-head{width:100%;min-height:53px;padding:7px 10px;display:flex;align-items:center;gap:10px;list-style:none;cursor:pointer}
        .cx-route-head::-webkit-details-marker{display:none}
        .cx-route-head:focus-visible{outline:3px solid #BFDBFE;outline-offset:-3px}
        .cx-route-icon{width:34px;height:34px;flex:0 0 34px;display:grid;place-items:center;border-radius:10px;background:#F1F5F9;color:#315A9D;font-size:13px;font-weight:950}
        .cx-route-copy{min-width:0;flex:1}
        .cx-route-copy strong{display:block;font-size:11px;font-weight:900;line-height:1.35}
        .cx-route-chevron{width:25px;height:25px;flex:0 0 25px;display:grid;place-items:center;border:1px solid #E5EAF2;border-radius:8px;background:#F3F6FB;color:#64748B;font-size:13px;transition:transform .18s ease}
        .cx-route-item[open] .cx-route-chevron{transform:rotate(180deg);background:#EFF6FF;color:#2563EB;border-color:#D5E4FF}
        .cx-route-expanded{padding:0 11px 10px 54px}
        .cx-route-expanded p{margin:0 0 9px;color:#778397;font-size:9px;line-height:1.5}
        .cx-route-open{min-height:34px;padding:0 11px;display:inline-flex;align-items:center;gap:8px;border:0;border-radius:9px;background:#2563EB;color:#FFFFFF;font:inherit;font-size:10px;font-weight:850;cursor:pointer}
        .cx-route-open:focus-visible{outline:3px solid #BFDBFE;outline-offset:2px}
        .cx-empty,.cx-error{padding:14px;color:#526078;font-size:11px;line-height:1.5}
        .cx-error{border-color:#FECACA;background:#FEF2F2;color:#991B1B}
        .cx-error button{min-height:35px;margin-top:8px;padding:0 12px;border:0;border-radius:9px;background:#2563EB;color:#fff;font:inherit;font-size:10px;font-weight:900}
        @media(max-width:420px){.cx-section{padding:10px}.cx-team-head{min-height:60px;padding:9px}.cx-route-head{min-height:51px;padding:6px 8px}.cx-route-expanded{padding-left:51px}}
        @media(prefers-reduced-motion:reduce){.cx-team,.cx-team-chevron,.cx-route-item,.cx-route-chevron{transition:none}}
      `}</style>

      <div className="cx-shell">
        <header className="cx-header">
          <div className="cx-eyebrow">{c('CONTRACTOR WORKSPACE')}</div>
          <h1>{c('Explore Contractor Mode')}</h1>
          <p>{c('A focused workspace directory. Expand one team, then expand one screen at a time. Opening another section collapses the previous one.')}</p>
        </header>

        <section className="cx-section">
          <div>
            <h2>{c('Team workspaces')}</h2>
            <p className="cx-section-note">{c('Each owned team exposes its existing dashboard, worker monitor, finance and member routes.')}</p>
          </div>
          {loading ? <div className="cx-empty" role="status">{c('Loading your teams…')}</div> : error ? (
            <div className="cx-error" role="alert"><strong>{c('Team inventory unavailable')}</strong><p>{error}</p><button type="button" onClick={() => void load()}>{c('Retry')}</button></div>
          ) : teams.length ? teams.map(team => (
            <details className="cx-team" key={team.team_id} open={expandedTeamId === team.team_id}>
              <summary className="cx-team-head" onClick={event => {
                event.preventDefault();
                setExpandedTeamId(current => current === team.team_id ? null : team.team_id);
                setExpandedRouteKey(null);
              }}>
                <span className="cx-team-identity">
                  <span className="cx-team-mark" aria-hidden="true">⌂</span>
                  <span style={{minWidth:0}}>
                    <strong className="cx-team-name">{team.team_name}</strong>
                    <small className="cx-team-meta">{c('Team')} {team.team_number} · {team.active_workers} {c('active workers')}</small>
                  </span>
                </span>
                <span className="cx-team-chevron" aria-hidden="true">⌄</span>
              </summary>
              <div className="cx-team-routes">
                {item('Contractor Team Dashboard', 'Contractor-side team work, entry management and existing team history.', 'team-dashboard', team.team_number, '▦')}
                {item('Team Workers Dashboard', 'Worker work monitor, entry reports and currently permitted work actions.', 'team-work', team.team_number, '◉')}
                {item('Team Finance', 'The existing team finance screen for worker earnings and payment records.', 'team-finance', team.team_number, '◈')}
                {item('Team Payment Distribution', 'The existing team payment-distribution panel nested in Team Finance.', 'team-finance', team.team_number, '⇄', 'payment-distribution')}
                {item('Team Members', 'The existing team workspace and add-members workflow.', 'team-work', team.team_number, '♙', 'members')}
              </div>
            </details>
          )) : <div className="cx-empty">{c('No owned teams are available yet. Create a team to see its existing workspace routes here.')}</div>}
        </section>

      </div>
    </main>
  );
}
