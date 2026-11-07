# Design Thinking Doctrine (意図抽出と要件工学の教義)

> **Source**: Distilled from enterprise-grade analytics, systems design, and operational research (`audience_persona_research.md`).
> **Core Principle**: Transform raw, ambiguous, or impudent user desires into mathematically rigorous, testable, and falsifiable system architectures.

---

## 1. The 7-Stage Architectural Distillation Pipeline

```mermaid
flowchart TD
    D1["1. Intake Raw Desires<br/>(The Corrupted Holy Grail)"] --> D2["2. Operational Reality & Constraints<br/>(Physical & System Grounding)"]
    D2 --> D3["3. MECE Issue Tree DAG<br/>(Divergent Hypothesis Decomposition)"]
    D3 --> D4["4. Persona Modeling & Pressing Questions<br/>('Their World' & Tensions)"]
    D4 --> D5["5. Standardized Metric Grammar<br/>(Measures vs. Metrics vs. Benchmarks)"]
    D5 --> D6["6. Mathematical Implementation Catalog<br/>(Formulas, Parity Bounds, Loss Functions)"]
    D6 --> D7["7. Horizon Partitioning & Dual-Custody Audit<br/>(H1/H2/H3 & Alter Ego Check)"]
```

---

## 2. Operational Reality & Constraint Grounding

Never evaluate a desire in an idealized vacuum. Before formulating requirements, anchor the system in physical reality:
- **Scale**: Number of active entities, transaction throughput, request volume, peak load.
- **Hardware / Compute Bounds**: Available GPU VRAM, CPU cores, system RAM, network bandwidth, storage IOPS.
- **Regulatory / Organizational Guardrails**: Security sandboxes, privacy boundaries, compliance standards, budget ceilings.
- **Upstream & Downstream Ground Truths**: Which system is the source of truth for state? Which system is the source of truth for ledger/identity?

---

## 3. Persona Modeling: "Their World" & Pressing Questions

Requirements are driven by human actors with conflicting loss functions. For each persona:
1. **Title & Mandate**: Operational scope and reporting accountability.
2. **"Their World"**: Strategic tensions, resource scarcities, friction points, regulatory headaches.
3. **Numbered Pressing Questions Bank**:
   - Each question addresses an acute operational decision.
   - Categorized by **Strategic Framing** (e.g., Budget justification, Capacity planning, Real-time alerting).
   - Tagged with readiness: `[READY]`, `[BACKLOG: Missing Data Source]`, or `[DEFERRED]`.

---

## 4. Standardized Metric Grammar & Classification

To banish subjective criteria, all analytical statements must follow strict classification:

### 4.1 Measurement Types
1. **Measures**: Aggregated raw or intermediate physical units (e.g., `Inference Time (ms)`, `VRAM Consumption (MB)`, `Payload Size (Bytes)`).
2. **Metrics**: Performance scalars evaluating progress toward an objective (e.g., `P95 Latency per Subagent`, `Join Parity Rate`).
3. **Benchmarks**: Fixed baselines or SLAs against which metrics are evaluated (e.g., `NFPA Standard`, `SLA Latency <= 150ms`).

### 4.2 Standardized Naming Syntax
Format: **`[Aggregation] [Scope/Dimension] [Unit] [Rate]`**
- **Aggregation**: `Total`, `Average`, `P95`, `Median` (omitted if at native granular event level).
- **Scope / Dimension**: The entity or boundary (e.g., `Subagent`, `Platoon`, `Model`).
- **Unit**: Strictly singular (e.g., `Millisecond`, `Token`, `Byte`, `Dollar`, `Call`).
- **Rate**: Denoted at the highest evaluation frequency or scope (e.g., `per Hour`, `per Session`).

---

## 5. Detailed Question Implementation Catalog

Every pressing question or feature requirement must have a dedicated catalog entry specifying:
- **Measurement Types**: Explicit list of Measures, Metrics, and Benchmarks.
- **Calculations & Formulas**: Precise mathematical or algorithmic formulation.
- **Assumptions & Parity Gates**: Falsifiable hypothesis assertions (e.g., `Parity Assumption: Join rate >= 97.5%`).
- **Data Substrate / Truth Source**: File paths, tables, or MCP endpoints.
- **Difficulty Score**: Quantified complexity score (1 to 5 scale) with explicit technical hurdles.

---

## 6. Multi-Horizon Architecture Partitioning

Avoid the "everything now" failure mode by slicing deliverables across three explicit horizons:
- **Horizon 1 (H1 — Immediate / MVP)**: Hard requirements, core state machines, manual/assisted gates. Solves the most pressing 80% with 20% complexity.
- **Horizon 2 (H2 — Expansion / Automation)**: Automated cross-checks, secondary persona views, scheduled pipelines.
- **Horizon 3 (H3 — Aspirational / Frontiers)**: Autonomous fine-tuning, complex multi-agent negotiations, predictive modeling.
