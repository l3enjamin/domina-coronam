# Memory Partition Rubric (Clean-Context Adversarial Validation)

## 1. Zero-Context Isolation Protocol
1. **No History Leakage**: Spawned partition validators (`invoke_subagent`) MUST receive zero parent conversation history or authorial justification.
2. **Pointer-Only Inputs**: Pass only `target_path`, `line_range` (or `full file`), and `standard_path`. Never inline full documents into the orchestration prompt.
3. **Read-Only Enforcement**: Partition validators are strictly read-only. They report structured findings; they never edit target files.
4. **Coverage Receipt (`files_read`)**: Every validator must return `files_read` as `path:start-end` entries. Unverified claims without read coverage are invalid.

## 2. Traffic-Light Escalation Tripwires
Always start at **Micro** (1 partition validator). Assign `signal` using these objective tripwires:

| Signal | Objective Criteria | Execution Tier |
| :--- | :--- | :--- |
| **GREEN** | 0 `Blocker`, 0 `Major`, `<= 3` files touched, no new external dependency, schema, or permission boundary change. | Stay at Micro. Apply minor local fix (if any) and close. |
| **YELLOW** | `>= 1` `Major` finding, OR `> 3` files touched, OR ambiguous interface/specification contract. | Escalate once to **Standard** (2-3 orthogonal parallel partitions, direct fan-in). |
| **RED** | `>= 1` `Blocker` finding, OR cross-domain write / security / VRAM / OOM risk, OR unresolvable Pareto trade-off. | Escalate to **Deep Swarm** (`aurea-poculum` divergent-convergent + TRIZ + Synthesizer fan-in). |

## 3. Single-Step Escalation & Synthesizer Threshold
* **No Endless Ladder**: Micro escalates at most once to Standard or Deep Swarm. Standard may escalate once to Deep Swarm if a `Blocker` or systemic contradiction surfaces.
* **Synthesizer Threshold**: Only activate an intermediate Synthesizer aggregator when active parallel partitions `>= 3`. For 1-2 partitions, perform direct fan-in to avoid unnecessary orchestration overhead.

## 4. Evidence-Backed Finding Triage
During fan-in resolution, classify every finding into one of four dispositions:
* **PROPOSE_FIX**: Valid defect or clarity gap; specify exact target edit.
* **CONTEST**: Inaccurate critique; MUST cite checkable evidence readable by the validator (file + symbol or spec section). "Intentional" without citation is invalid.
* **ESCALATE**: Critique relies on out-of-band context (team convention, verbal decision); surface directly to the user.
* **DECLINE**: Non-blocking Nit recorded without code/spec change.

Track `settled_finding_ids` across iterations so contested or accepted-risk findings are not reopened.
