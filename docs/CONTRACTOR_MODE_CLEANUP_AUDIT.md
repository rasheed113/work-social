# Contractor Mode Cleanup — P1 Source Audit

> Historical baseline note: the route inventory below records PR #306 as open/unmerged at the time of the original P1 audit. PR #306 was subsequently merged into `main` at `8c891b44e650a49f0a7c1026956347721dc7b6fe`. P2 re-audited the merged source and implemented the resulting approved cleanup in this same PR #307.

**Audit date:** 2026-12-25  
**Repository:** `rasheed113/work-social`  
**Audit baseline:** `main` at `7d93d0af4863b23a7c0971d9df224a27d6facd09`  
**Audit branch:** `docs/contractor-mode-p1-audit`  
**Status:** Source inventory and first-pass route/dependency audit recorded. Runtime, browser, and Android verification are pending.

## 1. Scope and guardrails

This is an audit-only pass. No application code, route, styling, database schema, migration, RLS policy, RPC, production data, or deployment was changed.

The approved cleanup target from the user is:

### Keep
- Contractor Overview.
- Contractor Settings.
- Team Setup workflow (Create Team, launched from Overview).
- Contractor Team Dashboard, with Add Entry inside that dashboard.
- Team Workers Dashboard.
- Team Finance.
- Team Payment Distribution as a nested Team Finance view.
- Team Members as a workflow inside Team Workers Dashboard.
- Team Settings.
- Contractor Trash.

### Remove as standalone screens/routes
- Operational Dashboard.
- Contractor Personal Dashboard (unscoped account-level screen only).
- Contractor Finance (standalone account-level screen only).
- Team Worker Overview.

### No-team rule
A contractor with no owned team should land on Contractor Overview, with Create Team / Team Setup prominent and Contractor Settings available. The standalone Operational Dashboard and Contractor Finance must not remain accessible as alternate account-level workspaces. Team-scoped screens must continue to validate ownership and selected team context.

### Preserve
- Team-scoped Contractor Team Dashboard and its Add Entry action.
- Contractor Trash, Team Work Trash, and Team Payment Distribution Trash as separate data lifecycles.
- All work entries, payment history, calculations, RPCs, authorization, RLS, database tables, and existing records.
- Empty-team deletion safeguards.
- Contractor Account Setup fields as an account-settings/onboarding sub-flow; it is not the same workflow as creating a team.

Explore is an audit/discoverability inventory in PR #306, not currently part of the agreed final keep list. Do not assume it must remain as a permanent product screen.

## 2. Source baseline and branch separation

- Verified current `main`: `7d93d0af4863b23a7c0971d9df224a27d6facd09`.
- PR #306 is still open, Draft, and unmerged. Its latest verified head during this audit is `e0ac69f02ad94e16906cf10efb80b460062a373f` on `feat/account-language-engine`.
- The visible Explore page belongs to PR #306's branch. `ContractorExplorePage.tsx` is not present on the audited `main` baseline.
- PR #306's ContractorAccountPage adds `view=explore`, `view=create-team`, and `view=entry` branches that are not present in the current `main` version. The audit therefore records both main and the PR #306 preview-only routes. This cleanup audit does not modify PR #306.
- Any later implementation must start from the then-latest verified `main` and reconcile the PR state first. Do not revive or repurpose an old branch.

## 3. Actual route-to-component map

Contractor views are query-selected inside `src/features/contractor/pages/ContractorAccountPage.tsx`; they are not separate top-level pathname routes. The app shell routes `/work/contractor` through `src/app/Router.tsx`.

| Query / entry | Actual source component | Current behavior | P1 disposition |
|---|---|---|---|
| `view=overview` (default) | `ContractorOverviewPage` | All-team overview, intelligence, team list, create-team workflow, empty/loading/error states. | Keep as central home. |
| `view=dashboard` | `ContractorDashboardPage` | Operational Dashboard; calls the same `get_contractor_overview_phase4` RPC as Overview and repeats team-level KPIs/progress. | Remove standalone route and page. |
| `view=entry` (PR #306 only) | `ContractorPersonalDashboard` without team context | Opens an unscoped account-level personal work dashboard with New Entry. | Remove this standalone mode/route. Do not remove team-scoped New Entry. |
| `view=finance` | `ContractorFinancePage` | Standalone account-level Stage 2 finance, with `p_team_id=null`; optional team query support also exists in the component. | Remove standalone account-level screen/route; preserve shared backend functions and any remaining consumers. |
| `view=settings` | `ContractorAccountPage` settings section | Shows contractor identity/configuration and Account Mode Switch; Edit Contractor Setup opens `view=setup`. | Keep. Verify its Overview entry point; current inspected Overview header does not expose a Settings button. |
| `view=setup` | `ContractorAccountPage` setup form | Commission-based choice, work types, Works With, business name; upserts `contractor_accounts`. | Preserve as account setup/edit sub-flow; do not confuse with Team Setup. |
| `view=create-team` (PR #306 only) | `ContractorOverviewPage` with initial Create Team modal | Opens the existing Create Team workflow. | Keep the workflow; no separate page needed. |
| `view=explore` (PR #306 only) | `ContractorExplorePage` | Source inventory that lists current account/team routes. | Audit utility only; not in final product keep list unless separately approved. |
| `view=trash`; also `/work/trash` in contractor mode | `ContractorPersonalDashboard` with `initialTrashOpen` | Contractor work-entry trash, restore, and permanent removal. | Keep Contractor Trash behavior; split/rehome it safely if the personal dashboard component is simplified. |
| `view=team-dashboard&team=N` | `ContractorPersonalDashboard` with `teamNumber` | Contractor-side team dashboard, work entry creation/edit/delete, period history, commission, and team-scoped contractor work records. | Keep. Add Entry remains inside this dashboard. |
| `view=team-work&team=N` | `ContractorTeamPage` + `ContractorAddMembersWorkflow` | Team Workers Dashboard: worker-submitted work, totals/history, reports, team work trash, members and invitation workflows. | Keep. |
| `view=team&team=N` | Same as `view=team-work` | Legacy alias renders the same Team Workers Dashboard and member workflow. | Remove alias only after updating all back links and callers to the canonical route. |
| `view=team-detail&team=N` | `ContractorTeamDetailPage` | Team drill-down with taken/completed/remaining totals and worker-level completed-output detail. | Remove standalone Team Worker Overview. Audit its unique information before deciding whether any summary belongs in Team Workers Dashboard. |
| `view=team-finance&team=N` | `ContractorTeamFinanceByNumber` wrapper → `ContractorTeamFinancePage` | Team-scoped worker payable, paid, advance, due, worker payment/work history, and payment mutation workflows. | Keep. |
| `view=team-settings&team=N` | `ContractorTeamSettingsPage` | Team name/ID/purpose/created date and workspace navigation. | Keep; current page is mostly read-only and its navigation needs cleanup. |
| `section=payment-distribution` on Team Finance | `TeamPaymentDistributionPanel` nested inside `ContractorTeamFinancePage` | Company receipts, worker payment distributions, history, remaining balance, edits/deletes, and its own trash lifecycle. | Keep as a nested Team Finance view, not a separate route. |

## 3A. Shared Contractor navigation audit

**Source:** `src/features/worker/components/WorkerNavigation.tsx`

- Account-level Contractor navigation currently contains Overview, Dashboard, Finance, and Settings. The Dashboard and Finance destinations point to the two standalone screens approved for removal. Keep Overview and Settings; remove the account-level Dashboard and Finance items.
- Team-context navigation currently contains Overview → `view=team-detail`, Dashboard → `view=team-work`, Finance → `view=team-finance`, and Settings → `view=team-settings`.
- The team navigation's Overview destination is the Team Worker Overview being removed. Rewire it to the retained Contractor Team Dashboard (`view=team-dashboard`) so both required dashboards remain reachable: Overview = Contractor Team Dashboard; Dashboard = Team Workers Dashboard.
- `isActive()` currently treats `team-dashboard` as an alias of `team-work` for the Dashboard tab. This active-state alias must be revised when the two dashboards receive distinct destinations.
- `contractorTeamNumber()` currently recognizes `team`, `team-work`, and `team-detail` aliases. Remove `team-detail` and legacy `team` from this resolver only after all callers/back links are updated.
- Contractor Settings is already available in the persistent account-level navigation bar through `view=settings`; do not add a duplicate settings page or duplicate control merely because the Overview header itself does not show it.
- Team Settings and Team Finance back destinations currently use the legacy `view=team` alias. They must be redirected to the canonical retained Team Workers Dashboard route when the alias is retired.
- Contractor Team Dashboard's own New Entry button is inside `ContractorPersonalDashboard` and must remain available. The separate account-level `view=entry` destination must not be confused with it.

## 4. Contractor Overview audit

**Source:** `src/features/contractor/pages/ContractorOverviewPage.tsx`

- Loads the all-team payload through `get_contractor_overview_phase4`.
- Renders overall taken/completed/remaining work, team counts, priority team, team cards, and recent activity.
- Includes `ContractorSmartAttention`, `ContractorWorkIntelligence`, `ContractorTeamWorkerIntelligence`, and `ContractorOverviewFinanceIntelligence`.
- Create Team is a modal workflow embedded in Overview.
- Empty-team state currently reports “No teams yet”; source still renders the Overview intelligence sections around that state.
- Team cards have two explicit actions: `team-dashboard` (Contractor Team Dashboard) and `team-work` (Team Workers Dashboard).
- `ContractorAccountPage` also attaches a click handler to the `.co-team` card and routes card-surface clicks to `team-detail`. Removing Team Worker Overview requires replacing this card-surface destination; otherwise the cards will retain a dead route.
- In the PR #306 source, Overview header actions are Personal Dashboard, Explore, and My Teams. Contractor Settings is already exposed by the persistent Contractor navigation bar in `WorkerNavigation.tsx`; the header does not need a duplicate Settings button.
- Overview's embedded Finance Intelligence is an all-team summary, not the standalone Contractor Finance page. It calls `get_contractor_overview_finance_intelligence`; Smart Attention also reads `get_contractor_stage2_finance_summary({p_team_id:null})`. Since Overview is explicitly retained, do not remove these RPCs or silently remove the Overview summary during screen cleanup without a separate product decision.
- The Finance Intelligence component currently uses a dark full-card surface, which conflicts with the approved light Work Social design direction. Record for later UI work; do not change it during this audit.

## 5. Team Setup and Add Entry workflows

### Team Setup / Create Team

**Source:** `src/features/contractor/components/ContractorCreateTeamWorkflow.tsx`

- Opens from Overview via the `work-social:create-team` event; PR #306 also supports `view=create-team` as a deep-link entry.
- Requires Team Name and Team Purpose.
- Inserts into `contractor_teams` with `leader_profile_id`, `name`, and `purpose`; returns the numeric Team ID.
- Success state shows the ID and Copy Team ID / Done actions.
- The current workflow does not notify the parent Overview to refresh its team list or navigate to the newly created Team Workspace after success. This must be addressed in the planned Team Setup modification.
- The modal currently uses a dark surface despite the approved light UI system.
- It uses a MutationObserver to hijack the first Create Team button inside the legacy `.contractor-dashboard` DOM. This legacy DOM hook should be removed when Operational Dashboard is removed; use direct component wiring instead.

### Add Entry

**Source:** `ContractorPersonalDashboard.tsx`, `ContractorNewEntryModal.tsx`, `ContractorEntryEditModal.tsx`

- The team-scoped Contractor Team Dashboard already owns the New Entry action and modal.
- The PR #306 `view=entry` item opens the unscoped account-level personal dashboard, not the team-scoped dashboard. It is not the Add Entry workflow the final architecture needs.
- Remove the separate unscoped Add Entry route. Preserve the team-scoped Add Entry button, form validation, edit flow, delete flow, and existing calculation/persistence path.

## 6. Team Workers Dashboard, members, and trash

**Sources:** `ContractorTeamPage.tsx`, `ContractorAddMembersWorkflow.tsx`, `ContractorTeamTrash.tsx`

Team Workers Dashboard includes:
- Team identity and Team ID.
- Today / weekly / monthly / lifetime Team Work totals and history dialogs.
- Worker-submitted Team Work entries.
- Original-entry version lookup for edited entries.
- Report-this-entry form and report status.
- Move-to-Contractor-Trash action.
- Team Work Trash with detail, restore, permanent-removal confirmation, and worker dispute context.
- Add Members search/invitation workflow and existing-member/pending-invitation management.

### Wiring issue

- `ContractorTeamPage` has local `membersOpen` / `addMembersOpen` state and placeholder panel markup.
- The sibling `ContractorAddMembersWorkflow` separately uses a MutationObserver and native capture listeners to intercept `.ctd-add` and `.ctd-action` buttons, stop propagation, and open the real Add Members / My Team Members dialogs.
- This creates duplicate placeholder state and fragile DOM-level wiring. P1 recommendation: retain the real search/invite/member/remove workflows, remove duplicate placeholder markup, and connect the real workflow through explicit React props/callbacks. Do not remove member functionality.
- Explore's Team Members item currently opens `view=team-work` only; it does not open the members dialog directly.

### Distinct trash lifecycles — all must remain

1. Contractor Trash: `contractor_work_entry_trash`, exposed through `view=trash`; restore and permanent remove via `restore_contractor_work_entry_from_trash` and `permanently_delete_contractor_work_entry_from_trash`.
2. Team Work Trash: worker-submitted team work entries, exposed inside Team Workers Dashboard through `ContractorTeamTrash`; uses `get_worker_team_work_trash`, `restore_contractor_team_work_entry`, and `permanently_remove_contractor_team_work_entry`.
3. Team Payment Distribution Trash: receipts/distributions/worker-payment history exposed inside Team Payment Distribution; uses its own list/restore/permanent-delete RPCs.

These are not interchangeable screens or a single trash table. Preserve all three.

### Trash reachability risk

- The persistent Contractor navigation bar has no Trash item.
- The current account-level Trash entry point is the Trash button inside the unscoped Contractor Personal Dashboard; the `view=trash` route opens that same component with its trash overlay initially open.
- Removing the unscoped Personal Dashboard without first extracting the Trash UI and adding a retained entry point would orphan Contractor Trash. This is a required sequencing constraint.
- The team-scoped Contractor Team Dashboard also has a Trash button, but it filters to that team. It must not be used as a replacement for account-level Contractor Trash.

## 7. Team Finance and Payment Distribution

### Team Finance

**Source:** `src/features/contractor/pages/ContractorTeamFinancePage.tsx`

- Resolves team context with `get_contractor_team_finance_context`.
- Loads team-scoped summary and worker rows.
- Supports Today / Week / Month / All filters.
- Worker detail supports payment and work histories.
- Payment workflow selects real payable attribution, records payment, and handles edit/delete with result/error feedback.
- Uses team-ID-scoped RPCs. It must not fall back to account-wide Contractor Overview finance when team context fails.

### Team Payment Distribution

**Source:** `src/features/contractor/pages/TeamPaymentDistributionPanel.tsx`, mounted by `ContractorTeamFinancePage`.

- It is a nested view selected by query parameter `section=payment-distribution`.
- Includes company receipts, worker distributions, balance/history cards, pagination, edit/delete, and a separate payment-distribution trash/restore/permanent-delete flow.
- Explore's current Team Payment Distribution item calls the same `team-finance` route without setting `section=payment-distribution`; therefore it opens Team Finance root, not the requested nested panel. This is a confirmed source-level wiring defect.
- Keep both Team Finance and Payment Distribution; they represent different team finance workflows.

## 8. Team Worker Overview and Team Settings

### Team Worker Overview

**Source:** `src/features/contractor/pages/ContractorTeamDetailPage.tsx`

- Uses `get_contractor_team_detail`.
- Shows team taken/completed/remaining pieces and amounts, completion percentage, worker count, and per-worker completed pieces/amount and active-entry count.
- Has buttons to Contractor Team Dashboard and Team Workers Dashboard.
- Its per-worker completion and taken-work summary are not identical to the worker-entry list. The screen is approved for removal, but any metrics the user still needs should be deliberately relocated to Team Workers Dashboard or the Overview team summary; do not retain a hidden duplicate route or silently change calculations.
- The Overview card click handler currently opens this screen. Rewire card clicks to a retained Team Workspace destination.

### Team Settings

**Source:** `src/features/contractor/pages/ContractorTeamSettingsPage.tsx`

- Current page is read-only: team name, numeric ID, purpose, creation date, plus Team Dashboard and Exit Team actions.
- It currently has no edit controls for team name or purpose.
- Exit Team routes to `view=dashboard` (the Operational Dashboard scheduled for removal); Back routes to the legacy `view=team` alias.
- Keep Team Settings, but update its exit/back destinations and define the actual settings controls during implementation. Do not invent team-edit behavior until the existing schema/RPC/permissions path is traced.

## 9. Account settings and no-team behavior

- `view=settings` is the Contractor Account Settings surface; it displays contractor ID, commission mode, work types, Works With, business name, and Account Mode Switch.
- Its Edit Contractor Setup button opens `view=setup`, which upserts `contractor_accounts`.
- This is separate from Team Setup (Create Team). Keep the contractor account setup/edit capability as a sub-flow.
- Current `ContractorAccountPage` dispatch checks only whether the contractor account exists; it does not check whether the contractor owns at least one team before dispatching `view=dashboard` or `view=finance`. Therefore those standalone screens can currently be opened by direct query URL even when the contractor has no team. Removing their routes must also remove these direct-link paths.
- Team-scoped routes use team number/context lookups and owner-scoped queries/RPCs. Preserve those ownership checks.
- Contractor Trash remains accessible independently of a current team; do not gate it behind team existence.
- The user-approved no-team home is Contractor Overview with Team Setup prominent and Contractor Settings available. The separate Operational Dashboard and Contractor Finance are not valid no-team destinations.

## 10. Backend and data dependencies (read-only source map)

The audit located these backend contracts. This list is not permission to modify them.

| Workflow | Main source dependency |
|---|---|
| Contractor Overview / Operational Dashboard | `get_contractor_overview_phase4` |
| Overview Work Intelligence | `get_contractor_work_intelligence_phase2` |
| Overview Team Worker Intelligence | `get_contractor_overview_team_worker_intelligence` |
| Overview Finance Intelligence | `get_contractor_overview_finance_intelligence`; Smart Attention also calls `get_contractor_stage2_finance_summary(p_team_id:null)` |
| Team Worker Overview | `get_contractor_team_detail` |
| Contractor account | `profiles`, `contractor_accounts`; account mode persistence helpers |
| Team Setup | insert into `contractor_teams` |
| Contractor Team Dashboard | `contractor_work_entries`; team context and Stage 2 finance RPCs where applicable |
| Team Workers Dashboard | `get_contractor_team_work_totals`, `get_contractor_team_work_entries`, entry version/report/trash RPCs |
| Team Members | `contractor_teams`, `contractor_team_members`, `contractor_team_invitations`, `profiles`; search/invite/status/remove RPCs |
| Team Finance | `get_contractor_team_finance_context`, team-ID summary/workers/detail/history/payable RPCs, record/edit/delete worker-payment RPCs |
| Team Payment Distribution | `get_contractor_team_payment_distribution_summary`, workers/history, record/update/delete company receipt and distribution RPCs, payment-distribution trash RPCs |
| Contractor Trash | `contractor_work_entry_trash`, restore/permanent-delete RPCs |
| Team Work Trash | `get_worker_team_work_trash`, restore and permanent-remove team work RPCs |
| Team deletion | `delete_contractor_team_empty` |

Relevant migration families include Contractor account/team foundations, team work visibility/report/trash, Contractor Overview phases 3/4, Stage 2 finance, team finance, Contractor Trash lifecycle, and Team Payment Distribution plus its trash lifecycle. No migration was applied or changed during this audit.

## 10A. First-pass database ownership and permission invariants

Read-only inspection of the relevant migration definitions found these invariants to preserve:

- `contractor_teams` stores `leader_profile_id`; its RLS owner policies compare that value to `auth.uid()`. Team creation must continue to bind the authenticated contractor as leader.
- Team Finance context resolution (`get_contractor_team_finance_context`) checks the requested team against `leader_profile_id = auth.uid()`. Team-ID finance RPCs are granted to authenticated users and must continue to enforce the team context; do not replace them with unscoped account-wide calls.
- Team Payment Distribution receipt and distribution mutations explicitly check that the authenticated user owns the requested team. Distribution also verifies the worker belongs to that team. Its tables have RLS enabled and direct table grants revoked; RPCs are the authorized mutation surface.
- Team Payment Distribution trash listing, restore and permanent removal check team ownership. Permanent removal has separate branches for receipt, distribution and worker-payment records; do not combine these trash types or bypass their lifecycle functions.
- Contractor Trash restore requires authentication, locks the trash record during restore, and validates team ownership when the record is team-scoped. Permanent removal is authenticated and scoped to the contractor's own trash record.
- Team Work Trash and dispute functions distinguish contractor-owner actions from worker-member actions. Contractor-side trash/restore/permanent removal checks the team leader; worker-side restore/trash checks worker identity and active team membership. The payable synchronization and dispute-resolution behavior must remain intact.
- The empty-team delete path is guarded by `delete_contractor_team_empty`; do not replace it with direct deletion or weaken its empty-team checks.

This is a first-pass migration-source review, not a live production policy audit. No Supabase query, migration apply, policy edit, or production data operation was performed. Before implementation, verify the full definitions and current production schema/RLS state read-only, especially any later migrations that replace these functions.

## 11. Existing automated coverage and verification limits

Relevant tests present in the audited `main` tree:
- `src/features/contractor/logic/contractorStage2Finance.test.ts`
- `src/features/contractor/contractorTrashLifecycle.test.mjs`
- `src/features/contractor/workerTeamTrashPayableIntegrity.test.mjs`

The current `npm test` script includes these tests. The source tree does not show dedicated route/wiring regression tests for:
- no-team direct-route rejection;
- removal of standalone dashboard/finance/personal routes;
- Team Worker Overview card-click destination;
- Team Payment Distribution deep-link query;
- Team Members deep-link/modal destination;
- canonical `team-work` route and legacy `team` alias retirement;
- Team Setup create-success refresh/navigation.

**Local commands:** `npm test` and `npm run build` were not run because this session used GitHub source retrieval only and has no local checkout/runtime. GitHub Actions run `51779328626` (intermediate merge commit `513231145a33431448a992962ce3a3efe81d7867`) completed with `npm install` PASS, then `npm test` FAIL at `src/app/pages/chatExperienceRegression.test.mjs:41`: the source-contract test expected the literal `<h2 id="delete-message-title">Delete message?</h2>` markup. The build and later checks were skipped. The same assertion failure is independently present on audited `main` SHA `7d93d0af4863b23a7c0971d9df224a27d6facd09` in build run `51589756491`, so it is a verified baseline failure and unrelated to this docs-only PR. Neither `InboxPage` nor this test is changed by this audit PR. Exact-head run `51779633051` for audit head `98bb7393f5622a2bdb6e8b37386c418b2b3a4fc8` also completed with `npm install` PASS, `npm test` FAIL at the same Inbox assertion, and `npm run build` skipped. The Pages security regression job was skipped. This confirms the baseline failure on the audit head; no build PASS is claimed. No browser or Android device interaction was performed.

## 12. P1 cross-reference closure and implementation test plan

### 12.1 Route callers and back-link closure

The following caller/back-link relationships were verified against the audited `main` source:

| Source / control | Current destination | Required P2 wiring |
|---|---|---|
| `ContractorOverviewPage` team-card surface (DOM handler in `ContractorAccountPage`) | `team-detail` | Surface click should open retained Contractor Team Dashboard (`team-dashboard`) or a deliberately selected retained team destination; remove `team-detail` after this is changed. |
| Overview team-card “Your Work” | `team-dashboard` | Keep. |
| Overview team-card “Team Workspace” | `team-work` | Keep as Team Workers Dashboard. |
| Overview priority “View Team” | legacy `team` | Change to canonical `team-work` or open retained Contractor Team Dashboard according to the button label; remove `team` alias only after this caller is migrated. |
| Team Worker Overview “Your Work” | `team-dashboard` | Keep destination; the source screen itself is removed. |
| Team Worker Overview “Team Workspace” | `team-work` | Keep destination; the source screen itself is removed. |
| Team Finance unavailable/back button | `team-detail` | Change to retained Team Dashboard route. |
| Team Settings “Back” | legacy `team` | Change to canonical `team-work`. |
| Team Settings “Exit Team” | `dashboard` (removed Operational Dashboard) | Change to Contractor Overview, not an account-level dashboard. |
| Team-context bottom nav Overview | `team-detail` | Change to `team-dashboard` (Contractor Team Dashboard). |
| Team-context bottom nav Dashboard | `team-work` | Keep as Team Workers Dashboard. |
| Team-context bottom nav Finance / Settings | `team-finance` / `team-settings` | Keep. |
| Account-level bottom nav Dashboard / Finance | `dashboard` / `finance` | Remove both destinations; keep Overview / Settings. |
| Team Payment Distribution navigation | `team-finance` root | Add `section=payment-distribution` to the deep link. |
| Team Members navigation | `team-work` root | It does not open the members panel. Either remove the false deep-link affordance or add an explicit members-open query/state and wire it to the real dialog. |

Additional routing findings:

- The audited `main` AccountPage dispatches `dashboard`, `trash`, `overview`, `finance`, `team-detail`, `team-finance`, `team-dashboard`, `team-work`, legacy `team`, `team-settings`, and `settings`; unrecognized or missing views fall through to the account setup screen. It does not itself dispatch `entry`, `create-team`, or `explore` on this baseline. Those are PR #306 branch-only additions and must be re-audited against the merged/latest-main source before that branch is included in implementation.
- `view=trash` reuses `ContractorPersonalDashboard` with `initialTrashOpen`. The app router's separate `/work/trash` alias must be preserved/verified at implementation time; do not infer it from the query route.
- `WorkerNavigation.contractorPersonalTeam` only treats `team-dashboard`, `finance`, and `settings` as personal-team contexts. Team-finance context is resolved separately through `contractorTeamNumber` / `get_contractor_team_finance_context`.
- `isActive()` currently aliases `team-dashboard` as `team-work`, so the Dashboard tab can appear active while the Contractor Team Dashboard is open. P2 must make these two destinations distinct.
- The current source has a mismatch between the audit branch's PR #306 Explore assumptions and the `main` baseline. P2 must branch from then-current `main` and re-run the inventory after PR #306's disposition; do not copy branch-only routes blindly.

### 12.2 Component wiring and state inventory

| Component / workflow | Real UI states and controls found | P2 requirement |
|---|---|---|
| Contractor Overview | loading skeleton, error/retry, no-team state, all-team intelligence, create-team modal, team cards, team deletion confirmation/success | Keep Overview; add retained Trash access; remove personal-dashboard and standalone links; make team cards use explicit React handlers instead of DOM event injection. |
| Contractor Account Setup | commission choice, work-type multi-select, Works With choices, optional business name, save/error/success | Keep as Contractor Settings sub-flow; validate no-team first-time setup and profile edit. |
| Team Setup | team name/purpose inputs, create/save, error/success, Copy Team ID, Done | Keep; replace DOM MutationObserver button interception with explicit props/callback; on success refresh Overview and provide a route to the newly created team. |
| Contractor Team Dashboard | New Entry, edit entry, delete confirmation, detail/history dialogs, period pagination, Trash modal, restore/permanent-delete confirmation | Keep team-scoped behavior and all existing calculation/persistence paths; extract reusable Contractor Trash before deleting unscoped dashboard mode. |
| Team Workers Dashboard | time-range totals, work list/history, edited-entry original version, report form/status, Team Work Trash, Add Members and My Team Members dialogs, invite/remove actions | Keep; remove duplicate placeholder member state and wire dialogs via React props/callbacks. |
| Team Finance | time filters, worker details, payment/work history, payment create/edit/delete, errors/loading | Keep team-ID-scoped RPC context and mutation guards. |
| Payment Distribution | receipt/distribution forms, history, balance summaries, pagination, edit/delete, own Trash restore/permanent delete | Keep nested in Team Finance and make its deep link select the nested section. |
| Team Settings | team identity, purpose, created date, Team Dashboard and Exit Team actions | Keep; source currently has no team-name/purpose edit controls. Do not invent edit permissions or schema changes. |
| Contractor Trash | list/loading/empty/error, refresh, restore, permanent-delete confirmation | Keep as account-level workflow and expose from retained Overview; do not replace with team-filtered Trash. |
| Team Work Trash / disputes | member/owner-specific rows, restore/delete/dispute/report states | Keep separate permission paths and lifecycle RPCs. |

### 12.3 P2 regression test acceptance matrix

Tests must be added before route branches are removed. Minimum source-contract / component / integration coverage:

1. **No-team contractor:** Overview loads; Create Team and Contractor Settings remain reachable; standalone dashboard/finance routes do not render; direct URL access cannot bypass the rule.
2. **Team creation:** valid team name/purpose creates exactly one owned team; success refreshes Overview; newly created team can be opened; failure keeps form data and shows an error; duplicate submission is blocked.
3. **Two dashboards:** Contractor Team Dashboard opens via Overview card and Team-context Overview; Team Workers Dashboard opens via Team Workspace and Team-context Dashboard; active bottom-nav item matches the actual destination.
4. **Add Entry:** New Entry is present only in the team-scoped Contractor Team Dashboard; create/edit/delete preserve current per-piece calculations, commission behavior, worker/team attribution, and trash restoration.
5. **Team Finance:** route resolves only the requested owned team; unauthorized/non-owned team returns an unavailable state; payments, advances, due, histories and edit/delete remain team-scoped.
6. **Payment Distribution:** deep link opens the nested panel; receipt/distribution create/edit/delete and all three trash entry kinds preserve balances and worker-finance synchronization; reject cross-team and non-member worker IDs.
7. **Team Members:** search, invite, accept/decline, pending state, member list, remove, and back behavior work without MutationObserver/native event interception.
8. **Trash isolation:** Contractor Trash, Team Work Trash and Payment Distribution Trash list/restore/permanent-delete only their own record types; contractor-owner and worker-member permissions remain distinct.
9. **Team Settings:** Back returns to Team Workers Dashboard; Exit returns to Contractor Overview; no link points to removed Operational Dashboard or legacy alias.
10. **Overview interactions:** explicit team-card click and keyboard activation open the selected retained destination; nested action buttons do not trigger the card surface; loading/error/empty/delete-success states remain accessible.
11. **Deep-link and refresh:** each retained query route survives refresh and browser Back; invalid/missing team IDs show a safe error, not a different team's data.
12. **Account settings:** setup/edit persists the same fields; Account Mode Switch remains available; no duplicate settings entry is added.

**Financial invariants:** assignment is not completed/payable; payable continues to derive from the existing completed-work rules; only paid/de diya reduces due; advances/overpayments and company-received vs worker-paid balances remain unchanged. Do not rewrite formulas as part of navigation cleanup.

### 12.4 P1 closure and explicit implementation boundary

P1 source inventory is complete for the audited `main` snapshot and the PR #306 branch-only deltas explicitly identified above. It is a source-derived architecture and risk audit, not runtime/visual QA and not a live production RLS audit.

PR #306 was merged before P2. P2 re-fetched the merged route/component/migration files and continues in this same PR #307. The P2 implementation and current CI evidence are recorded in `docs/PROJECT_PROGRESS.md`. Read-only production schema/RLS verification remains a gate before any DB/RPC change; current recommendation remains **no DB/RPC/migration changes** for the navigation consolidation.

P2 should be sequenced:
1. Add regression tests for the acceptance matrix and the existing baseline test failure.
2. Extract Contractor Trash as a retained standalone surface without changing its RPCs.
3. Wire Overview Team Setup refresh/navigation and account-level Trash entry.
4. Rewire team navigation, card clicks, back/exit destinations, Payment Distribution deep link, and Members dialog.
5. Remove only standalone Operational Dashboard, Contractor Personal Dashboard (unscoped mode), Contractor Finance, and Team Worker Overview routes/components after confirming no remaining imports/callers.
6. Remove legacy route aliases and DOM MutationObserver/native capture wiring after all callers have migrated.
7. Run `npm test`, `npm run build`, relevant Deno checks and mobile/browser route QA; fix failures in the same PR.

No application, data, or DB migration changes were part of P1. P2 implementation is now in progress in this same PR; see the P2 progress entry in `docs/PROJECT_PROGRESS.md`. No merge or deployment is authorized by this PR.
