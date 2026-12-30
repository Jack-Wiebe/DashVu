# Project skill routing

The project workflow skills are self-contained and do not require a plugin. Install them into your harness's project skills directory (see the pack README for opencode, Copilot CLI, and Claude Code paths). Use `/workflow` as the default entrypoint; load a skill with your harness's mechanism (for example `@skill-id` in opencode or `/skill-name` where slash-command skills are supported). Read [`AGENTS.md`](AGENTS.md) for modes, stage gates, approval, tracking, hard limits, and handoff rules, and [`GLOSSARY.md`](GLOSSARY.md) for workflow vocabulary.

Skills may be loaded automatically when their description matches your request, except manual-only skills. Loading a skill is not approval for its work, and no skill loads the next stage on its own.

| Skill              | Use it for                                                                                                                                                                                                                           |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/workflow`        | Classify project work and recommend the right stage skill; route to Discover, Dev, Testing, Review, or PR readiness without auto-loading a successor.                                                                                |
| `/discovery`       | Discover stage: question-led project assessment or ideation ("ideate", "grill an idea", "assess", "what should improve"). Assess in Plan mode; persist only an approved direction in the backlog through a separate Build-mode step. |
| `/feature`         | Dev stage: plan and implement a new capability or behavior change.                                                                                                                                                                   |
| `/bug`             | Dev stage: diagnose and fix a defect with a regression test.                                                                                                                                                                         |
| `/chore`           | Dev stage: small, local behavior-preserving maintenance.                                                                                                                                                                             |
| `/refactor`        | Dev stage: large, cross-cutting, strictly behavior-preserving refactor with impact map, baseline tests, verified slices, checkpoints, and rollback notes for high-risk slices.                                                       |
| `/testing`         | Testing stage: map observable changes to acceptance criteria, add/update integration and E2E tests or documented exemptions, run the full suite, and report product failures back to Dev.                                            |
| `/commit-review`   | Review stage and re-review: read the full handoff, verify criteria and testing evidence, rerun configured static analysis, report findings, and suggest a commit message.                                                            |
| `/pr-review`       | Separate readiness lane for an incoming PR: read-only assessment against approved criteria and evidence; record a round only after approval.                                                                                         |
| `/setup-help`      | Manual-only guided setup walkthrough: one current step plus up to 8 remaining headline items; invoke explicitly by name.                                                                                                             |
| `/audit-decisions` | Manual-only read-only decision audit after a feature or discovery session: uncertain decisions with confidence, doubts, alternatives, revisit step, and a copyable handoff.                                                          |

Manual-only skills set `disable-model-invocation: true` in `SKILL.md` frontmatter. The supported harnesses hide them from automatic model invocation and load them only when explicitly requested by name; `/setup-help` and `/audit-decisions` are manual-only.

These are project workflows, not a catalog of every installed plugin. To check availability, use your harness's skill list or commands (for example Copilot CLI `/skills list` or `copilot skill list`; Claude Code `/skills`; opencode's skill picker or `@skill-id` mention). Skill availability and plugin names vary across machines.

For optional helper skills installed in your harness, use the exact available name or plugin-qualified name. Ask before invoking one unless the user directly called it or approved its use. If unavailable or declined, proceed with the project workflow when possible.

Optional helper skills — **only if installed in your harness** (names vary by plugin/harness):

| Skill                           | Suggest it when                                                                                                                          |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `grill-with-docs`               | You want an extended domain interview; the local Interview method works without it, and glossary/ADR edits still wait for Plan approval. |
| `domain-modeling`               | Terminology, a glossary, or an architectural decision needs clarification.                                                               |
| `tdd`                           | The user wants explicit test-first implementation or integration tests.                                                                  |
| `diagnosing-bugs`               | A bug is intermittent, regressed, or resists first-pass diagnosis.                                                                       |
| `code-review`                   | A committed diff could benefit from a supplementary Standards/Spec review; the local `/pr-review` works without it.                      |
| `research`                      | Current external facts need source-backed investigation; it may create a Markdown artifact, so ask before using it.                      |
| `wayfinder`                     | The effort is too large or foggy to plan in one session; adapt its decisions to the local Markdown handoff and tracker.                  |
| `improve-codebase-architecture` | Vague cleanup may benefit from identifying deepening opportunities.                                                                      |
| `retro`                         | A substantial build or troubled session merits a process retrospective.                                                                  |
| `pr`                            | The user asks for a pull request body.                                                                                                   |
| `prototype`                     | A throwaway implementation would answer a specific design question; treat it as early Dev feature work.                                  |
