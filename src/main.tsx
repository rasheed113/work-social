import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { InstallPrompt } from './app/components/InstallPrompt';
// @ts-ignore Vite handles CSS side-effect imports at build time.
import './app/styles.css';
import './app/install-prompt.css';
import './app/auth-premium.css';
import './app/worker-diary-responsive.css';
import './app/worker-header-alignment.css';
import './features/worker/finance-premium.css';
import './features/worker/settings-premium.css';
import './app/social-navigation-compact.css';
import './features/expense-manager/reports-premium.css';
import './features/expense-manager/transactions-filter-premium.css';
import './features/expense-manager/transactions-filter-popover.css';
import './features/expense-manager/transactions-filter-popover';
import './features/expense-manager/overview-collapsible.css';
import './features/expense-manager/overview-collapsible';
import './features/contractor/team-finance-progress.css';
import './features/contractor/team-work-compact.css';
import './features/contractor/contractor-overview-team-intelligence-premium.css';
import './features/contractor/contractor-overview-colorful-premium.css';
import './app/premium-visual-unification.css';
import './app/universal-components.css';
import './app/design-tokens.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <>
      <App />
      <InstallPrompt />
    </>
  </StrictMode>,
);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').catch(() => {
      // App remains usable if service-worker registration is unavailable.
    });
  });
}
