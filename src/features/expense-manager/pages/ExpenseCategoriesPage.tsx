import { WorkSocialPremiumLoader } from '../../../app/components/WorkSocialPremiumLoader';
import { useOverlayBack } from '../../../app/navigationHistory';
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../../lib/supabase/client';
import { archiveExpenseCategory, archiveExpenseSubcategory, createExpenseCategoryRecord, createExpenseSubcategory, deleteExpenseCategory, deleteExpenseSubcategory, loadExpenseCategories, loadExpenseCategoryUsage, loadExpenseSubcategories, restoreDefaultExpenseTaxonomy, restoreExpenseCategory, restoreExpenseSubcategory, updateExpenseCategoryRecord, updateExpenseSubcategory } from '../data/expenseManagerCategories';
import { CATEGORY_COLOR_OPTIONS, CATEGORY_ICON_OPTIONS, categoryTypeLabel, validateCategoryInput, validateSubcategoryInput } from '../domain/categories';
import type { ExpenseCategoryRecord, ExpenseCategoryType, ExpenseSubcategoryRecord } from '../domain/categories';
import { ExpenseEntityActionMenu } from '../components/ExpenseEntityActionMenu';

interface Props { onNavigate: (path: string) => void }
type Form = { name: string; type: ExpenseCategoryType; icon: string; color: string };
const blank: Form = { name: '', type: 'expense', icon: '✨', color: CATEGORY_COLOR_OPTIONS[0] };

export function ExpenseCategoriesPage({ onNavigate }: Props) {
  const [uid, setUid] = useState('');
  const [cats, setCats] = useState<ExpenseCategoryRecord[]>([]);
  const [subs, setSubs] = useState<ExpenseSubcategoryRecord[]>([]);
  const [usage, setUsage] = useState<Record<string, { transactionCount: number; totalAmount: number }>>({});
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [showArchived, setShowArchived] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState<Form>(blank);
  const [editing, setEditing] = useState<ExpenseCategoryRecord | null>(null);
  const [subEditing, setSubEditing] = useState<ExpenseSubcategoryRecord | null>(null);
  const [subParent, setSubParent] = useState('');
  const [subName, setSubName] = useState('');
  const [modal, setModal] = useState<'category' | 'subcategory' | null>(null);
  const [saving, setSaving] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [mutatingId, setMutatingId] = useState('');

  const load = async () => {
    if (!uid) return;
    setLoading(true); setError('');
    try {
      const [c, u, s] = await Promise.all([loadExpenseCategories(uid, true), loadExpenseCategoryUsage(uid), loadExpenseSubcategories(uid, undefined, true)]);
      setCats(c); setUsage(u); setSubs(s);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not load categories.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { void supabase.auth.getUser().then(({ data, error: authError }) => { if (authError || !data.user) { setError('Your signed-in session could not be resolved.'); setLoading(false); } else setUid(data.user.id); }); }, []);
  useEffect(() => { void load(); }, [uid]);

  const show = (message: string) => setNotice(message);
  const navigateToCategory = (categoryId: string) => onNavigate(`/expense-manager/transactions?categoryId=${encodeURIComponent(categoryId)}`);
  const navigateToSubcategory = (categoryId: string, subcategoryId: string) => onNavigate(`/expense-manager/transactions?categoryId=${encodeURIComponent(categoryId)}&subcategoryId=${encodeURIComponent(subcategoryId)}`);
  const saveCategory = async () => { const input = { ...form, name: form.name.trim() }; const validation = validateCategoryInput(input); if (validation) { setError(validation); return; } setSaving(true); setError(''); try { if (editing) await updateExpenseCategoryRecord(uid, editing.id, input); else await createExpenseCategoryRecord(uid, input); const wasEditing = Boolean(editing); setModal(null); setEditing(null); await load(); show(wasEditing ? 'Category updated' : 'Category created'); } catch (e) { setError(e instanceof Error ? e.message : 'Could not save category.'); } finally { setSaving(false); } };
  const saveSubcategory = async () => { const validation = validateSubcategoryInput(subName); if (validation) { setError(validation); return; } setSaving(true); setError(''); try { if (subEditing) await updateExpenseSubcategory(uid, subEditing.id, { name: subName.trim() }); else await createExpenseSubcategory(uid, { categoryId: subParent, name: subName.trim() }); const wasEditing = Boolean(subEditing); setModal(null); setSubEditing(null); setSubName(''); await load(); show(wasEditing ? 'Subcategory updated' : 'Subcategory created'); } catch (e) { setError(e instanceof Error ? e.message : 'Could not save subcategory.'); } finally { setSaving(false); } };
  const restoreDefaults = async () => { if (!window.confirm('Restore all missing or archived defaults? Custom categories and subcategories are preserved.')) return; setRestoring(true); setError(''); try { await restoreDefaultExpenseTaxonomy(uid); await load(); show('Default taxonomy restored'); } catch (e) { setError(e instanceof Error ? e.message : 'Could not restore defaults.'); } finally { setRestoring(false); } };
  const archiveCategory = async (category: ExpenseCategoryRecord) => { if (!window.confirm(`Archive “${category.name}”? Existing transactions remain intact.`)) return; setMutatingId(category.id); setError(''); try { await archiveExpenseCategory(uid, category.id); await load(); show('Category archived'); } catch (e) { setError(e instanceof Error ? e.message : 'Could not archive category.'); } finally { setMutatingId(''); } };
  const restoreCategory = async (category: ExpenseCategoryRecord) => { setMutatingId(category.id); setError(''); try { await restoreExpenseCategory(uid, category.id); await load(); show('Category restored'); } catch (e) { setError(e instanceof Error ? e.message : 'Could not restore category.'); } finally { setMutatingId(''); } };
  const deleteCategory = async (category: ExpenseCategoryRecord) => { if (!window.confirm(`Delete “${category.name}”? This permanently removes the category. Transactions, budgets, or subcategories that reference it must be removed first.`)) return; setMutatingId(category.id); setError(''); try { await deleteExpenseCategory(uid, category.id); await load(); show('Category deleted'); } catch (e) { setError(e instanceof Error ? e.message : 'Could not delete category.'); } finally { setMutatingId(''); } };
  const archiveSubcategory = async (subcategory: ExpenseSubcategoryRecord) => { if (!window.confirm(`Archive “${subcategory.name}”? Existing references remain intact.`)) return; setMutatingId(subcategory.id); setError(''); try { await archiveExpenseSubcategory(uid, subcategory.id); await load(); show('Subcategory archived'); } catch (e) { setError(e instanceof Error ? e.message : 'Could not archive subcategory.'); } finally { setMutatingId(''); } };
  const restoreSubcategory = async (subcategory: ExpenseSubcategoryRecord) => { setMutatingId(subcategory.id); setError(''); try { await restoreExpenseSubcategory(uid, subcategory.id); await load(); show('Subcategory restored'); } catch (e) { setError(e instanceof Error ? e.message : 'Could not restore subcategory.'); } finally { setMutatingId(''); } };
  const deleteSubcategory = async (subcategory: ExpenseSubcategoryRecord) => { if (!window.confirm(`Delete “${subcategory.name}”? This permanently removes the subcategory. Transactions or budgets that reference it must be removed first.`)) return; setMutatingId(subcategory.id); setError(''); try { await deleteExpenseSubcategory(uid, subcategory.id); await load(); show('Subcategory deleted'); } catch (e) { setError(e instanceof Error ? e.message : 'Could not delete subcategory.'); } finally { setMutatingId(''); } };

  const grouped = useMemo(() => ({ expense: cats.filter((category) => category.type === 'expense'), income: cats.filter((category) => category.type === 'income') }), [cats]);
  useOverlayBack(Boolean(modal), () => { if (saving) return false; setModal(null); return true; });
  if (loading) return <section className="expense-categories"><WorkSocialPremiumLoader title="Expense Categories" message="Loading your categories…" /></section>;
  const visible = (category: ExpenseCategoryRecord) => showArchived || !category.is_archived;

  return <section className="expense-categories">
    <style>{`.expense-categories{max-width:1120px;margin:auto;padding:4px 2px 110px;font-family:'Poppins',sans-serif;color:#111827;background:#FFFFFF}
.toolbar{display:flex;justify-content:space-between;gap:10px;align-items:center;margin-bottom:16px}
.toolbar p{margin:4px 0 0;color:#4B5563;font-size:11px}
.actions{display:flex;gap:7px;flex-wrap:wrap;align-items:center}
.btn{min-height:40px;padding:0 12px;border-radius:8px;border:1px solid #E5E7EB;background:#FFFFFF;color:#111827;font:inherit;font-size:12px;font-weight:800;cursor:pointer}
.btn:hover{border-color:#93C5FD;background:#F8F9FA}
.btn:focus-visible,.identity:focus-visible,.chevron:focus-visible,.subname:focus-visible,.addsub:focus-visible{outline:3px solid rgba(37,99,235,.2);outline-offset:2px}
.primary{background:#2563EB;color:#FFFFFF;border-color:#2563EB}
.primary:hover{background:#1D4ED8;border-color:#1D4ED8;color:#FFFFFF}
.toggle{display:flex;align-items:center;gap:7px;color:#374151;font-size:11px;font-weight:750}
.group{margin-top:22px}
.group h3{margin:0 0 9px;font-size:14px;font-weight:850;color:#111827}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.card{border:1px solid #E5E7EB;border-radius:12px;background:#FFFFFF;box-shadow:0 2px 8px rgba(17,24,39,.04);overflow:hidden}
.card.archived{opacity:.78}
.cardhead{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:13px}
.cardidentity{display:flex;align-items:center;gap:8px;min-width:0;flex:1}
.identity{display:flex;align-items:center;gap:10px;min-width:0;flex:1;border:0;background:transparent;padding:0;text-align:left;cursor:pointer;color:#111827}
.icon{width:44px;height:44px;display:grid;place-items:center;border-radius:10px;font-size:20px;flex:0 0 44px}
.name{font-size:13px;font-weight:850;color:#111827;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.meta{margin-top:3px;color:#4B5563;font-size:11px}
.chevron{width:34px;height:34px;flex:0 0 34px;border:1px solid #E5E7EB;border-radius:8px;background:#FFFFFF;color:#4B5563;cursor:pointer;font-size:16px;font-weight:800}
.chevron:hover{background:#EFF6FF;border-color:#BFDBFE;color:#1D4ED8}
.sublist{border-top:1px solid #E5E7EB;padding:8px 13px 12px;background:#F8F9FA}
.sub{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 6px;border-radius:8px}
.sub:hover{background:#EFF6FF}
.subname{min-width:0;flex:1;border:0;background:transparent;font-size:12px;font-weight:700;color:#374151;cursor:pointer;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:5px 0}
.addsub{margin-top:3px;border:0;background:transparent;color:#2563EB;cursor:pointer;font-size:11px;font-weight:800;padding:7px 2px}
.addsub:hover{color:#1D4ED8}
.state{text-align:center;padding:35px;border:1px dashed #E5E7EB;border-radius:12px;background:#F8F9FA;color:#4B5563;font-size:12px}
.error{margin:10px 0;padding:10px;border:1px solid #FECACA;border-radius:8px;background:#FEF2F2;color:#991B1B;font-size:12px;font-weight:700}
.notice{position:fixed;z-index:1300;left:50%;bottom:80px;transform:translateX(-50%);display:flex;align-items:center;gap:8px;padding:10px 12px 10px 15px;border:1px solid #BFDBFE;border-radius:999px;background:#EFF6FF;color:#1E40AF;font-size:11px;font-weight:750;box-shadow:0 4px 14px rgba(37,99,235,.10)}
.notice button{border:0;background:transparent;color:#1D4ED8;cursor:pointer;font-size:14px}
.backdrop{position:fixed;inset:0;z-index:1200;background:rgba(17,24,39,.42);display:grid;place-items:end center;padding:10px}
.modal{width:min(560px,100%);max-height:90vh;overflow:auto;background:#FFFFFF;border:1px solid #E5E7EB;border-radius:12px;padding:18px;box-sizing:border-box;box-shadow:0 12px 32px rgba(17,24,39,.12)}
.modal h3{margin:0;font-size:18px;color:#111827}
.field{display:grid;gap:6px;margin-top:13px}
.field label{font-size:12px;font-weight:800;color:#374151}
.field input{min-height:44px;border:1px solid #E5E7EB;border-radius:8px;padding:0 11px;background:#FFFFFF;color:#111827;font:inherit;font-size:14px}
.field input:focus{outline:3px solid rgba(37,99,235,.14);border-color:#2563EB}
.choices{display:grid;grid-template-columns:repeat(2,1fr);gap:7px}
.icons{display:grid;grid-template-columns:repeat(8,1fr);gap:5px}
.icons button{aspect-ratio:1;border:1px solid #E5E7EB;background:#FFFFFF;color:#111827;border-radius:8px;font-size:17px;cursor:pointer}
.icons button:hover{background:#EFF6FF;border-color:#93C5FD}
.colors{display:flex;gap:8px;flex-wrap:wrap}
.colors button{width:28px;height:28px;border:2px solid #E5E7EB;border-radius:50%;cursor:pointer}
.modalactions{display:flex;gap:7px;margin-top:16px}
.modalactions button{flex:1;min-height:45px;border-radius:8px;border:1px solid #E5E7EB;background:#FFFFFF;color:#111827;font:inherit;font-weight:800;cursor:pointer}
.modalactions button:hover{background:#F8F9FA}
.modalactions .save{background:#2563EB;color:#FFFFFF;border-color:#2563EB}
.modalactions .save:hover{background:#1D4ED8;border-color:#1D4ED8}
@media(max-width:760px){.grid{grid-template-columns:1fr}.toolbar{align-items:flex-start;flex-direction:column}.actions{width:100%}.btn{flex:1}.backdrop{padding:0}.modal{border-radius:12px 12px 0 0;padding:14px;max-height:94dvh}}`}</style>
    <div className="toolbar"><div><p>Real persistent categories and subcategories shared by Transactions and Budgets.</p></div><div className="actions"><label className="toggle"><input type="checkbox" checked={showArchived} onChange={(event) => setShowArchived(event.target.checked)} /> Show archived</label><button type="button" className="btn" onClick={() => void restoreDefaults()} disabled={restoring}>{restoring ? 'Restoring…' : 'Restore Default Categories'}</button><button type="button" className="btn primary" onClick={() => { setEditing(null); setForm(blank); setError(''); setModal('category'); }}>+ Add Category</button></div></div>
    {error && <div className="error" role="alert">{error}</div>}
    {(['expense', 'income'] as ExpenseCategoryType[]).map((type) => { const items = grouped[type].filter(visible); return <div className="group" key={type}><h3>{categoryTypeLabel(type)} categories</h3>{items.length === 0 ? <div className="state">{showArchived ? 'No categories.' : `No active ${type} categories.`}</div> : <div className="grid">{items.map((category) => { const list = subs.filter((subcategory) => subcategory.category_id === category.id && (showArchived || !subcategory.is_archived)); const transactionCount = usage[category.id]?.transactionCount ?? 0; const categoryActions = category.is_archived ? [{ label: 'Restore', onSelect: () => restoreCategory(category), disabled: mutatingId === category.id }, { label: 'Delete', onSelect: () => deleteCategory(category), destructive: true, disabled: category.is_default || mutatingId === category.id }] : [{ label: 'Edit', onSelect: () => { setEditing(category); setForm({ name: category.name, type: category.type, icon: category.icon || '✨', color: category.color || CATEGORY_COLOR_OPTIONS[0] }); setError(''); setModal('category'); } }, { label: 'Archive', onSelect: () => archiveCategory(category), disabled: mutatingId === category.id }, { label: 'Delete', onSelect: () => deleteCategory(category), destructive: true, disabled: category.is_default || mutatingId === category.id }]; return <article className={`card${category.is_archived ? ' archived' : ''}`} key={category.id}><div className="cardhead"><div className="cardidentity"><button type="button" className="identity" onClick={() => navigateToCategory(category.id)} aria-label={`View transactions for ${category.name}`}><span className="icon" style={{ background: `${category.color || '#2563eb'}12`, border: `1px solid ${category.color || '#2563eb'}30` }}>{category.icon || '✨'}</span><span><div className="name">{category.name}</div><div className="meta">{list.length} subcategories · {transactionCount} transactions{category.is_archived ? ' · Archived' : ''}</div></span></button><button type="button" className="chevron" onClick={() => setOpen((current) => ({ ...current, [category.id]: !current[category.id] }))} aria-label={`${open[category.id] ? 'Collapse' : 'Expand'} ${category.name} subcategories`} aria-expanded={Boolean(open[category.id])}>{open[category.id] ? '⌃' : '⌄'}</button></div><ExpenseEntityActionMenu label={`More actions for ${category.name}`} actions={categoryActions} /></div>{open[category.id] && <div className="sublist">{list.map((subcategory) => { const subActions = subcategory.is_archived ? [{ label: 'Restore', onSelect: () => restoreSubcategory(subcategory), disabled: mutatingId === subcategory.id }, { label: 'Delete', onSelect: () => deleteSubcategory(subcategory), destructive: true, disabled: subcategory.is_default || mutatingId === subcategory.id }] : [{ label: 'Edit', onSelect: () => { setSubEditing(subcategory); setSubParent(subcategory.category_id); setSubName(subcategory.name); setError(''); setModal('subcategory'); } }, { label: 'Archive', onSelect: () => archiveSubcategory(subcategory), disabled: mutatingId === subcategory.id }, { label: 'Delete', onSelect: () => deleteSubcategory(subcategory), destructive: true, disabled: subcategory.is_default || mutatingId === subcategory.id }]; return <div className="sub" key={subcategory.id}><button type="button" className="subname" onClick={() => navigateToSubcategory(category.id, subcategory.id)} aria-label={`View transactions for ${subcategory.name} in ${category.name}`}>{subcategory.name}{subcategory.is_archived ? ' · Archived' : ''}</button><ExpenseEntityActionMenu label={`More actions for ${subcategory.name}`} actions={subActions} /></div>; })}{!category.is_archived && <button type="button" className="addsub" onClick={() => { setSubEditing(null); setSubParent(category.id); setSubName(''); setError(''); setModal('subcategory'); }}>+ Add Subcategory</button>}</div>}</article>; })}</div>}</div>; })}
    {modal && <div className="backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setModal(null); }}><div className="modal" role="dialog" aria-modal="true" aria-labelledby="category-form-title"><h3 id="category-form-title">{modal === 'category' ? (editing ? 'Edit Category' : 'Add Category') : (subEditing ? 'Edit Subcategory' : 'Add Subcategory')}</h3>{modal === 'category' ? <><div className="field"><label htmlFor="expense-category-name">Name</label><input id="expense-category-name" autoFocus maxLength={80} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></div><div className="field"><label>Type</label><div className="choices">{(['expense', 'income'] as ExpenseCategoryType[]).map((categoryType) => <button type="button" className="btn" key={categoryType} onClick={() => setForm({ ...form, type: categoryType })}>{form.type === categoryType ? '✓ ' : ''}{categoryTypeLabel(categoryType)}</button>)}</div></div><div className="field"><label>Icon</label><div className="icons">{CATEGORY_ICON_OPTIONS.map((icon) => <button type="button" key={icon} aria-label={`Choose ${icon} icon`} onClick={() => setForm({ ...form, icon })}>{icon}</button>)}</div></div><div className="field"><label>Color</label><div className="colors">{CATEGORY_COLOR_OPTIONS.map((color) => <button type="button" key={color} aria-label={`Choose ${color}`} onClick={() => setForm({ ...form, color })} style={{ background: color, outline: form.color === color ? '3px solid rgba(15,23,42,.2)' : undefined }} />)}</div></div></> : <div className="field"><label htmlFor="expense-subcategory-name">Name</label><input id="expense-subcategory-name" autoFocus maxLength={80} value={subName} onChange={(event) => setSubName(event.target.value)} /></div>}<div className="modalactions"><button type="button" onClick={() => setModal(null)} disabled={saving}>Cancel</button><button type="button" className="save" onClick={() => void (modal === 'category' ? saveCategory() : saveSubcategory())} disabled={saving}>{saving ? 'Saving…' : 'Save'}</button></div></div></div>}
    {notice && <div className="notice" role="status">{notice}<button type="button" aria-label="Dismiss notification" onClick={() => setNotice('')}>×</button></div>}
  </section>;
}
