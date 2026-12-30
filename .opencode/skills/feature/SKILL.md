---
name: feature
description: Plan and implement a new capability or change to existing behavior through the project's user-gated Dev workflow. Use when the user asks to add behavior, change existing behavior, build a new capability, or start a concrete feature; loading is not approval.
---

# Feature workflow (Dev stage)

Follow the hard limits, modes, stage gates, and handoff rules in root `AGENTS.md`, and read `GLOSSARY.md` when present. Loading this skill is not approval to write or implement.

On a fresh session resuming this Task, follow the `AGENTS.md` fresh-session resume procedure: read the control block, Dev section, and named inputs in reading order; the handoff and referenced files are the sole authority; verify the worktree baseline and report missing inputs or drift before acting. Direct invocation is stage-entry consent only; every write needs current-session approval.

1. In Plan mode, inspect relevant code, tests, documentation, and domain language. Use the `AGENTS.md` Interview method, including the question picker and its Dig deeper option, to clarify users, behavior, edge cases, and acceptance criteria.
2. Present a proportionate Plan with acceptance criteria, test approach, likely files/seams, and risks. Code changes need unit red-green TDD during implementation; docs/config-only changes use deterministic checks and the manual smoke checklist. Testing later owns integration/E2E coverage or a documented exemption.
3. Wait for explicit Plan approval. The user then switches to Build mode for a write-only step: create or update `planning/handoff.md` from the template, record the approved Plan and Slices in the Dev area, point `planning/in-progress.md` at it, and write the control block (approval state, reading order, worktree baseline, latest Checkpoint). Do not edit product code or tests. Stop and ask permission to implement.
4. On fresh approval, implement sequentially in Build mode within the approved scope using small unit red-green TDD slices. Record each observable change and its acceptance criterion in the Dev area, record significant decisions in the Decisions section, run configured static-analysis checks, update the Checkpoint and worktree baseline, author the initial task-specific **Manual smoke checklist** in the handoff (a deterministic check when no manual surface exists), and write a self-contained Handoff to Testing that names the checklist. Do not print the checklist in chat. Stop and ask before Testing; do not load `/testing` or `/commit-review` yourself.
5. If Testing or Review returns a failure, wait for approval to return to Dev, fix within approved scope, update the Dev handoff, and then ask before Testing reruns. A material scope change needs a new Plan and approval.
6. Completion and deletion of the handoff happen only after all chosen review is done and the user confirms. Treat prototypes as early feature work; do not bypass the Plan and approval gates.
