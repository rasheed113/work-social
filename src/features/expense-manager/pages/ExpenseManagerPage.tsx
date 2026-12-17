import type { ExpenseManagerSection } from '../components/ExpenseManagerNavigation';
import { ExpenseManagerNavigation } from '../components/ExpenseManagerNavigation';
import { ExpenseOverviewDashboard } from '../components/ExpenseOverviewDashboard';
import '../data/expenseManagerPreferences';
import { ExpenseActivityPage } from './ExpenseActivityPage';
import { ExpenseManagerSettingsPage } from './ExpenseManagerSettingsPage';
import { ExpenseTransactionsPage } from './ExpenseTransactionsPage';
import { ExpenseAccountsPage } from './ExpenseAccountsPage';
import { ExpenseCategoriesPage } from './ExpenseCategoriesPage';
import { ExpenseBudgetsPage } from './ExpenseBudgetsPage';
import { ExpenseReportsPage } from './ExpenseReportsPage';

const sectionCopy: Record<ExpenseManagerSection, { title: string; description: string }> = {
  overview: { title: 'Financial Overview', description: 'See your position, spending, accounts, budgets, and recent activity.' },
  transactions: { title: 'Transactions', description: 'Record, review, edit, and delete your financial transactions.' },
  accounts: { title: 'Accounts', description: 'Manage money locations and balances from your persisted activity.' },
  categories: { title: 'Categories', description: 'Organize expense and income transactions with your categories.' },
  budgets: { title: 'Budgets', description: 'Set monthly limits and track real spending against each budget.' },
  reports: { title: 'Reports', description: 'Review spending, income, activity, trends, and budget performance.' },
  activity: { title: 'Activity', description: 'Review real persisted financial activity across flexible periods.' },
  settings: { title: 'Overview Settings', description: 'Personalize your Expense Manager dashboard.' },
};

function sectionFromPath(pathname: string): ExpenseManagerSection {
  if (pathname === '/expense-manager') return 'overview';
  if (pathname === '/expense-manager/transactions') return 'transactions';
  if (pathname === '/expense-manager/accounts') return 'accounts';
  if (pathname === '/expense-manager/categories') return 'categories';
  if (pathname === '/expense-manager/budgets') return 'budgets';
  if (pathname === '/expense-manager/reports') return 'reports';
  if (pathname === '/expense-manager/activity') return 'activity';
  if (pathname === '/expense-manager/settings') return 'settings';
  return 'overview';
}

interface ExpenseManagerPageProps { pathname: string; onNavigate: (path: string) => void; }

export function ExpenseManagerPage({ pathname, onNavigate }: ExpenseManagerPageProps) {
  const isActivity = pathname === '/expense-manager/activity';
  const isSettings = pathname === '/expense-manager/settings';
  const section = sectionFromPath(pathname);
  const isAccounts = section === 'accounts';
  const copy = isActivity
    ? { title: 'Activity', description: 'Review real persisted financial activity across flexible periods.' }
    : isSettings
      ? { title: 'Overview Settings', description: 'Personalize your Expense Manager dashboard.' }
      : sectionCopy[section];

  return <main className={`expense-manager-page${isSettings ? ' expense-manager-page--settings' : ''}${isAccounts ? ' expense-manager-page--accounts' : ''}`}>
    <style>{`
      .expense-manager-page{min-height:100%;width:100%;max-width:100%;min-width:0;box-sizing:border-box;overflow-x:hidden;padding:0 10px max(82px,env(safe-area-inset-bottom));background:#FFFFFF;color:#111827;font-family:'Poppins',sans-serif}
      .expense-manager-page *,.expense-manager-page *::before,.expense-manager-page *::after{box-sizing:border-box}
      .expense-manager-page img,.expense-manager-page svg,.expense-manager-page canvas{max-width:100%}
      .expense-manager-page table{max-width:100%;border-collapse:collapse}
      .expense-manager-page input,.expense-manager-page select,.expense-manager-page textarea,.expense-manager-page button{max-width:100%;font:inherit}
      .expense-manager-page input,.expense-manager-page select,.expense-manager-page textarea{min-width:0}
      .expense-manager-page :where([class*="__toolbar"],[class*="__filters"],[class*="__grid"],[class*="__row"]){min-width:0;max-width:100%}
      .expense-manager-page :where([class*="__panel"],[class*="__card"],[class*="__list"],[class*="__table"]){max-width:100%}
      .expense-manager-page :where(p,.expense-manager-page__description){overflow-wrap:break-word}
      .expense-manager-page__hero{width:min(1120px,100%);margin:0 auto;padding:10px 2px 12px}
      .expense-manager-page__eyebrow{display:inline-flex;align-items:center;min-height:24px;padding:0 8px;border:1px solid #BFDBFE;border-radius:999px;background:#EFF6FF;color:#2563EB;font-size:9px;font-weight:800;letter-spacing:.11em;text-transform:uppercase}
      .expense-manager-page__title{margin:7px 0 4px;font-size:clamp(23px,6vw,42px);line-height:1.06;letter-spacing:-.045em;font-weight:850;color:#111827}
      .expense-manager-page__description{max-width:680px;margin:0;color:#4B5563;font-size:12px;line-height:1.45;font-weight:500}
      .expense-manager-page--accounts .expense-manager-page__hero{position:relative;width:min(1120px,100%);margin-bottom:5px;padding:14px 16px 15px;border:1px solid #E5E7EB;border-radius:12px;background:#FFFFFF;box-shadow:0 2px 8px rgba(17,24,39,.04);overflow:hidden;isolation:isolate}
      .expense-manager-page--accounts .expense-manager-page__hero::before,.expense-manager-page--accounts .expense-manager-page__hero::after{content:none}
      .expense-manager-page--accounts .expense-manager-page__eyebrow,.expense-manager-page--accounts .expense-manager-page__title,.expense-manager-page--accounts .expense-manager-page__description{position:relative;z-index:1}
      .expense-manager-page--accounts .expense-manager-page__eyebrow{border-color:#BFDBFE;background:#EFF6FF;color:#2563EB;box-shadow:none;text-shadow:none}
      .expense-manager-page--accounts .expense-manager-page__title{ text-shadow:none;letter-spacing:-.045em}
      .expense-manager-page--accounts .expense-manager-page__description{max-width:720px;color:#4B5563;text-shadow:none}
      .expense-manager-page--settings .expense-manager-page__hero{position:relative;width:min(1120px,100%);margin-bottom:4px;padding:14px 16px 15px;border:1px solid #E5E7EB;border-radius:12px;background:#FFFFFF;box-shadow:0 2px 8px rgba(17,24,39,.04);overflow:hidden}
      .expense-manager-page--settings .expense-manager-page__hero::after{content:none}
      .expense-manager-page--settings .expense-manager-page__eyebrow,.expense-manager-page--settings .expense-manager-page__title,.expense-manager-page--settings .expense-manager-page__description{position:relative;z-index:1}
      .expense-manager-page--settings .expense-manager-page__title{text-shadow:none}
      .expense-manager-page .expense-account-card{padding:11px 12px;border:1px solid #E5E7EB;border-radius:12px;background:#FFFFFF;box-shadow:0 2px 8px rgba(17,24,39,.04);transition:transform .16s ease,box-shadow .16s ease,border-color .16s ease}
      .expense-manager-page .expense-account-card:hover{transform:translateY(-1px);border-color:#BFDBFE;box-shadow:0 4px 12px rgba(17,24,39,.06)}
      .expense-manager-page .expense-account-card__top{gap:8px}
      .expense-manager-page .expense-account-card__identity{gap:8px}
      .expense-manager-page .expense-account-card__icon{width:36px;height:36px;flex-basis:36px;border-radius:8px;font-size:18px}
      .expense-manager-page .expense-account-card__name{font-size:14px;letter-spacing:-.01em;color:#111827}
      .expense-manager-page .expense-account-card__type{margin-top:3px;font-size:10px;letter-spacing:.075em;color:#4B5563}
      .expense-manager-page .expense-account-card__balance-label{margin-top:12px;font-size:10px;letter-spacing:.09em;color:#4B5563}
      .expense-manager-page .expense-account-card__balance{margin-top:3px;font-size:clamp(20px,3vw,25px);letter-spacing:-.04em;color:#111827}
      .expense-manager-page .expense-account-card__meta{margin-top:10px;padding-top:9px;border-top:1px solid #E5E7EB;font-size:11px;color:#374151}
      .expense-manager-page .expense-accounts__grid{gap:9px}
      @media(min-width:980px){.expense-manager-page .expense-accounts__grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
      @media(max-width:767px){.expense-manager-page .expense-account-card{padding:11px 12px}.expense-manager-page .expense-account-card__balance{font-size:21px}}
      @media(min-width:768px){.expense-manager-page{padding-left:18px;padding-right:18px}.expense-manager-page__hero{padding-top:18px;padding-bottom:16px}.expense-manager-page--accounts .expense-manager-page__hero{padding:15px 18px 16px}}
      @media(max-width:767px){.expense-manager-page{padding-left:8px;padding-right:8px;padding-bottom:max(84px,calc(env(safe-area-inset-bottom) + 76px))}.expense-manager-page__hero{padding:8px 4px 7px}.expense-manager-page__eyebrow{display:none}.expense-manager-page__title{margin:0;font-size:21px;line-height:1.15;letter-spacing:-.03em}.expense-manager-page__description{display:none}.expense-manager-page--accounts .expense-manager-page__hero{padding:12px 13px 13px;border-radius:12px;margin-bottom:4px}.expense-manager-page--accounts .expense-manager-page__eyebrow{display:inline-flex;min-height:21px;padding:0 7px;font-size:8px}.expense-manager-page--accounts .expense-manager-page__title{margin:6px 0 3px;font-size:25px;line-height:1.08;letter-spacing:-.045em}.expense-manager-page--accounts .expense-manager-page__description{display:block;max-width:92%;font-size:10px;line-height:1.45}.expense-manager-page--accounts .expense-manager-page__hero::before,.expense-manager-page--accounts .expense-manager-page__hero::after{content:none}}
      @media(max-width:380px){.expense-manager-page{padding-left:6px;padding-right:6px}.expense-manager-page__hero{padding-top:6px;padding-bottom:6px}.expense-manager-page__title{font-size:20px}.expense-manager-page--accounts .expense-manager-page__hero{padding:10px 11px 11px}.expense-manager-page--accounts .expense-manager-page__title{font-size:23px}}
      @media(prefers-reduced-motion:reduce){.expense-manager-page *,.expense-manager-page *::before,.expense-manager-page *::after{scroll-behavior:auto!important;transition-duration:.01ms!important;animation-duration:.01ms!important;animation-iteration-count:1!important}}
    `}</style>
    <ExpenseManagerNavigation pathname={pathname} onNavigate={onNavigate} />
    <section className="expense-manager-page__hero" aria-labelledby="expense-manager-title"><span className="expense-manager-page__eyebrow">Expense Manager</span><h1 id="expense-manager-title" className="expense-manager-page__title">{copy.title}</h1><p className="expense-manager-page__description">{copy.description}</p></section>
    {isActivity ? <ExpenseActivityPage onNavigate={onNavigate} /> : isSettings ? <ExpenseManagerSettingsPage onNavigate={onNavigate} /> : section === 'overview' ? <ExpenseOverviewDashboard onNavigate={onNavigate} /> : section === 'transactions' ? <ExpenseTransactionsPage onNavigate={onNavigate} /> : section === 'accounts' ? <ExpenseAccountsPage onNavigate={onNavigate} /> : section === 'categories' ? <ExpenseCategoriesPage onNavigate={onNavigate} /> : section === 'budgets' ? <ExpenseBudgetsPage onNavigate={onNavigate} /> : <ExpenseReportsPage onNavigate={onNavigate} />}
  </main>;
}
