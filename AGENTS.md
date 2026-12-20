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
- Design target: premium Light Glass 2027, compact, readable and mobile-first; adapt ERGS Dynamics' glass language while retaining Work Social's light theme.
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


### Work Social Light Glass 2027 direction
- The user explicitly approved ERGS Dynamics as the visual quality benchmark and asked for its glass-card/effect language across Work Social.
- Work Social MUST remain light theme. Adapt ERGS Dynamics' glass surfaces, cyan edge accents, layered depth, restrained glow and polished interactions; do not copy its dark background/theme or brand-specific assets.
- Keep Work Social's established white/light Coco base and blue primary (#2563EB); cyan (#00E5FF) is a secondary accent only.
- Apply the treatment across the complete UI inventory, not just page headers: cards, rows, navigation, buttons, inputs, dropdowns, dialogs, upload surfaces, empty/loading/error states and nested/conditional screens.
- Follow docs/UI_DESIGN_SYSTEM.md section 'Work Social — Light Glass 2027 visual direction'. Update the design document and progress ledger whenever the approved direction or implementation status changes.
- A module is not complete when only its outer wrapper is styled. Review the actual visible child surfaces and interaction states.
- Use backdrop blur as progressive enhancement with a solid light fallback; avoid expensive blur on long lists and low-end Android; respect reduced motion.
- Preserve all existing business logic, auth, RLS, data and navigation. Visual direction does not authorize functional or backend changes.