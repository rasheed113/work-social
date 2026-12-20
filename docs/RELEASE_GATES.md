# Work Social — PR, Verification, and Release Gates

These gates apply to all code changes. UI changes must also pass `docs/FULL_UI_COVERAGE.md`.

## Gate 0 — Authorization and scope
- Confirm the exact user-authorized task and exclusions.
- No unapproved production data changes, migrations, provider/billing changes, merge, or deployment.
- Confirm no protected workflow or unrelated feature is being modified.
- State what will not change (business logic, auth, RLS, schema, calculations, storage, etc.).

## Gate 1 — Fresh baseline
- Fetch latest `main` and record its SHA.
- Inspect current branch, working tree, open PRs, and relevant CI.
- Create the task branch from the latest verified `main`.
- Read `AGENTS.md` and relevant domain documents.
- If the branch is stale or has unrelated commits, stop and reconcile before editing.

## Gate 2 — Complete scope inventory
For UI tasks:
- Identify routes, page components, shared components, conditional UI, modal/sheet/dialog/dropdown/picker, warnings, confirmation, upload and error states.
- Map every trigger and exit/back path.
- Include keyboard-open and keyboard-close states for every applicable form.
- Record role/permission variants and backend dependencies.
- No coding based only on the visible first viewport.

For backend/data tasks:
- Map callers, service/API/RPC, schema, constraints, RLS, storage, tests, and data lifecycle.
- Identify migration/rollback implications and request approval before applying migrations.

## Gate 3 — Implementation quality
- Real production code; no fake controls, mock data, or placeholder success.
- Preserve existing contracts and data semantics.
- Use shared components/tokens where appropriate; avoid duplicate CSS and global regressions.
- Handle loading, empty, success, validation, permission-denied, and failure states.
- Destructive operations require safe confirmation and correct authorization.
- UI must meet compact/readable/mobile-first design standards.
- Keyboard behavior must satisfy the no-sticky/no-aggressive-auto-scroll preference and preserve access to primary actions.

## Gate 4 — Automated verification
Run relevant focused tests first, then applicable repository test/build commands. Record exact commands and outcomes.
- `npm test` (repository's configured test script; may be long).
- `npm run build`.
- Any relevant migration/schema/RLS/security checks.
- Lint/typecheck if configured or relevant.
Do not report a command as passed if it was not run. Explain failures and distinguish pre-existing failures from introduced failures with evidence.

## Gate 5 — Visual and manual verification
For UI changes:
- Full-page screenshots, not just top-of-screen screenshots.
- Every changed hidden state: dropdown, dialog, warning, form, picker, upload, success and error state as applicable.
- 360px and 390px viewport checks and short-height viewport.
- Keyboard open with first/middle/last inputs focused.
- Save/Update/Publish/Cancel visible or reachable by normal manual scrolling.
- Android Back closes keyboard before navigating away.
- Check safe areas, overflow, focus, and restored scroll after keyboard close.
- Real device verification must be explicitly labeled; emulator/browser screenshots are not a substitute.
If manual verification is unavailable, leave the gate pending.

## Gate 6 — Diff and regression review
- Inspect complete diff and changed-file list.
- Confirm no unrelated modifications, secrets, generated artifacts, or accidental data/schema changes.
- Check shared component impact across all known consumers.
- Confirm tests cover regressions and existing behavior.
- Update `docs/PROJECT_PROGRESS.md` with evidence and next step.

## Gate 7 — PR
PR description must include:
1. User problem and scope.
2. Base SHA and branch.
3. Changed files and behavior.
4. Screens/routes/hidden states covered.
5. Business logic/database/auth/RLS impact (explicitly say unchanged when verified).
6. Exact test/build/CI results.
7. Screenshots/video and viewport/device details for visual changes.
8. Known limitations and manual checks still pending.
9. Explicit statement: draft/review only; not merged/deployed.

## Gate 8 — Merge and production
- Merge only after explicit user approval.
- Deploy only after explicit user approval.
- Verify the exact production workflow and deployment result; do not infer deployment from a merge.
- After deployment, perform approved smoke tests and record evidence.
- If production issue occurs, create a separate targeted fix branch from latest main unless the user directs otherwise.

## Release status vocabulary
- Draft: work is proposed; not approved for merge.
- Ready for review: required code/automated checks are complete; manual checks and limitations are disclosed.
- Approved to merge: user explicitly authorized merge.
- Merged: GitHub confirms merge commit.
- Deployed: hosting provider confirms successful production deployment.
- Smoke-tested: named production flows were actually exercised and passed.
