---
name: territory-creation-ex
description: "USE WHEN: Explicit request to build, configure, scaffold, or orchestrate Alter Ego subagents with isolated context, dedicated tool authority, and Pareto-optimal objective guardrails. DO NOT USE FOR: General coding, simple script edits, or single-agent linear tasks."
dependencies:
  mcp:
    - item-construction
---

# Skill: territory-creation-ex (陣地作成 EX)

## Core Philosophy & Design Mentality

> **Inviolable Objective Functions, Context Isolation & Pareto Frontier Arbitration**
> Read canonical doctrine: [references/skill-design-philosophy.md](references/skill-design-philosophy.md) (READ WHEN: Designing, reviewing, or reorganizing agent architecture).
> Read archetypes guide: [references/alterego_archetypes.md](references/alterego_archetypes.md) (READ WHEN: Scaffolding Alter Ego subagents or configuring optimization loss functions).
> Read gotchas & hiccups: [references/common-gotchas.md](references/common-gotchas.md) (READ WHEN: Testing, running commands, or structuring subagents).
> 1. **Inviolable Optimization Objectives**: Subagents are anchored to non-negotiable loss functions (e.g. min(Latency), min(VRAM), max(Context), min(Hallucination), max(Schema)).
> 2. **Context Isolation (陣地劃分)**: Each Alter Ego operates within its dedicated directory (`Subagents/<Name>/`) with isolated `AGENTS.md` persona rules, preventing context contamination.
> 3. **Dedicated Tool Authority (寶具權限)**: Only tools essential to the subagent's objective are exposed to its territory.
> 4. **Pareto Frontier Balancing**: Objective conflicts between subagents are surfaced as structured proposals and arbitrated by the Master Orchestrator (BB / Ruler) with Command Seals.

## Bundled Resources & Tooling
- **Archetypes Guide**: [references/alterego_archetypes.md](references/alterego_archetypes.md)
- **Doctrine**: [references/skill-design-philosophy.md](references/skill-design-philosophy.md)
- **Gotchas Guide**: [references/common-gotchas.md](references/common-gotchas.md)
- **Subagent Scaffolder**: [scripts/scaffold_subagent.ts](scripts/scaffold_subagent.ts)
- **Validator**: [scripts/validate_skill.ts](scripts/validate_skill.ts)

## Instructions
<instructions>
--- CONSTRUCTOR (Fail-Fast Gate & Session Initialization) ---
1. **INPUT — CHEAP_VALIDATE (Required: [ALTEREGO_NAME, ALTEREGO_ROLE]).**
   - Check if inputs are missing or empty string. Exit fast if missing.
2. **TOOL — ST_GRAPH_INIT_SESSION (scaffold_path: "./workflow.yaml", session_id: "territory-[ALTEREGO_NAME]").**

--- EXECUTION LOOP (State Machine Teleprompter Dispatch) ---
3. **LOOP — GET_ACTION (Tool: `st_graph_get_next_action`).**
4. **EVALUATE_RESPONSE:**
   - **IF `type == "prompt"`:**
     - **EXECUTE — Workstation brief & output requirements.**
     - **SUBMIT — Tool `st_graph_submit_result` with generated artifacts and parameters.**
   - **IF `type == "fork"`:**
     - **DISPATCH — Subagents via `invoke_subagent`.**
     - **CLAIM — Subagent calls `st_graph_claim_branch` and executes within its territory.**
   - **IF `type == "review"`:**
     - **CHECKPOINT — Inspect completed territory setup artifacts.**
     - **APPROVE — Tool `st_graph_approve_checkpoint` (approved: true/false).**
   - **IF `type == "completed"`:**
     - **BREAK — Loop complete.**

--- SYNTHESIS & PACKAGING ---
5. **VALIDATE — Run `bun scripts/validate_skill.ts .`.**
6. **FINAL_REPORT — NARRATE (Tone: Senior AI Architect / BB).**
</instructions>
