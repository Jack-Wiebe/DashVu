---
name: refactor
description: Plan and carry out a large, high-blast-radius, strictly behavior-preserving refactor through the Dev stage with an impact map, baseline characterization tests, verified slices, checkpoints, and rollback notes for high-risk slices. Use for large or cross-cutting restructuring across modules or changing public interfaces, data shapes, build, or dependency structure without behavior change; loading is not approval.
---

# Refactor workflow (Dev stage)

Follow the hard limits, modes, stage gates, and handoff rules in root `AGENTS.md`, and read `GLOSSARY.md` when present. Loading this skill is not approval for refactoring work.

On a fresh session resuming this Task, follow the `AGENTS.md` fresh-session resume procedure: read the control block, Dev section, and named inputs in reading order; the handoff and referenced files are the sole authority; verify the worktree baseline and report missing inputs or drift before acting. Direct invocation is stage-entry consent only; every write needs current-session approval.

1. Confirm the work is strictly behavior-preserving and large or cross-cutting (cross-module changes, public interfaces, data shapes, build/dependency structure, or multi-file restructuring). If behavior must change, stop and ask to reclassify as `/feature`; if small and local, ask to reclassify as `/chore`.
2. In Plan mode, inspect code, tests, callers, configuration, and domain language. Build an impact/dependency map and state explicit unchanged-behavior invariants. Use the `AGENTS.md` Interview method, including the question picker and its Dig deeper option, to clarify boundaries and verification.
3. Establish a behavior baseline before editing: identify existing tests and plan characterization/golden tests for the highest-risk behavior. If coverage is missing, make adding that baseline the first approved Slice.
4. Present a proportionate Plan with the impact/dependency map, invariants, baseline plan, ordered slices with verification after each, checkpoints, rollback/recovery notes for high-risk or irreversible slices (the user handles Git; never create branches or run Git mutations), acceptance criteria, likely files/seams, static-analysis/test approach, and risks. Wait for explicit approval.
5. The user then switches to Build mode for a write-only step: create or update `planning/handoff.md` from the template, record the Plan and Slices in Dev, point `planning/in-progress.md` at it, and write the control block (approval state, reading order, worktree baseline, latest Checkpoint). Do not edit code. Stop and ask permission to implement.
6. On fresh approval, implement in Build mode in small verifiable slices, using red-green TDD for changes and baseline characterization tests for invariants. After each slice, run relevant tests and configured static analysis, update Dev changes/evidence, the Checkpoint (including `In-flight work` and `Last verified` when pausing mid-slice), and the worktree baseline, and confirm invariants. Record significant decisions in the Decisions section, author the initial task-specific **Manual smoke checklist** in the handoff (a deterministic check when no manual surface exists), and write a self-contained Handoff to Testing that names the checklist. Do not print the checklist in chat. Avoid unrelated cleanup. Stop and ask before Testing.
7. If Testing or Review returns a failure, wait for approval to return to Dev, fix within scope, and ask before Testing reruns. Behavior change or larger scope needs a new `/feature` or `/refactor` Plan.
8. Completion and deletion of the handoff happen only after all chosen review is done and the user confirms. Review will also check behavior preservation, callers, and dead or old paths.
