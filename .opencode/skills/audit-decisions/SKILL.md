---
name: audit-decisions
description: Audit important decisions from the active handoff and current session, assign 0-100% confidence scores, and report only uncertain decisions with alternatives and revisit steps. Use when the user explicitly asks for audit-decisions or to audit decisions; manual-only and never model-invoked.
disable-model-invocation: true
---

# Decision audit

Follow the hard limits in root `AGENTS.md` and read `GLOSSARY.md` when present. This skill is manual-only: the user invokes it explicitly by name after a feature or discovery session, or in a fresh session with an active handoff. Loading it is not approval to change anything.

## Audit process

1. Establish the audit scope from the active `planning/handoff.md` when present (control block, Decisions record, and relevant stage sections) and the current conversation when available. If it is unclear which task or session to audit, ask using the `AGENTS.md` Interview method (question picker with the Dig deeper option).
2. Gather context from the active handoff (Decisions first, then Plan and stage sections as needed), the current conversation when available, and read-only inspection of the local planning tracker (`planning/in-progress.md`, `planning/completed.md`, `planning/backlog.md`), ADRs, glossary, and worktree diff. In a fresh session, the handoff and referenced files are the sole authority; do not ask for or rely on prior chat. Check the worktree baseline and note drift rather than writing. Do not modify files, the tracker, handoff, ADRs, Git, or databases.
3. Identify the important decisions and choices that affect design, scope, architecture, behavior, tooling, naming, workflow, or tradeoffs, from the Decisions record and stage evidence plus the current conversation when present. Include decisions marked `revisit` and uncertain choices. Skip trivial mechanical edits.
4. Assign each decision an integer confidence score from 0 to 100% and judge uncertainty explicitly: treat decisions roughly below 70% or with named material doubts as uncertain. If the handoff already marks a decision `settled` or `revisit`, assess whether the evidence supports that status. Do not invent confidence or alternatives; if no strong alternative exists, say so.

## Report format

Report only the uncertain decisions, concisely in plain English. For each uncertain decision include:

- **Decision:** what was chosen.
- **Confidence:** integer 0–100%.
- **Why unsure:** the concrete doubt or missing evidence.
- **Alternatives:** strongest alternative(s) worth reconsidering (or state that none is clear).
- **Revisit step:** the concrete check, experiment, question, or decision to revisit that would raise confidence or trigger rework.

If no decisions are uncertain, say so and briefly summarize the scope audited instead of inventing low-confidence entries.

## Handoff

End the visible report with a clearly delimited `## Decision audit handoff` section containing the same uncertain decisions and fields in copyable Markdown, ready to paste into a follow-up session or backlog entry.

## Read-only and file saving

- By default, report only: do not create or modify files, the planning tracker, the handoff or its Decisions record, ADRs, Git state, or databases.
- You may offer to save the handoff as a standalone Markdown file. Write it only after the user explicitly approves and provides or confirms a location; if no path is given, ask for one using the question picker. Write only that approved file and never commit or mutate Git/DB.
