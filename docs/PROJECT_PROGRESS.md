# Work Social — Project Progress and Chat Handoff

**Purpose:** Durable, evidence-based handoff between Codex chat sessions.  
**Rule:** This file records verified repository facts and task state. It is not a substitute for checking GitHub.

## Current baseline
- Repository: `rasheed113/work-social`
- Default branch: `main`
- Last inspected main SHA while creating this document: `6515423ac6fab70470a4abea9131a74ffb60c2a4`
- Baseline commit context: Pages module PR #285.
- Deployment/production status: **Not checked as part of this documentation task.**
- Current documentation task branch: `docs/work-social-engineering-constitution`
- Current documentation PR: To be recorded after creation.
- No application code, database migration, production data, or deployment is changed by this documentation task.

## UI coverage audit status
**Overall: NOT STARTED — inventory is not yet exhaustive.**

| Area | Inventory status | Implementation/audit status | Evidence |
|---|---|---|---|
| Social Home and feed | Not inventoried | Not audited | None |
| Posts, comments, share and composer flows | Not inventoried | Not audited | None |
| Pages and all nested flows | Not inventoried | Not audited | None |
| Profile and account switching | Not inventoried | Not audited | None |
| Inbox and attachments | Not inventoried | Not audited | None |
| Work/worker/contractor/team | Not inventoried | Not audited | None |
| Finance/payment distribution | Not inventoried | Not audited | None |
| Expense Manager | Not inventoried | Not audited | None |
| Diary | Not inventoried | Not audited | None |
| AI assistant and media flows | Not inventoried | Not audited | None |
| Games/Marketplace/other routes | Not inventoried | Not audited | None |
| Dropdowns, menus, dialogs, warnings | Not inventoried | Not audited | None |
| Keyboard/focus/scroll behavior | Not inventoried | Not audited | None |
| Android Back/navigation history | Not inventoried | Not audited | None |
| Small-screen and short-height responsive checks | Not inventoried | Not audited | None |

Do not change any row to Verified without the evidence required by `docs/FULL_UI_COVERAGE.md`.

## Existing repository documentation boundary
- `README.md` contains the public Phase 1 architecture and product baseline; read it before architecture/deployment changes.
- `PRIVATE_DOCUMENTATION.md` points to `rasheed113/work-social-private` for private product strategy/roadmaps. Do not copy those private materials into this public repository.
- Existing feature blueprints in `docs/` remain authoritative for their specific domains. Do not overwrite or casually consolidate them.

## Task log
### Documentation foundation — in progress
- Goal: add permanent agent instructions, 2026 UI standards, full UI coverage rules, progress handoff, and release gates.
- Branch: `docs/work-social-engineering-constitution`
- Base SHA: `6515423ac6fab70470a4abea9131a74ffb60c2a4`
- Changed files: pending PR creation.
- Tests/build: not run; documentation-only changes.
- Manual device verification: not applicable to documentation.
- Merge/deploy: not authorized and not performed.

## Next exact action after this PR
1. Reconcile current `main` and the merged documentation PR SHA.
2. Generate a source-derived route/component/interaction inventory from the actual codebase.
3. Populate audit rows with real file paths and trigger paths; do not infer missing features.
4. Start with one user-approved module and audit every parent screen plus hidden states, keyboard behavior, and Android Back.
5. Update this ledger with verified evidence after each task.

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
