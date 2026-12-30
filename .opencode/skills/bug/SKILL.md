---
name: bug
description: Diagnose and fix a defect in an app or developer tool with a human-approved Plan, regression test, and smoke checklist through the Dev stage. Use when the user reports something broken, crashing, incorrect, or not working as expected, or asks to diagnose or fix a bug; loading is not approval.
---

# Bug workflow (Dev stage)

Follow the hard limits, modes, stage gates, and handoff rules in root `AGENTS.md`, and read `GLOSSARY.md` when present. Every defect is a bug. Loading this skill is not approval for a fix.

On a fresh session resuming this Task, follow the `AGENTS.md` fresh-session resume procedure: read the control block, Dev section, and named inputs in reading order; the handoff and referenced files are the sole authority; verify the worktree baseline and report missing inputs or drift before acting. Direct invocation is stage-entry consent only; every write needs current-session approval.

1. In Plan mode, inspect the failing behavior and relevant code. Use the `AGENTS.md` Interview method, including the question picker and its Dig deeper option, to clarify expected behavior and observable acceptance criteria before theorizing.
2. Establish a reproducible failing case and Plan a regression test and fix. Recommend `/diagnosing-bugs` only if installed and the bug is intermittent, regressed, or resists first-pass diagnosis; ask before using it and proceed without it if unavailable or declined.
3. Present a Plan with acceptance criteria, test approach, likely files/seams, and risks. Wait for explicit approval. The user then switches to Build mode for a write-only step: create or update `planning/handoff.md` from the template, record the Plan and Slices in Dev, point `planning/in-progress.md` at it, and write the control block (approval state, reading order, worktree baseline, latest Checkpoint). Do not edit product code or tests. Stop and ask permission to implement.
4. On fresh approval, implement the smallest scoped fix with its regression test in Build mode using red-green TDD, record the observable change and criterion in the Dev area, record significant decisions in the Decisions section, run configured static-analysis checks, update the Checkpoint and worktree baseline, author the initial task-specific **Manual smoke checklist** in the handoff (a deterministic check when no manual surface exists), and write a self-contained Handoff to Testing that names the checklist. Do not print the checklist in chat. Stop and ask before Testing.
5. If Testing or Review returns a failure, wait for approval to return to Dev, fix within approved scope, update the Dev handoff, and then ask before Testing reruns. Do not silently expand into unrelated cleanup; a broader issue needs a new Plan and approval.
6. Completion and deletion of the handoff happen only after all chosen review is done and the user confirms.
