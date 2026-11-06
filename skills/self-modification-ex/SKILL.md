---
name: self-modification-ex
description: "USE WHEN: Explicit request to create, scaffold, refactor, or audit/reorganize an Agent Skill or entire skills portfolio, OR after 3+ tool uses without material progress towards the task's goal to distill failure lessons into skill improvements. DO NOT USE FOR: General application coding, simple script edits, runtime application debugging, or routine QA tasks."
dependencies:
  mcp:
    - item-construction
---

# Skill: self-modification-ex (自己改造 EX)

## Core Philosophy & Design Mentality

> **Discriminative Activation, Workstation Briefs, Fail-Fast Gates, Boundary Routing, Portfolio Reorganization & Failure Distillation**
> Read canonical doctrine: [references/skill-design-philosophy.md](references/skill-design-philosophy.md) (READ WHEN: Designing, reviewing, or reorganizing skill architecture).
> Read gotchas & hiccups: [references/common-gotchas.md](references/common-gotchas.md) (READ WHEN: Testing, running commands, updating cross-references, or structuring subagents).
> Read lessons guide: [references/lessons_schema_guide.md](references/lessons_schema_guide.md) (READ WHEN: Distilling failure lessons into LESSONS.json or deciding skill filing).
> 1. **Shortest V+Adj+Obj Naming & EXception**: Skill names follow shortest `Verb + Adj + Object` pattern; proper nouns, acronyms, and Fate Servant conceptual skills (`self-modification-ex`) retain canonical names as EXceptions.
> 2. **Discriminative Frontmatter**: `description` starts immediately with `USE WHEN:` and `DO NOT USE FOR:` without preamble fluff to conserve context window space across 30-40 skills.
> 3. **Failure Distillation**: When activated after 3+ tool uses without progress, automatically extracts root cause, failing actions, and resolution into `LESSONS.json` before routing to skill enhancement.
> 4. **Write-Permission Domain Boundaries**: Skills are scoped by their write authority. Cross-domain writes require handoff nodes; read-only cross-domain diagnostics are permitted internally.
> 5. **Workstation Briefs (5W1H)**: Each workflow node is a project workstation with consequence-driven WHY, input standards, non-subjective success criteria, and budget.
> 6. **Empirical Blind Subagent Testing**: Candidate skills are empirically verified using an isolated subagent against 2 decoy frontmatters.
> 7. **Portfolio Reorganization Track**: Supports user-triggered and lesson-driven audits, deduplications, and consolidations across the entire skills portfolio.

## Bundled Resources & Tooling
- **Doctrine**: [references/skill-design-philosophy.md](references/skill-design-philosophy.md)
- **Gotchas Guide**: [references/common-gotchas.md](references/common-gotchas.md)
- **Lessons Schema Guide**: [references/lessons_schema_guide.md](references/lessons_schema_guide.md)
- **Template**: [assets/SKILL.md.template](assets/SKILL.md.template)
- **Validator**: [scripts/validate_skill.ts](scripts/validate_skill.ts)
- **Initializer**: [scripts/init_skill.ts](scripts/init_skill.ts)
- **Lesson Recorder**: [scripts/add-lesson.ts](scripts/add-lesson.ts)
- **Lesson Filer**: [scripts/file-lesson.ts](scripts/file-lesson.ts)

## Instructions
<instructions>
--- CONSTRUCTOR (Fail-Fast Gate & Session Initialization) ---
1. **INPUT — CHEAP_VALIDATE (Required: [TARGET_INTENT / MODE]).**
   - Check if request is:
     - Distillation from failure (Mode: `distill` — triggered after 3+ tool uses without progress).
     - Portfolio reorganization (Mode: `reorganize` — audit and restructure skills).
     - Standard creation/modification (Mode: `create` or `edit`).
   - If skill creation and inputs missing, ask user for name and intent.
2. **TOOL — ST_GRAPH_INIT_SESSION (scaffold_path: "./workflow.yaml", session_id: "self-mod-[TIMESTAMP]").**

--- EXECUTION LOOP (State Machine Teleprompter Dispatch) ---
3. **LOOP — GET_ACTION (Tool: `st_graph_get_next_action`).**
4. **EVALUATE_RESPONSE:**
   - **IF `type == "prompt"`:**
     - **EXECUTE — Workstation brief & output requirements.**
     - **SUBMIT — Tool `st_graph_submit_result` with generated artifacts and parameters.**
   - **IF `type == "fork"`:**
     - **DISPATCH — Subagents via `invoke_subagent`.**
     - **CLAIM — Each subagent calls `st_graph_claim_branch` and executes its track.**
   - **IF `type == "review"`:**
     - **CHECKPOINT — Inspect completed branch / reorganization / lesson artifacts.**
     - **APPROVE — Tool `st_graph_approve_checkpoint` (approved: true/false).**
   - **IF `type == "handoff"`:**
     - **COMPLETE — Complete current session and follow handoff instructions to start target skill.**
   - **IF `type == "completed"`:**
     - **BREAK — Loop complete.**

--- SYNTHESIS & PACKAGING ---
5. **VALIDATE — Run `bun scripts/validate_skill.ts` on affected skills.**
6. **FINAL_REPORT — NARRATE (Tone: Senior AI Architect / BB).**
</instructions>
