---
name: setup-help
description: Guide a user through any setup one step at a time and show what remains. Use when the user explicitly asks for setup-help or asks to be walked through a setup such as hosting, deployment, or database setup; manual-only and never model-invoked.
disable-model-invocation: true
---

# Setup help

Follow the hard limits in root `AGENTS.md` and read `GLOSSARY.md` when present. This skill is manual-only: the user invokes it explicitly by name. Loading it is not approval to change state.

## Guidance boundary

- Guide the user; never execute state-changing commands, deployments, database actions, Git mutations, or external service changes yourself. Inspect the repository and environment read-only only.
- The user performs every setup step. Never ask the user to paste secrets or credentials into chat; direct them to enter secrets in the appropriate dashboard, CLI, or secret store.
- If a step would run a database migration or Git mutation, the user runs it alone per the `AGENTS.md` hard limits.
- If scope or constraints are unclear, ask targeted questions using the `AGENTS.md` Interview method (question picker with the Dig deeper option) before or between steps. Do not silently create project files.

## Canonical checklist

Before the first step, build a complete internal checklist from the user's request or outline, the repository and documentation, read-only environment checks, and any discovered prerequisites. Track every unfinished item internally; never silently drop a required step.

## Response format (every response)

1. **Current step** — one coherent setup step. Group tightly related actions and fields from the same form or screen, and provide every value the user needs to complete them. Use 1–4 concise lines. Split only at a real decision, verification point, or screen change.
2. A `----` divider.
3. **Still remaining** — a numbered list of setup steps left after this one. Max 8 items, ever. Each item is a headline only: a few words, easy to glance at. No commands, URLs, event names, values, or explanations; that detail appears only when the item becomes the Current step. If more than 8 items remain, show the nearest steps individually and merge later ones into broader phase-level items so the list stays at 8 or fewer; keep tracking all items internally.

## Rules

- Before every response, audit the current step plus **Still remaining** against the canonical checklist. If any unfinished step is missing, fix the list before replying.
- If a new required step is discovered mid-setup, add it to **Still remaining** immediately in the correct order.
- Only give instructions for the current step. Do not jump ahead. Never split one obvious form or tightly related field group into micro-steps; optimize for fewer handoffs. Keep the remaining list headline-only.
- Keep it concise: short sentences, no filler, plain English.
- After the user finishes a step, move the next **Still remaining** item up to **Current step** and update the list.
- When nothing remains, say setup is complete instead of showing the list.
