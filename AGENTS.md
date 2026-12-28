# CLI Platform Workspace Guide

This is a multi-project workspace containing `DataInfraControlPlane/`, `cli-agent/`, and `devx-ai-oncall/`. Before editing a project, read its nearest local guidance (`AGENTS.md` or `CLAUDE.md`).

---

# Workspace Goal Workflow

This workspace uses goal-scoped plans, implementation records, and persistent memory.

## Workspace Root

- The directory containing this `AGENTS.md` is the workspace root. Resolve every `.goals` path relative to this directory.
- The workspace root may be a non-Git container holding independent Git repositories. Keep goal records outside those repositories.
- Source-code changes belong in their appropriate project or nested repository. Recordkeeping must never move or modify source files.
- Never combine goals or memory from independent workspace roots. For work spanning roots, obtain an active goal for each affected root and write separate records.
- If the applicable workspace root is ambiguous, ask before writing.

## Existing Agent Instructions

- Some workspaces may already contain an `AGENTS.md`. Preserve its contents and merge the Workspace Goal Workflow into it rather than overwriting the file.
- Keep existing project maps, architecture notes, safety rules, and development instructions.
- When working in a nested repository, also read its nearest `AGENTS.md` or `CLAUDE.md`. Those instructions govern its source code, while the workspace-root instructions govern `.goals`.
- If existing instructions conflict with automatic goal recording or memory isolation, ask the user before performing the conflicting write.
- Do not silently rename or migrate existing note directories. In particular, `.goal` and `.goals` are different locations; migrate records only when the user explicitly requests it.
- If another workspace already uses this workflow, reuse its existing `.goals` directory and preserve all current goal files.

## Directory Layout

```text
workspace/
├── AGENTS.md
├── .goals/
│   └── goal01/
│       ├── plan.md
│       ├── changes.md
│       └── memory.md
├── backend/
└── frontend/
```

`backend` and `frontend` are examples, not required directories.

## Active Goal Selection

- Before goal-scoped planning, implementation, or memory work, ensure the user has explicitly selected an active goal.
- If no goal is active, ask whether to use an existing goal or create a new one. Wait for the user's answer.
- Do not infer the active goal from existing directories, recent work, or numbering.
- Create a newly approved goal directory automatically.
- Never automatically create or number another goal when a goal completes.

Use `.goals/<goal>/` for the active goal.

## Automatic Recording

- After every completed plan, automatically create or update `.goals/<goal>/plan.md`.
- After every completed user-requested implementation task, automatically append a dated entry to `.goals/<goal>/changes.md`.
- Do not ask for save-location confirmation before writing these records.
- Individual file edits or tool calls are not separate implementation tasks.
- When a task includes both planning and implementation, update both files.
- Create each file only when its corresponding event occurs. Do not retroactively create a plan for implementation work that had no plan.
- Before every write, re-read the existing target. If unexpected concurrent content appears, do not overwrite it; stop recordkeeping and ask the user.

## `plan.md`

Maintain one living document representing the current plan. Use:

```markdown
# Goal: <goal-name>

Status: active

## Objective

## Context

## Requirements

## Steps

## Verification
```

- Update this file when the plan changes.
- Use `Status: active` or `Status: completed`.
- Mark the goal completed only when the user's goal is complete.
- Do not modify a completed goal unless the user explicitly reopens it.

## `changes.md`

On creation, start with:

```markdown
# Changes: <goal-name>
```

Append a new entry after every completed implementation task:

```markdown
## YYYY-MM-DD — <task-title>

### Summary

### Files Changed

- `repository/path/to/file` — concise description of the change.

### Behavior

### Verification

- `command or check` — observed result.

### Open Issues

- None, or list unresolved issues.
```

- Use workspace-relative paths so files in different nested repositories are distinguishable.
- Preserve earlier entries. Append new entries rather than rewriting implementation history.
- Record actual verification results; never claim checks ran when they did not.

## `memory.md`

At the start of work in the active goal, read `.goals/<goal>/memory.md` when it exists.

Create it when durable context first exists, using:

```markdown
# Memory: <goal-name>

## Durable Context

## Decisions

## Open Work
```

Update only this file after work in the active goal. Keep concise durable facts, decisions, useful commands, and unresolved work. Do not duplicate plan or implementation history.

- Never read, copy, or merge memory from sibling goals.
- Never create `.goals/memory.md`.
- Keep stable workspace-wide conventions in the root `AGENTS.md`, not shared goal memory.
- Do not store credentials, secrets, transient logs, full transcripts, or easily rediscovered facts.

## Git Non-Interference

- Goal recordkeeping must not run Git commands, modify `.gitignore`, change Git configuration, or create commits.
- Do not copy `.goals` into nested repositories.
- Requested source-code changes are separate from recordkeeping and must follow the applicable project's instructions.

## Concurrent Work

- Use separate goals for parallel sessions.
- Do not allow simultaneous writers to the same goal.
- Re-read before writing and preserve content produced by others.
- If concurrent changes cannot be merged safely, ask rather than overwriting them.
