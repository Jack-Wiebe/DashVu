---
name: workflow
description: Route app and developer-tool work through the user-gated Discover, Dev, Testing, and Review stages. Use when the user asks to change, fix, clean up, improve, or evaluate a project, asks what to do next, or describes a concrete change without naming a workflow skill; loading is not approval.
---

# Workflow router

Follow root `AGENTS.md` and read `GLOSSARY.md` when present. Classify the request before choosing a stage. Loading this skill is not approval for any work, and this router never loads a successor on its own.

On a fresh session with an active `planning/handoff.md`, read only its control block first; never rely on prior chat. A plain continuation request asks before resuming the recorded stage; direct invocation of a stage skill is stage-entry consent in the current session. Recorded approvals are history only, so every write still needs current-session approval and the user's mode switch.

1. For open-ended assessment, ideation, or "where to go next", recommend **Discover** (`/discovery`). Ask before loading it. Discover assesses in Plan mode and only records an approved direction in the backlog through a later Build-mode step.
2. For an incoming PR readiness review, recommend `/pr-review`. For a review of current worktree changes before commit, recommend **Review** (`/commit-review`). Ask before loading either unless the user directly requested it.
3. For a concrete change, enter **Dev** and classify it:
   - Behavior added or changed: `/feature`.
   - Defect or incorrect behavior: `/bug`.
   - Behavior-preserving maintenance:
     - Small or local: `/chore`.
     - Large or cross-cutting (public interfaces, data shapes, build/dependency structure, many modules or files): `/refactor`.
4. If classification is unclear and changes the path, ask a focused question using the question picker.
5. Recommend the matching skill and ask before loading or invoking it. Use the picker with the recommended option first and the required Dig deeper option. If approved, load that skill through the harness mechanism; if declined, continue the conversation without repeating the recommendation.
6. Once the path is clear, follow the stage, Plan/Build mode, approval, handoff, tracking, and stop rules in `AGENTS.md`. A direct invocation of `/workflow` does not waive those gates.

The normal stage order is Discover or Dev, then Testing, then Review, but no stage is automatic. After each stage writes its handoff and Checkpoint, it stops and asks whether to load the recommended next skill, a different skill, or revise. `/pr-review` is a separate readiness lane and does not start Testing or Dev on its own.
