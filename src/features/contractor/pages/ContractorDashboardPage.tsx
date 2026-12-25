import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { navigate } from '../../../app/Router';
import { supabase } from '../../../lib/supabase/client';
import { useLanguage } from '../../../i18n/LanguageProvider';
import { contractorCopy } from '../../../i18n/contractorMessages';

type Team = {
  team_id: number;
  team_number: number;
  team_name: string;
  active_workers: number;
  taken_pieces: number;
  taken_amount: number;
  completed_pieces: number;
  completed_amount: number;
  remaining_pieces: number;
};
type OverviewPayload = {
  overall: {
    taken_pieces: number;
    taken_amount: number;
    completed_pieces: number;
    completed_amount: number;
    active_workers: number;
  };
  teams: Team[];
};

const amount = (value: unknown) => Number(value || 0).toLocaleString('en-PK', { maximumFractionDigits: 2 });
const pieces = (value: unknown) => Number(value || 0).toLocaleString('en-PK', { maximumFractionDigits: 0 });
const panel: CSSProperties = {
  border: '1px solid #E5E7EB',
  borderRadius: 14,
  background: '#FFFFFF',
  boxShadow: '0 3px 12px rgba(17,24,39,.05)',
};

export function ContractorDashboardPage() {
  const { language } = useLanguage();
  const c = (source: string) => contractorCopy(language, source);
  const [payload, setPayload] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    const result = await supabase.rpc('get_contractor_overview_phase4');
    if (result.error) {
      setError(result.error.message || c('Contractor dashboard could not be loaded.'));
      setLoading(false);
      return;
    }
    const data = result.data as Partial<OverviewPayload> | null;
    setPayload({
      overall: data?.overall ?? {
        taken_pieces: 0,
        taken_amount: 0,
        completed_pieces: 0,
        completed_amount: 0,
        active_workers: 0,
      },
      teams: Array.isArray(data?.teams) ? data.teams : [],
    });
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const overall = payload?.overall;
  const taken = Number(overall?.taken_pieces || 0);
  const completed = Number(overall?.completed_pieces || 0);
  const remaining = Math.max(0, Number(overall?.taken_pieces || 0) - Number(overall?.completed_pieces || 0));
  const completion = taken > 0 ? Math.min(100, Math.max(0, completed / taken * 100)) : null;

  return (
    <main style={{ minHeight: '100dvh', padding: '16px 12px 112px', background: '#F8F9FA', color: '#111827', boxSizing: 'border-box' }}>
      <div style={{ width: '100%', maxWidth: 900, margin: '0 auto', display: 'grid', gap: 14 }}>
        <header style={{ ...panel, padding: 18 }}>
          <div style={{ color: '#2563EB', fontSize: 10, fontWeight: 950, letterSpacing: '.16em' }}>{c('CONTRACTOR · DASHBOARD')}</div>
          <h1 style={{ margin: '5px 0 0', fontSize: 'clamp(25px,6vw,34px)', lineHeight: 1.1, letterSpacing: '-.04em' }}>{c('Operational Dashboard')}</h1>
          <p style={{ margin: '7px 0 0', color: '#4B5563', fontSize: 12, lineHeight: 1.5 }}>{c('A quick operational snapshot of your owned teams, production and outstanding work.')}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
            <button type="button" onClick={() => navigate('/work/contractor?view=overview')} style={primaryAction}>{c('Add Team')}</button>
            <button type="button" onClick={() => navigate('/work/contractor?view=dashboard')} style={primaryAction}>{c('Add Entry')}</button>
            <button type="button" onClick={() => navigate('/work/contractor?view=overview')} style={secondaryAction}>{c('Open detailed Overview')}</button>
            <button type="button" onClick={() => navigate('/work/contractor?view=finance')} style={secondaryAction}>{c('Open Finance')}</button>
          </div>
        </header>

        {loading ? (
          <section style={{ ...panel, padding: 22 }} role="status">{c('Loading live Contractor metrics…')}</section>
        ) : error ? (
          <section style={{ ...panel, padding: 20 }} role="alert">
            <strong>{c('Dashboard unavailable')}</strong>
            <p style={{ color: '#4B5563', fontSize: 12 }}>{error}</p>
            <button type="button" onClick={() => void load()} style={primaryAction}>{c('Retry')}</button>
          </section>
        ) : (
          <>
            <section style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 9 }}>
              <Metric label={c('TAKEN PIECES')} value={pieces(overall?.taken_pieces)} detail={`PKR ${amount(overall?.taken_amount)}`} />
              <Metric label={c('COMPLETED PIECES')} value={pieces(overall?.completed_pieces)} detail={`PKR ${amount(overall?.completed_amount)}`} />
              <Metric label={c('REMAINING PIECES')} value={pieces(remaining)} detail={c('Across your teams')} />
              <Metric label={c('ACTIVE WORKERS')} value={pieces(overall?.active_workers)} detail={`${payload?.teams.length ?? 0} ${c('owned teams')}`} />
            </section>

            <section style={{ ...panel, padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <strong style={{ fontSize: 13 }}>{c('Production progress')}</strong>
                <strong style={{ color: '#2563EB', fontSize: 13 }}>{completion === null ? '—' : `${completion.toFixed(0)}%`}</strong>
              </div>
              <div style={{ height: 9, marginTop: 10, borderRadius: 99, overflow: 'hidden', background: '#E5E7EB' }}>
                <div style={{ height: '100%', width: `${completion ?? 0}%`, borderRadius: 99, background: '#2563EB', transition: 'width .3s ease' }} />
              </div>
              <p style={{ margin: '8px 0 0', color: '#6B7280', fontSize: 11 }}>{c('Completed pieces compared with the taken-work baseline.')}</p>
            </section>

            <section style={{ display: 'grid', gap: 9 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 2px' }}>
                <strong style={{ fontSize: 13 }}>{c('Your Teams')}</strong>
                <span style={{ color: '#6B7280', fontSize: 10, fontWeight: 800 }}>{payload?.teams.length ?? 0} {c('TOTAL')}</span>
              </div>
              {(payload?.teams.length ?? 0) > 0 ? payload!.teams.map(team => (
                <article key={team.team_id} style={{ ...panel, padding: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start' }}>
                    <div>
                      <strong style={{ fontSize: 13 }}>{team.team_name}</strong>
                      <div style={{ marginTop: 3, color: '#6B7280', fontSize: 11 }}>{c('Team')} {team.team_number} · {pieces(team.active_workers)} {c('active workers')}</div>
                    </div>
                    <span style={{ padding: '4px 7px', borderRadius: 99, background: Number(team.remaining_pieces) > 0 ? '#FEF3C7' : '#ECFDF5', color: Number(team.remaining_pieces) > 0 ? '#92400E' : '#047857', fontSize: 10, fontWeight: 900 }}>
                      {Number(team.remaining_pieces) > 0 ? c('IN PROGRESS') : c('COMPLETE')}
                    </span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 7, marginTop: 12 }}>
                    <Mini label={c('TAKEN')} value={pieces(team.taken_pieces)} />
                    <Mini label={c('DONE')} value={pieces(team.completed_pieces)} />
                    <Mini label={c('LEFT')} value={pieces(team.remaining_pieces)} />
                  </div>
                  <button type="button" onClick={() => navigate(`/work/contractor?view=team-dashboard&team=${team.team_number}`)} style={{ ...secondaryAction, width: '100%', marginTop: 10 }}>{c('Open Team Dashboard')}</button>
                </article>
              )) : (
                <div style={{ ...panel, padding: 20, color: '#4B5563', fontSize: 11 }}>{c('No owned teams are available yet. Create a team from the detailed Overview page.')}</div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}

function Metric({ label, value, detail }: { label: string; value: string; detail: string }) {
  return <article style={{ ...panel, padding: 14, minWidth: 0 }}>
    <div style={{ color: '#6B7280', fontSize: 10, fontWeight: 900, letterSpacing: '.08em' }}>{label}</div>
    <strong style={{ display: 'block', marginTop: 6, fontSize: 'clamp(18px,4vw,25px)', lineHeight: 1.1 }}>{value}</strong>
    <div style={{ marginTop: 4, color: '#6B7280', fontSize: 11 }}>{detail}</div>
  </article>;
}
function Mini({ label, value }: { label: string; value: string }) {
  return <div style={{ padding: 8, borderRadius: 9, background: '#F8F9FA', border: '1px solid #E5E7EB' }}>
    <div style={{ color: '#6B7280', fontSize: 11, fontWeight: 900 }}>{label}</div>
    <strong style={{ display: 'block', marginTop: 3, fontSize: 14 }}>{value}</strong>
  </div>;
}
const primaryAction: React.CSSProperties = { minHeight: 38, padding: '0 12px', border: '1px solid #2563EB', borderRadius: 9, background: '#2563EB', color: '#FFFFFF', fontSize: 11, fontWeight: 900, cursor: 'pointer' };
const secondaryAction: React.CSSProperties = { minHeight: 38, padding: '0 12px', border: '1px solid #D1D5DB', borderRadius: 9, background: '#FFFFFF', color: '#1F2937', fontSize: 11, fontWeight: 900, cursor: 'pointer' };
