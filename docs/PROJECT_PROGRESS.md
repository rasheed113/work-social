# Work Social — Project Progress and Chat Handoff

**Purpose:** Durable, evidence-based handoff between Codex chat sessions.  
**Rule:** This file records verified repository facts and task state. It is not a substitute for checking GitHub.

## Current baseline
- Repository: `rasheed113/work-social`
- Default branch: `main`
- Phase 2 source baseline: `0fe883c23e9a9ccd2112a913ce2d7c9cc05fc405` (verified latest main at task start, 2026-12-20).
- Documentation PR #286: **MERGED**. GitHub confirms merge commit `0fe883c23e9a9ccd2112a913ce2d7c9cc05fc405`.
- Pages PR #285: **MERGED** in prior main history. Do not rebuild Pages.
- PRs #283 and #284: open, diverged from latest main; **do not reuse** their branches.
- PR #282: separate Games draft; not part of this task.
- Phase 2 branch: `docs/phase-2-source-ui-inventory`, created directly from the baseline SHA above.
- Current task scope: documentation inventory only. No application code, database schema/migration, auth, RLS, production data, secrets, or deployment changes.
- Deployment/production migration status: not checked or changed by this task.

## Phase 2 — Source-derived UI inventory

**Inventory status: SOURCE INVENTORY RECORDED — NOT BEHAVIOR-VERIFIED.**  
The table below was derived from the router, route-dispatch components, feature page/component source files, and the recursive source tree at the baseline SHA. "Inventoried" means the surface and source entry points were located; it does not mean the UI was manually exercised or passed the interaction matrix.

### Route and screen inventory

| Area / route or entry | Screen and nested/conditional surfaces found | Real source paths | Inventory status / evidence |
|---|---|---|---|
| App shell / auth entry | App shell; authenticated vs signed-out rendering; login and signup forms; persistent route restore; global navigation; invite menu; unread badges; notification permission prompt; install prompt | `src/app/App.tsx`, `src/app/Router.tsx`, `src/app/components/GlobalModuleMenu.tsx`, `src/app/components/InstallPrompt.tsx`, `src/features/auth/components/LoginForm.tsx`, `src/features/auth/components/SignupForm.tsx`, `src/features/auth/api/signIn.ts`, `src/features/auth/api/signUp.ts` | Inventoried from source; not manually audited |
| Social Home `/` | Home feed; Pages shortcut; post composer; notification deep-link focus to post/comment; shared-Page prefilled composer; post cards and conditional comment threads | `src/app/pages/HomePage.tsx`, `src/features/posts/components/CreatePostForm.tsx`, `src/features/posts/components/PostFeed.tsx`, `src/features/posts/api/createPost.ts`, `src/features/posts/api/postInteractions.ts` | Inventoried; hidden states require execution |
| Posts / composer (Home child flow) | Text, image/video/file selection; preview/removal; location request and permission error; tag prompt after successful publish; friend/everyone tag picker; tag loading/error/submit; publish failure/success; edit/delete/privacy/share/comment/reply/reaction flows surfaced by feed | `src/features/posts/components/CreatePostForm.tsx`, `src/features/posts/components/PostFeed.tsx`, `src/features/posts/api/createPost.ts`, `src/features/posts/api/updatePost.ts`, `src/features/posts/api/deletePost.ts`, `src/features/posts/api/updatePostPrivacy.ts`, `src/features/posts/api/postInteractions.ts` | Inventoried; exact menu state matrix not yet exercised |
| Pages discovery `/pages` | My Pages and Explore Pages; search; compact Create a Page trigger; conditional create form; category listbox; cancel; duplicate-name and missing-migration errors; loading, retry, empty and success states | `src/app/pages/PagesModulePage.tsx` | Inventoried; Pages already implemented in merged PR #285 |
| Page profile `/pages/:pageKey` | Posts / Showcase / Reviews / About tabs; profile/cover photo viewing and owner edit/upload; post and Showcase create/edit; content privacy dropdown (Public / Only Followers / Only Me); remove confirmation; followers list; Page sharing dropdown, copy link, Social Home and Inbox handoff; permission/empty/error states | `src/app/pages/PageProfilePage.tsx`, `src/app/pages/InboxPage.tsx`, `src/app/pages/HomePage.tsx`, `src/app/pages/WorkSocialUpdatesPage.tsx` | Inventoried; not rebuilding; role and migration-dependent states need manual verification |
| Page settings `/pages/:pageKey/settings` | Owner-only settings; profile metadata editing; reviews/comments options; publishing-role controls; custom light listbox; member/role listing and save/error states | `src/app/pages/PageSettingsPage.tsx` | Inventoried; not manually audited |
| Marketplace `/marketplace` | Browse / Mine / Applications views; category and filter dropdowns; listing detail/actions; create/edit listing; listing media gallery/lightbox; status changes; response/application flows; availability confirmation; loading/empty/error states | `src/features/marketplace/pages/MarketplacePage.tsx`, `src/features/marketplace/api/marketplace.ts` | Inventoried; child flows need execution |
| Friends `/friends` | People discovery/search; follow/friend request states; accept/reject; profile navigation; loading/empty/error | `src/app/pages/FriendsPage.tsx` | Inventoried |
| Notifications `/notifications` | Activity list; mark/read navigation to post/comment; follow/message/team/Marketplace notification destinations; unread state | `src/app/pages/NotificationsPage.tsx`, `src/app/Router.tsx` | Inventoried |
| Own profile `/profile`; public profile `/profile/:id` | Profile panel; edit profile fields; avatar upload; date picker; owner-only controls vs viewer mode; sign-out entry | `src/app/pages/ProfilePage.tsx`, `src/features/profile/components/ProfilePanel.tsx`, `src/features/profile/components/AvatarUploader.tsx`, `src/features/profile/components/ModernDatePicker.tsx` | Inventoried; form and upload states need manual audit |
| Profile settings `/profile/settings` | Online-status privacy toggle; loading/save/error/success | `src/app/pages/SettingsPage.tsx` | Inventoried |
| Blocked users `/blocked-users` | Blocked-user list; unblock action; loading/empty/error | `src/app/pages/BlockedUsersPage.tsx` | Inventoried |
| Inbox `/inbox`, legacy `/chat` | Chat list and conversation view; direct/group conversations; search; new group flow; group menu; message text composer; reply/edit/delete; long-press/context actions; emoji picker; reactions; image/video/file attachment; audio recording and playback; media lightbox; Page link preview and multi-recipient Page share selection (2–5 cap); unread/read states; responsive list/detail mode | `src/app/pages/ChatExperiencePage.tsx`, `src/app/pages/InboxPage.tsx`, `src/app/components/InboxGroupMaker.tsx`, `src/app/components/InboxGroupMenu.tsx`, `src/app/components/StableInboxCallControls.tsx` | Inventoried; long-press, upload, recording, Back and responsive behavior not device-verified |
| Inbox Updates tab `/inbox?tab=updates` | 24-hour Updates list/viewer; create text/image/video update; upload progress/error; expiry; views list; delete confirmation; shared-Page prefill and Page-link open | `src/app/pages/ChatExperiencePage.tsx`, `src/app/pages/WorkSocialUpdatesPage.tsx` | Inventoried |
| Inbox Calls tab `/inbox?tab=calls` | Calls screen; call permission/connection states; active call controls and speaker enhancement | `src/app/pages/ChatExperiencePage.tsx`, `src/app/pages/WorkSocialCallsPage.tsx`, `src/app/components/StableInboxCallControls.tsx`, `src/app/components/CallSpeakerEnhancer.tsx`, `src/app/services/callPush.ts` | Inventoried; real-device call verification pending |
| Inbox AI Chat tab `/inbox?tab=ai-chat` | AI conversation history; message composer; online response; pending action confirmation/cancel; microphone speech recognition; speech playback; processing/listening/speaking/error states; account-mode isolation | `src/app/pages/ChatExperiencePage.tsx`, `src/features/ai/components/WorkSocialAiAssistantWithMode.tsx`, `src/features/ai/components/WorkSocialAiAssistant.tsx`, `src/features/ai/api/workSocialAi.ts` | Inventoried; optional AI photo-upload flow is not identified in current assistant source |
| Worker base `/work`, `/work/dashboard` | Worker identity/profile resolution; worker overview or salary overview/dashboard depending on worker type; loading/error boundary | `src/app/Router.tsx`, `src/features/worker/pages/WorkerWorkHousePage.tsx`, `src/features/worker/pages/WorkerOverviewPage.tsx`, `src/features/worker/pages/SalaryOverviewPage.tsx`, `src/features/worker/pages/SalaryDashboardPage.tsx` | Inventoried; role variants need separate audit |
| Worker work house / personal work | Work House dashboard; work entry list/details; new/edit entry modal; size multi-select/custom size; quantity/rate/total calculation; optional photo attachments; upload progress/retry/error; work history; dashboard card customization | `src/features/worker/components/WorkerWorkHouse.tsx`, `src/features/worker/components/WorkerNewWorkEntryModal.tsx`, `src/features/worker/components/WorkerWorkEntryList.tsx`, `src/features/worker/components/WorkerWorkEntryDetails.tsx`, `src/features/worker/components/WorkerDashboardCustomize.tsx`, `src/shared/attachments/RecordPhotoAttachments.tsx` | Inventoried; keyboard and upload lifecycle not tested |
| Worker history `/work/history` | Personal work history, period/filter/detail navigation | `src/features/worker/pages/WorkerWorkHistoryPage.tsx`, `src/features/worker/hooks/useWorkerWorkHistory.ts` | Inventoried |
| Worker finance `/work/finance` | Contract worker finance vs salary finance branch; finance entries/details; salary finance and setup query path `?setup=1`; allowance and payment views | `src/features/worker/pages/WorkerFinancePage.tsx`, `src/features/worker/components/WorkerFinance.tsx`, `src/features/worker/pages/SalaryFinancePage.tsx`, `src/features/worker/pages/SalarySetupPage.tsx` | Inventoried; financial semantics explicitly out of scope |
| Worker settings `/work/settings`, `/work/settings/team-joining` | Worker settings and team-joining settings; profile/account mode controls | `src/features/worker/pages/WorkerSettingsPage.tsx`, `src/features/worker/components/WorkerSettings.tsx`, `src/features/account/components/AccountModeSwitchCard.tsx` | Inventoried |
| Worker trash `/work/trash` | Worker work/finance trash; per-record actions; restore; permanent remove; empty-all confirmation; loading/empty/error states | `src/features/worker/pages/WorkerWorkHousePage.tsx`, `src/features/worker/components/WorkerTrash.tsx` | Inventoried; destructive lifecycle not manually tested |
| Worker diary `/work/diary` | Timeline/calendar; Gregorian and alternate calendar selection; note/to-do/idea/journal/anything/event forms; event date/time/timezone; reminder modes; attachment upload/remove/retry; detail/edit/delete confirmation; notification permission/subscription settings | `src/features/worker/pages/WorkerDiaryPage.tsx`, `src/features/worker/api/diary.ts`, `src/shared/attachments/RecordPhotoAttachments.tsx` | Inventoried; all form variants and keyboard states need audit |
| Worker teams `/work/team-work`, `/work/team-work/:teamNumber` | Team list; team dashboard/work view; team overview/settings routes; team work entry details/edit; team finance; member/team state; route-specific dashboard fallback boundary | `src/features/worker/pages/WorkerWorkHousePage.tsx`, `src/features/worker/pages/WorkerTeamWorkPage.tsx`, `src/features/worker/pages/WorkerTeamDashboardPage.tsx`, `src/features/worker/pages/WorkerTeamDashboardWorkPageV2.tsx`, `src/features/worker/pages/WorkerTeamFinancePage.tsx`, `src/features/worker/pages/WorkerTeamWorkPage.tsx` | Inventoried; source contains multiple team screen variants |
| Contractor account `/work/contractor` | Contractor setup/edit form; commission-based choice; work type and worker/team selectors; business name; settings; account-mode switch; contractor dashboard/overview/finance/trash; query-driven team detail/dashboard/work/settings/finance screens | `src/features/contractor/pages/ContractorAccountPage.tsx`, `src/features/contractor/pages/ContractorDashboardPage.tsx`, `src/features/contractor/pages/ContractorOverviewPage.tsx`, `src/features/contractor/pages/ContractorFinancePage.tsx`, `src/features/contractor/components/ContractorPersonalDashboard.tsx` | Inventoried; query-state routes are not distinct pathname routes |
| Contractor teams | Create Team workflow; team list menu; team detail; add/search/invite workers; members/pending invitations; remove-member confirmation; team settings; delete-team confirmation | `src/features/contractor/components/ContractorCreateTeamWorkflow.tsx`, `src/features/contractor/components/ContractorTeamListMenu.tsx`, `src/features/contractor/pages/ContractorTeamDetailPage.tsx`, `src/features/contractor/pages/ContractorTeamPage.tsx`, `src/features/contractor/components/ContractorAddMembersWorkflow.tsx`, `src/features/contractor/pages/ContractorTeamSettingsPage.tsx`, `src/features/contractor/components/ContractorDeleteTeamButton.tsx` | Inventoried; DOM-wired triggers and confirmation flows need device audit |
| Contractor team work / trash | New/edit entry; worker selection; work report form; original-version detail; period history; contractor trash; overflow action menu; restore; permanent removal confirmation; worker dispute details | `src/features/contractor/pages/ContractorTeamPage.tsx`, `src/features/contractor/components/ContractorNewEntryModal.tsx`, `src/features/contractor/components/ContractorEntryEditModal.tsx`, `src/features/contractor/components/ContractorTeamTrash.tsx` | Inventoried; financial side effects and role access need audit, no logic change authorized |
| Contractor finance / payment distribution | Finance overview; team finance; Team Payment Distribution; add company receipt form; pay team member form; member picker; payment/receipt histories; card detail/pagination; loading/schema error states | `src/features/contractor/pages/ContractorFinancePage.tsx`, `src/features/contractor/pages/ContractorTeamFinancePage.tsx`, `src/features/contractor/pages/TeamPaymentDistributionPanel.tsx` | Inventoried; DB function/migration readiness must be checked separately; no DB change |
| Expense Manager `/expense-manager` | Overview; transactions; accounts; categories; budgets; reports; activity; settings; navigation; filters and account/category selectors | `src/features/expense-manager/pages/ExpenseManagerPage.tsx`, `src/features/expense-manager/components/ExpenseManagerNavigation.tsx`, `src/features/expense-manager/pages/ExpenseActivityPage.tsx`, `src/features/expense-manager/pages/ExpenseTransactionsPage.tsx`, `src/features/expense-manager/pages/ExpenseAccountsPage.tsx`, `src/features/expense-manager/pages/ExpenseCategoriesPage.tsx`, `src/features/expense-manager/pages/ExpenseBudgetsPage.tsx`, `src/features/expense-manager/pages/ExpenseReportsPage.tsx`, `src/features/expense-manager/pages/ExpenseManagerSettingsPage.tsx` | Inventoried; subforms and nested selectors need full audit |
| Expense transaction form | Expense/income/transfer type; amount; category/subcategory/account selectors; transfer from/to account; date; note; photo attachments; nested create account/category; validation and delete/detail confirmation | `src/features/expense-manager/components/ExpenseTransactionEntry.tsx`, `src/features/expense-manager/pages/ExpenseTransactionsPage.tsx`, `src/shared/attachments/RecordPhotoAttachments.tsx` | Inventoried; keyboard and validation paths not tested |
| Salary setup | Salary type/cycle; currency; overtime multiplier; bonus policy; allowances add/edit/remove; custom modal pickers; validation and save/error | `src/features/worker/pages/SalarySetupPage.tsx`, `src/features/worker/components/SalaryAllowanceSection.tsx`, `src/features/worker/api/salary.ts`, `src/features/worker/api/salaryAllowances.ts` | Inventoried; keyboard and date paths pending |
| Salary dashboard | Month navigation; attendance status/date entry; overtime date/hours; allowance view; dashboard customize/reorder/hide/reset; save/error feedback | `src/features/worker/pages/SalaryDashboardPage.tsx`, `src/features/worker/components/WorkerDashboardCustomize.tsx` | Inventoried |
| Other global surfaces | Realtime presence labels; notification sound/browser permission; PWA install prompt; call push/speaker controls; global AI floating launcher (separate from embedded AI tab) | `src/features/presence/OnlineStatusLabel.tsx`, `src/features/presence/useOnlinePresence.ts`, `src/app/services/notificationAudio.ts`, `src/app/components/InstallPrompt.tsx`, `src/app/components/StableInboxCallControls.tsx`, `src/app/components/CallSpeakerEnhancer.tsx`, `src/features/ai/components/MovableAiLauncher.tsx` | Inventoried; permission/device states not tested |

### Route dispatch and navigation evidence

- Top-level pathname dispatch is in `src/app/Router.tsx`: `/`, `/pages`, `/pages/:pageKey`, `/pages/:pageKey/settings`, `/marketplace`, `/expense-manager/*`, `/friends`, `/notifications`, `/profile`, `/profile/settings`, `/profile/:id`, `/inbox`, legacy `/chat`, `/blocked-users`, and `/work/*`.
- Chat subviews are query-selected inside `src/app/pages/ChatExperiencePage.tsx`: Chats, Updates, Calls and AI Chat.
- Contractor views are selected by query parameters inside `src/features/contractor/pages/ContractorAccountPage.tsx`, not separate router route IDs.
- Worker team and diary views are dispatched by pathname in `src/features/worker/pages/WorkerWorkHousePage.tsx`.
- Route persistence/history and overlay Back behavior are implemented in `src/app/routePersistence.ts`, `src/app/navigationHistory.ts`, and `src/app/Router.tsx`.
- No Games route/page source was found in the latest-main router/source tree inspected for this inventory. PR #282 remains a separate unmerged draft and is not counted as implemented UI on main.

### Shared interaction, overlay, upload and keyboard source map

| Interaction family | Source files / observed entry points | Status |
|---|---|---|
| Global menus / account switch / sign-out | `src/app/components/GlobalModuleMenu.tsx`, `src/features/account/accountSessionRegistry.ts`, `src/features/account/accountModePersistence.ts`, `src/features/auth/api/signOut.ts` | Inventoried; session-switch success/failure needs exercise |
| Route history / overlay Back | `src/app/navigationHistory.ts`, `src/app/routePersistence.ts`; overlay consumers include Inbox, worker entry, diary, expense transaction, contractor team and Pages | Source located; Android Back not verified |
| Shared photo attachments | `src/shared/attachments/RecordPhotoAttachments.tsx`, `src/shared/attachments/recordAttachments.ts`, `src/shared/attachments/RecordPhotoThumbnail.tsx` | Camera/gallery, file type/size/count, preview, remove and retry surfaces inventoried |
| Social media picker | `src/features/posts/components/CreatePostForm.tsx` | Image/video/file selection, location, tags and publish states inventoried |
| Inbox media/voice | `src/app/pages/InboxPage.tsx` | File input, media recorder, playback, reaction picker, lightbox and context actions inventoried |
| Updates media | `src/app/pages/WorkSocialUpdatesPage.tsx` | Single media selection, progress, expiry and delete confirmation inventoried |
| Work entry uploads | `src/features/worker/components/WorkerNewWorkEntryModal.tsx`, `src/features/contractor/components/ContractorNewEntryModal.tsx`, `src/features/contractor/components/ContractorEntryEditModal.tsx` | Upload flow identified; not executed |
| Diary/expense uploads | `src/features/worker/pages/WorkerDiaryPage.tsx`, `src/features/expense-manager/components/ExpenseTransactionEntry.tsx` | Upload flow identified; not executed |
| Custom dropdowns / pickers | Pages category/visibility/settings controls; Marketplace dropdown; Salary PremiumPicker; Expense selectors; diary calendar; work size picker | Individual source components inventoried; viewport/keyboard overlap not tested |
| Dialogs / confirmations / action menus | Inbox message actions; Pages content removal; Contractor member/team/work/trash actions; Worker Trash; Expense transaction detail/delete; Salary pickers/customization | Source components inventoried; dismissal and destructive confirmation not tested |

## Mandatory verification matrix — still pending

The source inventory does **not** establish that these behaviors work. They remain pending for each applicable surface:
- Initial/open/expanded/selected/dismissed states; outside click, Escape, close button and Android Back.
- Form required/invalid states; first/middle/last field focus; native keyboard open/close; manual scroll reachability of Save/Update/Publish/Cancel/Close; no sticky action bar and no aggressive auto-scroll.
- Dropdown/dialog/picker positioning with keyboard and short-height viewport; focus restoration; no clipping/overflow.
- Upload permissions, file validation, preview/remove/retry, real progress, success and failure.
- Loading, empty, permission-denied, migration/schema error, success and retry states.
- Destructive confirmation target, cancellation, duplicate-submit prevention and persisted result.
- 360px and 390px CSS widths, short-height viewport, wider mobile/tablet, safe areas and horizontal overflow.
- Android Back: keyboard closes first, then overlay, then correct prior route; no duplicate history entries.
- Automated test coverage mapping and real-device evidence.

## Task log

### Documentation foundation — completed / merged
- PR: #286, merged 2026-12-20.
- Merge commit / current main at Phase 2 start: `0fe883c23e9a9ccd2112a913ce2d7c9cc05fc405`.
- Added: `AGENTS.md`, `docs/UI_DESIGN_SYSTEM.md`, `docs/FULL_UI_COVERAGE.md`, `docs/PROJECT_PROGRESS.md`, `docs/RELEASE_GATES.md`.
- Documentation PR merge verified from GitHub. No app code or production migration changed by PR #286.

### Phase 2 — source-derived UI inventory
- Date: 2026-12-20.
- Task: record actual latest-main routes, screen components, conditional flows, forms, menus, dialogs, upload entry points and verification gaps.
- Base main SHA: `0fe883c23e9a9ccd2112a913ce2d7c9cc05fc405`.
- Branch: `docs/phase-2-source-ui-inventory`.
- PR #287 — https://github.com/rasheed113/work-social/pull/287 (MERGED on 2026-12-20; merge commit `4a74da03ba352968e59a1c4adcb0cce14a412b02`).
- Changed file: `docs/PROJECT_PROGRESS.md` only.
- Source inspected: `src/app/Router.tsx`, `src/app/App.tsx`, global navigation, Home/Profile/Settings/Inbox/Chat/Pages/Updates/Notifications/Friends/Blocked Users/Calls pages, worker/contractor/expense-manager/marketplace/auth/AI page and component entry points, shared photo attachments, and recursive source tree at the base SHA.
- Verified: PR #286 merged; PR #285 merged; #283/#284 diverged and not reused; #282 separate Games draft; no Games route found on latest main source inventory.
- Implementation status: no UI implementation performed; no Pages rebuild.
- Tests/build: not run; documentation-only inventory change.
- CI: pending for this Draft PR; no CI pass claimed.
- Manual device/viewport checks: not run; all interaction matrix items remain pending.
- Database/auth/RLS/business logic: unchanged. No migration applied. No merge/deploy.
- Known limitation: this is a source-derived inventory, not a runtime completeness guarantee. Nested UI can be conditionally mounted and must be exercised during module-by-module audit.
- Next exact action: select one module for runtime UI audit; follow its triggers through success, cancel, error, keyboard and Android Back before marking any row Verified.

## Handoff update template

Append a dated entry for each substantial task:
- Date:
- Task:
- Base main SHA:
- Working branch / PR:
- Changed files:
- Verified implementation:
- Pending / blocked:
- Tests (exact commands and results):
- Build:
- CI:
- Manual device/viewport checks:
- Known regressions/risks:
- Next exact action:

## Status vocabulary
- **Not inventoried:** source discovery not completed.
- **Inventoried:** route/component/trigger identified; behavior not yet fully tested.
- **In progress:** implementation or verification underway.
- **Blocked:** dependency or failure prevents completion; explain why.
- **Verified:** all applicable checks and evidence in the coverage standard passed.
- **Not applicable:** explain why a check does not apply.


### Modern 2027 transformation — Module 1 started
- Date: 2026-12-20.
- Latest verified main/base SHA: `4a74da03ba352968e59a1c4adcb0cce14a412b02` (PR #287 documentation inventory merged).
- Branch: `feat/modern-2027-social-home-posts`.
- PR: #288 — https://github.com/rasheed113/work-social/pull/288 (Draft; not merged/deployed).
- Scope: begin Social Home + Posts modernization as the first module of the full-app Modern 2027 transformation.
- Implemented in this increment: `src/app/pages/HomePage.tsx`, `src/app/Router.tsx`, `src/features/posts/components/CreatePostForm.tsx`, and `src/features/posts/components/PostFeed.tsx`. Home now opens a dedicated `/create-post` full-screen route instead of expanding the composer inline. The composer has a dedicated branded header, signed-in profile identity (loaded from the existing profiles table), responsive writing area, audience context, modern media/file/location action panel, attachment previews, and distinct discard/publish actions. The global app header and bottom navigation are hidden on this focused screen; browser/Android Back returns through the existing route history. Shared-Page posting continues to carry its validated Page URL into the composer. Feed heading and shared action-button/card styling simplified.
- Protected behavior: existing `createPost` API, Supabase tag RPCs, post listing, privacy, reactions, comments, replies, sharing and navigation logic retained. No auth, schema, migrations, RLS, or business calculation changes. Fixed an existing object-URL lifecycle issue in the composer: adding/removing a file no longer revokes previews for other selected files; removed previews are revoked immediately and remaining previews on unmount.
- Source review: HomePage, CreatePostForm and PostFeed updated and reviewed at source level. Found and removed an ineffective HomePage CSS selector that did not match the actual nested PostFeed heading; heading is now styled at its owning component.
- CI: GitHub Actions run `50634363561` for head `9dc0aaaf233fb379bd42d2e9354bef01423a9232` completed successfully. `npm install`, `npm test`, `npm run build`, service-worker syntax check, Deno checks, and shared-function tests all passed.
- Runtime verification: browser/Android screenshots, keyboard-open scrolling, file-picker behavior, touch interactions, and visual regression checks are still pending; no device/browser evidence is claimed. Latest run result pending.
- Runtime/manual audit: NOT completed. This session has no connected interactive Android device/browser session, so no real 360px/390px screenshots, keyboard, upload, dropdown/dialog or Android Back claims are made. These gates remain pending and must be completed with a supported browser/device session or supplied device evidence.
- No merge, deployment, production DB migration, auth/RLS/schema change, or production data change.
- Next exact action: finish review of feed menus/comments/reaction states, inspect Cloudflare PR preview build status, and complete actual 360px/390px viewport + keyboard/upload/dialog/Android Back verification before requesting review/merge.


### Modern 2027 transformation — Module 2 started: Marketplace
- Date: 2026-12-20.
- Branch / PR: `feat/modern-2027-social-home-posts` / Draft PR #288.
- Source reviewed: `src/features/marketplace/pages/MarketplacePage.tsx` and existing route wiring in `src/app/Router.tsx`.
- Implemented: updated Marketplace page shell and hero header, segmented Explore / My Listings / My Applications navigation, refined search/category panel, listing cards, image placeholder and gallery presentation, modal surfaces, form fields, and action controls.
- Mobile: retained single-column listing cards at narrow widths, added compact responsive header/tabs, and improved safe-area spacing.
- Keyboard/form behavior: removed the automatic smooth `scrollIntoView` on every field focus; removed the sticky composer footer so Publish/Cancel remain in normal page flow and can be reached by ordinary scrolling while the keyboard is open.
- Protected behavior: listing search/load, categories, create/edit/delete, photo upload, availability/status changes, applications/inquiries, profile navigation, and Marketplace API calls are unchanged. No database, RLS, auth, or business logic change intended.
- Verification: source-level changes committed; GitHub Actions for the latest Marketplace commit is pending. No browser/Android screenshots or runtime keyboard/file-picker evidence available yet.
- Next: inspect latest CI, then continue module-by-module through Friends, Notifications, Profile, Inbox, and Worker/Contractor/Finance/Diary/Expenses/Settings while keeping the same unmerged full-app Modern 2027 PR.


### Modern 2027 transformation — Mobile composer keyboard fix
- Date: 2026-12-20.
- File: `src/features/posts/components/CreatePostForm.tsx`.
- Implemented: the full-screen composer now tracks the mobile `visualViewport` height and constrains its own height/scroll area to the visible viewport. This is intended to keep Publish post reachable by scrolling while the keyboard remains open; no sticky publish bar or forced focus auto-scroll was introduced.
- Existing publishing, attachments, location and tagging logic is unchanged.
- Commit: `10bdae9aaeb357345118f51efbacdac2a731f651`.
- Verification: source update committed. No workflow run was returned for this commit by the workflow-run lookup; real Android keyboard-open testing remains pending.

### Modern 2027 transformation — Module 3: Friends
- Date: 2026-12-20.
- File: `src/app/pages/FriendsPage.tsx`.
- Implemented: simplified hero/search, clean neutral cards, consistent avatar sizing, typography and action buttons; friend request rows and people rows now use responsive action layouts on narrow screens.
- Protected behavior: profile navigation, presence, search, follow/unfollow, send/cancel friend requests, accept/reject and Supabase queries/mutations retained without intended behavior changes.
- Commit: `1ef800c72de47d05348efaab10d8a67d5d2b124d`.
- Verification: source update committed; workflow-run lookup returned no runs for this commit. No device screenshots or live interaction verification claimed.

### Modern 2027 transformation — Module 4: Notifications
- Date: 2026-12-20.
- File: `src/app/pages/NotificationsPage.tsx`.
- Implemented: consistent page width/spacing, neutral heading and unread indicator, modern Mark all read control, and cleaner notification surfaces with responsive mobile spacing.
- Protected behavior: notification loading/realtime updates, unread state, grouped messages, tag requests, team invitations, contractor reports, Marketplace availability actions, attendance reminders and navigation handlers retained without intended behavior changes.
- Commit: `b3203e8b006ebecc4b13e07ed8eb05d630f1be20`.
- Verification: source update committed; workflow-run lookups for push and pull_request returned no runs for this commit. No runtime screenshots or live action verification claimed.
- PR #288 remains Draft, unmerged and undeployed. Next module: Profile, followed by Inbox and remaining work modules. Full app verification and explicit user approval are required before any merge/deploy.

### Modern 2027 transformation — Marketplace photo uploader correction
- Date: 2026-12-20.
- File: `src/features/marketplace/pages/MarketplacePage.tsx`.
- Issue found: the Marketplace listing composer still rendered the browser-native `input[type=file]`, exposing the legacy “Choose a file” control. The broader Marketplace card/form styling did not make this upload interaction Modern 2027.
- Implemented: replaced the visible native control with a branded, dashed “Add photos” upload surface. The control still opens the native device picker through the real file input, preserving Android camera/gallery/file selection support. Added selected-image thumbnail previews, individual remove controls, cumulative 10-photo count, and additive selection up to the remaining capacity.
- Resource handling: each preview component creates and revokes its own object URL on mount/unmount.
- Existing backend validation confirmed in `src/features/marketplace/api/marketplace.ts`: JPG/PNG/WebP only, 10 MB maximum per image, up to 10 photos per listing (including existing photos during edit). API/upload/storage/database behavior was not changed.
- Commit: `ec7d6719ec3523493378e06f6f101febf3ba907b`.
- Verification: source change committed. GitHub Actions lookup for this commit returned no workflow runs; build/CI is therefore unverified. No Android/browser runtime screenshots or real camera/gallery interaction evidence are available yet.
- PR #288 remains Draft, unmerged and undeployed. Do not describe this upload as device-verified until the native picker, preview/remove, edit flow, 360px/390px layout and keyboard-open behavior are exercised.

### Modern 2027 transformation — Friends search keyboard visibility fix
- Date: 2026-12-20.
- File: `src/app/pages/FriendsPage.tsx`.
- User-reported issue: when searching Friends with the Android keyboard open, lower search results (for example, the third contact) were obscured and required dismissing the keyboard.
- Implemented: track the visible `visualViewport` height; when the search field is focused, compact the Friends hero (hide its brand/title/description while retaining the search field) and constrain the people-results section to the remaining visible viewport height with independent vertical scrolling and touch momentum.
- Existing friend/follow/request queries and mutations were not changed.
- Commits: `9f3d503e1a47c65910495e9869dbb82f8507f8e6` (viewport-aware results scroll); `de50bfb2f998b62d8fc9499e0091d09d64bd6862` (compact search header).
- Verification: source change committed. No workflow run/build or Android device test has yet been confirmed. Must test with keyboard open, multiple matching contacts, 360px/390px widths, result tapping, clearing search and Android Back before marking Verified.



### Modern 2027 transformation — Light Glass 2027 direction and covered-module styling
- Date: 2026-12-20.
- Working branch / PR: `feat/modern-2027-social-home-posts` / Draft PR #288.
- Documentation source: PR #287 is confirmed MERGED. Its existing engineering documents and source-derived UI inventory are being extended on this implementation branch; no duplicate documentation PR was created.
- Design decision: approved ERGS Dynamics as the visual benchmark. Adapt its translucent glass surfaces, cyan-tinted highlights, layered depth, restrained glow and polished interaction feedback while retaining Work Social's light Coco theme. ERGS dark page/background tokens and brand-specific assets are explicitly excluded.
- Documentation updated: `docs/UI_DESIGN_SYSTEM.md` (Light Glass 2027 section and visual acceptance checklist); `AGENTS.md` (permanent design direction and scope boundary); `docs/FULL_UI_COVERAGE.md` (mandatory visual coverage checks).
- Application files updated: `src/app/pages/FriendsPage.tsx`, `src/app/pages/HomePage.tsx`, `src/features/posts/components/PostFeed.tsx`, `src/features/marketplace/pages/MarketplacePage.tsx`, and `src/app/pages/NotificationsPage.tsx`.
- Applied styling: Friends hero/search/results/request surfaces, avatar treatment and row feedback; Home Pages shortcut and Create a post entry; feed card/action surfaces; Marketplace shared card/control tokens; Notifications read/unread card surfaces.
- Preserved by scope: no intended changes to Supabase queries/mutations, APIs, auth, RLS, schema, finance calculations, post interactions, friend/follow/request actions, Marketplace workflows, notification actions, or keyboard-aware Friends result scrolling.
- Verification status: GitHub Actions run `50638259858` started for code-and-progress commit `14d2dcbfd54a9a7ae1b07ca4a920cadcb030d4e8`; `npm install` and `npm test` passed, while `npm run build` was still in progress at last check. The two later commits changed documentation only. Cloudflare preview for the current head has not yet reported a new result; the prior preview on `421e669...` failed and was not deployed. No browser/Android screenshot or real-device visual/keyboard verification is claimed.
- Remaining: inspect the rendered results at 360px and 390px; validate reduced-motion and blur fallback; inspect every nested child state in these modules; run tests/build/CI and diagnose any failure before expanding to the remaining inventoried modules.
- Release status: PR #288 remains Draft, unmerged and undeployed. No production action or migration performed.


### Build failure diagnosis and source correction — Friends viewport effect
- The Actions run `50638259858` failed during `npm run build` after `npm install` and `npm test` passed.
- Exact TypeScript errors: `src/app/pages/FriendsPage.tsx(102,45): TS2448` and `TS2454` — `filtered` was referenced in a hook dependency array before its declaration.
- Correction committed in `f08deb00ed0b2cb35d2cf5da16bc125a73654f2e`: the viewport effect now depends on the underlying `profiles.length` and `search` inputs rather than the later-declared derived `filtered` value. This preserves recalculation when the filtered result changes and does not alter friend data/query behavior.
- New GitHub Actions run `50638404606` is running for the correction commit; it was still in dependency installation at last check. Do not claim the build is fixed until this run completes.
- Cloudflare preview for the correction commit has not yet reported a result. No merge or deployment.


### Modern 2027 transformation — Home, Marketplace, Friends, Notifications and Profile visual pass
- Date: 2026-12-20.
- Working branch / PR: `feat/modern-2027-social-home-posts` / Draft PR #288.
- Home: added a shared Light Glass 2027 treatment and explicit finger-down feedback to the Pages shortcut and Create a post entry surface. Existing route navigation, shared-Page query handling and PostFeed behavior are unchanged.
- Marketplace: strengthened the header, tabs, search panel and listing cards with translucent light surfaces, blue/cyan edge accents, layered elevation and visible touch-down feedback. Existing listing, photo, inquiry/application and status workflows remain unchanged.
- Friends: retained the already implemented glass hero/search/people/request surfaces and viewport-aware keyboard result scrolling. The shared touch feedback in `src/app/styles.css` also targets `.ws-friends-row`; friend/follow/request behavior is unchanged.
- Notifications: compacted notification cards (reduced padding/gaps, avatar/icon footprint, text spacing and action-button height) while retaining distinct unread/read glass surfaces and the existing notification actions/realtime loading.
- Profile: applied the same translucent light glass surface, cyan ambient highlight, layered depth and touch feedback to profile hero/state/joined surfaces and action controls. Existing profile editing, avatar upload, date/gender pickers, privacy controls, follow/friend/block/chat actions and profile feed logic are unchanged.
- Changed source files: `src/app/pages/HomePage.tsx`, `src/features/marketplace/pages/MarketplacePage.tsx`, `src/app/pages/NotificationsPage.tsx`, `src/features/profile/components/ProfilePanel.tsx`. Friends glass/touch implementation remains in `src/app/pages/FriendsPage.tsx` and `src/app/styles.css` from earlier PR #288 commits.
- Verification: fetched the updated branch files after commits and confirmed the intended style selectors are present. This is source-level verification only. No local build, current-head GitHub Actions result, Cloudflare preview result, browser screenshots, 360px/390px viewport check, or Android touch/keyboard test is claimed yet.
- Profile scope is now visually styled, but its edit, upload, privacy, picker, public-view and owner-only interaction audit remains pending.
- PR #288 remains Draft, open, unmerged and undeployed. No auth, database, RLS, schema, finance calculation or production data changes. No merge/deploy.
- Next exact action: inspect current-head Actions/Cloudflare checks, fix any build failures, then complete runtime verification and continue the remaining modules in this same PR.


### Expanded Home Posts + full Marketplace interaction surfaces — 2026-12-20
- User clarified that Home modernization must cover the complete feed experience, not only the Create a post shortcut; Marketplace modernization must cover more than the Create a post/listing entry.
- `src/features/posts/components/PostFeed.tsx`: added a scoped Light Glass 2027 visual layer for post feed cards, author headers, post audience/actions menus, post reaction picker, comment/reply threads, comment reaction picker, comment composer, report reason selector, tag-people dialogs, report dialog and delete confirmation. Existing reactions, counts, comment/reply mutations, privacy updates, hide/report/tag actions, media viewing and navigation handlers were not rewritten.
- `src/features/posts/components/CreatePostForm.tsx`: modernized the compact composer and full-screen composer, attachment previews/remove controls, media/file/location actions, tag prompt and tag selection dialog. Existing upload/create/tag APIs and confirmation flow were not rewritten.
- `src/features/marketplace/pages/MarketplacePage.tsx`: extended the glass styling to listing details/actions, composer/edit form, form controls, category selectors, dropdown menus, photo gallery/thumbnails, photo viewer, and status/manage dialogs. Existing listing APIs, upload, status and inquiry/application handlers were not rewritten.
- These are scoped presentation changes only; no Supabase schema, RLS, RPC, database migration, storage contract, post privacy policy, or Marketplace business logic change is intended.
- Verification: source files were fetched and inspected before editing; changes are committed to the PR branch. Latest-head CI/build and runtime checks are pending. No claim of a successful current-head build, browser screenshot, Android interaction or 360px/390px visual test is made.
- Scope now explicitly includes the entire visible and conditional Home Posts and Marketplace interaction journeys, not only top-level entry cards.


### Modern 2027 transformation — Profile complete visual pass started
- Date: 2026-12-20.
- Branch / PR: `feat/modern-2027-social-home-posts` / Draft PR #288.
- Files updated: `src/features/profile/components/ProfilePanel.tsx`, `src/features/profile/components/AvatarUploader.tsx`, `docs/FULL_UI_COVERAGE.md`.
- Applied Light Glass 2027 styling across the owner/public profile shell, edit-profile fields and controls, privacy surface, date/gender/tag pickers, avatar crop/upload panel, action buttons, feedback states, and responsive action layout. Added stronger light-glass gradients, blue/cyan edge treatment, layered elevation, focus-visible states and reduced-motion handling.
- Existing profile APIs, Supabase queries/RPCs, avatar storage bucket, crop/upload flow, privacy settings persistence, follow/friend/chat/block actions and PostFeed integration were not intentionally changed.
- Verification: source changes committed only. Current-head build/CI, browser rendering, 360px/390px layout, keyboard-open editing, avatar picker/crop/upload, privacy save, public-profile actions and Android Back remain pending. Profile is NOT marked Verified.
- No auth, schema, RLS, migration, production data, merge or deployment changes.


## 2026-12-21 — Page multi-image uploads (Draft PR work)

- Verified latest `main` at task start: `4bc68dbfedd5cd314fcd3ae7a37f26fb0738f81f`.
- Task branch: `feat/pages-multi-image-uploads-20mb`, created directly from that SHA.
- Scope: Page profile Create Post and Showcase media only. Maximum 10 photos per post / Showcase item; 20 MiB maximum per photo; JPG, PNG, WebP and GIF. No automatic lossy compression.
- Source findings: Page Posts already stores `media_urls text[]`; Showcase previously stored only `image_url text`. Existing `avatars` bucket was read-only inspected at 10 MiB and public; changing it would affect unrelated avatar uploads.
- Storage design: dedicated private `page-media` bucket with a 20 MiB per-object limit. Signed reads are authorized through the existing Page post / Showcase RLS-visible rows. Upload policy checks Page publishing roles; delete policy is limited to uploader or Page managers. Existing buckets and production configuration were not modified.
- Schema proposal: add `page_showcase.image_urls text[]`, backfill legacy `image_url`, and database-enforce the 10-photo maximum for both Page posts and Showcase.
- UI implementation drafted in `src/app/pages/PageProfilePage.tsx`: multi-select, per-photo preview/removal, 10-photo count, 20 MiB/type validation, sequential per-file upload status, retained selection on failure for retry, signed private-media URLs, and Showcase photo add/remove during edit.
- New migration: `supabase/migrations/20261221070000_pages_multi_image_uploads.sql`.
- New catalog regression test: `supabase/tests/page_media_multi_image.test.sql`.
- New isolated Supabase CI workflow: `.github/workflows/pages-media-regression.yml`.
- Production database: read-only inspection only; no migration applied. No merge or deploy authorized or performed.
- Verification status at this handoff: local npm / SQL tests and build not run in this environment; CI and UI/device checks remain pending. Do not mark the feature verified until the PR checks complete and the upload flows are manually exercised at 360px / 390px with keyboard and error/retry states.
- Next action: inspect the committed diff, run the PR CI checks, fix any failures, and leave the PR in Draft for review.

- Pull request: #293 (Draft) — https://github.com/rasheed113/work-social/pull/293. Current head is updated as fixes are pushed; CI status must be rechecked against the latest head.


### PR #293 CI evidence — 2026-12-21

- Latest code + workflow head at this check: `fb46e758041461a14d69dd074a6854ae4ba829dd`.
- Repository build workflow run `50759169262`: **SUCCESS**. `npm test`, `npm run build`, service-worker syntax check, Deno checks, and Deno tests all completed successfully.
- First media regression workflow run `50758487928`: **FAILED** because it also invoked the older `pages_module_schema.test.sql`, whose expected policy name `page_showcase_public_select` is obsolete after the merged visibility migration replaced it with `page_showcase_visibility_select`. This was a test selection mismatch, not a failure of the new migration.
- Corrected `.github/workflows/pages-media-regression.yml` to run the current `page_content_visibility.test.sql` plus the new `page_media_multi_image.test.sql`; it no longer runs that stale pre-visibility schema test.
- Corrected media regression workflow run `50759169360`: **IN PROGRESS** at this update; local Supabase stack startup is still running. Do not claim SQL/RLS test pass until this run completes.
- No local browser/device screenshot QA performed. No production migration, merge, or deploy.


### Pages photo upload progress UI — 2026-12-21
- Updated `src/app/pages/PageProfilePage.tsx` on the existing PR #293 branch.
- Replaced plain-text upload status with a shared compact progress surface for Page Create a Post, Showcase item creation, and Showcase photo editing.
- Progress surface shows the active photo thumbnail, current photo number / total, per-photo file name and size, progress track, animated upload indicator, and screen-open guidance. Includes accessible live status/progress semantics and reduced-motion handling.
- Upload sequencing, original file bytes, storage paths, retry-preserved selections, 10-photo cap, 20 MiB per-image cap, and database/storage contracts remain unchanged.
- Source commit: `45092de95b8dac72245c588c63f7cc9947d37a7e`.
- Verification: source update committed. Current-head CI/build and real browser/device visual/upload QA are pending; do not mark verified until checks complete.
- Production migration `pages_multi_image_uploads` applied and read-only verified separately: private `page-media` bucket exists with 20 MiB limit and JPEG/PNG/WebP/GIF allow-list; three Page media Storage policies exist; `page_showcase.image_urls` exists. No merge or deployment performed.


### Page post publish failure — 2026-12-21
- User reproduced the issue on the PR preview: photos uploaded successfully, but publishing ended with “Could not create the Page post.”
- Supabase production logs identify the exact failure: `POST /rest/v1/page_posts` returned HTTP 403 / PostgreSQL SQLSTATE `42501`; PostgreSQL logged `permission denied for table page_posts` and explicitly reported missing INSERT privilege for role `authenticated`.
- Read-only privilege inspection confirmed `authenticated` had SELECT and DELETE on `public.page_posts`, but no INSERT. The existing `page_posts_member_insert` RLS policy and `private.page_can_publish(uuid)` function remain present. The migration that introduced multi-image Page media granted Showcase column privileges but omitted the corresponding Page post INSERT column grant.
- Fix committed on this same PR branch: `supabase/migrations/20261221093000_grant_page_posts_insert.sql` grants INSERT only on `page_id, author_id, content, media_urls, visibility` to `authenticated`. The existing RLS publishing check remains the authorization boundary; RLS is not disabled or broadened.
- Extended `supabase/tests/page_media_multi_image.test.sql` to assert all five INSERT column grants and the continued presence of the RLS policy using `private.page_can_publish`.
- Fix commits: `23bc685486f1860fa4ddc65905ce4f1c9d6a838f` (migration), `3904891aacb46b401610c1a43d70562ed2b4c14f` (regression assertion).
- Production database: this new INSERT grant migration has NOT been applied. It requires separate approval before production schema/privilege change. Existing private `page-media` bucket and image storage policies were previously applied and verified.
- Verification pending: latest-head CI, disposable Supabase regression, and a real preview publish retry. No merge or deployment performed.


### Dedicated Page post editor screen — 2026-12-21
- Implemented on the existing PR #293 branch; no new PR, merge, production migration, or production deployment.
- Added `src/app/pages/PagePostEditorPage.tsx` as a full-screen route for Page post creation and editing.
- New routes: `/pages/:slug/posts/create` and `/pages/:slug/posts/:postId/edit`. Router resolves these before the general Page profile route and suppresses global header/bottom navigation so the editor has a dedicated workspace.
- Page Profile's Create a Post action now navigates to the dedicated screen; each post's Edit action opens the same editor in edit mode.
- Screen loads the Page and verifies owner/admin/editor publishing access from existing Page membership data; it reuses the existing private `page-media` bucket, 20 MiB per-image limit, 10-photo cap, MIME allow-list, original bytes, and existing Page post database/RLS contract.
- Includes Page identity, text editor, visibility selector, existing photo display in edit mode, multi-photo picker/previews/removal for newly selected photos, publish/save actions, loading/error states, responsive light glass surface, and a discard confirmation on the in-screen Back/Cancel actions.
- No schema, RLS, storage policy, business logic, or existing media limits changed in this UI task.
- Verification status: source committed; build, CI, browser rendering, Android Back, keyboard-open behavior, create/edit/publish, upload retry, and 360px/390px device checks are still pending. Do not mark the dedicated screen verified until those checks pass.
- Commits: `ad12175a4c6c8370734f14a0ce7e781cb05a92bb` (new editor), `6e3c31b8fb7e27743d10355cd84883d60f2c5dea` and `e355d722bf11aadef2d8790fec876986cb8aeeba` (routing), `b5b42fab38eeadfb7df76afc60054f313531d236` (Page Profile entry points).

- Follow-up cleanup: removed the embedded Create a Post form and inline text editor from Page Profile entirely; both entry points now navigate to the dedicated route. The dedicated editor retains multi-photo upload feedback and returns to the Page profile using route history after a successful save.
- Additional routing/editor corrections: route post-ID parsing, edit-mode close behavior, and editor typography were corrected in follow-up commits. Latest editor commits include `52a529f7dea8af3948d15495275967ccb7dafd4e`, `3555c4a86baf2be8c1485e2070834891e63cfcfe`, `4b4eb8c415d902713fac694180141cea1aa5768e`, and `4a6687e63889c739515513aea2c46ad8ed6b3a48`.


### Page editor keyboard actions and Page refresh loading — 2026-12-21
- User-reported issues: in Page post edit, the Save/Cancel actions were obscured by the Android keyboard; refreshing a Page profile showed a plain loading state.
- Dedicated Page post editor now tracks Android/browser keyboard obstruction through `window.visualViewport` resize/scroll events and moves a fixed Save/Publish + Cancel action dock above the keyboard. The content reserves space below the editor so the dock does not permanently cover the last fields. Safe-area padding is included.
- Page Profile refresh loading now uses a compact animated skeleton matching the Page layout instead of plain “Loading Page…” text. Reduced-motion preference is respected. If loading remains unresolved for 12 seconds, the screen shows an actionable retry state instead of an indefinite loading view; successful loads clear the timeout state.
- Regression CI investigation: the Pages media workflow created a disposable Supabase project but copied only the multi-image migration, omitting the separately added `20261221093000_grant_page_posts_insert.sql`. This caused its INSERT privilege assertion to fail even though the grant migration exists on the branch. Workflow now copies that grant migration and watches its filename so the existing Page post INSERT grant regression is tested against the full migration set.
- Commits for this fix set: `af92531106b73ddef2956f3948f212b9ae37adc7` (keyboard-aware action dock), `a454a891ee3373b6858a110d6339d235b083202b` and `b991e2e8a19af4435a69440ae2a08c63718c174d` (Page refresh loading/retry), `3dda1a4d8fb3b109f1a97ae1b6bda1d39ef88c25` (regression workflow migration setup), `3baf73470354b5f4ff7e56cad9c18a98e82ac932` (keyboard style typing).
- Verification: earlier Page editor build at `1449cfa662854020175e0540457ccb6071f6b892` passed, but the latest build and corrected regression workflow are pending. Android device keyboard behavior and refresh-on-device remain unverified. No merge or deployment performed.


### 2026-12-22 — Pages Create Post and Showcase modal redesign
- PR #293 was reopened at the user's explicit direction; it remains Draft and targets `main`. No new PR was created.
- `src/app/pages/PageProfilePage.tsx`: Showcase “Add to Showcase” form is now rendered in a dedicated body-level modal with a soft pearl/blue/mist-teal surface, blurred backdrop, compact premium fields, styled photo picker, and sticky action row. Modal is height-limited and scrollable on mobile; backdrop dismissal is disabled while saving.
- `src/app/pages/PagePostEditorPage.tsx`: Page Create a Post editor is presented as a dedicated modal-style workspace with a softened blurred backdrop, floating premium composer surface, and keyboard-aware fixed action dock retained above the Android keyboard.
- Existing Page post routes, Showcase insert/update behavior, storage bucket, upload constraints, visibility schema gating, and RLS contracts were not changed by this visual update.
- Commits: `a43dff5871da8532b715c68e99cfd833e7e38e4d` (Showcase modal), `15c723affebcbcbd070f65a57c562a9a9d0de6f9` (Create Post modal styling), `2de009fbf97eb9e64abc4d178cb4a4133c54fe2d` (Showcase modal conditional fix), plus the latest dialog accessibility follow-up.
- Verification: source committed to the existing PR branch. Build/CI and manual 360px/390px, Android keyboard, Android Back, modal close, Showcase create/edit, and post publish QA are pending; do not call the redesign verified until these pass.
- No merge, deployment, or production database migration was performed.
