import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { navigate } from '../../../app/Router';
import { supabase } from '../../../lib/supabase/client';
import { useLanguage } from '../../../i18n/LanguageProvider';
import { contractorCopy } from '../../../i18n/contractorMessages';

type Team = { team_id: number; team_number: number; team_name: string; active_workers: number };

const panel: CSSProperties = {
  border: '1px solid #E5E7EB',
  borderRadius: 12,
  background: '#FFFFFF',
  boxShadow: '0 2px 8px rgba(17,24,39,.045)',
};

export function ContractorExplorePage({ profileId }: { profileId: string }) {
  const { language } = useLanguage();
  const c = (source: string) => contractorCopy(language, source);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  const open = (view: string, teamNumber?: number) => {
    const query = new URLSearchParams({ view });
    if (teamNumber !== undefined) query.set('team', String(teamNumber));
    navigate(`/work/contractor?${query.toString()}`);
  };

  const item = (title: string, description: string, view: string, teamNumber?: number) => (
    <details className="cx-item">
      <summary><span>{c(title)}</span><span className="cx-chevron" aria-hidden="true">⌄</span></summary>
      <div className="cx-item-body">
        <p>{c(description)}</p>
        <button type="button" onClick={() => open(view, teamNumber)}>{c('Open existing screen')}</button>
      </div>
    </details>
  );

  return (
    <main className="cx-page">
      <style>{`
        .cx-page{min-height:100dvh;box-sizing:border-box;padding:14px 12px 34px;background:#F8F9FA;color:#111827;font-family:'Poppins',sans-serif}
        .cx-shell{width:min(820px,100%);margin:0 auto;display:grid;gap:12px}
        .cx-header{padding:16px;border:1px solid #DBEAFE;border-radius:14px;background:linear-gradient(125deg,#EFF6FF,#FFFFFF 70%)}
        .cx-eyebrow{font-size:10px;font-weight:900;letter-spacing:.12em;color:#2563EB}
        .cx-header h1{margin:5px 0;font-size:clamp(23px,6vw,30px);line-height:1.1;letter-spacing:-.04em}
        .cx-header p{margin:5px 0 0;color:#4B5563;font-size:12px;line-height:1.5}
        .cx-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
        .cx-actions button,.cx-item-body button{min-height:38px;padding:0 12px;border:1px solid #2563EB;border-radius:9px;background:#2563EB;color:#fff;font:inherit;font-size:11px;font-weight:850;cursor:pointer}
        .cx-actions .cx-secondary{border-color:#D1D5DB;background:#fff;color:#374151}
        .cx-section{padding:12px;display:grid;gap:9px}
        .cx-section h2{margin:0;font-size:13px;font-weight:900}
        .cx-section-note{margin:-4px 0 2px;color:#6B7280;font-size:10px;line-height:1.5}
        .cx-item{overflow:hidden;border:1px solid #E5E7EB;border-radius:10px;background:#fff}
        .cx-item summary{min-height:45px;padding:0 12px;display:flex;align-items:center;justify-content:space-between;gap:10px;list-style:none;cursor:pointer;font-size:12px;font-weight:850}
        .cx-item summary::-webkit-details-marker{display:none}
        .cx-item summary:focus-visible{outline:3px solid #BFDBFE;outline-offset:-3px}
        .cx-chevron{font-size:18px;color:#6B7280;transition:transform .18s ease}
        .cx-item[open] .cx-chevron{transform:rotate(180deg)}
        .cx-item-body{padding:0 12px 12px;border-top:1px solid #F3F4F6}
        .cx-item-body p{margin:9px 0;color:#4B5563;font-size:11px;line-height:1.5}
        .cx-team{padding:11px;display:grid;gap:8px}
        .cx-team-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
        .cx-team-head strong{font-size:13px}
        .cx-team-head small{color:#6B7280;font-size:10px}
        .cx-empty,.cx-error{padding:14px;color:#4B5563;font-size:11px;line-height:1.5}
        .cx-error{border-color:#FECACA;background:#FEF2F2;color:#991B1B}
        @media(prefers-reduced-motion:reduce){.cx-chevron{transition:none}}
      `}</style>

      <div className="cx-shell">
        <header className="cx-header">
          <div className="cx-eyebrow">{c('CONTRACTOR WORKSPACE')}</div>
          <h1>{c('Explore Contractor Mode')}</h1>
          <p>{c('A discoverability inventory of existing Contractor screens and workflows. Expand any item to inspect it or open its current screen.')}</p>
          <div className="cx-actions">
            <button type="button" onClick={() => open('create-team')}>{c('＋ Create Team')}</button>
            <button type="button" className="cx-secondary" onClick={() => open('overview')}>{c('Back to Overview')}</button>
          </div>
        </header>

        <section className="cx-section" style={panel}>
          <h2>{c('Contractor-level screens')}</h2>
          <p className="cx-section-note">{c('Existing account-level routes found in the current Contractor source.')}</p>
          {item('Operational Dashboard', 'The existing compact operational snapshot and team progress screen.', 'dashboard')}
          {item('Contractor Overview', 'The existing all-teams overview, intelligence, recent activity and team list.', 'overview')}
          {item('Contractor Personal Dashboard', 'The existing contractor personal work-entry screen and its history.', 'entry')}
          {item('Contractor Finance', 'The existing contractor-level finance screen and its payment history.', 'finance')}
          {item('Contractor Account Settings', 'The existing contractor account identity and setup settings.', 'settings')}
          {item('Contractor Account Setup', 'The existing contractor account setup and edit flow.', 'setup')}
          {item('Contractor Trash', 'The existing contractor work and finance trash entry point.', 'trash')}
          {item('Add Team workflow', 'The existing Create Team workflow, opened from its current route.', 'create-team')}
          {item('Add Entry workflow', 'The existing New Entry workflow, opened from its current route.', 'entry')}
        </section>

        <section className="cx-section" style={panel}>
          <div>
            <h2>{c('Team workspaces')}</h2>
            <p className="cx-section-note">{c('Each owned team exposes its existing dashboard, worker monitor, finance, member and settings routes.')}</p>
          </div>
          {loading ? <div className="cx-empty" role="status">{c('Loading your teams…')}</div> : error ? (
            <div className="cx-error" role="alert"><strong>{c('Team inventory unavailable')}</strong><p>{error}</p><button type="button" onClick={() => void load()}>{c('Retry')}</button></div>
          ) : teams.length ? teams.map(team => (
            <details className="cx-item cx-team" key={team.team_id}>
              <summary className="cx-team-head">
                <strong>{team.team_name}</strong>
                <small>{c('Team')} {team.team_number} · {team.active_workers} {c('active workers')} <span className="cx-chevron" aria-hidden="true">⌄</span></small>
              </summary>
              {item('Contractor Team Dashboard', 'Contractor-side team work, entry management and existing team history.', 'team-dashboard', team.team_number)}
              {item('Team Workers Dashboard', 'Worker work monitor, entry reports and currently permitted work actions.', 'team-work', team.team_number)}
              {item('Team Worker Overview', 'The existing team-level worker and production detail screen.', 'team-detail', team.team_number)}
              {item('Team Finance', 'The existing team finance screen for worker earnings and payment records.', 'team-finance', team.team_number)}
              {item('Team Payment Distribution', 'The existing team payment-distribution panel nested in Team Finance.', 'team-finance', team.team_number)}
              {item('Team Members', 'The existing team workspace and add-members workflow.', 'team-work', team.team_number)}
              {item('Team Settings', 'The existing team settings and management screen.', 'team-settings', team.team_number)}
              {item('Legacy Team Workspace Route', 'The existing legacy team route alias, retained here to identify duplicate navigation wiring.', 'team', team.team_number)}
            </details>
          )) : <div className="cx-empty">{c('No owned teams are available yet. Create a team to see its existing workspace routes here.')}</div>}
        </section>

        <section className="cx-section" style={panel}>
          <h2>{c('Audit note')}</h2>
          <p className="cx-section-note">{c('Explore exposes existing routes; it does not merge, delete, rewrite, or change permissions for the underlying modules. A route that fails to open will be recorded as a wiring issue for the next audit pass.')}</p>
        </section>
      </div>
    </main>
  );
}
