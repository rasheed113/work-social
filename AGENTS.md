# Work Social — Permanent Engineering Instructions

This file is the repository-level operating contract for Codex and every coding agent. Read it before inspecting or changing code. If a task-specific instruction conflicts with a safety rule here, stop and ask for clarification rather than guessing.

## Source of truth and startup
1. GitHub repository: `rasheed113/work-social`. The default integration branch is `main`.
2. At the start of every task, inspect the current branch, working tree, latest `main` SHA, relevant open PRs, and the exact files involved. Never assume a previous chat's state is still current.
3. Read these documents before UI or release work:
   - `docs/UI_DESIGN_SYSTEM.md`
   - `docs/FULL_UI_COVERAGE.md`
   - `docs/PROJECT_PROGRESS.md`
   - `docs/RELEASE_GATES.md`
4. Read existing feature/architecture blueprints relevant to the task. Respect `PRIVATE_DOCUMENTATION.md`: private product strategy and roadmap belong in `rasheed113/work-social-private`; do not copy private material into this public repository.
5. Treat repository code, migrations, tests, CI, and actual GitHub state as evidence. A progress note is not proof that code exists or works.

## Branch and change safety
- Create each task branch from the latest verified `main`, unless the user explicitly requests continuation of a named branch.
- Never revive abandoned/outdated PR branches without explicit direction.
- Keep changes scoped. Do not mix unrelated features, refactors, migrations, or formatting sweeps into a task.
- Do not change production data, apply database migrations, change secrets/provider configuration, merge, deploy, or promote a release without the user's explicit approval for that exact action.
- Draft PRs are acceptable when requested. A PR being green or mergeable is not permission to merge.
- Preserve the existing Cloudflare deployment direction. Do not introduce Vercel or paid services as an unapproved replacement.
- Leave explicitly protected workflows/files (including `force-version-query-fix`) untouched unless the user directly authorizes work on them.

## Product and implementation rules
- Real implementation only. No mock data, fake buttons, decorative controls that imply working actions, placeholder success messages, or hardcoded production data.
- Trace the complete existing flow before editing: entry point, nested routes, state, API, database/RLS, storage, navigation, and tests.
- Preserve business rules, financial calculations, authorization, RLS, data ownership, and existing backend contracts unless the task explicitly authorizes a change.
- UI-only tasks must not silently change auth, business logic, RPCs, schema, data, or calculations.
- If required backend support or a migration is missing, report the exact dependency. Do not simulate the missing behavior.
- Keep user-facing Pages UI English-only where that feature contract applies.
- Destructive actions need clear, accessible confirmation and clear destructive styling.

## Design contract
- Follow `docs/UI_DESIGN_SYSTEM.md` and the complete interaction/keyboard audit in `docs/FULL_UI_COVERAGE.md`.
- Design target: Soft Colorful Premium 2027, compact, readable and mobile-first; use pastel module identities, subtle gradients, refined light surfaces and restrained glass depth.
- Existing Work Social visual DNA: light Coco appearance; primary `#2563EB`, hover `#1D4ED8`, soft `#EFF6FF`, background `#FFFFFF`, surface `#F8F9FA`, text `#111827`, border `#E5E7EB`; Poppins; typical card radius 12px, control radius 8px, pill radius 999px, minimum comfortable touch target about 44px.
- No Tailwind. Do not introduce a dark theme or dark native controls where the established light UI is required.
- Compact does not mean tiny: preserve readability, accessible contrast, and touch targets.
- Keyboard behavior is mandatory. Respect the user's established preference: no sticky action bars and no aggressive/automatic scrolling. Provide sufficient manual scroll space and only sensible focus visibility.

## Required workflow
1. Establish baseline: latest main SHA, current branch, existing PR/worktree status, relevant files, current tests.
2. Build an inventory of all affected UI surfaces, including routes AND hidden/conditional states.
3. Map the complete user journey before coding.
4. Implement the smallest complete real change.
5. Add/update regression tests for behavior and relevant UI states.
6. Run focused tests, the applicable full test command, and `npm run build` when feasible.
7. Inspect the final diff for unrelated changes, security/data risks, and incomplete interactions.
8. Update `docs/PROJECT_PROGRESS.md` with verified facts only.
9. Provide PR description with scope, exclusions, test evidence, remaining gaps, and screenshots when visual UI changed.

## Evidence and reporting
Never say "done", "fixed", "tested", "build passed", or "deployed" unless the corresponding action actually succeeded and evidence is available. Distinguish:
- implemented;
- locally tested;
- CI tested;
- manually verified on a real device;
- merged;
- deployed.
A passing TypeScript build does not prove a screen or interaction is complete. A screenshot of one viewport does not prove a full flow is complete.

## Chat/session handoff
At the end of every substantial task, update `docs/PROJECT_PROGRESS.md` with:
- task and date;
- base/main SHA and working branch;
- PR/commit references;
- changed files;
- completed and pending inventory items;
- exact test/build/CI results (or "not run" with reason);
- manual device checks still required;
- known bugs/blockers;
- one precise next action.
A new chat must reconstruct state from current GitHub state plus these files, not from memory of the previous chat. Reconcile stale progress notes against GitHub before continuing.

## Stop conditions
Stop and report before proceeding if:
- latest main or relevant branch state cannot be verified;
- implementation requires an unapproved schema/data/security change;
- the requested behavior conflicts with an established business rule;
- a test/build failure is unrelated and its impact is unclear;
- a UI flow cannot be traced end-to-end;
- the task would require production merge/deploy without explicit approval.



### Work Social — Soft Colorful Premium 2027 direction (latest approved target)
- The user's latest approved visual target is the **Soft Colorful Premium** mobile UI reference mockup approved on 2026-12-21 (Social Feed, Work dashboard, Finance, Diary, Games, Create Post, Edit Post and Settings shown together).
- This direction supersedes the earlier Light Glass-only styling emphasis wherever the two conflict. Retain the existing light Coco foundation and premium surface quality, but use a richer, softer pastel palette, purposeful module color identities, subtle gradients, refined depth and restrained glass highlights.
- The target must feel colorful, welcoming and premium—not childish, neon-heavy, flat/boring, or like random recoloring. Keep layouts compact, readable, mobile-first and consistent.
- Module identities: Social = lavender + soft blue; Work = sky blue + mint; Finance = mint/emerald + peach; Diary = peach + pink + lavender; Games = violet + cyan. These are accents and surface families, not permission to color every component.
- Shared foundations: light/cloud background (#F8FAFC), white surfaces, soft neutral secondary surfaces, dark readable text, fine cool-neutral borders, Poppins, consistent rounded geometry, subtle shadows, carefully selected gradients and accessible high-contrast controls.
- Use glass/blur only as restrained progressive enhancement over light surfaces. Keep solid fallbacks, avoid expensive blur on long lists/low-end Android, and respect reduced motion. Do not use dark full-page surfaces or neon overload.
- The approved mockup is a visual target, not a source of production content. Do not copy its sample names, avatars, numbers, charts, posts, transaction data or decorative fake data. All displayed content must continue to come from existing real application state and APIs.
- Apply the visual system across the full UI inventory: navigation, dashboards, feeds, cards, rows, tabs, forms, dropdowns, dialogs, pickers, uploaders, empty/loading/success/error states and nested/conditional screens. A styled outer wrapper alone is not completion.
- Keep keyboard requirements from this file and docs/FULL_UI_COVERAGE.md. In particular, preserve the user's preference against sticky action bars and aggressive auto-scroll; primary actions must remain reachable through correct viewport/scroll behavior.
- Preserve existing business logic, finance calculations, authentication, authorization, RLS, database schema, storage contracts and navigation unless the user separately approves a functional change. The visual direction alone authorizes no backend or behavior changes.
- Follow docs/UI_DESIGN_SYSTEM.md section 'Soft Colorful Premium 2027 — approved visual target'. Update the design document and progress ledger whenever the approved direction or implementation status changes.


## Autonomous full-screen engineering protocol — mandatory

When the user asks to fully redesign, modernize, improve, or modify a screen "A to Z", treat that as ownership of the complete screen and its end-to-end user journeys—not merely the elements named in the request.

1. **Inspect before editing.** Re-read this file and the required design, UI coverage, progress, and release documents. Verify the current branch, latest main, relevant PR, route, source components, styles, shared primitives, hooks, APIs, backend contracts, permissions, and tests.
2. **Build the screen inventory independently.** Discover the complete route and all visible, nested, hidden, conditional, modal, drawer, sheet, popover, dropdown, picker, form, upload, confirmation, and navigation surfaces. Follow triggers and imports to their real destinations. Do not wait for the user to enumerate controls.
3. **Map every interaction.** Trace each control from trigger through state changes and API/service calls to persisted result, error handling, and return navigation. Include loading, empty, success, failure, offline, permission/role, and destructive states where applicable.
4. **Own the design.** Apply the current approved Soft Colorful Premium 2027 design system consistently to the whole screen—not only its hero or outer wrapper. Review typography, hierarchy, spacing, surfaces, colors, gradients, icons, touch targets, responsiveness, reduced motion, and visual states.
5. **Audit keyboard and viewport behavior.** Check all forms and nested overlays with Android keyboard open, focused first/middle/last fields, manual scroll reachability, Save/Publish/Update/Cancel visibility, safe areas, short viewports, Android Back, and dismissal behavior. Preserve the no-sticky-action-bar and no-aggressive-auto-scroll preference.
6. **Implement real behavior.** No mock data, decorative/fake controls, placeholder success, or simulated backend behavior. Preserve existing authentication, authorization, RLS, schemas, storage contracts, finance calculations, business rules, and unrelated modules unless the user explicitly scopes a functional change.
7. **Self-review and verify.** Reinspect the completed screen against the inventory. Add regression tests for changed behavior and important states. Run focused tests, the applicable full test suite, type checks, and production build when feasible. Inspect the complete diff and fix issues discovered in your own review.
8. **Report evidence honestly.** Separate implemented, automated-test verified, CI verified, browser/device manually verified, merged, and deployed. List untested states and blockers explicitly. Never claim a screen is fully verified from a source diff or one screenshot alone.
9. **Approval boundaries remain unchanged.** A full-screen request authorizes independent inspection, reasonable design decisions, implementation, and verification within the requested scope. It does not authorize PR merge, production deployment, production database migration/data changes, secret changes, destructive data operations, or unrelated feature removal. Obtain explicit approval for those actions.
10. **Ask only for genuine blockers.** Do not ask the user to specify every button, color, spacing value, field, or obvious interaction. Use repository evidence and approved product/design rules to decide. Ask one focused question only when a missing business requirement, irreversible action, security-sensitive choice, or conflicting requirement prevents a safe implementation.

**Core acceptance rule:** "Full screen A to Z" means the agent must discover, audit, implement, and verify the complete screen and its applicable child flows. The user should not have to act as the screen inventory author or point out each small defect one by one.
