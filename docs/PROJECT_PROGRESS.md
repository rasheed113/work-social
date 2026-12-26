# Work Social — Project Progress and Chat Handoff

**Purpose:** Durable, evidence-based handoff between Codex chat sessions.  
**Rule:** This file records verified repository facts and task state. It is not a substitute for checking GitHub.

## Historical Phase 2 baseline (2026-12-20)
- Repository: `rasheed113/work-social`
- Default branch: `main`
- Phase 2 source baseline: `0fe883c23e9a9ccd2112a913ce2d7c9cc05fc405` (verified latest main at task start, 2026-12-20).
- Documentation PR #286: **MERGED**. GitHub confirms merge commit `0fe883c23e9a9ccd2112a913ce2d7c9cc05fc405`.
- Pages PR #285: **MERGED** in prior main history. Do not rebuild Pages.
- PRs #283 and #284: open, diverged from latest main; **do not reuse** their branches.
- PR #282: separate Games draft; not part of this task.
- Phase 2 branch: `docs/phase-2-source-ui-inventory`, created directly from the baseline SHA above.
- Historical task scope at that baseline: documentation inventory only. No application code, database schema/migration, auth, RLS, production data, secrets, or deployment changes.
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


### Approved visual direction update — Soft Colorful Premium 2027
- Date: 2026-12-21.
- User decision: selected Option C and explicitly approved the generated eight-screen Work Social UI mockup as the target visual direction. This is the latest approved visual standard and supersedes the earlier Light Glass-only emphasis wherever they conflict.
- Reference composition: Social Feed, Work dashboard, Finance, Personal Diary, Games, Create Post, Edit Post and Settings.
- Visual language: light cloud/white surfaces; soft pastel module identities; purposeful gradients; refined rounded surfaces; subtle shadows/depth; restrained glass highlights; compact readable typography and consistent controls.
- Module palette: Social = lavender + soft blue; Work = sky blue + mint; Finance/Expense = mint/emerald + peach; Diary = peach + pink + lavender; Games = violet + cyan + soft pink. Strong accessible foreground colors remain mandatory.
- Documentation scope: `AGENTS.md`, `docs/UI_DESIGN_SYSTEM.md`, and `docs/FULL_UI_COVERAGE.md` updated on branch `docs/soft-colorful-premium-2027`, based on verified `main` SHA `4bc68dbfedd5cd314fcd3ae7a37f26fb0738f81f`.
- Engineering boundary: documentation/design direction only. No application source, schema, migrations, RLS, authentication, finance calculations, storage contracts, navigation, production data, merge or deployment changed.
- Mockup fidelity boundary: reference content (sample profiles, balances, charts, posts, names and images) is illustrative only; Codex must use real existing app data and must not introduce mock data or invent missing product features.
- Current status: design direction documented; full-app implementation has NOT started or been verified by this documentation change. Existing open PRs remain untouched, including Pages upload/editor PR #293 and Social Home PR #292.
- Tests/build: not run; documentation-only changes. No visual runtime/device verification is claimed.
- Next exact action: review the documentation PR, merge only after explicit approval, then prepare a source-derived full-app redesign inventory and implementation phases from the latest `main`.


---

### Social Home — Soft Colorful Premium 2027 implementation started
- Date: 2026-12-21.
- Branch: `feat/home-soft-colorful-premium-2027`, created from verified latest `main` SHA `f9725e285516ecfab7ca286330f8583b2e3a3280`.
- Scope: Social Home presentation only. The Home heading/intro, existing Pages shortcut, Create a post entry, community-feed heading and existing PostFeed surfaces are being adapted to the approved Social lavender + soft-blue identity.
- Changed application files:
  - `src/app/pages/HomePage.tsx`: compact Home hierarchy and semantic class-based layout; existing Pages navigation, shared-Page create-post deep link, notification-target lookup/focus, and public PostFeed mount are retained.
  - `src/app/pages/home-premium-2027.css`: new scoped Home styles with cloud canvas, lavender/blue composer treatment, gold Pages icon accent, responsive 360px layout, reduced-motion handling and solid/light surfaces.
  - `src/features/posts/components/PostFeed.tsx`: scoped Home-only overrides for existing feed cards, comment/action surfaces, menus, listboxes and dialogs; existing PostFeed handlers, Supabase queries and interaction state are not intentionally changed.
- Source-derived scope inspected: `HomePage.tsx`, `PostFeed.tsx`, `Router.tsx`, `App.tsx`, existing global styles, and approved design/coverage documents. Home remains the existing social feed; no Finance dashboard, balances, transaction rows, fabricated posts, sample identities or new product features were added.
- Preserved: routes/navigation, notification deep-link handling, Create a post route and shared Page parameter, PostFeed loading and existing post/comment/reaction/share/report/delete behavior, auth/RLS/schema/storage and all finance/work logic.
- Verification: source changes are committed to the working branch. Automated tests and `npm run build` have not been run in this GitHub-only edit session; current-head CI and Cloudflare preview are pending. No runtime screenshots, 360px/390px browser checks or Android device verification are claimed.
- Manual verification still required: full feed rendering, post menus/reactions/comments/replies, edit/report/tag/delete dialogs, media viewer, empty/error states, 360px/390px widths, short viewport, reduced motion, touch feedback and Android Back.
- Status: implementation in progress; not merged and not production-deployed.
- Draft PR: #295 (`https://github.com/rasheed113/work-social/pull/295`), based on latest `main`; current-head CI/build and Cloudflare preview must be checked before device QA.
- Follow-up correction: the Home-only PostFeed visual overrides were moved inside the existing JSX stylesheet template literal after source inspection; verify the corrected current head in CI before treating the branch as buildable.


### Social Home — navigation, post and comment visual pass
- Date: 2026-12-21.
- PR #295 follow-up commit: `86fb238` restyles the existing five-item global bottom navigation only while Social Home is active; route definitions, click handlers, unread badges and active-route semantics are unchanged.
- PR #295 follow-up commit: `6452c3c` extends the existing Home-scoped PostFeed presentation to post headers/identity, privacy chip, reaction/share actions, latest-comment preview, expanded comments surface and comment composer. Existing PostFeed data loading, Supabase queries, comments/replies/reactions and event handlers are unchanged.
- No new navigation destinations, sample posts, fabricated comments, database/RLS/storage changes or production deployment.
- Verification: branch is 11 commits ahead and 0 behind `main` at base `f9725e2`. GitHub build workflow is running for commit `86fb238`; a separate build for the latest `6452c3c` commit must be confirmed. Latest Cloudflare preview for these follow-up commits is not yet confirmed. Browser/device visual QA remains outstanding.
- Status: Draft PR #295 remains open and unmerged.

### Home Create a Post — Soft Colorful Premium 2027 visual pass
- Date: 2026-12-21.
- Branch / PR: `feat/home-soft-colorful-premium-2027` / Draft PR #295.
- File updated: `src/features/posts/components/CreatePostForm.tsx`.
- Applied the approved Social lavender + soft-blue visual language to the full-screen Create a Post experience: gradient header/brand mark, refined author identity and avatar ring, pastel audience chip, editorial composer surface, attachment tool controls, and violet-to-blue Publish action with compact secondary Discard action.
- Improved small-screen/short-viewport spacing and scroll clearance around the action row, including safe-area padding and scroll padding while the Android keyboard reduces the visual viewport. No sticky action bar or forced focus auto-scroll was added.
- Existing post creation API, profile lookup, media/file/location selection, attachment previews/removal, tag prompt/picker, RPC calls, and submit handlers were left unchanged. This is a presentation-only change.
- Source update commit: `b8336d32513da623f2d8cdb208ce534190c5586b`.
- Verification: source update committed. No workflow run was returned yet for this commit; current-head CI/build, browser screenshots, 360px/390px checks, keyboard-open Android testing, and upload/tag runtime checks remain pending. Do not mark Create a Post visually verified until those checks pass.
- No schema, RLS, storage contract, auth, post business logic, production data, merge, or deployment changes.

### Home Create a Post — distinct colorful action controls follow-up
- User review identified that the first visual pass still left the action controls too white.
- Updated `src/features/posts/components/CreatePostForm.tsx` in commit `983dd75f13a87ce821762ce6e291ec431a00e931`: Photo / Video now has a lavender fill, File a sky-blue fill, Location a mint fill, Public feed a stronger lavender-blue chip, Discard a pastel lavender-blue surface, and Publish a saturated violet-to-blue gradient.
- Added visible keyboard focus rings. Existing keyboard viewport layout and all action handlers remain unchanged.
- Verification: source commit pushed; current-head CI and screenshot/device visual QA pending. No merge or production deployment.


### Home quick navigation — Create a Post and Pages premium pass
- Date: 2026-12-21.
- Branch / PR: `feat/home-soft-colorful-premium-2027` / Draft PR #295.
- Updated `src/app/pages/HomePage.tsx` and `src/app/pages/home-premium-2027.css`.
- Create a post entry now has a stronger lavender-to-blue premium surface, gradient creation icon, compact uppercase context label, clearer copy and a dedicated arrow action surface.
- Pages navigation now has a distinct warm gold/peach identity, larger flag icon surface, title + Explore communities helper text and a compact launch affordance.
- Added focus-visible treatment and 360px-specific compact sizing; reduced-motion behavior is retained.
- Existing `/pages` route, `/create-post` route, shared `sharePage` query propagation and all post/page business logic are unchanged. No new destination or placeholder action.
- Source commits: b68a85f35b6854d53b9fda2c156b9cb423e0d002 (HomePage markup), 50698e660fd1a31d6ca6e494e3a0da2a65d6f725 (Home shortcut styling).
- Verification: automated tests/build and current-head CI have not yet been checked for these commits. Browser screenshots, 360px/390px and real Android device QA remain pending. Do not claim visual runtime verification.
- No database, RLS, storage, auth, finance/work logic, merge or production deployment.


### Social Home — post three-dot options menu premium pass
- Date: 2026-12-21.
- Branch / PR: `feat/home-soft-colorful-premium-2027` / Draft PR #295.
- Updated `src/features/posts/components/PostFeed.tsx` in commit `34d2a3731efd4f8f8b6a3f3a42666bae49b594d2`.
- Restyled the existing post-options three-dot trigger with a 40px lavender/blue elevated control and explicit expanded/haspopup accessibility state. Restyled the existing owner/non-owner action menu as a compact light glass surface with consistent touch rows, hover/focus states and distinct destructive action treatment.
- Existing menu actions and handlers remain intact: owner tag people, audience/privacy changes, edit and delete; non-owner tag request, hide, report and copy link. No new actions or behavior/API changes.
- Verification: source committed. Current-head CI/build and manual browser/device interaction checks remain pending; verify menu clipping/placement near viewport edges and 360px/390px widths. No merge or production deployment.


### Social Home — contacts strip and 24-hour update preview
- Date: 2026-12-21.
- PR #295 branch: `feat/home-soft-colorful-premium-2027`.
- Added `src/app/components/HomeContactsStrip.tsx` and mounted it between the Home header and Create a post entry in `src/app/pages/HomePage.tsx`.
- Contacts are loaded from accepted `friends` relationships and real `profiles` rows; the signed-in user’s own update tile is included. No sample contacts or fabricated identities.
- Contacts strip is horizontally scrollable with compact avatars, names, online indicators and last-seen labels. Online contacts sort before offline contacts. Each tile is clickable: active 24-hour update opens a Home overlay preview; otherwise it navigates to that member’s profile. See all opens Friends.
- Active updates are queried from the existing `work_social_statuses` table with `expires_at > now()`; image/video previews use short-lived signed URLs from the existing private `work-social-status-media` bucket. Viewing a friend’s update records a row in the existing `work_social_status_views` table. No new schema, storage bucket, RLS policy or backend API was added.
- Added Home-scoped premium pastel strip and responsive horizontal scrolling / update-preview styling in `src/app/pages/home-premium-2027.css`.
- Preserved existing Home feed, composer, profile routes, friend relationships, presence RPC, status expiry, and existing update visibility enforced by RLS.
- Verification: source and docs commits are on PR #295. Current-head CI/build, browser interaction, mobile horizontal-scroll, signed-media preview and Android device QA must still be checked. No production DB change, merge or production deployment.


### Home contacts ordering correction
- User reported offline contacts with long-inactive presence appearing before contacts last seen a few hours ago.
- Corrected `HomeContactsStrip` ordering: online friends first; then the signed-in user's own tile; then offline friends sorted by `lastSeenAt` descending (most recently active first). Contacts without a visible last-seen timestamp are placed at the end of the offline group. Alphabetical order is only a tie-breaker.
- Existing `useOnlinePresence` data and visibility rules are reused; no fabricated activity timestamps or backend changes.
- Source commit: `d6649057beb5eb9dc99083603206ac13413b7377`.
- Current-head CI and live visual verification pending.


### Home contacts strip — colorful premium and typography refinement
- Date: 2026-12-21.
- Updated `src/app/pages/home-premium-2027.css` in the existing PR #295 branch.
- Refined the contacts surface with layered lavender/blue ambient gradients, stronger elevation, a clearer section-heading hierarchy, a refined See all control, brighter multi-color 24-hour update rings, cleaner online indicators, and compact high-contrast name/last-seen typography.
- Preserved the horizontal scroll, avatar/profile/update click behavior, online/offline ordering, status preview, presence data, and all existing handlers. No sample contacts, fake statuses, database/RLS/storage changes or new routes.
- Responsive sizing remains compact at 360px; reduced-motion handling retained.
- Verification: source styling committed. Current-head CI/build and browser/Android visual QA still need confirmation; no screenshot or device verification is claimed. PR #295 remains a draft and is not merged/deployed.


### Home contacts strip — compact height and live update avatar — 2026-12-21
- Base: latest verified `main` SHA `41af5889a2aa05596bd88ab96ac4254d3b2c53fb`; branch: `feat/home-contacts-compact-status-avatar`.
- User request: reduce the contacts card's vertical footprint without changing avatar dimensions; connect the own-avatar plus control to real 24-hour update creation; show each contact's latest active posted image as their avatar preview until that update expires.
- `HomeContactsStrip.tsx`: preserve existing 57px desktop / 53px narrow-mobile avatar dimensions; display the latest active image status using a short-lived signed URL bounded by its status expiry; reload contacts when the nearest active status expires; make the own-avatar plus control open the existing update composer flow.
- `Router.tsx`: expose the existing `WorkSocialUpdatesPage` at `/updates` so the plus control reaches the real photo/video/text uploader and existing `work_social_statuses` create flow (not a placeholder).
- `home-premium-2027.css`: reduce only card/header/track vertical spacing; keep avatar sizing unchanged and keep the contacts strip horizontally scrollable.
- No schema, migration, RLS, storage bucket, auth, finance/work calculation, status expiry policy, or new backend API changes.
- Verification at implementation time: source-level changes only; tests/build/CI and browser/device screenshots still pending. No merge/deploy or real-device verification.
- Next exact action: run `npm test` and `npm run build`, inspect current-head CI, then review 360px/390px contacts strip, signed-image expiry refresh, and the plus-to-update publish flow on Android.


### Home contacts — circular avatar and compact plus-button correction — 2026-12-22
- Follow-up to Draft PR #296 on branch `feat/home-contacts-compact-status-avatar`; base `main` SHA `41af5889a2aa05596bd88ab96ac4254d3b2c53fb`.
- User screenshot showed the signed-in user's avatar/update preview rendered with distorted proportions and the plus action appearing oversized/pill-like.
- Updated `src/app/components/HomeContactsStrip.tsx` so the plus glyph has a dedicated visual mark inside its own button.
- Updated `src/app/pages/home-premium-2027.css` to lock avatar wrapper and image/fallback to square dimensions with a circular crop, prevent flex/intrinsic image sizing from stretching the avatar, and make the plus mark a small 19px circle inside a larger 36px hit area.
- Preserved 57px desktop / 53px narrow-mobile avatar dimensions, avatar-only strip, horizontal scrolling, status image previews/expiry refresh, online-first ordering, and the existing `/updates` publishing action.
- No changes to database, RLS, storage, auth, status expiry, or update publishing behavior.
- Verification for this follow-up: source changes only at commit time; tests/build/current-head CI and 360px/390px browser plus Android visual QA remain pending. No merge or deployment.


### 24-hour update viewer — immersive full-screen redesign — 2026-12-22
- User requested a modern, full-screen photo/video update viewing experience after the Home avatar-to-update flow was added.
- Continued on Draft PR #296 branch `feat/home-contacts-compact-status-avatar`; base `main` SHA `41af5889a2aa05596bd88ab96ac4254d3b2c53fb`.
- Updated `src/app/pages/WorkSocialUpdatesPage.tsx` viewer only: full-viewport dark immersive media stage, safe-area-aware top/bottom layout, per-update progress segments, profile avatar/name/time header, compact close control, image/video contain behavior, text overlay/text-only presentation, tap-zone and swipe navigation, Previous/Next controls, Escape/Android Back close compatibility, and compact owner-only seen list/delete action.
- Existing status query, signed media URL expiry, view recording, delete authorization/storage cleanup, 24-hour expiration, publishing and upload behavior remain unchanged.
- No schema, migration, RLS, storage, auth, finance or business-rule changes.
- Verification at commit time: source-level implementation only. Current-head CI, automated tests/build, 360px/390px and short-height viewport checks, Android Back and real-device media playback QA remain pending. No merge or deployment.


### Status viewer visual refinement — edge-to-edge media layout — 2026-12-22
- Follow-up to user screenshot feedback: the prior card-style status presentation was rejected as dated. The screenshot was from the currently deployed app; Draft PR #296 is not live until merged/deployed.
- Refined `src/app/pages/WorkSocialUpdatesPage.tsx` on the existing PR #296 branch to remove the centered/card visual treatment entirely.
- Viewer now uses an edge-to-edge dark canvas with a full-viewport media stage; photo uses an undistorted contain foreground over a softly blurred, full-bleed version of the same photo to avoid empty side bars; header/progress/close and expiry/owner controls are floating overlays with safe-area spacing.
- Video remains full-stage with native controls; existing swipe/tap-zone navigation, update data, expiry, view tracking and delete authorization are retained.
- No database, storage, RLS, auth, or business logic changes.
- New refinement commit: `2e0c354f4645e1ca35dddccd081079f3f421748d`. CI/build and Android device QA for this exact head are pending. PR remains Draft; no merge or deploy.


### Custom Status video player — 2026-12-22
- User rejected the native browser video controls as dated ("Nokia RealPlayer") and the still-card presentation in the live screenshots.
- Replaced native `<video controls>` with a custom in-viewer player in `src/app/pages/WorkSocialUpdatesPage.tsx`: custom play/pause, seek timeline, elapsed/total time, mute toggle, central play affordance, and fullscreen toggle.
- Fullscreen is requested on the entire viewer surface (not only the media stage), so header/progress/close and lower controls remain visible together.
- Video element remains inline-capable on mobile; no custom encoding/transcoding or media storage changes.
- Existing signed URL expiry, status data, view tracking, deletion and navigation logic remain unchanged.
- Commits: `52ca80511ff705760cb5165f99bdeaac43fc4850` (custom controls), `04d3def001e13d629cf278eb30f2c3827247776a` (fullscreen overlays).
- Exact latest-head CI/build and Android playback QA pending. PR #296 remains Draft; no merge or deployment.


### Actual Home avatar-triggered update viewer correction — 2026-12-22
- Root cause found from source inspection: the Home avatars do NOT open `WorkSocialUpdatesPage.tsx`. `HomeContactsStrip.tsx` owns a separate inline viewer with legacy `.ws-home-update-viewer-card` white-card styles. Earlier redesign work targeted the /updates page, so it could not change the viewer opened from Home avatars. This explains why the live Home avatar viewer remained unchanged.
- Corrected the actual path in `src/app/components/HomeContactsStrip.tsx`: avatar opens the selected person's ordered status sequence, tracks active index, signs each selected media URL, and exposes working Previous/Next navigation with progress segments. Owner-specific seen recording remains in place.
- Replaced the actual Home viewer's card CSS in `src/app/pages/home-premium-2027.css` with a fixed edge-to-edge, zero-border/zero-radius full-screen viewer; photo media is contained over a blurred full-bleed background, with floating identity/progress/close and expiry/navigation overlays.
- This is the actual Home avatar flow; changes to `WorkSocialUpdatesPage.tsx` alone were not sufficient.
- Commits: `e87baee5b85b5026cfc6b967c121f810d527884c` (Home viewer sequence/navigation), `083f8be6813a29f2a514462741c5f7f751339492` (Home viewer fullscreen styling).
- Exact latest-head build, route/device testing, and visual QA pending. PR #296 remains Draft. No merge or deployment.


### Home update viewer invisible navigation tap-zones — 2026-12-22
- User screenshot showed large white/grey side panels over the media. These were the transparent previous/next navigation buttons inheriting global button appearance styles.
- Added highly specific reset rules scoped to the Home update viewer side navigation buttons: no fill, border, radius, outline, shadow, pseudo-element, or tap highlight. The side zones remain clickable for previous/next navigation but visually transparent.
- Commit: `a2ea40236cc693c3f8784e74ffe34f6e36e1d580`.
- Latest-head CI and mobile browser visual verification pending; PR #296 remains Draft and is not deployed.


### Home Updates cross-contact viewer, views, reactions and Inbox replies — 2026-12-22
- Base/main SHA verified: `41af5889a2aa05596bd88ab96ac4254d3b2c53fb`; branch `feat/home-contacts-compact-status-avatar`; PR #296 remains Draft.
- Actual entry point remains `src/app/components/HomeContactsStrip.tsx` (Home avatar tap). `WorkSocialUpdatesPage.tsx` is a separate route and is not the Home avatar viewer.
- Implemented one stable cross-contact story queue: contacts with unseen active updates sort first; within unseen/viewed groups, online contacts then most-recent visible last-seen sort first. A selected contact starts at its first unseen update; Next/Previous continues through the remaining contacts without closing the viewer. Updates within one owner are ordered oldest-first after unseen-first grouping.
- Existing `work_social_status_views` is reused: opening another user's active update upserts one unique viewer record. The owner can see the persisted viewer count and a list with viewer names/avatars/times for the active update.
- Added `work_social_status_reactions` and `work_social_status_replies` with RLS. New authenticated RPCs validate the active status audience, create/reuse the existing direct conversation, persist the interaction, and insert a real Inbox `messages` row. Existing `trg_notify_message` trigger creates the recipient's message notification. Reactions toggle off when the same emoji is tapped again; changed/new reactions are sent to Inbox.
- Added real reaction controls and reply composer to the Home viewer. Reply text is limited to 4,000 characters. Errors are surfaced; success is shown only after RPC completion.
- Changed files: `src/app/components/HomeContactsStrip.tsx`, `src/app/pages/home-premium-2027.css`, `src/app/pages/chatExperienceRegression.test.mjs`, `supabase/migrations/20261222090000_work_social_status_reactions_and_inbox_replies.sql`, `supabase/tests/work_social_status_interactions.test.sql`, `docs/PROJECT_PROGRESS.md`.
- Regression assertions added to the existing `npm test`-included chat/updates test for unseen-first queue, cross-contact navigation, view count, and real RPC/message persistence. SQL structural/security regression file added; it has not yet been run against a disposable local database.
- Production schema inspected read-only: `work_social_statuses`, `work_social_status_views`, `messages`, `message_reactions`, `conversations` and `conversation_members` exist. Existing `create_direct_conversation(uuid)` RPC exists; existing `messages` table has an active `trg_notify_message` trigger which inserts Inbox notifications.
- No production SQL executed; migration is committed to PR only and is not applied. No merge or deployment.
- Build evidence: CI run `50971609097` for commit `2ebf1d3` succeeded; CI run `50971587796` for `bb7de76` succeeded. Later commits `c14df5c` and `d888f8b` still require exact-head CI. Android device visual/interaction QA remains pending.
- Known verification gap: status interaction RPCs and RLS test require disposable Supabase integration execution before the PR can be marked ready. No production migration approval requested or assumed.
- Next action: verify exact latest-head build and run the status interaction SQL regression against a disposable local Supabase database, then inspect the final diff.


### Home avatar viewer final interaction/player refinement — 2026-12-22
- Follow-up implementation remains on PR #296, base `main` SHA `41af5889a2aa05596bd88ab96ac4254d3b2c53fb`.
- Added realtime refresh for the owner's active status viewer list using the existing `work_social_status_views` publication; new views now refresh the visible count/list while the owner is viewing.
- Corrected the actual Home avatar viewer's video path too: replaced native browser `<video controls>` with custom play/pause, seek timeline, elapsed/total time, mute/unmute, center play affordance, and full-viewer fullscreen. This is in `HomeContactsStrip.tsx`; the earlier custom player work limited to `WorkSocialUpdatesPage.tsx` did not affect the Home avatar entry path.
- Positioned the reply/reaction composer above the custom video controls and viewer footer to avoid overlap.
- Updated `chatExperienceRegression.test.mjs` to assert the Home avatar viewer does not render native video controls and uses the custom fullscreen/mute controls.
- Latest code/test commits: `829f38a` (Home custom player), `f2ba3cc` (player styling), `a2d22f1` (reply/video spacing), `25b7745` (CSS spacing), `d895d26` (regression assertions), `7134e1a` (realtime view count), `df9ef1e` (migration grant cleanup).
- Exact current-head CI is pending. Earlier successful build runs do not prove the latest head. SQL regression remains unrun against disposable Supabase. Real Android device QA remains pending.
- No production migration, merge or deployment has occurred.


### Production status interaction migration + timed viewer progression — 2026-12-22
- User explicitly selected Option A: apply the status interaction database migration to production without merging PR #296. This authorization was used only for the database migration; PR merge and app deployment remain unapproved/not performed.
- Production Supabase project `ejpcgcaoqyqjionvtsdi` was confirmed ACTIVE_HEALTHY. Read-only prerequisites verified: existing `work_social_statuses`, `work_social_status_views`, `messages`, `create_direct_conversation(uuid)`, `private.can_view_work_social_status(uuid)`, message notification trigger, and Realtime publication for status views.
- Applied migration `work_social_status_reactions_and_inbox_replies` (source file `supabase/migrations/20261222090000_work_social_status_reactions_and_inbox_replies.sql`) directly to production using Supabase migration application. Supabase returned success; migration history now includes version `20261222043313`.
- Executed `supabase/tests/work_social_status_interactions.test.sql` against production after application; it completed with no exception. Follow-up read-only verification confirms both tables exist, authenticated role can execute both RPCs, anon cannot execute either RPC, and reactions are published to Realtime.
- Home viewer now auto-advances image/text updates after 5 seconds using a moving segmented progress strip; video segment tracks currentTime/duration and advances only on the video `ended` event. The last item closes the viewer. Previous/Next remains manual and per-item timer resets when active status changes.
- Changed paths for timed progression: `src/app/components/HomeContactsStrip.tsx`, `src/app/pages/home-premium-2027.css`, `src/app/pages/chatExperienceRegression.test.mjs`.
- Timed progression commits: `b3982e0` (viewer logic), `0942c9a` (progress styling), `68de246` (regression assertions).
- Latest build CI run `50972942168` for exact head `68de246be2228119d60defba51ee6f2e3c386971` was queued/in progress at time of this update; do not claim latest-head CI pass until completed.
- PR #296 remains Draft. No merge or Cloudflare deployment. App UI remains pending deploy; production DB migration is applied.
- Disposable Supabase branch was not created because Supabase required separate cost confirmation. Instead, schema prerequisites were checked read-only before production migration and the SQL structural/security regression was run after migration.


### Status video play affordance polish — 2026-12-22
- Replaced the flat white center play disc in the actual Home avatar status viewer with a premium blue-to-violet gradient glass button, custom white play glyph, soft outer halo, subtle border/highlight, press feedback, focus-visible treatment, and reduced-motion support.
- Styled the compact video-toolbar play/pause control to match the same blue-violet visual language.
- Scope limited to `src/app/pages/home-premium-2027.css`; regression assertions added to `src/app/pages/chatExperienceRegression.test.mjs`.
- Commits: `40a6668` (visual styling), `5f9e6f9` (regression assertions).
- PR #296 remains Draft; no merge or Cloudflare deployment. CI for the latest styling/test commits must be checked before claiming pass.


### PR #296 — Home status video viewer controls polish (2026-12-22)
- Replaced overlapping invisible side navigation tap-zones with explicit Previous / Next footer controls.
- Rebuilt the video toolbar as a compact glass control rail with a single premium play/pause control, seek timeline, elapsed/duration labels, mute, and fullscreen.
- Reserved independent vertical space for the video stage, toolbar, reactions/reply area, and bottom navigation; included mobile safe-area spacing.
- Preserved video playback duration tracking, ended-to-next behavior, final-item close behavior, and fullscreen viewer ownership.
- Validation pending on the new commit: regression suite and production build via GitHub Actions. No merge or Cloudflare deployment authorized.


### Updates / My Day composer premium redesign — 2026-12-22
- Redesigned the /updates page header and My Day summary with compact premium typography, blue-violet accent, avatar treatment and a single prominent Share update action.
- Replaced the always-visible inline text composer with a dedicated responsive modal window. The composer includes message input, Photo / Video picker, selected-file details/removal, real upload progress, and premium Publish / Cancel / close actions.
- Added Escape and backdrop dismissal when not uploading; prevent dismissal while publishing/uploading. A Page-share deep link opens the composer with its prepared draft.
- Existing status insert, private bucket upload, 50 MB validation, upload progress events, expiry, view tracking, delete and signed URL behavior remain unchanged. Successful publish closes the composer and refreshes active updates.
- Regression assertions added for the dedicated dialog, premium publish/cancel controls and upload progress. Exact-head CI/build and Android keyboard/safe-area visual QA remain pending. PR #296 remains Draft; no merge or Cloudflare deployment.


### Updates screen — Soft Colorful Premium 2027 refinement — 2026-12-22
- Continued on existing Draft PR #296 branch `feat/home-contacts-compact-status-avatar`; PR base `main` SHA `41af5889a2aa05596bd88ab96ac4254d3b2c53fb`. No new PR.
- Design source inspected: `AGENTS.md`, `docs/UI_DESIGN_SYSTEM.md` section **Soft Colorful Premium 2027 — approved visual target**, `docs/FULL_UI_COVERAGE.md`, and `docs/RELEASE_GATES.md`.
- Applied the documented light Coco/cloud foundation, Social lavender + soft-blue identity, restrained gradients, compact white/pastel surfaces, fine cool-neutral borders, subtle elevation, Poppins hierarchy, readable metadata and responsive touch-sized controls.
- Redesigned the Updates page hierarchy and Recent updates rows: real avatar/fallback, latest update media-type label (Photo / Video / Text from the actual row), latest post time, real per-person update count, compact count badge, and clear row affordance. Added a purposeful empty state and people count. No sample content or fabricated status data.
- Added responsive rules down to 360px and reduced-motion handling. Existing status queries, 24-hour expiry, signed media, publish/upload, view tracking, delete authorization, viewer navigation and composer behavior are unchanged.
- Changed: `src/app/pages/WorkSocialUpdatesPage.tsx`, `src/app/pages/chatExperienceRegression.test.mjs`, this progress ledger.
- Regression assertions added for the Recent updates hierarchy, real media type/count fields, design direction marker and 360px rules. Tests/build/current-head CI and browser/Android visual/keyboard QA have not yet been run for this change.
- PR #296 remains Draft/open. No merge, production deployment, schema/RLS/storage/auth or business-logic change.
- Next action: run focused regression + `npm test` + `npm run build`, inspect exact-head CI, then verify 360px/390px and keyboard-open Android layouts with screenshots.


### CI failure triage — Updates media picker regression assertion — 2026-12-22
- Exact failing workflow: GitHub Actions run `50977013052`, job `build`, at commit `5948178515e896d584565208b2eb3dcfa3371870`.
- `npm install` succeeded. `npm test` failed in `src/app/pages/chatExperienceRegression.test.mjs:72`: the old assertion searched for contiguous literal `＋ Photo / Video`, but premium JSX correctly separates the plus icon and label into nested spans. This was a stale test selector, not a runtime/product failure.
- Updated the assertion to verify exactly one `.ws-update-media-picker` and its plus icon + Photo / Video label in the actual JSX structure.
- Focused test, full test suite and build must rerun on the new commit; previous run skipped build because `npm test` failed. No merge/deploy.

### Updates hero — Soft Colorful Premium typography refinement — 2026-12-22
- Continued the existing Draft PR #296 branch `feat/home-contacts-compact-status-avatar`; base `main` SHA `41af5889a2aa05596bd88ab96ac4254d3b2c53fb`.
- Refined the Updates hero into a compact pale blue-to-lavender surface with a soft 24h mark, refined blue-violet Share update action, and improved title/supporting-copy contrast. Tuned My Day, expiry, Recent updates and row metadata text colors to a coordinated soft-ink/muted-blue palette.
- Added 480px and 360px responsive refinements; no content/data, status lifecycle, upload, expiry, viewer, authorization, schema or backend behavior changed.
- Changed: `src/app/pages/WorkSocialUpdatesPage.tsx`, `src/app/pages/chatExperienceRegression.test.mjs`, this progress ledger.
- Commits: `fc6f6d6` (hero and typography), `1f14c7d` (regression assertions).
- Tests/build and exact-head CI have not yet been run for these latest commits. Browser screenshots and 360px/390px/Android visual QA remain pending. PR #296 remains Draft/open; no merge or Cloudflare deployment.


### Autonomous A-to-Z full-screen engineering protocol — 2026-12-22
- User requested a permanent instruction so Codex independently audits and completes a whole screen when asked for a full/A-to-Z redesign, instead of waiting for the user to enumerate every button or issue.
- Added the mandatory agent operating protocol to `AGENTS.md`: source-first discovery, complete visible/hidden interaction inventory, end-to-end API/backend/permission tracing, whole-screen Soft Colorful Premium design ownership, keyboard/viewport/Android Back checks, real implementation, self-review, evidence-based reporting and explicit approval boundaries.
- Added the matching acceptance workflow to `docs/FULL_UI_COVERAGE.md`, including state coverage, interaction tracing, visual and keyboard review, regression verification, independent decisions and the definition of completion.
- Scope is documentation/instructions only. No application source, tests, database, RLS, production data, secrets, merge or deployment changed by this documentation update.
- Added on existing Draft PR #296 branch `feat/home-contacts-compact-status-avatar`; PR #296 remains open and Draft. No new PR created.
- Verification: post-write fetch confirmed the protocol sections exist in both `AGENTS.md` and `docs/FULL_UI_COVERAGE.md`, and this handoff entry exists. Final documentation commit: `f42c99fdae0011d129d09ec4487e512b55a23818`. No application tests/build are claimed for this docs-only change.
- Next action: use this protocol for the next full-screen task; keep merge/deploy and production changes behind explicit approval.

### Marketplace — Soft Colorful Premium 2027 implementation — 2026-12-22
- User requested the Marketplace screen be updated to the approved 2027 direction, using Social Home as the visual source of truth and repository documentation as the engineering contract.
- Baseline: latest verified `main` SHA `86f3a0b7c5e54dc5022abd09da644ef3ca6cd6ff`; branch `feat/marketplace-home-premium-a-to-z` created from that exact SHA.
- Read `AGENTS.md`, `docs/UI_DESIGN_SYSTEM.md` (Soft Colorful Premium 2027 approved visual target), `docs/FULL_UI_COVERAGE.md`, `docs/PROJECT_PROGRESS.md`, and `docs/RELEASE_GATES.md`. Compared the actual Home page source and `home-premium-2027.css` against Marketplace source.
- Source-derived Marketplace inventory: discovery header and Post an Ad; Explore / My Listings / My Applications tabs; search and category chips; loading/error/notice/empty/populated states; listing cards and profile navigation; photo gallery, thumbnails, previous/next and full-screen viewer with Escape/Android Back handling; create/edit composer; listing type/category/price-period dropdowns; title/description/location/price/condition/contact fields; photo picker, previews and removal of newly selected files; inquiry/application dialog; manage listing dialog; status transitions; sale-source selection; destructive listing deletion.
- Implemented in `src/features/marketplace/pages/MarketplacePage.tsx`: aligned the page canvas, gradient hero, CTA, tabs, search/category surfaces, listing cards, gallery, dropdowns, composer, response/manage dialogs and feedback states with Home's lavender-to-blue Soft Colorful Premium language; added compact responsive refinements, focus-visible and reduced-motion styling.
- Replaced the browser-native sale-source `select` with the existing custom light Marketplace dropdown. Replaced native `window.confirm` deletion with an accessible in-app destructive confirmation dialog. Existing API calls, listing status semantics, authentication, RLS, schema, storage contracts and finance/business logic were not changed.
- Commit: `f59bfa97da575744e81170f6587901315e867dfe`.
- Source verification after commit: confirmed new styling and custom confirmation exist; confirmed `window.confirm` and native `<select>` are absent from MarketplacePage. This is source inspection only, not a build/test result.
- Known existing functional gaps intentionally not simulated or silently expanded in this visual task: edit flow keeps existing uploaded photos and only allows removal of newly selected photos; seller-side received application/inquiry management is not exposed in the current page; no separate listing-detail route was found in the inspected component. These require separate end-to-end API/RLS/storage review before implementation.
- Verification status: `npm test`, `npm run build`, exact-head CI, screenshots, browser/device checks and Android keyboard/Back checks have **not** been run in this environment. Do not mark Marketplace Verified. No production migration, merge or Cloudflare deployment performed.
- Next action: inspect exact-head GitHub Actions, run focused/full tests and build in a real build environment, then complete 360px/390px/short-viewport and Android keyboard/device visual QA before review/merge approval.

- Follow-up scope added per user request: expanded the 2027 visual system across every listing/post card and nested Marketplace posting surface, not just the discovery header. Listing cards now have consistent elevated surfaces, seller identity treatment, category/status chips, image/gallery framing, compact metadata and action rows. Full-screen photo viewer controls, Create/Edit Listing composer fields, dropdowns, optional/required field states, photo-picker/upload affordance, previews, response/manage/delete dialogs and short-viewport layout received matching styling.
- Composer now explicitly uses a flex column with independently scrollable form body and a non-sticky, always-visible action footer; mobile safe-area and short-height refinements preserve Cancel/Publish/Save access while scrolling. No business logic or upload behavior was changed.
- Follow-up implementation commit: `1c6f4ca070fce5aa7d7eb6f5e5f61c1004114273`. Visual/source inspection only; runtime screenshots, tests and build remain pending.


### Same-tab refresh and scroll reset — 2026-12-22
- User requested that re-tapping the active Global Footer tab on Home, Activity/Notifications or Marketplace should refresh that current page and return it to the top.
- Updated `src/app/navigationHistory.ts`: selecting the already-active route for `/`, `/notifications` or `/marketplace` (including Marketplace subpaths) now performs a real browser reload instead of silently returning.
- Updated `src/app/Router.tsx`: a one-time session marker plus manual browser scroll restoration resets the viewport to the top after that reload. Normal navigation to a different route and other footer tabs are unchanged.
- No data/API, auth, RLS, database, listing, notification or feed business logic changed.
- Verification: GitHub source writes and post-write source fetch are required; build/tests and browser/Android runtime checks are not yet run. No merge or deployment.


### Global footer bottom-edge alignment — 2026-12-22
- User reported a small visible gap below the Global Footer and requested it sit flush with the bottom edge of the screen.
- Adjusted only the fixed Global Footer anchor in `src/app/Router.tsx` from `bottom: 0px` to `bottom: -2px` to cover the thin viewport/border seam. Existing safe-area bottom padding remains in place so footer controls retain device inset clearance.
- No footer navigation routes, dimensions, item layout, or page behavior changed.
- Source write/fetch verification required; no runtime device screenshot or Android QA claimed. No merge or deployment.


### Marketplace listing social interactions + direct seller chat — 2026-12-22
- Continued the existing Draft PR #297 branch `feat/marketplace-home-premium-a-to-z`; no new PR or branch.
- Source audit compared `src/features/marketplace/pages/MarketplacePage.tsx` with `src/features/posts/components/PostFeed.tsx`, `src/app/pages/InboxPage.tsx`, the existing Marketplace API/schema and current RLS contracts.
- Added `src/features/marketplace/components/MarketplaceListingSocial.tsx`: real six-option reactions (one per profile/listing), reaction counts/current-user state, real comment loading and insertion, compact Home-inspired pastel comment surface, avatar/name, keyboard Enter-to-send and loading/error handling.
- Added migration `supabase/migrations/20261222130000_marketplace_listing_social_interactions.sql`: listing reactions, listing comments and per-user hidden listings, indexes, RLS policies and authenticated grants. Comments/reactions are readable only for active listings or by the listing owner; inserts require the authenticated profile and an active listing owned by someone else; comment deletion permits author or listing owner.
- Marketplace cards now include the real interaction component; direct Chat invokes the existing `create_direct_conversation(target_profile)` RPC and navigates to `/inbox?conversation=<id>`. Existing Apply/Contact inquiry flow is preserved.
- Added a premium 3-dot listing menu: owner gets Manage listing; other viewers get Message seller and Hide this listing; all viewers get Copy listing link. Hidden listings are filtered from the browse API using the new per-user hide table. Shared links include the listing ID and scroll to that card when the Marketplace page loads.
- Added `src/features/marketplace/marketplaceSocialRegression.test.mjs` and included it in `npm test` via `package.json`.
- Commits: `ebb4db5` (social component), `407be96` (migration), `a11ae4d` (Marketplace UI/chat/menu integration), `cb5bec3` (hidden listing filter), `4920df2` (regression assertions), `9ec71c2` (test script).
- Verification status at this entry: source fetch confirms files and integration points exist. The regression test, full test suite, TypeScript build, CI and disposable-database RLS execution have not yet been run. Migration is committed to the PR only; it has NOT been applied to production. Android keyboard, Back, 360px/390px and actual Inbox chat QA remain pending.
- No merge, production migration, Cloudflare deployment or production data changes.
- Known limitations to review before marking complete: listing reports are not included in the 3-dot menu. Home-style comment replies, edit/delete, mentions and six-reaction comment/reply interactions are now implemented on this branch; runtime validation remains pending.
- Next action: run exact-head CI/build/tests, execute the migration and RLS tests against a disposable Supabase database, then complete browser and Android device interaction QA before review.


### Marketplace listing social interactions — production DB migration applied only — 2026-12-22
- Boss explicitly approved applying the Marketplace social-interactions migration to the production Supabase database, while explicitly prohibiting PR merge and application deployment.
- Production project: `work-social` (`ejpcgcaoqyqjionvtsdi`), region `ap-northeast-2`, PostgreSQL 17.6.1.165, status ACTIVE_HEALTHY.
- Applied migration: `marketplace_listing_social_interactions`; production migration history version `20261222060834`.
- Applied the branch migration `supabase/migrations/20261222130000_marketplace_listing_social_interactions.sql`, including the owner-comment RLS adjustment committed as `d563dca82f5c7ecd83f1fc7fbe214ffc31bb0f37`.
- Post-apply verification: all three tables exist (`marketplace_listing_reactions`, `marketplace_listing_comments`, `hidden_marketplace_listings`); RLS is enabled on all three; authenticated table grants exist for the required CRUD operations; all expected table-specific policies are present; current row counts are 0/0/0 (no existing rows changed).
- Supabase security issues query completed. It reports existing project-wide warnings including leaked-password protection disabled and SECURITY DEFINER functions callable by authenticated users; these are pre-existing and outside this Marketplace migration's scope. No migration-specific finding was returned in the listed findings.
- Scope boundary honored: PR #297 remains open and Draft; it was NOT merged. No Cloudflare/Workers build or deployment was started. No unrelated database objects or application data were changed.
- Note: production schema is now ahead of `main` until the migration is eventually merged; do not merge/deploy automatically. Runtime UI validation still requires the app code to be deployed separately.


### Marketplace comments: Home-style replies, mentions and thread safety — 2026-12-22
- User reported Marketplace comment replies were not working and requested premium comments/replies matching Home, including mentions.
- Reworked `src/features/marketplace/components/MarketplaceListingSocial.tsx` to load top-level comments and replies, submit replies against their root comment, auto-prefix the replied-to member's `@username` (excluding self), render resolved mentions as blue clickable profile links, and allow removing the mention chip before sending.
- Added compact threaded comment presentation with avatars/profile links, timestamps, per-comment Edit/Delete menu, keyboard-safe composer (Enter sends; Shift+Enter inserts a newline), and first-two-replies collapse with “See more replies”. Reply-to-reply remains in the same second-level thread.
- Added migration `supabase/migrations/20261222140000_marketplace_comment_threads_mentions.sql`: self-referencing parent FK, reply index, same-listing/root-only parent validation, RLS insert policy for valid roots, and notification trigger reusing existing `comment_reply` and `mention_comment` notification types.
- Added regression assertions for reply persistence, 2-level enforcement, mention links and notification trigger.
- Production database migration has NOT been applied. This is a new schema change required for replies; existing production Marketplace comments remain intact and have no parent column until this migration is explicitly applied.
- Verification: GitHub source writes are recorded on the existing PR branch. Build, regression tests, CI, disposable-database RLS tests and browser/Android interaction QA have not yet run. No merge and no deployment.


### Marketplace comment reply follow-up — notification routing and DB safety — 2026-12-22
- Hardened the new Marketplace comment notification trigger after checking production notification foreign keys: Marketplace listing/comment UUIDs are stored in notification metadata, not in the existing `post_id` / `comment_id` columns (those reference Home posts and post comments). This avoids invalid cross-table FK writes.
- Updated Notifications routing so Marketplace comment, reply and mention notifications open the exact `/marketplace?listing=<id>` card. Root listing comments use Marketplace-specific notification wording.
- Existing Home notification behavior remains unchanged.
- Production migration remains pending explicit approval; no database DDL was applied in this follow-up. No merge or deployment.


### Home + Marketplace comment and reply reactions — 2026-12-22
- User identified the missing comment-level reactions and requested the same capability on Home and Marketplace comments and replies within the existing PR #297.
- Home already had comment/reply reaction persistence and a picker, but its options differed from the requested product set. Added a dedicated comment reaction set: Like, Dislike, Angry, Love, Sad and Laugh. Existing Home post-level reactions remain unchanged.
- Updated Home comment reaction typing/UI to use the dedicated six-option set for both root comments and replies.
- Added migration `supabase/migrations/20261222150000_comment_reactions_dislike_laugh_marketplace.sql`:
  - Migrates existing Home comment `haha` values to `laugh` and `wow` values to `like` before tightening the allowed reaction constraint.
  - Creates isolated `marketplace_listing_comment_reactions` storage with one reaction per profile/comment, comment cascade deletion, six-value check constraint, authenticated grants and RLS policies.
  - RLS limits reads/writes to comments on visible listings and restricts insert/update/delete to the reacting profile.
- Updated `MarketplaceListingSocial.tsx` to load and persist reactions independently for every Marketplace comment and reply, show the selected reaction and total count, and provide the six-option picker.
- Extended `marketplaceSocialRegression.test.mjs` to assert all six reaction values, Home and Marketplace comment/reply reaction wiring, isolated Marketplace storage and migration safety for existing Home reaction data.
- Production migration `20261222150000_comment_reactions_dislike_laugh_marketplace.sql` has NOT been applied. No production schema/data changes, merge or deployment were performed for this feature.
- Verification status: source changes are committed to the existing PR branch. Build, regression tests, CI, disposable-database RLS tests and browser/Android interaction QA remain pending; do not call this feature verified until those checks complete.


### Comment reaction and Marketplace comments UI refinement — 2026-12-22
- User requested compact/limited reaction summaries with a More affordance, horizontal reaction selection instead of a floating card, and a clearly visible View comments action on Marketplace listings.
- Home and Marketplace comment/reply reaction summaries now show at most three reaction types initially, a More/Less control when additional types exist, and a capped total count (99+).
- Both comment reaction pickers now render as inline horizontal strips with horizontal overflow on narrow screens; removed the floating white reaction-picker card treatment.
- Marketplace social footer action label changed from “Comments” to “View comments” and retains the comment count with a 99+ cap.
- Regression assertions added for summary limits, More control, horizontal picker layout and Marketplace View comments label.
- No database migration, production data change, merge or deployment was performed for these UI refinements. Runtime build/tests and browser/Android QA remain pending.


### Cross-module post and comment reaction picker — 2026-12-22
- Continued the existing Draft PR #297 branch `feat/marketplace-home-premium-a-to-z`; no new branch or PR.
- Added shared `src/features/posts/components/ReactionPickerModal.tsx`: accessible dedicated dialog, backdrop dismissal, Escape handling, body-scroll lock, selected-reaction state, responsive reaction grid, and a More reactions control that expands from the first four supported reactions to the complete existing module-specific list.
- Home: replaced the inline post and comment/reply reaction strips/popovers in `PostFeed.tsx` with the shared modal. Existing Home post/comment reaction persistence, counts and selected reaction state are retained.
- Marketplace: replaced listing-post and comment/reply inline reaction pickers in `MarketplaceListingSocial.tsx` with the same shared modal. Existing Marketplace reaction/comment tables and persistence are retained.
- Pages: added `src/app/pages/PagePostSocial.tsx` and mounted it in each Page post card through `PageProfilePage.tsx`. Page posts now have persisted post reactions, comments, one-level replies, and per-comment/reply reactions using dedicated Page tables; both reaction types use the shared modal.
- Added migration `supabase/migrations/20261222160000_page_post_social_interactions.sql` for isolated Page post reactions, comments/replies and comment reactions, with indexes, authenticated grants, RLS policies and a trigger enforcing same-post, one-level reply structure. Migration is committed to PR #297 only and has NOT been applied to production.
- Updated `marketplaceSocialRegression.test.mjs` to cover shared modal usage, More expansion, Pages UI wiring, Pages persistence tables and RLS/reply constraints.
- Source writes and subsequent GitHub fetches confirm the new files and module integration points are present. GitHub Actions build workflow was queued/running on intermediate commits at the time of this entry; final exact-head result is still pending. No local build, full test suite, disposable-Supabase migration/RLS execution, or browser/Android visual QA is claimed.
- No production migration, merge, Cloudflare deployment or production data changes. PR #297 remains the review target; wait for final CI and manual review before requesting Boss approval.


### Pages social-interaction CI coverage — 2026-12-22
- Added `supabase/tests/page_post_social_interactions.test.sql` for catalog/RLS checks and disposable-user behavior: follower can react/comment/reply on a published Page post, cannot react to a pending post, and cannot create replies deeper than one level.
- Extended `.github/workflows/build.yml` so the existing disposable Supabase Pages security job runs for PR #297 as well as its original PR #283 scope. The job copies the original Pages foundation migration plus the new Page social migration into a temporary local Supabase project, applies them, and executes the Pages schema/security tests plus the new social-interaction test. No production credentials or database are used.
- Updated the Page reaction column grants to support Supabase upsert conflict updates while retaining row-level ownership and visible-post checks.
- Exact-head CI for commit `fd212a7` reported the full npm test suite and TypeScript/Vite build successful before the SQL-test/workflow additions. The newer disposable-Supabase workflow and final exact-head build are running/pending; do not treat the earlier run as final verification.
- Production migration remains unapplied; PR #297 remains Draft/open. No merge or deployment.


### Pages privacy enforcement and published-post interaction gating — 2026-12-22
- Tightened the new Page social RLS policies to call the existing `private.page_content_visible(page_id, visibility, author_id)` helper. Page post reactions, comments, replies and comment reactions now follow the Page's Public / Followers / Only Me visibility rules rather than relying only on published status.
- Page comment update/delete policies also require that the underlying Page post remains visible to the acting user; Page team membership does not bypass the strict Only Me rule.
- The disposable Supabase CI setup now includes the existing `20261220100000_page_content_visibility.sql` migration before the new Page social migration so its security helper is present during RLS tests.
- PageProfile mounts the social interaction component only for published/approved posts; pending moderation rows shown to Page team members do not expose nonfunctional reaction/comment controls.


### Latest exact-head verification snapshot — 2026-12-22
- Latest PR #297 head at this snapshot: `033f12544fa0e8b05c57c9c6b9cd58f6b14ee49a`.
- GitHub Actions build job on that exact head completed successfully: `npm test`, `npm run build`, `node --check public/sw.js`, all configured Deno checks and Deno tests passed.
- The separate disposable Supabase Pages social schema/RLS job is still running on that exact head. Its result remains pending and must be checked before calling the database security verification complete.
- Manual browser/responsive and Android QA remains for Boss review. No production migration, merge or deployment has occurred.


### Page comments RLS recursion fix — 2026-12-22
- CI exposed infinite recursion in the `page_post_comments` INSERT policy: the policy queried `page_post_comments` itself to validate the reply parent.
- Removed that self-query from the policy. Parent belongs-to-post and one-level reply-depth validation remains enforced by the existing `private.prepare_page_post_comment()` SECURITY DEFINER trigger with `row_security=off`.
- This is a policy design fix, not a test bypass. Await a fresh exact-head disposable Supabase run before marking Pages RLS verified.


### Reaction picker compact premium refinement — 2026-12-22
- User reported the shared reaction popup was oversized and requested a compact, premium 2027 treatment.
- Refined the shared `src/features/posts/components/ReactionPickerModal.tsx` used by Home, Pages and Marketplace: reduced dialog width to 318px, tightened outer padding and header, removed the secondary subtitle, reduced reaction tiles to 61px, emoji scale to 23px, and More control to 31px.
- Kept the dedicated modal interaction, selected-state styling, full reaction expansion, Escape/backdrop dismissal and body-scroll locking. No reaction values, persistence, API, RLS or database behavior changed.
- Implementation commit: `3e305e5cd272a2cd1da0f20f4de2de2f957ad819`.
- Build/tests and responsive browser/device visual QA for this latest commit are pending. PR #297 remains Draft/open; no merge, production migration or deployment.


### Cross-app mobile viewport and width correction — 2026-12-22
- User reported Marketplace content clipping at the right edge, the Create Post screen exceeding the phone width, and Home also appearing wider/larger than the mobile viewport. Treated this as a shared responsive-layout issue, not only a Marketplace card issue.
- Updated the globally loaded `src/app/styles.css` with a mobile viewport contract for `html/body/#root`, the app shell, router shell and route content: constrained flex/grid children with `min-width:0`, `max-width:100%`, and clipped accidental page-level horizontal overflow. Intentional horizontal scrollers (Home contacts, Marketplace category chips and media thumbnails) remain independently scrollable.
- Updated `src/features/marketplace/pages/MarketplacePage.tsx`: constrained the page and nested cards/dialogs to their parent width; mobile header stacks its title and Post an Ad action; tabs use three equal minmax columns; search and listing grid cannot establish an oversized inline width; safe-area gutters are respected.
- Updated `src/features/posts/components/CreatePostForm.tsx`: full-screen composer now follows its parent content width rather than a desktop max-width on mobile; text/media tools and publish actions wrap within the viewport; form controls and author row are shrink-safe.
- Updated `src/app/pages/home-premium-2027.css`: Home canvas/feed are width-constrained; the Home hero header wraps on narrow screens so the heading and Pages shortcut cannot push the right edge; 360px gutters are tightened. Existing horizontal contacts rail is preserved.
- Commits: `61b10b1` (global viewport contract), `49c4925` (Home), `5e205df` (Marketplace), `8423501` (Create Post mobile sizing).
- Verification is pending on the latest exact PR head. No browser screenshot/device measurements are claimed yet; specifically validate 320/360/375/390px widths, landscape and keyboard-open composer states. No merge, production migration or deployment.

- Follow-up source verification caught that the initial Create Post style insertion had not changed the file; the actual mobile composer rules were then inserted and fetched back successfully in commit `8423501d65e16487fc52930d8d4bbd5af4d82ef2`. This correction supersedes the earlier no-op attempts.


### Cross-app mobile viewport and footer navigation correction — 2026-12-22 (PR #297)
- Reworked the app viewport contract in `src/app/styles.css`: document/root width is capped at the viewport, horizontal overflow is clipped at the document edge, and the app/router shell no longer uses blanket overflow clipping that can cut fixed descendants.
- Updated `src/app/App.tsx` so the app and router shell preserve visible overflow for fixed-position UI; the route content remains the intentional vertical scroll region.
- Updated `src/app/Router.tsx`: global Home / Marketplace / Friends / Activity / Profile navigation is fixed flush to the viewport bottom with full-width sizing, safe-area bottom padding, horizontal safe gutters, and a higher navigation layer. Main route content now reserves at least 84px plus the bottom safe area; Home keeps its larger feed clearance.
- Updated `src/app/pages/home-premium-2027.css` to remove the competing Home-only bottom offset and duplicate safe-area padding. Home and non-Home navigation now share the same bottom-edge contract.
- Updated `src/features/marketplace/pages/MarketplacePage.tsx`: Marketplace root/header/tabs/search/cards are shrink-safe; tabs use three `minmax(0,1fr)` tracks; category pills remain a dedicated horizontal scroller; listing identity/actions can shrink/wrap without pushing the options button outside the card; dialogs stay within viewport width.
- Updated `src/features/ai/components/MovableAiLauncher.tsx`: initial, saved, dragged and resized launcher positions are clamped against the visual viewport with a 10px edge gap; visual viewport resize also reclamps the launcher.
- Commits: `431c83ab` (global CSS), `9d2e5fda` (App shell), `ff98421f` (Router footer), `18846bd1` (Home nav), `70449096` (Marketplace), `3eec56e7` + `361ae2da` (AI launcher).
- Narrow-screen follow-up: corrected the Home-only `max-width:380px` footer override so it no longer reintroduces side offsets or removes bottom safe-area padding; commit `1b7e32d0`.
- Verification at this handoff: source writes committed directly to existing Draft PR #297; GitHub Actions build run `51002371438` was queued at the latest check. No local build/test or browser screenshot verification is claimed. 360px/390px visual QA across Marketplace, feed and reply views remains pending because no connected browser/device screenshot runner is available in this session.
- No PR merge, production Supabase migration, or Cloudflare deployment was performed. Keep PR #297 Draft until CI and real viewport/device review pass.


## Marketplace reply composer anchor fix — 2026-12-22

- Base: `main` at `c630234d0436aac36fe6cca026d9f53c0682891f`.
- Branch: `fix/marketplace-reply-composer-anchor`.
- Scope: Marketplace listing comment/reply composer placement only.
- Root cause: reply persistence intentionally targets the top-level comment (the database prohibits nested replies), but the UI also used that root ID as the render anchor. Tapping Reply on a child reply therefore mounted the composer beneath the root comment rather than beneath the selected child.
- Implementation: split the visual composer anchor (`replyAnchorId`, exact selected comment ID) from the persisted parent (`replyToId`, top-level root ID). Composer now renders under the selected comment at either depth; submission still uses the root parent ID. Cancel clears both IDs. Removed smooth `scrollIntoView` from composer focus to avoid aggressive automatic scrolling.
- Regression coverage: extended `src/features/marketplace/marketplaceSocialRegression.test.mjs` to assert exact selected-comment anchoring, root-parent persistence, and cancel cleanup.
- Changed files: `src/features/marketplace/components/MarketplaceListingSocial.tsx`, `src/features/marketplace/marketplaceSocialRegression.test.mjs`, this progress ledger.
- Tests/build: not run in this environment; CI result pending after PR creation.
- Manual verification still required: Android app at 360px/390px; reply to a top-level comment and to a reply; confirm composer appears immediately below the selected row, mention is correct, send persists under the root thread, keyboard does not jump the page, and cancel closes the composer.
- Database/RLS/schema/auth/business logic: unchanged. No migration or production DB operation in this task.
- Merge/deploy: not performed; draft PR only.
- Next action: inspect PR CI and complete real-device interaction checks before requesting merge approval.


## 2026-12-22 — Marketplace reply mention display label
- Updated the existing `fix/marketplace-reply-composer-anchor` PR branch.
- Reply mention storage still uses the author's username as the actual mention token for existing mention matching/notifications.
- The visible reply mention chip now uses the author's `profiles.display_name`; if that profile field is empty it shows the neutral label `Member`, never the username/email fallback.
- Removing/canceling/submitting a reply clears both mention token and display label state.
- Added regression assertions for profile-name display and the no-username/email fallback.
- No schema, RLS, auth, merge, or deployment changes.


### Pages — Soft Colorful Premium 2027 visual pass — 2026-12-22
- Continued the existing Draft PR #298 branch `fix/marketplace-reply-composer-anchor`; no new PR or branch.
- Baseline `main` SHA: `c630234d0436aac36fe6cca026d9f53c0682891f`. PR #298 remains based on this exact main commit; branch head before this Pages pass was `b5a099bacd8b0a483f55806ed7b6070ab865cc9e`.
- Read `AGENTS.md`, `docs/UI_DESIGN_SYSTEM.md`, `docs/FULL_UI_COVERAGE.md`, `docs/RELEASE_GATES.md`, and reconciled current `docs/PROJECT_PROGRESS.md`. No dedicated Pages blueprint file exists at the expected docs paths checked.
- Source-derived Pages inventory: `/pages` directory and Create Page form/category dropdown/search/My Pages/discovery; `/pages/:slug` profile with cover/profile photo upload and viewer, Follow/Unfollow, follower list dialog/pagination, Share menu, Posts/Showcase/Reviews/About tabs, post composer/photo previews/privacy menu/edit/delete confirmation, showcase add/edit/upload/privacy/remove confirmation, Page post reactions/comments/replies; `/pages/:slug/settings` profile fields/custom category dropdown, post settings, role management/custom role dropdown, privacy explanation, save feedback and Danger Zone.
- Applied Pages' approved lavender + soft-blue module identity with restrained mint success and red destructive states across directory/create, Page profile/nested surfaces, Page settings, and Page post social interactions. Preserved light cloud canvas, readable contrast, custom light dropdowns, compact mobile geometry and reduced-motion fallbacks.
- No route, API, Supabase query, storage path, permission, auth, RLS, schema, migration, or business behavior was intentionally changed. No Pages migration was applied.
- Added `src/app/pages/pagesPremium2027Regression.test.mjs` and wired it into `npm test`; it checks design markers and guards the existing real Supabase/storage/role/social flow references.
- Verification: source writes are committed on the existing PR branch. The new regression test, `npm test`, `npm run build`, exact-head CI and responsive/browser/device checks have NOT yet been run. Manual review remains required for directory/create dropdown, profile tabs, followers/share menus, uploads/viewer, post/showcase forms and confirmations, settings role dropdown, 360px/390px and keyboard-open states.
- No merge or production deployment authorized or performed. Cloudflare may create an automatic PR preview; that is not a production deployment.
- Next action: inspect the complete diff, run the focused Pages regression test plus full test/build and exact-head CI, then complete visual interaction QA before asking for merge approval.


### Pages directory — hero, search and list soft-color pass — 2026-12-22
- Continued existing Draft PR #298 on `fix/marketplace-reply-composer-anchor`; no new branch or PR.
- Updated `src/app/pages/PagesModulePage.tsx`: soft lavender/blue community hero with decorative gradient accent and eyebrow; coordinated gradient Create/Retry actions; premium search surface and focus state; compact Page rows with category pills, city metadata, refined avatar surfaces and arrow affordance; responsive 360px treatment.
- Preserved the existing Pages query, `visiblePages` search filtering, owner/discovery split, navigation, create-page Supabase insert, loading/error/success states and form/category behavior. No API, schema, RLS, storage, auth or business logic change intended.
- Added regression assertions in `src/app/pages/pagesPremium2027Regression.test.mjs` for the directory hero, search surface, category metadata, retry styling and decorative accent.
- Commit(s): `42f362b8` (directory UI), `acdec0af` (regression assertions). `9d10f501` (search icon alignment).
- Verification: automated test, full `npm test`, `npm run build`, exact-head CI and 360px/390px Android visual QA have not yet been run for this update. Do not report visually verified or CI passed.
- PR #298 remains Draft/Open. No merge, production migration or production deployment performed.
- Next action: run the focused Pages regression, full test/build, inspect exact-head CI and manually verify directory at 360px/390px including search typing, Page row navigation and Create Page form.


### Marketplace Create a Post composer — Soft Colorful Premium A–Z pass — 2026-12-22
- Continued the existing Draft PR #298 branch `fix/marketplace-reply-composer-anchor`; no new PR or branch.
- Restyled the actual Marketplace Create/Edit composer in `src/features/marketplace/pages/MarketplacePage.tsx`: branded header and close action, colorful intro panel, compact step indicators, grouped Listing details / Pricing & location / Contact details / Photos sections, refreshed field typography/focus states, custom light dropdown styling, live title/description character counters, photo-picker surface, existing-photo count, inline validation/error surface, and distinct gradient Publish/Save vs Cancel actions.
- Responsive styling is scoped to the composer, with compact mobile spacing and reduced-motion support. Existing 10-photo cap, file input/camera-gallery entry, preview/removal, edit-existing-photo retention, title validation, create/update API calls, saving/error/success states and navigation remain connected. No Supabase query, storage path, schema, RLS, auth, permission or business logic change intended.
- Added `src/features/marketplace/marketplaceComposerVisualRegression.test.mjs` and wired it into `npm test`; assertions cover visual structure and guard the real create/update/dropdown/photo-picker/close paths.
- Commit: composer UI `afe53b55`; regression test/package wiring and this progress entry follow in the next commit(s).
- Verification status: focused regression, full `npm test`, `npm run build`, exact-head CI, and 360px/390px plus short-height/keyboard-open Android visual checks are pending. Do not claim verified until evidence exists.
- PR #298 remains Draft/Open. No merge, production migration, production deployment or production data operation performed.


### Pages About, Showcase social and Inbox chat — 2026-12-22
- Continued Draft PR #298 on `fix/marketplace-reply-composer-anchor`; base remains `main` SHA `c630234d0436aac36fe6cca026d9f53c0682891f`.
- About tab: replaced plain text rows with responsive soft-colorful profile layout for Page bio, City, WhatsApp and Rate. WhatsApp action opens the existing public number through wa.me. Values continue to come from the loaded Page record.
- Page contact: added Message action for non-owners; it calls existing `create_direct_conversation(target_profile)` RPC and navigates to the real `/inbox?conversation=...` flow used by Marketplace and Inbox. No new chat backend or route.
- Showcase: added `PageShowcaseSocial` for each Showcase item with persisted item reactions, comments, comment reactions, one-level replies and an automatic reply mention chip using the original comment author's profile display name. Stored mention token remains the canonical username; rendered mentions link to real profiles.
- Added isolated Showcase social tables, indexes, unique-reaction constraints, reply-integrity trigger, visibility-aware RLS/grants and reply/mention notification trigger in `20261222170000_page_showcase_social_interactions.sql`. Review-only migration; production DB untouched.
- Added disposable-Supabase schema/RLS behavior test `supabase/tests/page_showcase_social_interactions.test.sql`; CI workflow now includes PR #298, applies the migration only to its temporary local Supabase stack and executes the test. Added focused source regression and wired into `npm test`.
- Verification pending: focused regression, full `npm test`, `npm run build`, exact-head GitHub Actions including disposable Supabase, and 360px/390px Android visual QA. No test result is claimed passed.
- No merge, production migration, production deploy or production data change. PR #298 remains Draft/Open.


### Pages Create New Page — dedicated Soft Colorful Premium modal — 2026-12-22
- Branch: `feat/pages-create-page-premium-modal`, created from the latest `main` SHA `aa407fc4977691fca9679cfa5774cc58485e81ed` (PR #298 merged).
- Changed `src/app/pages/PagesModulePage.tsx`: replaced the inline Create New Page form with a dedicated native accessible `<dialog>` modal, custom backdrop blur, lavender/blue/mint soft-colorful header, Page icon, close action, grouped form body and sticky Cancel/Create Page footer.
- Keyboard/mobile handling: opening focuses Page Name; `enterKeyHint` guides text entry; organization/city/telephone autocomplete contexts; WhatsApp uses telephone keypad; scrollable modal body and sticky actions adapt to dynamic viewport height and safe-area insets; Escape closes the modal while Escape in the category menu only closes that menu. Modal supports backdrop and explicit close/cancel.
- Preserved existing real Supabase `pages` insert, slug generation, duplicate-name handling, missing-table error handling, category choices, field limits, save loading state, success state, form reset, reload and post-create navigation. No schema, RLS, migration, API or business logic change intended.
- Extended `src/app/pages/pagesPremium2027Regression.test.mjs` to assert modal, first-field focus, mobile viewport sizing, keyboard hints, organization autofill, telephone keypad and sticky actions.
- Commits: `cc3812897c1e1a8c7c3351d115887d06e906702b` (modal), `25222712c52474279b3543768a24842b1ab41fa2` (regression checks), `f9e37babf771d0e3158e95c00add095cc5274779` (Escape behavior), `429a7f2b4bc2f1cff981d9dccce0b1c2f767443e` (modal styling), `fac08b9d29f05e1e658ece3b98e70338607b60d5` (stable trigger label).
- Verification: automated regression, full `npm test`, `npm run build`, GitHub CI and real Android 360px/390px keyboard-open visual QA are not yet verified. Do not claim pass or visual completion.
- No merge, production migration or Cloudflare deploy performed. Open a Draft PR from this branch for review; production remains unchanged.


### Pages Create New Page — Android keyboard-safe action footer — 2026-12-22
- Branch: `fix/pages-create-modal-keyboard-footer`, created from latest `main` SHA `36d09390d1fc3b98dba6907a8285f633323ea50f` (PR #299 merged).
- Fixes the reported Create New Page modal issue where Cancel and Create Page actions could be obscured by the Android on-screen keyboard.
- `src/app/pages/PagesModulePage.tsx`: synchronizes dialog viewport height/top with `window.visualViewport` resize and scroll events; the form becomes a constrained flex column, the fields area shrinks and scrolls, and the action footer is non-shrinking so both actions stay visible above the keyboard. Viewport listeners and CSS variables are cleaned up when the modal closes.
- `src/app/pages/pagesPremium2027Regression.test.mjs`: adds source regression assertions for visualViewport tracking, dynamic height/top and the shrinkable body/non-shrinking footer layout.
- No Supabase insert logic, schema, RLS, migrations, auth, permissions, page fields or business workflows changed.
- Verification pending: focused Pages regression, full `npm test`, `npm run build`, exact-head GitHub Actions and real Android keyboard-open visual QA. Do not claim these passed until evidence is available.
- PR review only: no merge, production migration or production deployment authorized or performed.


### Pages Create a Post + Showcase composer dialogs — 2026-12-22
- Continued the existing PR #300 branch `fix/pages-create-modal-keyboard-footer`; no new PR or branch.
- Page Posts: replaced the inline Create a Post composer with a dedicated accessible native dialog. The dialog has a soft-colorful branded header, scrollable content area, premium photo action and a distinct gradient Publish / soft Cancel footer.
- Showcase: replaced the inline Add to Showcase form with a dedicated native dialog using the same modal system, with a warm colorful action treatment and dedicated footer.
- Both dialogs track `window.visualViewport` height/offset during keyboard resize/scroll, keep the form body independently scrollable, keep Cancel/Publish actions in a non-shrinking footer, focus the first field without forced scroll, and clean up listeners/CSS variables on close.
- Existing Page post and Showcase Supabase inserts, image uploads, four-photo cap, 10 MB image checks, preview/remove controls, visibility choices, validation, saving/error/success feedback, and reload behavior are preserved. No schema, RLS, migration, auth, permission or production data changes.
- Added source regression assertions for both dialogs, keyboard viewport tracking, scrollable bodies and fixed action footers.
- Verification for this incremental update: focused regression, full `npm test`, `npm run build`, exact-head CI and real Android keyboard-open visual QA pending. The previously verified PR #300 head passed its full build workflow before these new changes; that result does not cover this update.
- No merge, production migration or Cloudflare deployment authorized or performed.


### PR #300 follow-up — Create Page Android keyboard regression correction — 2026-12-22
- User reported the Create New Page Cancel / Create Page actions were still hidden by the Android keyboard after the earlier change.
- Root cause found in source: the `@media(max-width:520px)` and `@media(max-height:560px)` CSS rules overrode the JavaScript-updated `--ws-pages-viewport-height` with raw `100dvh`. The dialog also had only a max-height constraint, not an explicit visible-viewport height.
- Corrected the dialog to use an explicit height derived from `--ws-pages-viewport-height`, position it below the visual viewport top offset, and make the form fill the dialog. Updated both mobile and short-height media rules to preserve the visual viewport variable rather than overriding it with `100dvh`.
- Added regression assertions to prevent raw `100dvh` height overrides from returning.
- Verification for this corrective commit: focused regression, full `npm test`, `npm run build`, exact-head CI and Android device keyboard-open visual QA pending.
- No schema, RLS, migration, auth, permissions, or production data changes. No merge or deployment.


### Pages comments Android Back handling — 2026-12-22
- User reported that pressing the Android system Back button while reading a Page post's comments exited the entire Page profile instead of closing the comments panel.
- Root cause: Page post and Showcase comments are expandable inline panels, but they were not registered with the app's existing overlay-history manager (useOverlayBack / consumeOverlayBack). The app therefore treated system Back as route navigation.
- Fix: register each expanded Page post and Showcase comments panel with the shared overlay Back stack. The first Back press now collapses the active comments panel; route navigation remains the next Back action. Manual collapse cleans up its history layer through the shared manager.
- Added source regression assertions for both Page post and Showcase comments panels. Existing comment/reply/reaction Supabase operations are unchanged.
- Verification pending: focused Pages regression, full npm test, npm run build, exact-head CI and Android device Back-button QA. No database/RLS/schema/auth/permission changes; no merge or deployment.


### Friends page — Soft Colorful Premium 2027 redesign — 2026-12-22
- Continued the existing PR #300 branch `fix/pages-create-modal-keyboard-footer`; no new PR or branch. Base remains latest verified `main` SHA `36d09390d1fc3b98dba6907a8285f633323ea50f`.
- Source-derived route inventory: `/friends` is routed by `src/app/Router.tsx` to `src/app/pages/FriendsPage.tsx`. The page includes the Friends hero/search, incoming Friend Requests with Accept/Reject, People/Search Results, Follow/Unfollow, Add Friend/Cancel Pending Request, current friendship state, online presence, profile navigation, loading, error and empty states. Search focus uses `visualViewport` to constrain the results list while the Android keyboard is open.
- Redesigned the existing page in the approved Social lavender + soft-blue identity: light cloud canvas, lavender/blue hero and search surface, refined white sections and person rows, clearer avatar treatment, distinct gradient Add/Accept actions, soft Follow/Friends/Pending/Reject states, 42px base / 44px mobile action targets, compact responsive spacing, focus-visible rings, subtle row entrance/pressed/hover motion and reduced-motion fallback.
- Preserved existing Supabase reads/writes for `profiles`, `friend_requests`, `friends` and `follows`; existing presence hook and profile navigation remain connected. No mock data, new feature behavior, schema, RLS, migration, auth, permission or production data changes.
- Added `src/app/pages/friendsPagePremium2027Regression.test.mjs` to assert the visual contract and guard the real friend request, friendship, follow, presence and profile-navigation paths; wired it into `npm test` in `package.json`.
- Commits for this increment: `b1e91923` (Friends visual redesign), `e44e3563` (regression test), `11387813` (npm test wiring), `5b57487e` (mobile action-row class).
- Verification: source checks and JSON parse were inspected through GitHub file reads; the new regression test, full `npm test`, `npm run build`, exact-head CI and 360px/390px plus real Android keyboard-open visual QA are pending. Do not claim CI/build/device verification until evidence exists.
- PR #300 remains Open and unmerged. No merge, Cloudflare deployment, production migration or production data operation authorized or performed.
- Next action: inspect the exact PR diff, run the new and full test/build workflows on the final head, then complete mobile/device visual QA including keyboard-open search and action reachability.


### Friends people-list refinement — 2026-12-22
- Follow-up to visual review feedback: the first Friends redesign still left the People area too tall and visually white/neutral. Updated the same PR #300 branch, no new PR.
- Reduced People section spacing, card padding, row gaps and avatar size; changed the People section and each person row to soft lavender/blue/mint tinted surfaces rather than plain white cards.
- Refreshed Follow / Add Friend / Pending / Friends and Accept / Reject actions with stronger distinct gradients, compact 40px controls, pressed feedback and tighter spacing.
- Kept standard mobile cards in a compact horizontal identity + action layout through 360px; only extra-narrow screens (340px and below) stack the actions. Text remains truncatable rather than forcing horizontal overflow.
- Updated Friends regression assertions for tinted card surfaces, refreshed button gradients, compact mobile rows and touch-friendly controls. Existing Supabase request/friend/follow/presence/navigation paths remain unchanged.
- Follow-up commits: `d08b55a5` (compact people cards and mobile layout), `5c1d360a` (regression coverage).
- Exact-head CI and runtime Android visual QA are pending; no merge or deployment.


### Profile A-to-Z upgrade follow-up — 2026-12-22
- Continued the existing PR #300 branch `fix/pages-create-modal-keyboard-footer`; base remains `main`. User approval is for implementation and review only; merge/deploy remains unapproved.
- Profile follow state now updates the visible live follower count immediately after a successful Supabase follow/unfollow write, without waiting for a page reload. The underlying `follows` insert/delete paths are unchanged.
- Replaced the profile's blocking browser `window.confirm` block prompt with a Work Social soft-colorful accessible `alertdialog` containing explicit Cancel and Block actions. The existing `block_user` RPC remains the only persistence path.
- Posts/About tabs now support ArrowLeft/ArrowRight/Home/End keyboard navigation and roving tab focus while preserving their existing real panels and profile PostFeed.
- Added regression assertions for immediate follower count updates, accessible block confirmation, removal of native confirm, and keyboard tab navigation.
- Latest implementation commits: `922b60d8` (profile block confirmation and live follow count), `f1a86d2f` (regression coverage), `72e1e236` (tab keyboard navigation), `04556937` (tab regression coverage).
- Verification status: full npm test/build and exact-head CI for the latest commit still pending. Real Android device QA for profile editor keyboard/footer and narrow-screen layout remains pending; do not claim visual completion until checked on device.
- No schema, RLS, migration, auth, finance/business logic, or production data changes. No merge or production deployment.


### Profile Account — Terms & Conditions page — 2026-12-22
- Added a Terms & Conditions action directly below Sign out in the owner Profile > Account section. The account card now stacks its actions vertically; the existing Sign out action and sign-out API are unchanged.
- Added the full-screen-style, responsive `/terms-and-conditions` route with a readable light Soft Colorful Premium layout, effective date, ten sections covering account responsibilities, acceptable use, user content, work/financial records, Pages/Marketplace, service availability, restrictions, disclaimers and questions.
- The legal page has a Back to Profile action and participates in last-visited route restoration. The global app navigation remains available.
- Added regression assertions for Account action order, navigation, route resolution/restoration and key legal-page content.
- Changed files: `src/app/pages/ProfilePage.tsx`, `src/app/pages/TermsAndConditionsPage.tsx` (new), `src/app/Router.tsx`, `src/app/pages/profilePagePremium2027Regression.test.mjs`, and this progress ledger.
- Base: latest verified `main` SHA `36d09390d1fc3b98dba6907a8285f633323ea50f`; branch: `fix/pages-create-modal-keyboard-footer`; PR #300 remains the only PR for this work.
- No database/schema/RLS/migration, authentication, sign-out behavior, finance calculation, storage, production data, merge or deployment changes.
- Verification: source-level regression assertions added; `npm test`, `npm run build`, exact-head CI and Android visual QA have not yet been run/verified in this environment. Legal wording is a general product-terms draft and should receive owner/legal review before being treated as final legal advice or a jurisdiction-specific agreement.
- Next action: run the regression test, full test suite and production build on the exact latest PR head; then inspect the Account layout and Terms route at 360px/390px and on a real Android device.


### Android Back navigation — keyboard-first and stepwise Profile Settings — 2026-12-22
- Added a global keyboard-first Back guard in `src/app/navigationHistory.ts`: when Android's software keyboard is visible (or has just dismissed and the viewport resize is still settling), the first Back-triggered `popstate` restores the exact current route/overlay history entry and blurs the focused editable field. The next Back continues through the normal overlay/route stack.
- Router now processes Back in this order: keyboard dismissal → active overlay → route navigation. It tracks the last committed history entry so restoring the current screen does not accidentally jump to the preceding route.
- Profile Settings now registers separate history layers for the settings panel, its open Profile/Privacy accordion, and the Gender/Tag Privacy pickers. Expected sequence: keyboard closes first; then an open picker; then the open accordion; then the settings panel returns to the Profile page; only a later Back leaves Profile.
- Added source regression assertions for keyboard-first ordering, history restoration, focused-field blur, Android viewport timing, and Profile/Privacy nested Back layers.
- Changed files: `src/app/navigationHistory.ts`, `src/app/Router.tsx`, `src/features/profile/components/ProfilePanel.tsx`, `src/app/pages/profilePagePremium2027Regression.test.mjs`, and this progress ledger.
- Same branch and PR #300; no new PR. No schema, RLS, migration, authentication, finance, or production data changes. No merge/deploy.
- Verification: GitHub Actions run `51089320503` passed on code commit `a7b8e2c0c139f6289fae99e7b2b0ae0be5526f4d`: `npm test`, `npm run build`, service-worker syntax check, all Deno checks and Deno tests succeeded. Real Android hardware QA is still pending. Specifically validate keyboard-first Back on text inputs/textarea, picker → accordion → Profile sequence, and ensure the next Back after returning to Profile goes to the actual previous route—not a stale Notifications entry.

## Profile Account follow-up — Terms Back and Switch Account
- Terms & Conditions page Back uses one browser-history step. The underlying double-Back root cause was stale inactive overlay entries: their cleanup moved history again while allowing the intermediate popstate to synchronize the route. Cleanup now consumes only that intermediate event; the next popstate synchronizes the real underlying route (Profile).
- Account now shows Sign out and Switch account side by side. Both call the existing Supabase `signOut()` function; the app's existing auth-state listener then returns to the existing Login screen, where another account can be used. No parallel session/account persistence or auth behavior was added.
- Regression checks cover the Terms Back handler, stale-overlay cleanup ordering, and the real sign-out path for Switch account.
- Awaiting CI on the latest PR head and real Android device confirmation. No merge or production deploy performed.


### Profile Account Switcher wiring correction
- Profile > Account > Switch account now opens the existing `GlobalModuleMenu` account-list panel through the `work-social:open-account-switcher` event.
- The Profile action does not call `signOut()`; only the separate Sign out action ends the active session.
- Account listing and secure `supabase.auth.setSession()` handoff remain owned by the existing global menu. No duplicate account/session implementation added.
- Regression coverage verifies the Profile action dispatches the switcher event and the global menu retains the registered-account list and session handoff.



### Global Header and Footer visual refresh
- Updated the global header to use the existing Work Social app icon asset, refreshed gradient brand wordmark, clearer Connect · Work · Grow tagline, and coordinated soft-color Invite/Chat controls.
- Replaced legacy Unicode footer glyphs with accessible inline SVG navigation icons and a compact soft-color footer with a clear active state and preserved unread badges.
- Preserved existing routes, unread counts, WorkerNavigation routing, hidden-footer route rules, and Android safe-area spacing. No auth, DB, RLS, or finance behavior changed.
- Added source-derived regression assertions for the refreshed header/footer and retained mobile-safe layout contracts.


## User Guide — initial implementation

- Date: 2026-12-23
- Base: `693d54f8f128698f7ff6c210cb0679bcf0944b48` (latest verified `main` at task start).
- Branch: `feat/work-social-user-guide`, created directly from the base commit.
- Scope: authenticated first-visit guide with five independent feature slides and a manual reopen action in the workspace menu.
- Components added:
  - `src/app/components/user-guide/WorkSocialUserGuide.tsx`
  - `src/app/components/user-guide/GuideScreenshot.tsx`
  - `src/app/components/user-guide/GuideCallout.tsx`
  - `src/app/components/user-guide/GuideSpotlight.tsx`
  - `src/app/components/user-guide/slides/SocialMediaSlide.tsx`
  - `src/app/components/user-guide/slides/WorkSlide.tsx`
  - `src/app/components/user-guide/slides/ExpenseManagerSlide.tsx`
  - `src/app/components/user-guide/slides/InboxAISlide.tsx`
  - `src/app/components/user-guide/slides/PersonalDiarySlide.tsx`
  - `src/app/components/user-guide/user-guide.css`
- Integration: guide is mounted only for authenticated sessions, auto-opens once per user/browser storage key after the install/share modal is gone, supports Previous/Next/Get Started, Escape, Android/browser Back via the existing `useOverlayBack` mechanism, and can be reopened from the workspace menu.
- Screenshot assets: intentionally not fabricated. Five real screenshot paths are wired; upload folders are tracked with `.gitkeep` and are currently awaiting user-provided WebP images under `public/guide/{social,work,expense,inbox-ai,diary}/`; missing assets show an explicit upload-pending state.
- Exclusions: no database/schema/RLS/auth contract/finance calculation/storage changes; no Pages/Games rebuild; no AI launcher changes; no merge or deployment.
- Verification: GitHub source changes prepared; local `npm test`, `npm run build`, CI and browser/device checks are pending/not run in this environment.
- Remaining: verify exact slide claims against real screens; add the five real WebP screenshots; run CI and fix any failures; visually check 360px/390px and short viewport; test first-visit, manual reopen, close, and Android Back.
- Next action: review the draft PR, upload the five screenshots, then run automated checks and visual verification.


### User Guide — real screenshot wiring, numbered highlights and manual entry points — 2026-12-23
- Continued the existing Draft PR #302 branch `feat/work-social-user-guide`; no new branch or PR.
- Wired the five guide slides to the actual uploaded image files in `public/guide/{social,work,expense,inbox-ai,diary}/`. The earlier canonical filenames in the first implementation note were placeholders and are superseded by these exact timestamped uploaded paths.
- Social Home slide now uses the real Home screenshot and six numbered spotlight regions for Pages, Stories, Create a post, Community feed, bottom navigation, and header shortcuts (Invite, Chat, workspace menu). Spotlight positions are aligned against the complete screenshot aspect ratio; the guide screenshot is no longer height-cropped.
- Added a manual User Guide & Help action in all three requested places: the existing Social workspace menu, Profile > Account, and Profile > Profile & Privacy Settings. All three dispatch the same `work-social:open-user-guide` event to the single mounted guide; no duplicate guide state or storage was introduced.
- Existing first-visit per-user behavior, five-slide order, Previous/Next/Get Started, Escape and Android/browser Back behavior are retained.
- No schema, RLS, migration, auth contract, finance calculations, storage behavior, Pages/Games, or AI launcher changes.
- Verification still pending: full `npm test`, `npm run build`, exact-head GitHub Actions, 360px/390px visual QA, short-viewport scroll, and Android Back/device QA. No test/build/CI PASS is claimed.
- PR #302 remains Draft/open and unmerged. No Cloudflare preview or production deployment is claimed or performed.


### User Guide — real screenshot collages, spotlight callouts and Urdu/English switch — 2026-12-23
- Follow-up branch: `feat/user-guide-collage-bilingual-highlights`, based on current `main`; PR #302 was already merged, so this work is isolated in a new review branch and does not rewrite the merged PR.
- Replaced the single-image presentation with real per-slide screenshot collages: Social Media 5 images, Work 5 images (including the uploaded JPG), Expense Manager 4 images, Inbox & AI 2 images, and Personal Diary 1 image. Each screenshot remains an independent image file with its own caption and accessible description; no flattened/generated collage assets.
- Added responsive hero/supporting-image layouts for 1, 2, 4 and 5 images. The hero screenshot carries percentage-positioned spotlight rings and labels; compact explanatory action cards sit below the collage.
- Added a visible language switch: Urdu (RTL, Urdu script only for guide copy) and English. The selected language applies to the guide shell, slide headings/descriptions, screenshot captions/alt text, spotlight labels, callouts, navigation and missing-image state. Work Social remains the product brand.
- Existing five-slide order, first-visit behavior, manual reopen event, Escape and Android/browser Back handling are preserved.
- Added a regression test covering the bilingual switch, responsive collage layouts, exact real screenshot asset existence/counts and retained screenshot highlights/callouts.
- Protected scope: no database/schema/RLS/auth contract/finance calculation/storage changes; no Pages/Games rebuild; AI launcher untouched.
- Verification: exact-head CI, `npm test`, `npm run build`, 360px/390px and short-viewport visual QA, and real Android device checks are pending. No PASS is claimed until actual results are available.
- Draft review only. No merge, Cloudflare preview or production deployment authorized or performed.


## 2026-12-23 — Combined Pages media + Personal Diary navigation

- Consolidates Page multi-image media/editor work from PR #293 and Personal Diary footer isolation/User Guide entry from PR #303 on latest main.
- Page post create/edit uses the dedicated full-screen editor. Showcase supports up to 10 JPEG/PNG/WebP/GIF images, 20 MiB each, private page-media storage, signed display URLs, sequential uploads, and multi-photo edit/remove.
- Includes Pages media migrations, scoped Page post INSERT grant, SQL regression test and disposable local Supabase CI workflow for review. The grant migration is not applied to production by this PR.
- Personal Diary hides Work House footer destinations while retaining Timeline/Calendar and Work House return action; User Guide opens through the existing shared-guide event.
- Verification is pending on this combined branch. No merge, production migration or deployment is performed.


## 2026-12-24 — Account language engine foundation

- Base: latest verified `main` SHA `1f5a61e00302f21333657b589cd5fa4f677f19be`.
- Branch: `feat/account-language-engine`; current implementation head before this progress entry: `ace55dc022b3130793494251b0625bae56467467`.
- Product contract: English remains the default; Urdu is optional and uses Urdu script. The preference is account-wide and is loaded from Supabase for each authenticated account/device.
- Read-only production schema audit (Supabase project `ejpcgcaoqyqjionvtsdi`): `public.user_settings` exists with RLS enabled; current authenticated SELECT/INSERT/UPDATE policies scope rows to `profile_id = auth.uid()`; authenticated table grants already support SELECT/INSERT/UPDATE. `preferred_language` did not exist at audit time. No production schema/data change was applied.
- Added central `src/i18n` language types, English/Urdu dictionaries, React provider, typed translation function and global language metadata. Provider loads/saves `user_settings.preferred_language`, defaults to English, scopes requests to the signed-in profile, and applies document `lang` plus LTR/RTL direction.
- Added the account language selector to Profile Settings. Shared workspace navigation and the User Guide now consume the same account language preference; the Guide no longer owns a separate local language state.
- Added Urdu RTL/system-font foundation. Email, URL, password, numeric and telephone fields remain LTR. This is a foundation only: module-specific RTL layout corrections and full translation coverage remain pending.
- Added migration `supabase/migrations/20261224062500_add_preferred_language_to_user_settings.sql` with an English default and an `en|ur` check constraint; existing RLS policies/grants are not widened. Added schema/policy pgTAP assertions.
- Supabase CLI is not installed in the current execution environment, so the migration file was authored using the repository's timestamp naming convention; it has not been applied to production or verified against a disposable database.
- Added dictionary/normalization and source integration regression tests and wired them into `npm test`. Local `npm test` / `npm run build` were not run because this environment has no repository checkout or GitHub network access. Exact-head CI is pending after PR creation.
- Current translated surfaces: Profile Settings, shared workspace menu, and User Guide shell/slides (existing guide translations now follow the account preference). Remaining translation phases: Social, Pages, Inbox, Work/Contractor, Expense Manager, Personal Diary, Games and AI interface.
- Protected: no changes to posts/messages/names/user-generated content, amounts/currency/calculations, auth/session logic, work/finance business rules, Pages permissions/RLS, storage contracts or AI launcher behavior.
- Manual verification pending: 360px/390px, short viewport, language switch persistence after refresh and second-device/account switch, RTL nested menus/forms/dialogs, and real Android device QA. No visual/device PASS is claimed.
- Next action: open a Draft PR, run exact-head CI, fix failures on this branch, then continue module-by-module translation and RTL verification. No merge, production migration or deployment is authorized/performed by this task.


### Language engine CI recovery — 2026-12-24

- First PR CI run `51526570337` failed in the existing `userGuideCollageBilingualRegression.test.mjs` because it asserted the retired local `GuideLanguage` state. This was a real regression-contract mismatch caused by the approved move to the shared account provider; it was not ignored.
- Updated the existing User Guide regression to require `useLanguage()` and reject the old independent `useState<GuideLanguage>` state.
- Run `51526717419` on commit `49c9d4919ede96862ed08fa7d3517475b9e16695`: `npm install` PASS and full `npm test` PASS; production build was still in progress at the time of this note.
- Added explicit network-failure handling to both preference load/save paths and RTL mirroring for the shared workspace menu.
- Latest branch head: `7698ca4165da5815199b76c193676635eb3bc2b7`. Exact-head CI run `51526763224` is in progress; do not use the earlier build state as evidence for this latest head.
- Follow-up read-only grant audit: authenticated has SELECT/INSERT/UPDATE on `public.user_settings`; anon has neither SELECT nor INSERT. Existing owner-only RLS policies remain unchanged.


- Final exact-head verification: workflow run `51526872398` on `87223e70144e6f32179fc1faa8ad4a11edfb866c` completed **SUCCESS**. `npm install`, `npm test`, `npm run build`, service-worker syntax check, all three Deno checks and all three Deno test files passed. Pages security regression was skipped by its path condition and is not claimed as tested here.


### Social module language integration — 2026-12-24

- Continued the existing Draft PR #306 on `feat/account-language-engine`; no new PR or branch was created.
- Reverified `main` remains at `1f5a61e00302f21333657b589cd5fa4f677f19be`; PR base is unchanged. Latest implementation commit at this entry: `83c556186d8f609c88043dfae83e520407ebd5ef`.
- Added English/Urdu dictionary coverage for Social Home, the Home contacts/24-hour update viewer, the post composer and tag flow, core PostFeed/comment surfaces, and Notifications headings/actions.
- Integrated the shared `useLanguage()` provider into `HomePage`, `HomeContactsStrip`, `CreatePostForm`, `PostFeed`, and `NotificationsPage`. Language remains account-wide; no independent module-level language state was introduced.
- User-generated post/comment/update text, names, profile data, uploaded media, location values and business data remain unchanged. No translation is applied to user-authored content.
- Added source-contract assertions covering Social Home, status viewer, composer, feed and Notifications provider integration. Dictionary parity remains required for every English/Urdu key.
- This is partial Social localization, not complete module translation: remaining PostFeed action labels/reaction picker/report-reason choices and other Social surfaces still need audit and localization. Pages, Inbox, Work/Contractor, Expense Manager, Personal Diary, Games and AI remain pending.
- Automated verification for this new exact head: pending GitHub Actions; no local repository checkout is available to run `npm test` or `npm run build` in this environment. Do not reuse the earlier green CI run as evidence for this newer head.
- Manual verification remains pending: 360px/390px, short viewport, RTL mirroring of menus/dialogs, keyboard states, account persistence after refresh/device change, and real Android device QA.
- Database migration remains unvalidated against a disposable database and unapplied to production. No merge or production deployment was performed or authorized.
- Next action: inspect exact-head CI and fix any failures on this same PR branch, then complete remaining Social translations before moving to the next module.


### Social language rollout — verification and recovery — 2026-12-24

- Expanded the same Draft PR #306 / `feat/account-language-engine`; no new PR or branch was created.
- Additional PostFeed localization now covers post menus, privacy labels, reactions, comments/replies, tag selection, report reason choices, delete/report dialogs, copy-link feedback and media accessibility labels.
- Notifications now localizes common notification descriptions, friend/tag/timeline requests, team invitations, report fallbacks, marketplace availability prompts/outcomes, action labels, fixed validation messages and date/time locale formatting.
- User-generated post/comment/status text, display names, profile data, uploaded media, listing titles, contractor report notes, location values, amounts, currency and calculations remain untouched.
- Fixed a CSS regression introduced while localizing accessible labels: selectors now target stable menu-trigger classes instead of embedding translated aria-label expressions in CSS. Verified no translation function calls remain inside authored CSS template strings.
- CI recovery findings:
  - Run `51528017374` exposed an existing regression test that required the literal English video-toolbar aria label. Updated that test to assert the shared `t('videoControls')` key; no video-control behavior changed.
  - Run `51529129279` passed `npm test` but the TypeScript build exposed a stale `pronoun()` reference in the invitation notification branch. Replaced that remaining English-only path with the shared invitation dictionary.
  - Run `51529312677` on `53df293629874afb974b979b0146a8d19507d215` completed **SUCCESS**: `npm install`, `npm test`, `npm run build`, service-worker syntax check, all three Deno checks and all three Deno test files passed.
  - Final exact code-head run `51529408848` on `47ebab1678b79c146fee699fb7349c9875722dba` completed **SUCCESS** for the same steps. Pages security regression was skipped by its workflow path condition and is not claimed as tested.
- Current code head at verification: `47ebab1678b79c146fee699fb7349c9875722dba`. Latest Cloudflare Worker PR build check was still in progress at the time of this entry; it is a PR build/preview check, not authorization for production deployment.
- PR #306 remains open, Draft, mergeable and unmerged. No production migration or deployment was performed.
- Still pending: disposable-database validation of the language migration, module-wide remaining Social sub-screen audit, Pages/Inbox/Work/Contractor/Expense/Diary/Games/AI localization, 360px/390px and short-viewport RTL QA, keyboard behavior, cross-device preference persistence, and real Android device verification.


### Profile, Friends and presence localization — 2026-12-24

- Continued the same Draft PR #306 and branch `feat/account-language-engine`.
- Added shared English/Urdu dictionary coverage and `useLanguage()` integration for the Profile route/account shell, ProfilePanel editing and privacy settings, Friends search/request screen, and shared OnlineStatusLabel.
- Profile join date and presence Last Seen formatting now follow the selected locale; existing `formatLastSeen(value, now)` callers remain compatible because the language argument is optional and defaults to English.
- Profile tabs, account actions, privacy controls, tag-privacy options, block/unblock prompts, friend requests, follow/friend states, search/empty states, and accessibility labels use dictionary keys.
- Kept user-authored display names, bios, profile details, friend names, and other user data unchanged.
- Updated the existing Profile regression contract to assert the shared translation keys while retaining checks for the existing Posts/About tabs, sign-out action and account switcher behavior.
- A build caught a malformed FriendsPage state declaration introduced during hook insertion; it was corrected on the same branch.
- Exact code-head CI run `51530848820` on `22dd2f22a293650f85d2299a0d5a6fe0a2144f02` completed **SUCCESS**: `npm install`, full `npm test`, `npm run build`, service-worker syntax check, all three Deno checks and all three Deno test files passed. Pages security regression was skipped by its workflow path condition and is not claimed as tested.
- Cloudflare Workers PR preview build for this exact code head completed **SUCCESS**. This is a preview build, not a production deployment.
- PR #306 remains open, Draft, mergeable and unmerged. No production migration or deployment was performed.
- Remaining: Marketplace and other uncovered Social surfaces, then Pages, Inbox, Work/Contractor, Expense Manager, Personal Diary, Games and AI localization; disposable-database migration validation; 360px/390px and short-viewport RTL QA; keyboard behavior; cross-device persistence; real Android device verification.


## 2026-12-24 — Global language navigation in PR #306

- Branch: `feat/account-language-engine`; continued the existing Draft PR #306 (no new branch or PR).
- Base: `main` at PR base SHA `1f5a61e00302f21333657b589cd5fa4f677f19be`.
- Added a visible **App language** row to the Global Workspace Menu, between workspace navigation and User Guide. It expands an inline English / اردو selector in the menu, so language can be changed from any module without first opening Profile Settings.
- The global selector reuses the existing `useLanguage()` provider and account-persisted `setLanguage` operation; no duplicate preference state, route, table, or persistence path was introduced. Profile Settings remains available as a second entry point.
- The menu exposes selected state, expanded state, accessible group labels, disables choices while loading/saving, and shows the provider's real loading/saving/success/error feedback.
- Updated `src/i18n/languageProvider.contract.test.mjs` with source-contract assertions for the global selector.
- Changed files in this increment: `src/app/components/GlobalModuleMenu.tsx`, `src/i18n/languageProvider.contract.test.mjs`, and this progress document.
- Verification for this increment: automated tests/build/CI not yet run after these commits. No browser/device visual verification performed yet.
- Database/auth/RLS/business rules/finance calculations unchanged. No migration applied, no merge, and no deployment.
- Next action: run focused language contract tests, full `npm test`, and `npm run build`; inspect the final diff and exact-head CI before claiming verification.


### Production language preference migration and RTL menu correction — 2026-12-24

- Boss explicitly approved applying the account-language preference migration to production Supabase project `ejpcgcaoqyqjionvtsdi`.
- Applied the exact PR #306 migration `20261224062500_add_preferred_language_to_user_settings.sql` as migration `add_preferred_language_to_user_settings`; Supabase returned success.
- Read-only post-migration verification confirmed `public.user_settings.preferred_language` exists as `text NOT NULL DEFAULT 'en'`, with check constraint allowing only `en` and `ur`.
- Re-read existing policies: SELECT/UPDATE remain scoped to `profile_id = auth.uid()`; INSERT WITH CHECK remains scoped to `profile_id = auth.uid()`. Authenticated SELECT/INSERT/UPDATE grants remain; no anon grants were added. No user preference rows were manually changed.
- Reported RTL defect: in Urdu, the hamburger trigger moves to the left but the workspace dropdown remained anchored with `right: 0`, causing the panel to open off-screen. Added `html[dir='rtl'] .ws-workspace-panel { right: auto; left: 0; }` so it opens inward from the left edge. English positioning is unchanged.
- Added a regression contract asserting the RTL workspace panel's inward anchor.
- Changes are on the existing `feat/account-language-engine` branch / Draft PR #306; no new PR. No merge or production application deployment performed.
- Exact-head CI and browser/device visual verification for this RTL correction are pending. Do not claim the menu has been visually verified until tested at mobile viewport widths.

### Marketplace account-language localization — 2026-12-24

- Continued the existing Draft PR #306 on `feat/account-language-engine`; no new branch or PR.
- Added paired English/Urdu dictionary entries for Marketplace navigation, search/categories, listing types/statuses, listing cards, create/edit form labels and placeholders, photo selection, applications/inquiries, listing management/status actions, delete confirmation, success/error feedback, gallery accessibility labels, and comment/reaction controls.
- Integrated the shared `useLanguage()` provider into MarketplacePage, its custom dropdown/photo helper components, and MarketplaceListingSocial. Date labels follow the selected locale; amount/currency formatting remains unchanged.
- Added RTL inward anchoring for Marketplace custom dropdowns and listing menus, mirrored search field/icon placement, and gallery navigation arrows.
- Added source-contract assertions for Marketplace provider integration, translated flows, dictionary parity, and preservation of user-authored listing titles/descriptions/location and comment text.
- Explicitly preserved listing titles/descriptions, seller names, user comments/replies, locations, prices/currency, and business data. Marketplace API/service, storage, auth, RLS, listing lifecycle, response submission, and business rules were not changed.
- Automated tests/build and exact-head CI are not yet verified for this increment. Mobile browser/device QA (360px/390px, short viewport, keyboard, RTL dialogs/dropdowns, Android Back) remains pending. No merge or deployment.
- Next action: inspect exact-head CI, fix any test/type/build issues on this same branch, and complete any uncovered Marketplace strings/states.

### Marketplace localization — regression recovery — 2026-12-24

- Continued PR #306 on `feat/account-language-engine`; the current branch head before this progress update is `56dc853d690c3e3d6ec5a5e719dfb0fb20fd83a5`.
- Marketplace page and Marketplace listing social component now use the shared account language provider. English/Urdu dictionaries cover Marketplace heading/navigation, category filters, search, listing kinds/statuses, browse cards, application list, create/edit listing form, custom dropdown options, photo picker/gallery/viewer accessibility, seller/menu actions, status management, delete confirmation, and listing comments/replies/reactions.
- Marketplace date labels use the selected locale. Currency amounts and values remain formatted with the existing PKR/currency behavior; one-time pricing retains its previous display behavior.
- Added RTL inward alignment for Marketplace dropdown/listing menus, search icon/input, and photo gallery navigation. No API, database, storage, auth, RLS, permissions, listing lifecycle, or finance/business logic was changed.
- User-authored listing title/description, seller identity, location, phone, comments/replies, application messages, price/amount/currency, and other business data remain unchanged.
- Added Marketplace localization assertions to `src/i18n/languageProvider.contract.test.mjs` and updated `src/features/marketplace/marketplaceSocialRegression.test.mjs` to assert translated UI keys rather than English literals.
- CI run `51584006869` on earlier head `d63c52bae55abf614015ef52667c5e3cd1ea0893` completed with `npm install` PASS and `npm test` FAIL. The failure was an existing Marketplace regression assertion expecting literal `Copy listing link` after the UI moved to `t('copyListingLink')`. Updated that assertion and other identified English-literal assertions (reply fallback, collapsed reply label, reaction modal title, and View comments action) to check the translation contract.
- Latest exact-head CI has not yet been reported by GitHub Actions; no successful `npm test` or `npm run build` is claimed for the current Marketplace implementation. No local checkout is available in this execution environment for local test/build execution.
- Manual verification remains pending: 360px/390px, short viewport, Android keyboard and Back behavior, RTL dropdown/photo viewer positioning, and real-device testing.
- PR #306 remains Draft/open/unmerged. The account-language preference migration was separately approved, applied, and verified in production earlier; this Marketplace increment makes no database changes. No merge or deployment.
- Next action: obtain a fresh CI run on the latest branch head and fix any remaining regression/type/build failures on this same PR.

### Marketplace regression and RTL selector follow-up — 2026-12-24

- Updated the existing `marketplaceSocialRegression.test.mjs` source contracts to assert dictionary keys for Copy listing link, reply fallback, collapsed replies, comment reaction modal title, and View comments instead of requiring English-only strings.
- Corrected the final RTL selector details after tracing the actual Marketplace CSS class names: dropdowns retain full trigger width and right-align their trigger/options; photo arrows now use the existing `.ws-marketplace-gallery-prev` / `.ws-marketplace-gallery-next` selectors. Listing action menus continue opening inward from the RTL edge.
- Preserved the existing one-time price display behavior while localizing non-one-time period labels.
- Current implementation head before this progress update: `a670b21344f91dd0a92d3e469e1ce160da263a3d`.
- Source-level validation: all 515 English dictionary keys have Urdu counterparts; all literal `t('…')` references in MarketplacePage and MarketplaceListingSocial resolve to dictionary keys. This is a static source check, not a substitute for `npm test` or a TypeScript build.
- No new exact-head GitHub Actions run is visible for the current branch commits. The earlier CI failure remains the only test execution evidence for this Marketplace increment; the assertion fixes have not yet been run by CI.

### Shared reaction picker localization — 2026-12-24

- Extended the same language foundation into the shared `ReactionPickerModal`, which is used by Marketplace and Social feed interactions. Its close button, available-reactions group label, and More reactions / Show less control now use the account language dictionary; reaction option labels continue to come from the caller's localized options.
- Added paired English/Urdu dictionary entries and regression assertions for the shared modal. Updated Marketplace's social regression to assert the translated modal label rather than the former English literal.
- Corrected the Marketplace reply-author fallback to use the translated `Member` label and fixed the resulting expression before verification.
- Current code head before this progress update: `5da2d71bb3e54c78a86ca28091a0b0140ca88ef6`.
- Source-level checks confirm 519 English/Urdu dictionary keys are paired and all Marketplace/ReactionPickerModal `t('…')` references resolve. These static checks do not replace the full test suite or build.
- No new exact-head CI run is available yet. The earlier Marketplace CI failure was caused by stale source-contract expectations for English-only strings; the affected assertions have been updated but are not yet rerun by CI.


## 2026-12-24 — Account-wide language engine: Pages localization phase

- Continued the existing draft PR #306 on `feat/account-language-engine`; base remains `main`. No new PR, merge, or deployment.
- Pages localization is presentation-only and consumes the existing account-wide `useLanguage()` preference. Existing Pages routes, Page data, Supabase queries, media uploads/storage paths, roles, visibility, permissions, RLS, and business workflows were not intentionally changed.
- Localized the Pages directory: hero and create-page copy, form labels, search, loading/retry/error and empty states.
- Localized Page settings: profile/post settings labels, reviews description, roles, privacy and danger-zone copy.
- Localized Page profile and Showcase surfaces: upload guidance, Page-not-found/loading, sharing actions, follower states, post/showcase entry labels, review/rating prompts, and About/City/Chat labels.
- Localized Page post editor visibility options and discard confirmation, plus Page post and Showcase comment loading/reply/send/empty prompts.
- Added a Pages regression contract requiring the directory, profile, settings, editor, post-social and showcase-social surfaces to use the shared language provider and requiring every referenced `t('key')` to exist in the dictionary.
- Dictionary parity and duplicate-key verification is being rechecked on the exact current head. Exact-head GitHub Actions has not yet produced a run; local `npm test` / `npm run build` and full Android Pages RTL visual QA are not claimed as passed.
- User confirmed the Marketplace Android keyboard action-footer fix passed on their device. That is user-reported device QA, not a CI/build result.
- Remaining Pages localization audit: deeper nested Page profile forms/dialogs, role-management feedback, share/follower controls and any untranslated accessible labels. Do not mark the whole Pages module complete until this audit and exact-head verification are closed.


## 2026-12-24 — Pages localization completion pass (PR #306)

- Continued only on the existing draft branch `feat/account-language-engine`; no new PR, merge, or deployment.
- Expanded Pages account-language coverage across directory, profile, settings, post editor, Page post social and Showcase social surfaces.
- Added bilingual coverage for nested Page actions and feedback: follow/unfollow, share menu, followers modal, profile/cover photo upload, Showcase add/edit/remove and upload progress, reviews/rating feedback, privacy limitations, role management, Page settings save/delete confirmations, post editor validation and publishing states.
- Localized the Page visibility dropdown, profile tabs, directory section headings, Page categories, settings category/role options, and accessibility labels/placeholders. Category values and all user-owned Page names, descriptions, comments, locations, rates, phone numbers and other business content remain data, not translated.
- Fixed JSX accessibility attributes to use valid translated expressions; kept `signPageMediaUrls` error text passed in from the provider-aware caller rather than referencing translation state from a module-scope helper.
- Dictionary exact-head audit: 750 English keys / 750 Urdu keys, no duplicate keys, no missing Urdu keys. All `t('key')` references in the six Pages source surfaces resolve.
- Regression contract now checks that the directory, profile, settings, editor, Page post social and Showcase social surfaces use the account-wide language provider, and that each translation reference exists in the dictionary.
- CI and build remain unverified: the GitHub Actions run query for the exact current head has returned no workflow runs. No local checkout/build runner is available in this session, so do not report `npm test` or `npm run build` as passed. Android RTL/mobile visual QA for Pages remains pending.
- Marketplace keyboard-safe composer fix remains user-device PASS as confirmed by the user; this is separate from CI/build evidence.


## 2026-12-24 — Inbox and communication localization pass (PR #306)

- Continued on the existing draft PR #306 branch `feat/account-language-engine`, based on `main` SHA `1f5a61e00302f21333657b589cd5fa4f677f19be`. No new PR was opened.
- Implemented account-language-provider integration across the Inbox workspace tabs, conversation list and message view, message composer and message actions, group creation and group management dialogs, 24-hour Updates composer/list/viewer, and call history/incoming-alert settings.
- Localized the shared chat tab labels (Chats, Updates, Calls, AI Chat). The AI Chat assistant itself remains under the later AI localization phase; its underlying assistant behavior and launcher were not changed.
- Localized chat empty/loading states, message action labels, delete scopes and confirmation copy, media/voice accessibility labels, group creation/member-management actions, update publishing/viewer labels and call status/alert labels.
- Preserved user-generated messages, names, group titles, Page names/categories, update text/media, call timestamps/records, message reactions, media files, RPCs, Supabase tables, storage paths, auth/session behavior, permissions and RLS. No database migration or production data change was made.
- Updated the existing `chatExperienceRegression.test.mjs` source-contract checks to expect localized labels and added provider/dictionary-reference assertions for Inbox, tabs, group creation, group management, Updates and call history. This test is already included in the repository's `npm test` script.
- Dictionary audit on the current working head: 914 English keys and 914 Urdu keys; no duplicate keys and no missing Urdu entries. All `t('key')` references in the six Inbox/communication source files resolve against the English dictionary.
- The source audit is implementation evidence only. `npm test` and `npm run build` were not executed in this environment; no local repository checkout/build runner is available. Exact-head GitHub Actions status must be checked after this commit sequence; no CI pass is claimed here.
- Pending manual QA: Android real-device Urdu RTL across 360px/390px and short-height viewports; chat list/detail Back behavior; keyboard-open composer, emoji/reaction menus, message delete dialog, group creation/member dialogs; image/video upload and voice recording permissions; Updates composer/viewer; Calls alerts. No sticky action bars or changes to the existing keyboard scroll policy were introduced.
- PR remains draft/open/unmerged and has not been deployed.


### 2026-12-24 — Inbox, Updates, Calls and AI Chat localization completion pass (PR #306)

- Continued the existing Draft PR #306 on `feat/account-language-engine`; no new PR or branch.
- Integrated `WorkSocialAiAssistant` with the account-wide `useLanguage()` provider. Localized assistant history labels, welcome guidance, privacy description, prompt placeholder, send/close/read-aloud controls, voice states and permission/fallback messages, loading feedback, provenance mode labels, and pending-action confirmation labels.
- Kept AI user prompts, assistant response content, conversation titles, pending-action summaries, provider names and backend error details as content/data. Added `dir="auto"` to user and assistant message bubbles so mixed English/Urdu conversation text reads naturally without translating it.
- Preserved `sendAiMessage`, `confirmAiAction`, pending-action state, voice confirmation/cancellation, conversation history loading, account-mode isolation, streaming, and the existing AI launcher behavior. No AI API, runtime, confirmation semantics, or data contract changed.
- Inbox follow-up localizes the remaining voice/deleted-message reply-preview labels and Page-opening accessible label. Updates follow-up localizes the Seen-by heading and delete-confirmation dialog accessible name. Calls timestamps now use `ur-PK` or `en-PK` based on the selected account language; existing call records/statuses and push-alert behavior remain unchanged.
- Added AI source-contract assertions to `chatExperienceRegression.test.mjs` for provider use, translated welcome/confirmation/composer labels, retained send/confirm API calls, and automatic text direction.
- Dictionary source audit: 958 English / 958 Urdu keys, zero duplicate keys, zero missing translations. All static `t('key')` references in WorkSocialAiAssistant, InboxPage, WorkSocialCallsPage and WorkSocialUpdatesPage resolve.
- Latest commit recorded for this pass: `69e86e1dac4db9f6bf97e9c45aacecb860ee858a`. The branch remains based on `main` SHA `1f5a61e00302f21333657b589cd5fa4f677f19be`.
- Exact-head GitHub Actions workflow-run lookup returned no runs for this commit (both pull-request and push event queries). No `npm test` or `npm run build` pass is claimed. No local checkout/build runner was available in this session.
- Manual verification remains pending: English/Urdu live app pass, 360px/390px and short viewport, RTL AI panel and history, keyboard-open composer, voice permissions and recognition, conversation list/detail navigation, Updates viewer and Calls alerts on Android.
- No database, auth, RLS, messaging, calls, media-storage, AI backend, confirmation behavior, finance or business-rule changes. PR #306 remains Draft/open/unmerged; no deployment.


### 2026-12-24 — Final communication-surface source audit

- Expanded the same PR #306 pass to cover the remaining static Inbox/Updates labels and accessibility names: chat-tab navigation, media validation, delete-message fallback copy, shared-Page links, viewer progress, upload-path failure, and media fallback labels.
- Removed the remaining hard-coded Roman Urdu validation/fallback messages from Inbox and Updates. Existing server-returned error details remain unchanged.
- Regression contracts now cover the AI provider integration and preserved send/confirmation APIs, plus the localized Inbox, Updates and Calls labels/locale formatting.
- Final dictionary source audit at this increment: 966 English / 966 Urdu entries; no duplicate keys and no missing counterparts. All static translation references in AI assistant, Inbox, Calls, Updates and ChatExperiencePage resolve.
- Latest code/test commit before this documentation update: `00c16715b744d927f4932e343e2abb8811d1981a`.
- Exact-head GitHub Actions lookup still reports no workflow runs for the current commit. Full `npm test`, `npm run build`, and browser/device QA are therefore not claimed.
- All four communication screens remain presentation-only changes. AI send/confirm, messaging RPCs, call history/push, Updates storage and publishing behavior are unchanged. No merge or deployment.


### Global footer navigation localization — 2026-12-25

- Continued the existing Draft PR #306 on `feat/account-language-engine`; no new PR or branch.
- Localized the five shared Social global footer labels through the account-wide `useLanguage()` provider: Home, Marketplace, Friends, Activity and Profile. Added the Urdu translations and localized the footer navigation accessibility label.
- Added source-contract assertions for provider integration, all five translated footer labels, and the localized accessibility name.
- Preserved footer routes, icons, active state, unread badge/count behavior, visibility rules, spacing and navigation behavior. No auth, database, RLS, finance or business logic changed.
- Automated test/build and exact-head CI verification are pending; no local `npm test` or `npm run build` result is claimed. No merge or deployment performed.


### Contractor Overview Urdu localization — 2026-12-25

- Continued the existing Draft PR #306 on `feat/account-language-engine`; no new PR or branch.
- Reconciled the branch with the then-current `main` head `7d93d0af4863b23a7c0971d9df224a27d6facd09` using merge commit `03f3270e940579982c955e2354df0ff28cc58a7b`. The merge commit preserves both histories; no PR merge or deployment occurred.
- Audited the complete Contractor Overview source surface: overview page, smart-attention panel, work-intelligence chart, team-worker intelligence, finance intelligence, live ticker, clock/weather strip, Create Team workflow, and Delete Team confirmation.
- Completed missing Urdu dictionary entries and dynamic copy handling for workload/finance alerts, percentages, PKR receivables and worker obligations, progress counts, live ticker values, movement labels, and empty/error states. Fixed a missing comma in `contractorMessages.ts` that made the dictionary invalid TypeScript.
- Localized the remaining overview page labels, error/success feedback, piece units, no-team states and remaining-work summary. User-entered team names and other database content remain unchanged.
- Localized finance/work chart accessibility labels and dynamic status copy; the chart's date-axis formatter now receives the selected language. The Create Team trigger effect now refreshes its button label when the account language changes; raw backend create errors are logged for diagnostics while the UI displays a translated generic message.
- Added `src/features/contractor/contractorOverviewLanguage.test.ts` to verify all literal Contractor copy keys, dynamic financial/work ticker patterns, English fallback, user-entered data preservation, and language-reactive Create Team behavior. Added this test to the repository `npm test` script.
- Latest code/test commit before this documentation update: `ff549c5b8d2b3e511b33fd527b135292301cf7f4`. Exact-head CI has not yet been verified; no `npm test` or `npm run build` pass is claimed.
- No RPC names/calls, finance calculations, work calculations, authorization, auth/session behavior, schema, migrations, RLS, storage contracts, user data, or navigation destinations were changed by this Contractor Overview pass.
- Pending manual QA: live English/Urdu switch on the actual Contractor Overview; 360px/390px and short-height viewports; ticker/clock/weather; work and finance intelligence states; Create Team modal and existing dashboard trigger; Delete Team confirmation; Android keyboard and Back behavior. No real-device verification is claimed.
- PR #306 remains Draft/open/unmerged. No production deployment or migration was performed in this pass.


### Extensible multi-language localization foundation — 2026-12-25

- Continued the same Draft PR #306 and branch `feat/account-language-engine`; no new PR/branch.
- Replaced the two-language hard-coded document direction check with a typed locale registry in `src/i18n/types.ts`. Each enabled language now declares its native name, English name, text direction and Intl locale. English remains the default; English and Urdu are the only enabled languages.
- Updated `LanguageProvider` to apply document direction from locale metadata rather than an Urdu-only conditional.
- Made both Settings and Global Workspace Menu language selectors render from the supported-language registry. A future language can appear in both selectors by registering it once, after its catalog is complete.
- Organized Contractor Overview copy as locale-keyed catalogs and per-language dynamic translators. The existing source-text adapter remains for compatibility while that screen is migrated to stable namespaced keys; new UI should use typed message keys.
- Added named-parameter interpolation to the shared translator and exposed it through `useLanguage().t(key, params)`, so translated sentences can safely contain counts, amounts and other runtime values without concatenating translated fragments.
- Moved Contractor Overview date/time formatting to locale metadata and organized relative-presence labels as a per-language catalog.
- Added `docs/I18N_ARCHITECTURE.md` with the language addition workflow, catalog rules, testing requirements, RTL guidance and the future database-constraint migration requirement.
- Updated source-contract and unit tests for registry-driven selectors, locale direction, named interpolation and locale-based relative-time labels.
- Pashto has NOT been enabled and no Pashto translations have been added. To enable it later, Urdu must first be fully localized and verified; then add the Pashto locale/catalogs, complete key parity, tests and a separately reviewed migration to extend the existing `preferred_language` allowed-value constraint.
- No database migration, production DB change, auth/RLS change, business logic change, merge or deployment was performed in this architecture pass.
- Exact-head `npm test`, `npm run build`, GitHub Actions and browser/device QA are still pending. Do not treat this architecture commit as verified until those checks run.


### Contractor Overview Urdu ticker RTL correction — 2026-12-25

- Fixed both live ticker strips in the existing Draft PR #306: the work/finance/health stats ribbon and the live clock/date/weather ribbon.
- Root cause: the ticker tracks inherited the document-level RTL direction while their animation code used physical X-axis offsets and half-track widths. Mixed Urdu text, Latin labels/currency units and numeric values were also rendered in the same inherited bidi context.
- Ticker tracks now use an explicit physical LTR coordinate system for stable duplicated-track measurement and animation. Each message is independently direction-resolved with `dir="auto"` and `unicode-bidi: plaintext` isolation; the selected language is supplied on the message span. Existing animation speed, channel rotation, data sources and English layout are preserved.
- Added regression assertions for both ticker tracks, per-message direction, bidi isolation, and the existing stats ticker transform behavior.
- Changed only `ContractorOverviewDiscoPulseRibbon.tsx`, `ContractorOverviewElectricClock.tsx`, and `contractorOverviewLanguage.test.ts` in the code fix; this progress entry records the change.
- Latest code/test commit: `a7d2aa3e3444a28eafde204003f9cdfbeba6bd61`. Exact-head GitHub Actions runs have not appeared yet. No local test/build PASS is claimed. Android visual verification of Urdu and English ticker motion remains pending.
- No RPC, data, calculation, navigation, auth, RLS, schema, or deployment behavior changed. PR #306 remains Draft; no merge or deployment.


## Contractor Mode Cleanup — P2 implementation update (2026-12-25)

- Continuing in existing PR #307, branch `docs/contractor-mode-p1-audit`; PR #306 merged into `main` at `8c891b44e650a49f0a7c1026956347721dc7b6fe`.
- Extracted account-level Contractor Trash into `ContractorTrashPage.tsx`; the account `view=trash` route and `/work/trash` alias render the dedicated page. Profile ownership filter and existing restore/permanent-delete RPCs are preserved. Team-scoped Contractor Work Trash remains filtered by both profile and team ID inside `ContractorTeamDashboardPage`; Worker Team Work Trash/disputes remain separate.
- Removed the unscoped Contractor Personal Dashboard route/component and retained its team-scoped implementation as `ContractorTeamDashboardPage`. Removed standalone `ContractorDashboardPage` (Operational Dashboard), `ContractorFinancePage`, and `ContractorTeamDetailPage`.
- Contractor account bottom navigation now exposes only Overview and Settings. Legacy account dashboard/finance URLs resolve to Overview rather than opening standalone screens. Team navigation distinguishes Contractor Team Dashboard (`team-dashboard`) from Team Workers Dashboard (`team-work`).
- Contractor Overview team cards now use React click/keyboard handlers; the priority action routes to Team Workers Dashboard. The imperative DOM team-card wiring was removed.
- Team Finance back returns to Contractor Team Dashboard. Team Settings back returns to Team Workers Dashboard and Exit returns to Contractor Overview. Payment Distribution remains a nested Team Finance section via `section=payment-distribution`. Team Members and Add Members dialogs are wired through explicit props, URL section state, and Android/browser Back handling.
- Removed the old MutationObserver/event interception from Team Setup and account Overview card wiring; Team Setup refreshes the Overview after successful creation.
- Added/updated Contractor Mode source regression tests and the existing worker overview polish test no longer references the removed `ContractorDashboardPage`.
- Exact-head GitHub Actions run `51785777418` for commit `98e6e695f194e2a456c82ba5d2d0c87f796fb1e7`: `npm install` PASS; `npm test` PASS; `npm run build` PASS; service-worker syntax check PASS; 3 Deno checks PASS; 3 Deno test files PASS. `pages-security-regression` was skipped by workflow condition and is not claimed.
- No local test/build was run because no repository checkout/runtime was available in this session. No browser/Android visual QA or production schema/RLS audit is claimed.
- No database/RPC/RLS/schema/migration or production data changes. PR remains Draft; no merge or deployment.


## Major Team Dashboard and Finance consolidation — 2026-12-26

- Continuing in the existing Draft PR #307 on branch `docs/contractor-mode-p1-audit`; no new PR or branch was created.
- Contractor Explore now exposes exactly two major team workspaces: **Team Dashboard** and **Team Finance**. Each has one-at-a-time expandable **Company Side** and **Worker Side** sections. Team, major-screen and side expansion are independently controlled so only one team, one major screen and one side stay open.
- Major Team Dashboard reuses the existing `ContractorTeamDashboardPage` for Company Side and `ContractorTeamPage` plus its existing add/member workflow for Worker Side. The standalone worker-monitor and members directory entries were removed; their existing workflows remain reachable inside Worker Side.
- Major Team Finance reuses `TeamPaymentDistributionPanel` for Company Side and `ContractorTeamFinancePage` for Worker Side. The duplicate Company Side “Pay Team Member” action and the Worker Side “Team Payment Distribution” shortcut are hidden in the consolidated workspace. New payable payments are recorded from Worker Side only; the existing worker-payment trigger syncs the worker received ledger, while the Company Side summary/history reads the same legacy worker-payment records. Existing historical distribution rows are retained and are not silently migrated because they do not carry payable attribution.
- Added `20261226100000_contractor_team_company_lot_finance.sql` to track company-lot status independently from worker production: new lots default to `pending`; Contractor Team Dashboard exposes **Mark as Complete**, which records `company_completed_at` and changes the lot to **Completed · Payment Due**. This is not a company cash receipt.
- The migration adds Company Side finance summary/history RPCs. Company Finance now has **Company Lot Value** and **Company Receivable** cards plus a dedicated amount/date/status-only lot history. Receivable is an aggregate calculation: completed company-lot value less all company receipts; excess receipts are shown as an unallocated company advance. Partial receipts therefore reduce aggregate receivable without changing a lot to Paid. Full lot descriptions, quantities, rates and photos remain in Dashboard, not Finance.
- Company lot status and completion timestamp are also preserved in the existing team-scoped Trash snapshot and restore functions.
- Regression coverage now asserts the two-major-screen/side architecture, single new worker payment entry path, company-lot status/finance RPC wiring, and Trash status preservation.
- Code-head GitHub Actions run #3835 for `2dc3335cdbcea10cbbb8e88608c464fcc88d1cea` and latest exact-head run #3836 for documentation-updated commit `f4b1706f3d8d443a1cf39d1695f907c7ba75a661`: `npm install`, `npm test`, `npm run build`, service-worker syntax check, all 3 Deno checks and all 3 Deno test files PASS. `pages-security-regression` was skipped by workflow condition and is not claimed.
- The new Supabase migration is committed to the PR only; it has **not** been applied to any database. No production DB, auth/RLS deployment, merge or application deployment was performed. PR #307 remains Draft pending review and browser/Android visual QA.
