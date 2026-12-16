import { WorkSocialPremiumLoader } from '../../../app/components/WorkSocialPremiumLoader';
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../../lib/supabase/client';
import { loadExpenseTransactionData } from '../data/expenseManagerTransactions';
import type { ExpenseTransactionRecord } from '../domain/transactions';

interface ExpenseActivityPageProps { onNavigate: (path: string) => void; }
type ActivityPeriod = 'today' | 'week' | 'month' | 'ytd' | 'up-to-date' | 'end-of-month';

const PERIODS: Array<{ id: ActivityPeriod; label: string }> = [
  { id: 'today', label: "Today's activity" },
  { id: 'week', label: 'This week' },
  { id: 'month', label: 'This month' },
  { id: 'ytd', label: 'Year to date' },
  { id: 'up-to-date', label: 'Up to date' },
  { id: 'end-of-month', label: 'End of month' },
];

function dateKey(value: Date) { return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`; }
function boundsFor(period: ActivityPeriod) {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  let start = monthStart;
  let end = monthEnd;
  if (period === 'today') start = end = now;
  if (period === 'week') { start = new Date(now); start.setDate(now.getDate() - ((now.getDay() + 6) % 7)); end = now; }
  if (period === 'ytd' || period === 'up-to-date') start = new Date(now.getFullYear(), 0, 1);
  if (period === 'up-to-date') end = now;
  if (period === 'end-of-month') { start = monthStart; end = monthEnd; }
  return { start: dateKey(start), end: dateKey(end) };
}
function money(amount: number, currency: string) { try { return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount); } catch { return `${currency} ${amount.toLocaleString()}`; } }

export function ExpenseActivityPage({ onNavigate }: ExpenseActivityPageProps) {
  const initial = new URLSearchParams(window.location.search).get('period') as ActivityPeriod | null;
  const [period, setPeriod] = useState<ActivityPeriod>(PERIODS.some((item) => item.id === initial) ? initial! : 'month');
  const [rows, setRows] = useState<ExpenseTransactionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const bounds = useMemo(() => boundsFor(period), [period]);

  useEffect(() => { let active = true; setLoading(true); setError(''); void supabase.auth.getUser().then(async ({ data, error: authError }) => { if (authError || !data.user) throw authError ?? new Error('Your signed-in session could not be resolved.'); const result = await loadExpenseTransactionData(data.user.id); if (!active) return; setRows(result.transactions.filter((row) => row.date >= bounds.start && row.date <= bounds.end)); }).catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Could not load activity.'); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, [bounds.end, bounds.start]);

  const totals = useMemo(() => rows.reduce((acc, row) => { const value = Number(row.amount) || 0; const bucket = row.type === 'income' ? 'income' : row.type === 'expense' ? 'expense' : 'transfer'; acc[bucket] += value; return acc; }, { income: 0, expense: 0, transfer: 0 }), [rows]);
  const incomeCurrency = rows.find((row) => row.type === 'income')?.account_currency || 'PKR';
  const expenseCurrency = rows.find((row) => row.type === 'expense')?.account_currency || 'PKR';
  const selectPeriod = (next: ActivityPeriod) => { setPeriod(next); window.history.replaceState({}, '', `/expense-manager/activity?period=${next}`); };

  return <section className="expense-activity" aria-labelledby="expense-activity-title"><style>{`
    .expense-activity{width:min(900px,100%);margin:0 auto;padding:0 2px 110px;color:#111827;font-family:'Poppins',sans-serif}
    .expense-activity__back{display:inline-flex;align-items:center;gap:6px;margin:0 0 10px;padding:7px 10px;border:1px solid #E5E7EB;border-radius:8px;background:#F8F9FA;color:#4B5563;font:inherit;font-size:11px;font-weight:700;cursor:pointer;transition:background .18s ease,border-color .18s ease,color .18s ease}
    .expense-activity__back:hover{border-color:#93C5FD;background:#EFF6FF;color:#1D4ED8}
    .expense-activity__hero{margin-bottom:16px}
    .expense-activity__eyebrow{color:#1D4ED8;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase}
    .expense-activity h1{margin:5px 0;color:#111827;font-size:26px;font-weight:800;letter-spacing:-.035em}
    .expense-activity__copy{margin:0;color:#4B5563;font-size:12px;font-weight:500;line-height:1.6}
    .expense-activity__periods{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:14px}
    .expense-activity__period{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:44px;padding:0 12px;border:1px solid #E5E7EB;border-radius:8px;background:#FFFFFF;color:#4B5563;font:inherit;font-size:11px;font-weight:650;cursor:pointer;transition:background .18s ease,border-color .18s ease,color .18s ease}
    .expense-activity__period:hover{border-color:#93C5FD;background:#F8FAFF;color:#1D4ED8}
    .expense-activity__period[data-active=true]{border-color:#2563EB;background:#EFF6FF;color:#1D4ED8}
    .expense-activity__period span:last-child{font-size:14px;color:#2563EB}
    .expense-activity__summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:14px}
    .expense-activity__metric{padding:13px 14px;border:1px solid #E5E7EB;border-radius:12px;background:#FFFFFF}
    .expense-activity__metric span{display:block;color:#4B5563;font-size:11px;font-weight:750;text-transform:uppercase;letter-spacing:.07em}
    .expense-activity__metric strong{display:block;margin-top:5px;color:#111827;font-size:15px;font-weight:750;overflow-wrap:anywhere}
    .expense-activity__metric[data-type=income] strong{color:#15803D}
    .expense-activity__metric[data-type=expense] strong{color:#BE123C}
    .expense-activity__list{overflow:hidden;border:1px solid #E5E7EB;border-radius:12px;background:#FFFFFF;box-shadow:0 4px 14px rgba(17,24,39,.04)}
    .expense-activity__row{display:grid;grid-template-columns:36px minmax(0,1fr) auto;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid #E5E7EB}
    .expense-activity__row:last-child{border-bottom:0}
    .expense-activity__icon{width:36px;height:36px;display:grid;place-items:center;border:1px solid #DBEAFE;border-radius:9px;background:#EFF6FF;color:#1D4ED8;font-size:13px;font-weight:700}
    .expense-activity__main{min-width:0}
    .expense-activity__name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#111827;font-size:12px;font-weight:700}
    .expense-activity__meta{margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#4B5563;font-size:11px;font-weight:500}
    .expense-activity__amount{white-space:nowrap;color:#374151;font-size:13px;font-weight:750}
    .expense-activity__amount[data-type=income]{color:#15803D}
    .expense-activity__amount[data-type=expense]{color:#BE123C}
    .expense-activity__amount[data-type=transfer]{color:#1D4ED8}
    .expense-activity__empty{padding:32px 16px;border:1px dashed #D1D5DB;border-radius:12px;background:#F8F9FA;text-align:center;color:#4B5563;font-size:12px;font-weight:500}
    .expense-activity__error{padding:16px;border:1px solid #FECDD3;border-radius:10px;background:#FFF1F2;color:#9F1239;font-size:12px;font-weight:600}
    @media(max-width:560px){.expense-activity__periods{grid-template-columns:repeat(2,minmax(0,1fr))}.expense-activity__summary{grid-template-columns:1fr}.expense-activity__row{grid-template-columns:34px minmax(0,1fr) auto;gap:8px;padding:11px 10px}.expense-activity__icon{width:34px;height:34px}.expense-activity__amount{font-size:12px}}
    @media(prefers-reduced-motion:reduce){.expense-activity__back,.expense-activity__period{transition:none}}
`}</style>
    <button type="button" className="expense-activity__back" onClick={() => onNavigate('/expense-manager')}>‹ Overview</button>
    <header className="expense-activity__hero"><span className="expense-activity__eyebrow">Financial activity</span><h1 id="expense-activity-title">Activity</h1><p className="expense-activity__copy">Real persisted Expense Manager transactions for the selected period.</p></header>
    <div className="expense-activity__periods">{PERIODS.map((item) => <button type="button" className="expense-activity__period" data-active={period === item.id} key={item.id} onClick={() => selectPeriod(item.id)}><span>{item.label}</span><span>→</span></button>)}</div>
    <div className="expense-activity__summary"><div className="expense-activity__metric" data-type="income"><span>Income</span><strong>{rows.length ? money(totals.income, incomeCurrency) : '—'}</strong></div><div className="expense-activity__metric" data-type="expense"><span>Expenses</span><strong>{rows.length ? money(totals.expense, expenseCurrency) : '—'}</strong></div><div className="expense-activity__metric"><span>Transactions</span><strong>{rows.length}</strong></div></div>
    {loading && <WorkSocialPremiumLoader title="Expense Activity" message="Loading persisted activity…" />}
    {!loading && error && <div className="expense-activity__error" role="alert">{error}</div>}
    {!loading && !error && !rows.length && <div className="expense-activity__empty">No persisted transactions in this period.</div>}
    {!loading && !error && rows.length > 0 && <div className="expense-activity__list">{rows.map((row) => { const sign = row.type === 'income' ? '+' : row.type === 'expense' ? '−' : '↔'; return <div className="expense-activity__row" key={row.id}><span className="expense-activity__icon" aria-hidden="true">{row.category_name ? row.category_name.slice(0, 1).toUpperCase() : row.type === 'transfer' ? '↔' : '•'}</span><div className="expense-activity__main"><div className="expense-activity__name">{row.category_name || (row.type === 'transfer' ? 'Transfer' : 'Uncategorised')}</div><div className="expense-activity__meta">{row.date} · {row.account_name || 'Account'}{row.note ? ` · ${row.note}` : ''}</div></div><strong className="expense-activity__amount" data-type={row.type}>{sign} {money(row.amount, row.account_currency || 'PKR')}</strong></div>; })}</div>}
  </section>;
}
