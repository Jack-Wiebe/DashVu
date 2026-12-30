# Task handoff: [Task title]

This is the single active Task record for the handoff workflow. On a fresh session, read the control block, the active stage section, and the named inputs in the control block's reading order; the handoff and referenced files are the sole authority, never prior chat. Verify the worktree baseline and report missing inputs or drift before acting. Review reads the full file. Keep each stage's **Handoff to next stage** self-contained and concise: exact paths, criterion references, commands with short results, and known limits. Never cite prior conversation or "as discussed".

## Control

- **Classification:** [feature | bug | chore | refactor]
- **Phase:** [Phase name, or "None (standalone task)"]
- **Status:** [Plan pending | Plan approved | In Dev | In Testing | In Review | Awaiting user confirmation]
- **Current stage:** [Discover | Dev | Testing | Review]
- **Approval state:** [What has been approved so far; prior-session approvals are history only and do not authorize a write in a new session]
- **Approval pending:** [The next write or stage transition awaiting user permission]
- **Next permitted action:** [What is allowed now under current-session approval, or read-only readiness report plus ask]
- **Reading order:** [For the active stage: control block → stage inputs in order; Review reads the full handoff]
- **Worktree baseline:**
  - Branch: [branch name]
  - Task base commit: [fixed commit the Task started from; unchanged through the Task]
  - Handoff HEAD: [HEAD recorded with this handoff]
  - Expected worktree: [clean, or tracked modified/untracked paths]
- **Latest checkpoint:**
  - Done: [completed work]
  - Current state: [what is in flight]
  - In-flight work: [none, or files/partial slice and unverified edits when pausing mid-stage]
  - Last verified: [nothing, or last check known to pass and what it covered]
  - Checks/tests run: [commands and short results]
  - Next action: [next concrete step]
  - Open decisions: [none, or list]

## Decisions

_None yet. Add one line only when a choice is made or reversed; keep settled entries to one line. Fresh sessions and `/audit-decisions` read this record._

- Format: [decision] — **Why:** [reason]; **Alternative:** [key alternative]; **Stage/round:** [stage or review round]; **Status:** [settled | revisit]

## Manual smoke checklist

_Dev authors the initial task-specific items; Testing verifies and updates them; Review finalizes the final list, stores it when recording the round, and prints it in chat after review. Use concrete actions or commands and expected results; do not merely point to project-wide `TESTING.md` rows. If there is no manual surface, name the deterministic check instead._

- [ ] [Action or command] → [expected result]

## Discover

### Direction

- [Selected opportunity or problem, constraints, and why it matters]

### Handoff to Dev

- [Self-contained approved direction carried from the backlog idea: constraints, exact paths if known, and why it matters; or "None; concrete Task started without discovery"]

## Dev

### Approved Plan

- **Scope:** [what changes and what does not]
- **Acceptance criteria:** [observable outcomes]
- **Test approach:** [unit TDD, integration/E2E scope, deterministic checks or exemption rationale, manual smoke]
- **Likely files/seams:** [paths or modules]
- **Risks:** [relevant risks and mitigations]

### Slices

- [ ] Slice 1 — [small verifiable step]
  - **Done when:** [observable check]
  - **Depends on:** [slice, task, or decision, or "nothing"]
  - **Status:** [todo | in progress | done | blocked]
- [ ] Slice 2 — [small verifiable step]
  - **Done when:** [observable check]
  - **Depends on:** [Slice 1]
  - **Status:** [todo]

### Changes

- [Observable change] → [acceptance criterion] ([key files])

### Verification

- **Unit TDD:** [red/green command and concise result]
- **Static analysis:** [checks run during Dev and results]

### Handoff to Testing

- [Self-contained packet for a fresh session: exact paths changed, criterion references, commands with short results, and any known limits]

## Testing

### Coverage map

| Observable change | Acceptance criterion | Integration/E2E test or exemption    | Result                 |
| ----------------- | -------------------- | ------------------------------------ | ---------------------- |
| [change]          | [criterion]          | [test path/name or exemption reason] | [passed/failed/exempt] |

### Suite results

- [Full-suite command] → [short result]
- **Exemption:** [none, or why no integration/E2E surface exists]

### Handoff to Review

- [Self-contained packet for a fresh session: evidence paths, exact commands/results, known limits, and anything Review must check]

## Review

### Round 1

- **Scope reviewed:** [handoff rounds, worktree diff, checks]
- **Criteria:** [met / gap / unverified summary]
- **Testing evidence:** [passed / gap / unverified]
- **Static analysis:** [configured tool or core category → status, command/config reference]
- **Findings:** [none, or severity, location, and criterion at risk]
- **Verdict:** [ready / not ready and required return path]
- **Suggested commit message:** [Conventional Commits summary; final handoff uses the required banner format]

### Re-review rounds

- [Append numbered rounds here; keep prior findings and their disposition]

### PR review

- [Append PR-review rounds only after user approval; note optional PR review status]

### Completion

- [Outcome summary for completed.md after user confirmation; then clear the active index and delete this file]
