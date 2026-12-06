---
name: plan-feature
description: >-
  Splits an OpenMilDB feature into a sequential pipeline of single-responsibility
  TypeScript steps with explicit input and output types, each scoped to about 50
  lines. Use when planning a feature, slicing a task, writing an implementation
  plan, or carrying a sliced step into Cursor Plan mode or Agent mode.
---

# Plan a feature

Break one OpenMilDB feature into a sequential pipeline of isolated steps. Read `AGENTS.md` and `docs/architecture.md` before slicing. Steps must follow the IPC channel names, 20-digit MIL-STD-2525D SIDC rules, and the planned SQLite stack recorded there.

## Mode

**Plan mode.** Output the pipeline only. Do not write implementation code.

**Agent mode.** Implement the single step the user names, or step 1 if they say to start. Match that step's TypeScript contracts. Stop after that step unless the user asks to continue.

## Slicing rules

1. One step, one responsibility: one math function, one data layout, or one transition (load, map, render, or IPC call).
2. Declare the input data structures and the output interface in TypeScript on every step.
3. Keep the step small enough that the implementation fits in about 50 lines.
4. Steps are stateless. Pass inputs in. Return outputs. Do not rely on a previous step's closures or module globals.
5. Order steps so each one compiles against types introduced earlier in the pipeline.
6. Name existing files to edit, or the new file path to add. Stay inside `src/`, `electron/`, or `scripts/` unless the step is a SQL migration.

## Pipeline template

Use this shape for every step. Put the input and output interfaces in `typescript` fences.

### Step N — one-line responsibility

**File:** `path/from/repo/root.ts`
**Depends on:** Step N-1, or none

**Input**

```typescript
interface StepNInput {
  // fields the step reads
}
```

**Output**

```typescript
interface StepNOutput {
  // fields the step returns
}
```

**Do:** One sentence describing the transformation.
**Do not:** Adjacent work that belongs in another step (persistence, rendering, or a second IPC channel).

After the steps, list the verification command for the pipeline: `npm run typecheck`. Add `npm run dev:vite` and `npm run dev:electron` when a step changes the renderer or the Electron shell.
