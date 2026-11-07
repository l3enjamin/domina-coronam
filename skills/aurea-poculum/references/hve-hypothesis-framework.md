# HVE Hypothesis Framework (仮説主導工学と反証可能性の体系)

> **Source**: Distilled from Microsoft HVE-Core (Hypothesis-Driven Engineering) and Conductor linear phase validation principles.
> **Core Principle**: An architectural assertion that cannot be empirically falsified is merely a superstition.

---

## 1. The Falsifiable Hypothesis Template

Every major architectural choice or feature implementation within `aurea-poculum` must be formulated as a testable hypothesis:

```
WE BELIEVE THAT: [System Capability, Alter Ego Topology, or Algorithmic Choice]
WILL RESULT IN: [Observable Behavioral or Performance Delta]
WE WILL KNOW WE HAVE SUCCEEDED WHEN: [Metric Grammar Expression with Upper/Lower Bounds]
WE WILL REVERT OR REVISE WHEN: [Falsification Trigger Condition]
```

### Example:
- **We believe that**: Partitioning model discovery to Passionlip and inference runtime setup to Violet
- **Will result in**: Zero HuggingFace credential leaks into the inference container and 40% lower memory churn
- **We will know we have succeeded when**: `vram_peak_allocation_mb <= 8192` across 100 test runs and `hf_token_exposed == false`
- **We will revert when**: `subagent_ipc_latency_ms >= 500`

---

## 2. Standardized Metric Grammar Schema

Acceptance criteria cannot rely on subjective prose ("fast", "robust", "scalable"). They must conform to strict quadruples:

```json
{
  "metric_name": "p95_inference_latency",
  "operator": "<=",
  "threshold": 150,
  "unit": "ms",
  "evaluation_window": "1000 requests @ 50 concurrency"
}
```

### Supported Operators:
- `==` : Exact value match (e.g., zero errors, schema compliance).
- `<=` / `<` : Upper bound cap (e.g., latency, memory, cost).
- `>=` / `>` : Lower bound threshold (e.g., accuracy, join parity rate, throughput).
- `in` : Set inclusion (e.g., supported platform list).

---

## 3. Dual-Custody Validation & Forensic Decision Ledger

### 3.1 The Dual-Custody Rule
- **The Law**: The author agent (or Alter Ego) that produces an architectural specification or code asset cannot validate or approve it.
- **Verification**: An independent Alter Ego with an orthogonal loss function must conduct the audit.

### 3.2 Forensic Decision Ledger (`artifacts/decision_ledger.json`)
Every decision point, proposal review, or alter ego arbitration must be recorded via `item_record_decision`:

```json
{
  "record_id": "DEC-20261107-001",
  "timestamp": "2026-11-07T07:15:00.000Z",
  "actor": "Passionlip",
  "context": "Selecting quantized weights for edge device",
  "request": "Deploy unquantized Llama-3-70B model",
  "loss_function_alignment_check": "FAILED: Violates VRAM budget ceiling (requires 140GB, available 16GB)",
  "decision": "counter_proposed",
  "rationale": "Unquantized model exceeds physical VRAM bounds by 875%",
  "counter_proposal": "Deploy Llama-3-8B-Instruct quantized to Q4_K_M (requires 5.2GB VRAM)",
  "final_result": "BB approved counter-proposal with Command Seal"
}
```
