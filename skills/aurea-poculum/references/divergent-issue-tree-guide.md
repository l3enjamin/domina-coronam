# Divergent Issue Tree Guide (仮説課題ツリーと発散思考の指針)

> **Core Insight**: Large Language Models are probability engines conditioned to predict the nearest likely tokens. When presented with open-ended or complex architecture questions, an LLM greedily anchors onto familiar superficial solutions rather than exploring the complete solution space.
> **The Solution**: Forced Divergent Thinking via declarative MECE Issue Tree DAGs (`item_expand_issue_tree`).

---

## 1. Why LLMs Need Issue Trees

```mermaid
graph TD
    Prompt["Ambiguous Prompt"] --> Greedy["Unstructured Greedy LLM<br/>(Jump to Nearest Token)"]
    Greedy --> Blunder["Premature Architectural Lock-in & Hallucination"]
    
    Prompt --> DAG["Divergent Issue Tree DAG<br/>(item_expand_issue_tree)"]
    DAG --> MECE["MECE Hypotheses Exploration"]
    MECE --> Prune["Explicit Rationale Pruning"]
    Prune --> Optimal["Optimal Solution Node & Mermaid Audit Trail"]
```

Without an explicit issue tree:
1. **Premature Convergence**: The agent seizes the first plausible tool or pattern.
2. **Invisible Omissions**: Crucial alternative paths (e.g. offline caching, fallback models, schema transformations) are never generated.
3. **Unfalsifiable Logic**: When a system fails, humans cannot diagnose where the agent's reasoning derailed.

---

## 2. The MECE Framework (Mutually Exclusive, Collectively Exhaustive)

Every level of the tree must be strictly MECE:
- **Mutually Exclusive**: Branches do not overlap; each hypothesis or sub-problem belongs to exactly one category.
- **Collectively Exhaustive**: Taken together, the branches cover the entire problem domain without blind spots.

### Standard Decomposition Patterns
1. **Mathematical / Algebraic Decomposition**:
   $$\text{Total Cost} = \sum (\text{Inference Tokens} \times \text{Token Price}) + \text{Hosting Base Fee}$$
2. **Process / Linear Sequence**:
   $$\text{Ingestion} \to \text{Validation} \to \text{Transformation} \to \text{Persistence} \to \text{Presentation}$$
3. **Categorical / Structural Split**:
   $$\text{Architecture Bottleneck} \in \{\text{Hardware / VRAM}, \text{Network / Latency}, \text{Software / Logic}, \text{Governance / Permission}\}$$

---

## 3. Tool Usage: `item_expand_issue_tree`

The `item-construction` MCP exposes the dedicated `item_expand_issue_tree` tool.

### Arguments:
- `root_question` (string): The central architectural dilemma or core hypothesis.
- `branches` (array of objects):
  - `branch_id` (string, e.g. `B1`, `B2.1`)
  - `parent_id` (string | null): Parent branch ID (null for top-level branches)
  - `hypothesis` (string): Falsifiable hypothesis statement
  - `is_mece` (boolean): Self-check of MECE compliance
  - `pruned` (boolean): Whether this branch is pruned
  - `prune_rationale` (string | null): Required if `pruned: true`
  - `selected` (boolean): Whether this branch is selected as the optimal path
- `synthesis` (string): Summary of selected path and architectural conclusion

### Automatic Visual Artifacts:
Upon calling `item_expand_issue_tree`, the state manager automatically writes:
1. `artifacts/issue_tree.json`: Machine-readable DAG representation.
2. `artifacts/issue_tree.mmd`: Clean Mermaid flowchart with color-coded pruned (red/gray) and selected (green/highlighted) nodes.
