# Work Social — Full UI Coverage and Interaction Audit

**Status:** Mandatory acceptance standard for UI changes.  
**Important:** This is an audit method and inventory template, not a claim that every existing screen has already passed.

## 1. Coverage principle
A route/page list alone is incomplete. Every visible screen, nested route, modal, drawer, bottom sheet, popover, dropdown, native picker, conditional form, confirmation, warning, loading/error/empty state, and keyboard state is part of the UI surface.

A screen is not complete because its first viewport renders. Audit the full page and the complete journey from entry action through completion, cancellation, failure, and return navigation.

## 2. Discover the actual inventory from the repository
For each audit cycle:
1. Inspect router definitions, route persistence, navigation registries, global menus, tabs, deep links, and conditional route logic.
2. Search all feature components for modal/dialog/sheet/popover/menu/select/combobox/date picker/file input/camera/gallery/upload/form/confirmation/alert patterns.
3. Trace every trigger (button, card, menu item, long press, context menu, keyboard shortcut) to the UI it opens.
4. Trace each form submit/action to its API/service, backend tables/RPC/storage, authorization/RLS, and result state.
5. Inspect CSS for fixed/sticky positioning, overflow clipping, viewport-height assumptions, z-index, safe areas, and mobile breakpoints.
6. Inspect existing tests and add missing regression coverage.
7. Compare discovered inventory with this document. Add newly found screens/components; never assume this example list is exhaustive.

Useful repository discovery commands (adapt to the actual shell/environment):
- `find src -type f`
- `rg -n "createBrowserRouter|Routes|Route|navigate\(|history\.push" src`
- `rg -n "Modal|Dialog|Drawer|Sheet|Popover|Dropdown|Select|Menu|Picker|Confirm" src`
- `rg -n "onSubmit|type="submit"|input|textarea|contentEditable|file" src`
- `rg -n "position:\s*(fixed|sticky)|100vh|100dvh|overflow" src`
- `rg -n "windowSoftInputMode|visualViewport|scrollIntoView|focus" src`

These searches are discovery aids, not proof that all results have been found. Follow imports, wrappers, shared components, and runtime-created UI.

## 3. Required inventory dimensions
For every module, record:
- module and route/entry point;
- screen/component name and source file;
- how it opens (route, button, menu, long press, conditional state);
- all child dialogs/menus/forms;
- API/backend/storage dependencies;
- permissions and role variants;
- empty/loading/success/error states;
- keyboard applicability and tested focus/scroll cases;
- viewport sizes/devices tested;
- automated test evidence;
- manual evidence (screenshots/video/device);
- status: Not inventoried / Inventoried / In progress / Blocked / Verified.

Do not mark a parent screen Verified while any applicable child state or flow remains unverified.

## 4. Module discovery checklist
Use the current repository and product contract to discover actual coverage. This starter map is deliberately broad; it is not a substitute for source inspection.

### Social and navigation
- Social Home/feed, global navigation/menu, shortcuts, search/discovery where implemented.
- Feed post cards, post detail, comments/replies, likes/reactions, share menu, copy link, external share handoff, in-app share destinations.
- Create Post composer: open/close, text, audience/privacy, media picker, multiple-photo selection, preview/remove/reorder if supported, upload progress, upload failure, validation, publish success/failure, post visibility after publish.
- Edit Post, delete/remove confirmation, report/block actions where implemented.
- 24-hour Updates: list, detail, create composer, prefilled shared content, expiry/empty/error states.

### Pages
- Pages discovery/list, create Page flow, Page profile, owner/admin/editor/follower role differences.
- Profile/cover photo view and edit controls, camera/gallery, preview, upload and failure.
- Page tabs: Home/posts, Showcase, Reviews, About, Followers, Settings and every nested editor.
- Create Post and Showcase composers; edit forms; privacy dropdown (Public/Followers-only/Only Me where supported); remove/delete confirmation.
- Share dropdown, copy link, share to Social Home, share to Inbox, recipient multi-select and limit/error states.
- Page load, missing migration/schema, permission denied, empty followers/content, and retry states.

### Profile and account
- Profile view/edit, avatar upload, date pickers, settings, privacy and notification controls.
- Saved-account switcher, account registration/reauthentication, account menu and session errors.
- Work-mode/account-role switching must be distinguished from switching authenticated identities.

### Inbox and communication
- Inbox list, tabs, search/filter, conversation view, new chat, group creation/edit/member selection.
- Message composer, attachment menu, camera/gallery/file upload, preview/remove/retry, send states.
- Long-press message actions, selection states, delete/forward/share/report dialogs.
- Empty/loading/offline/error states and Android Back behavior.

### Work, teams and finance
- Worker and contractor dashboards, team list/detail, team creation/edit, add members, invite flows.
- Add Entry / New Work Entry, edit entry, worker selection, piece/rate inputs, calculation display, optional photos, validation, save/cancel, saved history.
- Work history/details, multi-select/long-press, move to trash, restore, permanent delete, empty-trash warning.
- Finance overview, transaction forms, payment/distribution, filters, date ranges, detail/history pagination, confirmation/error states.
- Preserve piece-based calculations and existing payable/paid/advance rules; never infer or alter financial semantics during UI-only work.

### Expense Manager and Diary
- Expense create/edit, category/account selectors, date picker, attachment/upload, budgets/reports/filters/settings.
- Diary list, create/edit entry, attachments, delete/restore where implemented, empty/error states.

### AI and other modules
- AI assistant open/close, mode selection, prompt, microphone/audio states, optional photo upload, multi-photo preview, analyze/draft/confirm/skip/cancel flows where implemented.
- Marketplace, calls, notifications, games, install prompt, and any other modules found in the router/tree.
- Do not invent features that are not in the current codebase; record absent or deferred features accurately.

## 5. Mandatory interaction state matrix
For each interactive component, test applicable states:

| State/behavior | Required verification |
|---|---|
| Initial | Correct default content and enabled/disabled state |
| Open | Trigger opens the correct UI once |
| Expanded | Full options/content visible and within viewport |
| Selection | Selected value is visible and actually applied |
| Dismiss | Outside click, close control, Escape and Android Back as applicable |
| Validation | Required/invalid inputs show actionable messages |
| Loading | Duplicate submission prevented; no false success |
| Success | Real persisted result appears in the expected destination |
| Failure | Error is visible; retry/cancel path is safe |
| Empty | Clear explanation and useful next action |
| Permission/role | Unauthorized actions are unavailable and backend-protected |
| Destructive | Confirmation, correct target, safe cancellation |
| Navigation | Back returns to the correct prior state without duplicate history |
| Scroll/viewport | Content and actions are not clipped or trapped |

## 6. Keyboard and viewport behavior — mandatory
Keyboard testing applies to every text/number/date/search input and every form inside a page, modal, drawer, sheet, dropdown, or nested flow.

### Required scenarios
- Focus first, middle, and last fields.
- Open the native Android keyboard and verify the focused input remains visible.
- Focus the last field in a long form; verify enough manual scroll range exists to reach it.
- Verify Save, Update, Publish, Submit, Cancel, and Close can be reached without being permanently covered.
- Verify the page does not jump unexpectedly when keyboard opens, focus changes, validation appears, or keyboard closes.
- Verify no sticky action bar is introduced unless explicitly approved.
- Verify no aggressive auto-scroll; use only sensible focus visibility when needed.
- Verify dropdowns, date pickers, menus, dialogs, and upload controls do not overlap or become trapped behind the keyboard.
- Verify validation messages remain visible and do not cover the next input/action.
- Verify Android Back closes the keyboard first; a subsequent Back navigates/dismisses the UI correctly.
- Verify keyboard close restores the original layout and scroll position without a large blank gap.
- Verify portrait and any supported landscape behavior, safe areas, and small viewport heights.
- Verify numeric keyboard types for numeric fields and suitable input actions/IME behavior.

### Implementation expectations
- Use the framework's supported keyboard/window inset APIs and inspect the actual app shell before changing behavior.
- Account for Android WebView/browser visual viewport resizing where applicable; do not assume `100vh` equals the visible area with the keyboard open.
- Ensure scroll containers can actually scroll (correct min-height, overflow, and parent sizing).
- Use focus-aware scrolling only when required; avoid unconditional `scrollIntoView` jumps.
- Do not solve keyboard overlap by hiding important actions, making all controls sticky, or reducing the form to an unusable tiny area.
- Preserve the established preference: **no sticky buttons, no forced/aggressive auto-scroll; provide enough page scroll space and sensible focused-field visibility.**
- Test shared form primitives and individual exceptions. A shared fix must be regression-tested on every affected container type.

## 7. Responsive visual checks
At minimum inspect:
- 360px CSS width;
- 390px CSS width;
- a larger mobile width;
- a short viewport height with keyboard open;
- safe-area/notch behavior where applicable.

Check full-page scroll, bottom content, horizontal overflow, long labels, translated/expanded text, image ratios, tab overflow, modal sizing, dropdown placement, and touch targets.

## 8. Evidence required
For each verified screen/flow retain:
- source file(s) and trigger path;
- automated test names/results;
- screenshots of full screen and important hidden states;
- keyboard-open screenshot/video for forms;
- device/browser and viewport dimensions;
- real backend result evidence when data is involved;
- known limitations and untested variants.

A screenshot is evidence of appearance only; it does not prove persistence, permissions, or action behavior.

## 9. Completion rules
- No module-level "Complete" while any child flow is pending or blocked.
- No screen-level "Verified" with untested dropdowns, dialogs, warnings, hidden forms, upload states, or keyboard behavior.
- Mark unavailable hardware-only cases as "Manual device verification required", not Passed.
- If the inventory is not exhaustive, report "Inventory incomplete".
- If any test was not run, state "Not run" and why.
- Never replace missing backend behavior with a mock to pass a visual audit.

## 10. Audit record template
Copy this template into the relevant PR/task record:

| Module | Screen/flow | Trigger/source | Hidden states covered | Keyboard | Responsive | Tests/evidence | Status |
|---|---|---|---|---|---|---|---|
| Example only | Create Post | Composer button / component path | Picker, preview, validation, publish, failure | N/A or tested | 360/390 | Test + screenshots | Not inventoried |

Use one row per independently testable screen or flow. Split rows when a dialog, form, dropdown, or nested flow has independent behavior.


## 9. Light Glass 2027 visual coverage — mandatory

The approved Work Social visual target is **Light Glass 2027**, adapted from ERGS Dynamics' glass-card language. This is a light-theme adaptation, not a dark-theme port.

For every inventoried route and every nested/conditional surface, add a visual review alongside the interaction matrix:
- Page background and shell remain light and readable.
- Header, navigation, tabs and shortcuts follow shared spacing, typography and blue/cyan accent rules.
- Every meaningful card/list row is checked for intentional translucent-white surface, fine border, soft elevation and hierarchy.
- Buttons and icon actions have consistent primary/secondary/destructive states, focus rings and touch feedback.
- Inputs, dropdowns, popovers, dialogs, upload previews and confirmations follow the same light surface language.
- Empty, loading, error, success, selected, unread and disabled states are included.
- Cyan is a secondary accent; preserve blue primary and text contrast.
- Backdrop blur has a solid fallback and is not applied indiscriminately to long lists.
- Reduced-motion preferences and low-end Android performance are respected.

Do not mark a module visually verified based only on a styled outer page wrapper. Verify its cards, rows, controls, overlays and responsive states at 360px and 390px. Record screenshot/runtime evidence and regressions in docs/PROJECT_PROGRESS.md. Existing interaction, keyboard, Android Back, upload and backend acceptance criteria remain mandatory.

## Home Posts and Marketplace — mandatory nested-surface coverage
- Home feed: post card shell, author/avatar/online state, timestamp, audience/privacy label, content, media collage/video/file/location, tagged people, and all overflow actions.
- Post interactions: each reaction option and selected/count state; reaction popover placement and touch response; share action; latest-comment preview; full comments; reply threads; edit/save/cancel; comment reactions; comment overflow menu; delete confirmation.
- Post privacy and safety: Public/Friends/Only Me audience menu, hide post, tag people prompt and picker, report reason dropdown/details/submission states, owner-only controls, error/success states, and media lightbox.
- Composer: compact and full-screen layouts; author identity; text field/focus; camera/gallery/file/location actions; attachment previews/removal; publish disabled/loading/error/success; tag prompt and tag selection.
- Marketplace discovery: header, tabs, search, category filters, result/empty/loading/error states, listing cards, status badges and all card actions.
- Marketplace nested journeys: listing details, image gallery/thumbnails/full-screen viewer, create/edit listing form, all fields and dropdown menus, validation/optional states, image upload/preview/removal, inquiry/application response dialog, manage listing, status transitions and destructive confirmation.
- Verify all surfaces at 360px and 390px, keyboard open, Android touch, focus-visible, reduced-motion, overflow, scroll containment and Android Back. No route is considered visually verified until runtime evidence is attached.


### Profile — complete Light Glass 2027 visual and interaction coverage
- Owner profile: hero/avatar/identity/bio/location, Friends and settings navigation, blocked-users navigation, profile feed and joined metadata.
- Public profile: presence, chat, follow/unfollow, friend request state, block confirmation and blocked/unavailable states.
- Edit Profile: avatar picker, crop/zoom/pan, upload progress/error, display name, bio, date-of-birth calendar, gender picker, location, website, save/cancel and validation.
- Privacy Settings: tag audience selector, online-status switch, loading/error/saved states and return navigation.
- Required viewport checks: 360px and 390px, keyboard-open form scrolling, picker/popover placement, avatar camera/gallery/file selection, crop gestures, upload success/failure, profile-feed interactions, touch feedback, reduced-motion and Android Back.
- Design requirement: Work Social remains light; apply translucent white/light glass, blue primary and restrained cyan accents. Do not import ERGS dark surfaces or branding.
- Verification status: source styling committed in PR #288; runtime interaction and viewport evidence remains pending. Do not mark Profile Verified until all applicable checks above pass.


### Worker Work House — Overview at `/work`
- Entry and route: normal non-salary Worker account at `/work` renders `src/features/worker/pages/WorkerOverviewPage.tsx`; salary-person accounts follow the separate salary overview route and are not included in this visual task.
- Header surfaces: Work Social identity, Personal Work, My Teams and Settings navigation, live clock, date/month ticker.
- Work activity: real recent personal/team entry nodes, no-record empty state, current-month quantity core, volume/count/value summary.
- Work-volume comparison: Today, Yesterday, This Week, Last Week, This Month and Last Month values; peak-period label; prism visual is presentation only.
- Finance: existing authoritative earnings/received/remaining values, Personal Finance navigation and generated finance orbit; do not derive or mutate accounting values in the visual layer.
- Overall health: generated work/finance signal map, empty/quiet/active states and explanatory note; no synthetic health score.
- Teams: approved membership list, month paid/due context when returned, Visit Team navigation, and no-approved-team empty state.
- System states: initial loading, worker/team data error, no recent records, no approved teams, populated view, and route navigation.
- Interaction acceptance: verify all header/action buttons, team navigation, focus-visible and pressed states, page scrolling, no horizontal overflow, and browser/Android Back behavior. This route has no text-entry form; keyboard-open form checks are not applicable here.
- Responsive/visual acceptance: full-page review at 360px and 390px, short-height viewport, light fallback when backdrop blur is unavailable, reduced-motion behavior, safe-area spacing and readable small labels.
- Current implementation status: Light Glass 2027 source styling is in progress on branch `feat/worker-work-house-overview-light-glass-2027` from `4bc68dbfedd5cd314fcd3ae7a37f26fb0738f81f`. Automated and manual verification are pending; do not mark Verified until evidence is recorded in `docs/PROJECT_PROGRESS.md`.


### Contractor Work House — Overview at `/work/contractor?view=overview`
- Entry: contractor account mode routes to `ContractorAccountPage` and renders `ContractorOverviewPage` for the default/overview view. The separate Personal Dashboard (`view=dashboard`) is not this Overview scope.
- Header actions: Personal Dashboard, Create Team and My Teams; create-team workflow modal is mounted from the Overview.
- Main operations: overall completion ring; taken/completed/remaining work; deterministic Smart Attention signals; real work-intelligence range control (Today / 7 Days / 30 Days); operational team summary; team/worker intelligence; finance intelligence.
- Team priority: highest remaining-work team and View Team navigation.
- Team operations: actual team list, worker count/status, taken/completed/remaining metrics, progress bar, Your Work, Team Workspace and eligible empty-team delete action.
- States: overview loading skeleton, primary overview error + Retry, nested intelligence loading/error/insufficient-history states, no teams, no priority team, delete-success notice/dismissal, create-team form validation/error/success and modal dismissal.
- Acceptance: all three header actions; create-team open/close, keyboard and validation; My Teams scroll target; trend range controls; team navigation and eligible delete confirmation; scrolling; Android Back for modal; no horizontal overflow; reduced motion.
- Responsive acceptance: 360px, 390px, 520px and short-height viewport; nested chart, metric cards, finance orbit and modal must remain legible and usable.

### Salary Person Work House — Overview at `/work` in salary_person account mode
- Entry: `WorkerWorkHousePage` selects `SalaryOverviewPage` for `worker_type === 'salary_person'`; separate Salary Dashboard (`/work/dashboard`) is not this Overview scope.
- Header: Salary Person identity, welcome message and Salary Dashboard / Salary & Payments navigation.
- Metrics: current month salary, attendance percentage/present/absent, overtime amount/hours, configured allowance total/count.
- Salary cycle: configured cycle or setup-required state; base salary, bonus, adjustments and present/absent/leave/paid-day chips.
- Finalized history: total finalized amount, number of periods, base, overtime and bonus totals.
- States: profile/loading state, salary records loading, partial API error alert, missing policy/setup, zero/empty data and populated salary history.
- Acceptance: Salary Dashboard and Salary & Payments navigation, responsive metrics, long currency/large totals, loading/error readability, vertical scrolling and reduced motion.
- Responsive acceptance: 360px, 390px and short-height viewport; metric grid must not overflow or clip values. This overview has no text-entry form, so keyboard-open form checks are not applicable.
- Current implementation: all three account-type Overviews are in scope on branch `feat/worker-work-house-overview-light-glass-2027`; automated and runtime verification pending.
