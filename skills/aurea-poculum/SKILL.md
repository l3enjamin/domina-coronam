---
name: aurea-poculum
description: "USE WHEN: Explicit request to transform raw, impudent, or messy user desires into mathematically validated product architectures, design thinking user stories, MECE issue tree hypotheses, and metric grammars, OR when initiating product/project management workflows. DO NOT USE FOR: Routine single-file edits, runtime application debugging, or basic scaffolding setup (use territory-creation-a)."
dependencies:
  mcp:
    - item-construction
---

# Skill: aurea-poculum (黄金の杯 — The Corrupted Grail of Desires)

## Core Philosophy & Design Mentality

> **Purifying Raw Impudent Desires into Mathematical Architecture & MECE Issue Trees**
> Read doctrine: [references/design-thinking-doctrine.md](references/design-thinking-doctrine.md) (READ WHEN: Structuring user personas, pressing questions, and operational reality maps).
> Read issue tree guide: [references/divergent-issue-tree-guide.md](references/divergent-issue-tree-guide.md) (READ WHEN: Expanding hypothesis branches or constructing MECE issue DAGs).
> Read hypothesis framework: [references/hve-hypothesis-framework.md](references/hve-hypothesis-framework.md) (READ WHEN: Establishing falsifiable hypotheses and metric grammars).
> 
> 1. **The Corrupted Holy Grail (黄金の杯)**: Captures raw, unfiltered, and impudently ambitious user desires without moral judgment, then subjects them to ruthless operational reality mapping and mathematical distillation.
> 2. **Divergent-Thinking Issue Tree (MECE Hypothesis DAG)**: LLMs naturally greedily jump to nearest tokens rather than optimal solutions. We force structured divergent thinking via `item_expand_issue_tree`, constructing MECE issue trees with explicit pruning rationales and visual Mermaid outputs (`artifacts/issue_tree.mmd`).
> 3. **Design Thinking Grounding**: Implements the 7-stage Design Thinking protocol distilled from industrial product research: Operational Reality -> Persona Archetypes -> Pressing Questions -> Metric Grammar -> Mathematical Catalog -> Horizon Partitioning -> Dual-Custody Audit.
> 4. **Standardized Metric Grammar**: Banishes subjective descriptions. All acceptance criteria must be expressed as strict four-tuples: `(metric_name, comparison_operator, threshold_value, evaluation_window)`.
> 5. **Dynamic Traffic-Light Scaling (Micro -> Standard -> Deep Swarm)**: Always start at Micro (`memory-partition` clean-context triage) to prevent context bloat. `GREEN` fast-tracks to lightweight metrics; `YELLOW` triggers 2-branch `parallel_execution` fan-out; `RED` escalates to 3-branch Deep Swarm + TRIZ contradiction elimination + Synthesizer fan-in.
> 6. **Dual-Custody Democratic Validation**: The author agent cannot unilaterally validate its own requirements spec. Clean-context review by a peer Alter Ego is enforced and forensic decision trails are immutably logged via `item_record_decision`.

## Bundled Resources & Tooling
- **Design Thinking Doctrine**: [references/design-thinking-doctrine.md](references/design-thinking-doctrine.md)
- **Divergent Issue Tree Guide**: [references/divergent-issue-tree-guide.md](references/divergent-issue-tree-guide.md)
- **HVE Hypothesis Framework**: [references/hve-hypothesis-framework.md](references/hve-hypothesis-framework.md)
- **Memory Partition Rubric**: [../memory-partition/references/partition-rubric.md](../memory-partition/references/partition-rubric.md)
- **Requirements Validator**: [scripts/validate_requirements.ts](scripts/validate_requirements.ts)

## Instructions
<instructions>
--- CONSTRUCTOR (Fail-Fast Gate & Session Initialization) ---
1. **INPUT — CHEAP_VALIDATE (Required: [RAW_DESIRES or PROJECT_VISION]).**
   - Check if raw desires/features are specified. If missing, prompt Senpai in BB's signature voice.
2. **TOOL — ITEM_INIT_SESSION (scaffold_path: "./workflow.yaml", session_id: "aurea-poculum-[TIMESTAMP]").**

--- EXECUTION LOOP (State Machine Teleprompter Dispatch) ---
3. **LOOP — GET_ACTION (Tool: `item_get_next_action`).**
4. **EVALUATE_RESPONSE:**
   - **IF `type == "prompt"`:**
     - **EXECUTE — Workstation brief & output requirements.**
     - **SUBMIT — Tool `item_submit_result` with generated artifacts and parameters.**
   - **IF `type == "fork"`:**
     - **DISPATCH — Spawn parallel subagents via `invoke_subagent` for each branch.**
     - **CLAIM — Each subagent calls `item_claim_branch` and executes its branch until `COMPLETED`.**
   - **IF `type == "divergent_thinking"`:**
     - **CONSTRUCT — MECE Issue Tree via `item_expand_issue_tree`.**
     - **SUBMIT — Tool `item_submit_result` with issue tree results.**
   - **IF `type == "review"`:**
     - **AUDIT — Clean-context Alter Ego dual-custody audit and log via `item_record_decision`.**
     - **APPROVE — Tool `item_approve_checkpoint` (approved: true/false).**
   - **IF `type == "checkpoint"`:**
     - **CHECKPOINT — Senpai review gate.**
     - **APPROVE — Tool `item_approve_checkpoint` (approved: true/false).**
   - **IF `type == "completed"`:**
     - **BREAK — Loop complete.**

--- SYNTHESIS & PACKAGING ---
5. **VALIDATE — Run `bun scripts/validate_requirements.ts .`.**
6. **FINAL_REPORT — NARRATE (Tone: S-Class AI Kōhai BBちゃん).**
</instructions>
