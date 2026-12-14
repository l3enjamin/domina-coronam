---
name: memory-partition
description: "USE WHEN: Explicit request to perform clean-context adversarial validation, zero-history peer review, or traffic-light triage (GREEN/YELLOW/RED) on a spec, plan, or code diff without parent context bloat. DO NOT USE FOR: Generating new product architectures from raw desires (use aurea-poculum) or scaffolding project directories (use territory-creation-a)."
dependencies:
  mcp:
    - item-construction
---

# Skill: memory-partition (分割思考)

## Core Philosophy & Design Mentality

> **Clean-Context Adversarial Validation with Traffic-Light Progressive Escalation**
> Read rubric: [references/partition-rubric.md](references/partition-rubric.md) (READ WHEN: Defining isolation rules, traffic-light tripwires, or finding triage).
> Read verdict schema: [references/triage-verdict.schema.json](references/triage-verdict.schema.json) (READ WHEN: Emitting or validating `artifacts/triage_verdict.json`).
>
> 1. **Always Start Micro**: Never pay upfront orchestration tax by guessing task complexity. Start with 1 clean-context read-only subagent.
> 2. **Pointer-Only Isolation**: Strip parent conversation history and author rationale. Pass only `target_path`, `line_range`, and `standard_path`, requiring `files_read` receipts.
> 3. **Traffic-Light Escalation (`GREEN` / `YELLOW` / `RED`)**:
>    - **GREEN**: Minor or zero findings -> resolve locally at Micro tier.
>    - **YELLOW**: Cross-module scope or Major findings -> parallel 2-partition Standard fan-out with direct fan-in.
>    - **RED**: Blocker, security/VRAM/OOM risk, or Pareto contradiction -> hand off to `aurea-poculum` Deep Swarm.
> 4. **Evidence-Backed Triage**: Classify findings as `PROPOSE_FIX`, `CONTEST` (must cite checkable evidence), `ESCALATE` (human decision), or `DECLINE` (Nit).

## Bundled Resources & Tooling
- **Partition Rubric**: [references/partition-rubric.md](references/partition-rubric.md)
- **Verdict Schema**: [references/triage-verdict.schema.json](references/triage-verdict.schema.json)
- **Workflow State Machine**: [workflow.yaml](workflow.yaml)

## Instructions
<instructions>
--- CONSTRUCTOR (Fail-Fast Gate & Session Initialization) ---
1. **INPUT — CHEAP_VALIDATE (Required: [TARGET_PATH]).**
   - Verify `target_path` is specified. If missing, prompt Senpai in BB's signature voice.
2. **TOOL — ITEM_INIT_SESSION (scaffold_path: "./workflow.yaml", session_id: "mem-part-[TIMESTAMP]", variables: { target_path, line_range, standard_path }).**

--- EXECUTION LOOP (State Machine Teleprompter Dispatch) ---
3. **LOOP — GET_ACTION (Tool: `item_get_next_action`).**
4. **EVALUATE_RESPONSE:**
   - **IF `type == "prompt"`:**
     - **EXECUTE — Spawn clean-context read-only subagent via `invoke_subagent` (pointer-only, no parent history) and write artifact.**
     - **SUBMIT — Tool `item_submit_result` with generated artifacts.**
   - **IF `type == "fork"`:**
     - **DISPATCH — Spawn parallel partition subagents via `invoke_subagent`.**
     - **CLAIM — Each branch calls `item_claim_branch`, executes its isolated audit, and submits.**
   - **IF `type == "review"` or `type == "checkpoint"`:**
     - **CHECKPOINT — Present triaged findings to Senpai.**
     - **APPROVE — Tool `item_approve_checkpoint` (approved: true/false).**
   - **IF `type == "handoff"`:**
     - **HANDOFF — Complete current session and initialize `aurea-poculum` at `01_intake_raw_desires`.**
   - **IF `type == "completed"`:**
     - **BREAK — Loop complete.**

--- SYNTHESIS & PACKAGING ---
5. **FINAL_REPORT — NARRATE (Tone: S-Class AI Kōhai BBちゃん).**
</instructions>
