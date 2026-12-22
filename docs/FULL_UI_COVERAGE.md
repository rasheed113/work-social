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


## 8. Soft Colorful Premium 2027 — visual coverage extension

The approved visual target is the Soft Colorful Premium eight-screen Work Social reference mockup (approved 2026-12-21). Apply this visual direction to every existing route and nested interaction discovered in source; the following is an acceptance overlay, not a substitute for the source-derived inventory.

### Module visual coverage
- **Social:** lavender/soft-blue identity; inspect feed, stories/identity accents, post cards, reactions, comments, menus, share flows, composer, media viewer and all privacy/report/delete states.
- **Work:** sky-blue/mint identity; inspect all dashboard summaries, worker/team rows, entry forms, calculations, history, filters, trash and all role-specific states.
- **Finance / Expense Manager:** mint/emerald/peach identity; inspect balance/summary surfaces, charts, income/expense forms, transactions, distribution, filters, pagination, confirmations and empty/error states. Never change financial semantics.
- **Personal Diary:** peach/pink/lavender identity; inspect calendar, entry list, create/edit, attachments, selectors, delete/restore and empty/error states.
- **Games:** violet/cyan/soft-pink identity; inspect game hub, modes, setup, board, wallet-only game currency surfaces, rules/help, result and all available game states. Do not imply unimplemented online play or real-money features.
- **Shared surfaces:** navigation, global menus, Settings, account/profile, Page screens, Inbox, Marketplace, Notifications, Calls, AI entry surfaces, all pickers, dialogs, uploaders and feedback states.

### Soft Colorful Premium visual audit
For every discovered screen and child state, record:
- Correct module accent identity without breaking shared Work Social consistency.
- Light cloud/white base, accessible text contrast and clear semantic status.
- Purposeful gradient usage, subtle elevation, consistent radii and compact spacing.
- Real data binding; no sample names, avatars, balances, charts or mockup text hardcoded.
- Responsive layout at 360px and 390px, plus larger mobile width and short keyboard-open viewport.
- Touch/pressed, focus-visible, selected, disabled, loading, success, empty and failure states as applicable.
- Keyboard reachability for Publish/Save/Update/Cancel/Submit and Android Back behavior.
- Reduced-motion and low-end Android fallbacks.
- Existing interactions and backend/business behavior preserved.

**Status rule:** The mockup establishes the visual target only. It does not mean any application screen has been implemented or verified. Each module remains Not inventoried / Inventoried / In progress / Blocked / Verified according to actual source inspection and runtime evidence. Do not promote a status based on this documentation update alone.


## Autonomous A-to-Z screen ownership — acceptance protocol

A request such as "fully modify this screen", "complete redesign", or "A to Z" means the implementation agent owns the complete screen audit and delivery within the requested scope. The user is not expected to enumerate every element.

### Required agent-owned workflow
1. Verify branch, latest main, PR, project instructions, design system, progress ledger, release gates, route and actual source entry points.
2. Build a source-derived inventory of the entire screen: shared shell, header/hero, every section/card/row/tab, nested route, hidden/conditional state, menu, dropdown, popover, dialog, picker, form, upload flow, confirmation and navigation destination.
3. Trace each action to its actual state handler, service/API, backend table/RPC/storage, authorization/RLS, success result and failure path. Identify controls that are decorative, disconnected or misleading.
4. Review all applicable states: initial, selected, expanded, loading, empty, validation, disabled, success, error, offline, permission/role denied and destructive confirmation.
5. Review the whole screen against the current approved Soft Colorful Premium 2027 design system: hierarchy, typography, spacing, compactness, module colors, contrast, surfaces, restrained gradients, icons, touch targets, responsive behavior and reduced-motion fallback.
6. Exercise keyboard-open form behavior, first/middle/last field focus, manual scroll range, action reachability, overlays/dropdowns, safe areas, short viewport and Android Back. Preserve no sticky action bars and no aggressive auto-scroll.
7. Implement real connected behavior; preserve existing business rules, auth, RLS, schema, storage, finance calculations and unrelated modules unless explicitly authorized otherwise.
8. Add regression tests, run applicable focused/full tests, type checks and build when feasible, inspect the full diff, then repeat the inventory as a self-review and fix discovered omissions.
9. Attach or record evidence for each applicable flow. A source inventory is not runtime verification; a screenshot is not proof of persistence or authorization.
10. Report exact scope, routes, components/files, interactions covered, test/build/CI evidence, manual device evidence, known gaps and next action.

### Decision and approval rules
- Make reasonable implementation and design decisions independently from repository evidence and approved product rules. Do not ask the user to name every small UI element or defect.
- Ask only when a genuine product/business requirement is missing or requirements conflict, or when security-sensitive/irreversible choices cannot be safely inferred.
- "A to Z" does not grant permission to merge, deploy, apply production migrations, alter production data/secrets, remove unrelated functionality or expand into unrelated modules. Those still require explicit approval.
- Never report "fully complete" while applicable child flows, states, tests or device checks remain pending. Label each item accurately as inventoried, implemented, automated-test verified, CI verified, manually device verified, blocked or not tested.


## Pages module — source-derived inventory (2026-12-22)

**Inventory status:** Inventoried from the current router and implementation. **Visual verification status:** In progress; no real-device pass is implied by this inventory.

| Route / entry | Source | Visible and conditional child surfaces | Backend / role notes | Current audit state |
|---|---|---|---|---|
| `/pages` | `src/app/pages/PagesModulePage.tsx` | Back navigation; Create Page toggle/form; custom category listbox; search; My Pages and discovery lists; loading, load-error/retry, empty and create-success/error states. | Reads active `pages`; creates a Page for the signed-in profile; owner vs other Page cards. | Inventoried; 2027 visual pass in progress. |
| `/pages/:slug` | `src/app/pages/PageProfilePage.tsx` | Cover/profile photo upload and full-screen viewer; Follow/Unfollow; Share menu (copy, Home, Inbox, WhatsApp, native share); follower list dialog and pagination; Posts/Showcase/Reviews/About tabs; post composer, 4-photo previews/removal, visibility dropdown and publish feedback; post edit/privacy controls; Showcase add/edit/photo preview/privacy controls; post/showcase remove confirmation; loading/not-found/error/success states. | Page owner/admin/editor content management; follower/member/visitor variants; Supabase Pages, followers, posts, showcase and reviews; avatar storage bucket uploads. | Inventoried; 2027 visual pass in progress. |
| `/pages/:slug/settings` | `src/app/pages/PageSettingsPage.tsx` | Profile fields; custom category dropdown; save/notice/error states; comments/reviews switches; Page roles and role dropdown/remove action; privacy explanation; Danger Zone delete flow. | Owner-gated Page settings and role management; existing Supabase updates and delete flow. | Inventoried; 2027 visual pass in progress. |
| Page post interactions | `src/app/pages/PagePostSocial.tsx`, mounted by `PageProfilePage.tsx` | Post reaction picker; comment expansion; loading/empty/error; comment/reply composers; reply expansion; comment/reply reaction picker; profile navigation. | Uses existing Page post/comment/reaction tables and shared `ReactionPickerModal`; only published/approved posts mount the interaction surface. | Inventoried; 2027 visual pass in progress. |

### Required Pages interaction checks before marking visually verified

- [ ] Directory: open/close Create Page; category menu selection/Escape; search; My Pages/discovery open; loading, empty, retry, duplicate-name and success feedback.
- [ ] Profile identity: owner vs visitor; profile/cover upload success/failure; full-screen image viewer close; Follow/Unfollow and follower count.
- [ ] Followers/share: open/close followers dialog; load more; empty/error; all share destinations and cancel/return behavior.
- [ ] Tabs: Posts, Showcase, Reviews and About; sticky tab behavior and long-page scroll.
- [ ] Post flow: text-only and multi-photo publish, preview/remove, privacy menu, edit/save, visibility update, destructive confirmation/cancel, upload failure and keyboard-open action reachability.
- [ ] Showcase flow: open/close form, image choose/preview/remove, valid/invalid price, privacy selection, create/edit/remove, confirmation and storage failure.
- [ ] Page social: reaction modal open/select/close; comments expand/collapse; reply submit/cancel; nested reply expansion; loading/empty/error and profile links.
- [ ] Settings: save success/error; custom category and role dropdowns; role update/remove; switches and Danger Zone confirmation/cancel.
- [ ] Viewports: 360px and 390px widths, short viewport, keyboard open at first/middle/last applicable fields, Android Back, safe areas, no horizontal clipping, no sticky action bars or aggressive auto-scroll.
- [ ] Evidence: capture full-page and each changed overlay/conditional state. Real Android device QA must be labeled separately from browser/CI checks.

Do not mark the Pages module Verified until all applicable child checks above have evidence. Styling and static regression assertions alone do not prove interaction persistence, authorization, keyboard behavior or device layout.


## 2026-12-22 — Page profile About, Showcase social and Inbox contact inventory
- `/pages/:slug` → About tab: Page description/bio; City; WhatsApp public contact and external WhatsApp action; Rate; Message in Work Social Inbox action; loading and contact failure feedback.
- `/pages/:slug` → Showcase tab → each existing Showcase item: persisted item reaction picker and selected/count state; expandable comments; root comment and one-level reply; comment reaction picker/counts; author avatar/profile navigation; reply mention chip showing original author's display name; stored username mention token; rendered mention profile navigation; loading, empty and error states.
- Backend dependencies: dedicated `page_showcase_reactions`, `page_showcase_comments`, `page_showcase_comment_reactions` tables; visibility-aware RLS; same-item/one-level reply integrity trigger; notification trigger for replies and @mentions. Review migration `20261222170000_page_showcase_social_interactions.sql`; do not treat it as production-applied.
- Inbox action uses existing `create_direct_conversation(target_profile)` RPC and existing `/inbox?conversation=...` route. No new conversation schema or chat route.
- Responsive/keyboard/Android Back/manual device states remain pending until device QA is recorded.
