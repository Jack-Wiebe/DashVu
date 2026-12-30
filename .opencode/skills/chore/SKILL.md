---
name: chore
description: Plan and carry out small, local behavior-preserving maintenance in an app or developer tool with testing and a smoke checklist through the Dev stage. Use for small refactors without behavior change, cleanup, docs or configuration updates, or routine maintenance; for large cross-cutting behavior-preserving restructuring use /refactor; loading is not approval.
---

# Chore workflow (Dev stage)

Follow the hard limits, modes, stage gates, and handoff rules in root `AGENTS.md`, and read `GLOSSARY.md` when present. Loading this skill is not approval for maintenance work.

On a fresh session resuming this Task, follow the `AGENTS.md` fresh-session resume procedure: read the control block, Dev section, and named inputs in reading order; the handoff and referenced files are the sole authority; verify the worktree baseline and report missing inputs or drift before acting. Direct invocation is stage-entry consent only; every write needs current-session approval.

1. Confirm the work preserves behavior and has a small, local blast radius. If behavior should change, reclassify as a feature or bug; if it is large or cross-cutting, reclassify as `/refactor` and ask for that path.
2. In Plan mode, inspect relevant code, tests, conventions, and affected configuration. Use the `AGENTS.md` Interview method, including the question picker and its Dig deeper option, to clarify boundaries and verification. Present a proportionate Plan with acceptance criteria, checks, likely files/seams, and risks.
3. Wait for explicit Plan approval. The user then switches to Build mode for a write-only step: create or update `planning/handoff.md` from the template, record the Plan and Slices in Dev, point `planning/in-progress.md` at it, and write the control block (approval state, reading order, worktree baseline, latest Checkpoint). Do not edit product files. Stop and ask permission to implement.
4. On fresh approval, implement sequentially in Build mode. Code changes use red-green unit TDD; docs/config-only changes use deterministic checks and the Manual smoke checklist. Record observable changes and criteria in Dev, record significant decisions in the Decisions section, run configured static analysis where applicable, update the Checkpoint and worktree baseline, author the initial task-specific **Manual smoke checklist** in the handoff (a deterministic check when no manual surface exists), and write a self-contained Handoff to Testing that names the checklist. Do not print the checklist in chat. Stop and ask before Testing.
5. Avoid unrelated cleanup. If Testing or Review returns a failure, wait for approval to return to Dev, fix within scope, update Dev, and ask before Testing reruns. A scope change needs a new Plan.
6. Completion and deletion of the handoff happen only after all chosen review is done and the user confirms.
