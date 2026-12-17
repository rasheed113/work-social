import { WorkSocialPremiumLoader } from '../../../app/components/WorkSocialPremiumLoader';
import { useOverlayBack } from '../../../app/navigationHistory';
import { useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase/client';
import { deleteExpenseAccountRecord, createExpenseAccountRecord, loadExpenseAccounts, updateExpenseAccountRecord } from '../data/expenseManagerAccounts';
import { accountTypeIcon, accountTypeLabel, EXPENSE_ACCOUNT_TYPES, validateAccountInput } from '../domain/accounts';
import type { ExpenseAccountRecord, ExpenseAccountType } from '../domain/accounts';
import { ExpenseEntityActionMenu } from '../components/ExpenseEntityActionMenu';

interface ExpenseAccountsPageProps { onNavigate: (path: string) => void; }
type FormState = { name: string; type: ExpenseAccountType; openingBalance: string; currency: string };
const emptyForm: FormState = { name: '', type: 'cash', openingBalance: '0', currency: 'PKR' };

function money(value: number, currency: string) { return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 2 }).format(value); }
function formFromAccount(account: ExpenseAccountRecord): FormState { return { name: account.name, type: account.type, openingBalance: String(account.opening_balance), currency: account.currency }; }

export function ExpenseAccountsPage({ onNavigate: _onNavigate }: ExpenseAccountsPageProps) {
  const [userId, setUserId] = useState('');
  const [accounts, setAccounts] = useState<ExpenseAccountRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ExpenseAccountRecord | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState('');
  const [notice, setNotice] = useState('');

  const load = async () => {
    setLoading(true); setError('');
    try { setAccounts(await loadExpenseAccounts()); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not load your accounts.'); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    let active = true;
    void supabase.auth.getUser().then(({ data, error: authError }) => {
      if (!active) return;
      if (authError || !data.user) { setError('Your signed-in session could not be resolved.'); setLoading(false); return; }
      setUserId(data.user.id);
    });
    return () => { active = false; };
  }, []);
  useEffect(() => { if (userId) void load(); }, [userId]);

  useOverlayBack(formOpen, () => { if (saving) return false; setFormOpen(false); setEditing(null); return true; });

  const openAdd = () => { setEditing(null); setForm(emptyForm); setFormError(''); setFormOpen(true); };
  const openEdit = (account: ExpenseAccountRecord) => { setEditing(account); setForm(formFromAccount(account)); setFormError(''); setFormOpen(true); };

  const save = async () => {
    const normalized = { ...form, currency: form.currency.trim().toUpperCase() };
    const validationError = validateAccountInput(normalized);
    if (validationError) { setFormError(validationError); return; }
    setSaving(true); setFormError(''); setNotice('');
    try {
      const input = { name: normalized.name, type: normalized.type, openingBalance: Number(normalized.openingBalance || 0), currency: normalized.currency };
      if (editing) await updateExpenseAccountRecord(userId, editing.id, input);
      else await createExpenseAccountRecord(userId, input);
      await load();
      setFormOpen(false); setEditing(null); setNotice(editing ? 'Account updated' : 'Account created');
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : 'Could not save the account.');
    } finally { setSaving(false); }
  };

  const remove = async (account: ExpenseAccountRecord) => {
    if (!window.confirm(`Delete “${account.name}”? This permanently removes the account. Any referenced transactions must be removed first.`)) return;
    setDeletingId(account.id); setError(''); setNotice('');
    try {
      await deleteExpenseAccountRecord(userId, account.id);
      await load();
      setNotice('Account deleted');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not delete the account.');
    } finally { setDeletingId(''); }
  };

  return <section className="expense-accounts" aria-labelledby="expense-manager-title">
    <style>{`.expense-accounts{width:min(1120px,100%);margin:0 auto;padding:0 2px 110px;box-sizing:border-box}.expense-accounts__toolbar{display:flex;align-items:flex-end;justify-content:space-between;gap:14px;margin-bottom:16px}.expense-accounts__subtitle{margin:0;color:#4B5563;font-size:11px;line-height:1.5;font-weight:650}.expense-accounts__add{min-height:40px;padding:0 12px;border:1px solid #2563EB;border-radius:8px;background:#2563EB;color:#fff;font:inherit;font-size:10px;font-weight:900;cursor:pointer;white-space:nowrap}.expense-accounts__grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.expense-account-card{position:relative;min-width:0;padding:17px;border:1px solid #E5E7EB;border-radius:12px;background:#FFFFFF;box-shadow:0 2px 8px rgba(17,24,39,.04);overflow:visible}.expense-account-card::before{content:'';position:absolute;inset:0 auto auto 0;width:100%;height:2px;background:linear-gradient(90deg,#2563EB,#93C5FD);pointer-events:none}.expense-account-card__top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}.expense-account-card__identity{display:flex;align-items:center;gap:10px;min-width:0}.expense-account-card__icon{width:45px;height:45px;flex:0 0 45px;display:grid;place-items:center;border:1px solid #DBEAFE;border-radius:8px;background:#EFF6FF;font-size:21px}.expense-account-card__name{min-width:0;margin:0;color:#111827;font-size:14px;font-weight:950;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.expense-account-card__type{margin:3px 0 0;color:#4B5563;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.08em}.expense-account-card__balance-label{display:block;margin-top:20px;color:#4B5563;font-size:11px;font-weight:850;text-transform:uppercase;letter-spacing:.1em}.expense-account-card__balance{margin:4px 0 0;color:#111827;font-size:clamp(24px,4vw,31px);line-height:1.05;font-weight:950;letter-spacing:-.045em;overflow-wrap:anywhere}.expense-account-card__meta{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:14px;padding-top:11px;border-top:1px solid #E5E7EB;color:#374151;font-size:11px;font-weight:700}.expense-accounts__empty,.expense-accounts__state{padding:34px 18px;text-align:center;border:1px solid #E5E7EB;border-radius:12px;background:#FFFFFF;box-shadow:0 2px 8px rgba(17,24,39,.04)}.expense-accounts__empty-icon{width:58px;height:58px;margin:0 auto 11px;display:grid;place-items:center;border-radius:18px;background:#EFF6FF;color:#2563EB;font-size:25px}.expense-accounts__empty h3,.expense-accounts__state h3{margin:0;color:#172033;font-size:16px;font-weight:950}.expense-accounts__empty p,.expense-accounts__state p{max-width:430px;margin:7px auto 15px;color:#64748b;font-size:11px;line-height:1.6;font-weight:650}.expense-accounts__empty button,.expense-accounts__state button{min-height:43px;padding:0 14px;border:1px solid #2563EB;border-radius:8px;background:#2563EB;color:#fff;font:inherit;font-size:11px;font-weight:900;cursor:pointer}.expense-accounts__notice{position:fixed;left:50%;bottom:84px;z-index:1300;transform:translateX(-50%);padding:10px 15px;border:1px solid #BBF7D0;border-radius:999px;background:#F0FDF4;color:#166534;font-size:11px;font-weight:750;box-shadow:0 4px 12px rgba(17,24,39,.08);display:flex;align-items:center;gap:8px}.expense-accounts__notice-close{border:0;background:transparent;color:#166534;cursor:pointer;font:inherit;font-size:14px}.expense-accounts__backdrop{position:fixed;inset:0;z-index:1200;display:grid;place-items:end center;padding:10px;background:rgba(17,24,39,.42)}.expense-accounts__dialog{width:min(560px,100%);box-sizing:border-box;padding:18px;border:1px solid #E5E7EB;border-radius:12px;background:#FFFFFF;box-shadow:0 12px 32px rgba(17,24,39,.14)}.expense-accounts__dialog-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}.expense-accounts__dialog h3{margin:0;color:#111827;font-size:19px;font-weight:950}.expense-accounts__dialog p{margin:4px 0 0;color:#4B5563;font-size:12px;font-weight:650;line-height:1.5}.expense-accounts__close{width:40px;height:40px;border:1px solid #E5E7EB;border-radius:8px;background:#F8F9FA;color:#4B5563;font-size:19px;cursor:pointer}.expense-accounts__form{display:grid;gap:12px;margin-top:17px}.expense-accounts__field{display:grid;gap:5px}.expense-accounts__field label{color:#1F2937;font-size:12px;font-weight:900}.expense-accounts__field input,.expense-accounts__field select{width:100%;min-height:46px;box-sizing:border-box;border:1px solid #E5E7EB;border-radius:8px;background:#FFFFFF;color:#111827;padding:0 12px;font:inherit;font-size:14px;font-weight:700;outline:none}.expense-accounts__field input:focus,.expense-accounts__field select:focus{border-color:#2563EB;box-shadow:0 0 0 3px rgba(37,99,235,.12)}.expense-accounts__two{display:grid;grid-template-columns:1fr 1fr;gap:9px}.expense-accounts__error{padding:10px 11px;border:1px solid rgba(220,38,38,.14);border-radius:12px;background:rgba(254,226,226,.6);color:#991b1b;font-size:12px;font-weight:750;line-height:1.5}.expense-accounts__actions{display:flex;gap:8px;margin-top:3px}.expense-accounts__actions button{flex:1;min-height:47px;border-radius:13px;font:inherit;font-size:11px;font-weight:900;cursor:pointer}.expense-accounts__cancel{border:1px solid #E5E7EB;background:#F8F9FA;color:#4B5563}.expense-accounts__save{border:1px solid #2563EB;background:#2563EB;color:#FFFFFF}.expense-accounts__save:disabled{opacity:.6;cursor:wait}@media(max-width:760px){.expense-accounts__toolbar{align-items:flex-end}.expense-accounts__add{min-height:40px;padding:0 10px}.expense-accounts__grid{grid-template-columns:1fr}.expense-accounts__backdrop{padding:0}.expense-accounts__dialog{border-radius:23px 23px 0 0;padding-bottom:max(18px,env(safe-area-inset-bottom))}}@media(max-width:390px){.expense-accounts__two{grid-template-columns:1fr}.expense-accounts__add{font-size:11px}}`}</style>
    <div className="expense-accounts__toolbar"><div><p className="expense-accounts__subtitle">Where your money is held or spent, with balances derived from real transactions.</p></div><button type="button" className="expense-accounts__add" onClick={openAdd}>+ Add account</button></div>

    {loading ? <div className="expense-accounts__state" aria-live="polite"><h3>Loading accounts</h3><WorkSocialPremiumLoader title="Expense Accounts" message="Fetching your persisted Expense Manager accounts and calculated balances…" /></div> : error ? <div className="expense-accounts__state" role="alert"><h3>Accounts could not be loaded</h3><p>{error}</p><button type="button" onClick={() => void load()}>Retry</button></div> : accounts.length === 0 ? <div className="expense-accounts__empty"><div className="expense-accounts__empty-icon" aria-hidden="true">＋</div><h3>No accounts yet</h3><p>Add the place where your money is held or spent. Your transactions and Overview will use the same persisted account.</p></div> : <div className="expense-accounts__grid">{accounts.map((account) => <article className="expense-account-card" key={account.id}><div className="expense-account-card__top"><div className="expense-account-card__identity"><span className="expense-account-card__icon" aria-hidden="true">{account.icon || accountTypeIcon(account.type)}</span><div><h3 className="expense-account-card__name">{account.name}</h3><p className="expense-account-card__type">{accountTypeLabel(account.type)}</p></div></div><ExpenseEntityActionMenu label={`More actions for ${account.name}`} actions={[{label:'Edit',onSelect:()=>openEdit(account)},{label:'Delete',onSelect:()=>remove(account),destructive:true,disabled:deletingId===account.id}]}/></div><span className="expense-account-card__balance-label">Current balance</span><p className="expense-account-card__balance">{money(account.balance, account.currency)}</p><div className="expense-account-card__meta"><span>{account.currency}</span><span>{account.transaction_count} {account.transaction_count === 1 ? 'transaction' : 'transactions'}</span></div></article>)}</div>}

    {notice&&<div className="expense-accounts__notice" role="status">✓ {notice}<button type="button" className="expense-accounts__notice-close" aria-label="Dismiss notification" onClick={()=>setNotice('')}>×</button></div>}

    {formOpen && <div className="expense-accounts__backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setFormOpen(false); }}><section className="expense-accounts__dialog" role="dialog" aria-modal="true" aria-labelledby="account-form-title"><div className="expense-accounts__dialog-head"><div><h3 id="account-form-title">{editing ? 'Edit account' : 'Add account'}</h3><p>{editing ? 'Update the persisted account without changing its transaction relationships.' : 'Set up a real account for fast transaction entry and accurate balances.'}</p></div><button type="button" className="expense-accounts__close" onClick={() => !saving && setFormOpen(false)} aria-label="Close account form">×</button></div><form className="expense-accounts__form" onSubmit={(event) => { event.preventDefault(); void save(); }}><div className="expense-accounts__field"><label htmlFor="expense-account-name">Account name</label><input id="expense-account-name" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} maxLength={80} autoFocus placeholder="e.g. Main Bank" /></div><div className="expense-accounts__field"><label htmlFor="expense-account-type">Account type</label><select id="expense-account-type" value={form.type} onChange={(event) => setForm((current) => ({ ...current, type: event.target.value as ExpenseAccountType }))}>{EXPENSE_ACCOUNT_TYPES.map((item) => <option key={item.value} value={item.value}>{item.icon} {item.label}</option>)}</select></div><div className="expense-accounts__two"><div className="expense-accounts__field"><label htmlFor="expense-account-opening">Opening balance</label><input id="expense-account-opening" inputMode="decimal" value={form.openingBalance} onChange={(event) => setForm((current) => ({ ...current, openingBalance: event.target.value }))} placeholder="0.00" /></div><div className="expense-accounts__field"><label htmlFor="expense-account-currency">Currency</label><input id="expense-account-currency" inputMode="text" autoCapitalize="characters" maxLength={3} value={form.currency} onChange={(event) => setForm((current) => ({ ...current, currency: event.target.value.toUpperCase() }))} placeholder="PKR" /></div></div>{formError && <div className="expense-accounts__error" role="alert">{formError}</div>}<div className="expense-accounts__actions"><button type="button" className="expense-accounts__cancel" onClick={() => !saving && setFormOpen(false)}>Cancel</button><button type="submit" className="expense-accounts__save" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create account'}</button></div></form></section></div>}
  </section>;
}
