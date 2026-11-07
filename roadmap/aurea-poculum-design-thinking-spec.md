# Roadmap Spec: Aurea Poculum (黄金の杯) — Design Thinking & Requirements State Machine

> **Status**: Planned (Phase 2 Roadmap)  
> **Source Inspirations**: `audience_persona_research.md`, `gemini-cli-extensions/conductor`, and `microsoft/hve-core`.

---

## 🏛️ Executive Summary & Concept

**Aurea Poculum (黄金の杯)** is an upcoming advanced Agentic Skill designed to automate end-to-end **Design Thinking, Audience Persona Research, and Technical Requirements Engineering**.

Where ordinary agents generate vague user stories or unstructured bullet points, `aurea-poculum` enforces a deterministic, mathematically grounded requirement pipeline modeled after enterprise analytics and high-stakes operational engineering (e.g., Municipal Fire-Rescue analytics, financial auditing, mission-critical healthcare).

---

## 📐 The 7-Stage Design Thinking Pattern (Extracted from `audience_persona_research.md`)

```mermaid
flowchart TD
    S1["1. Domain & Department Operational Reality<br/>(Scale, CBAs, Regulations, Tooling)"]
    S2["2. Measurement Taxonomy & Naming Grammar<br/>([Aggregation] [Scope] [Unit] [Rate])"]
    S3["3. Persona Worlds & Empathy Mapping<br/>(Strategic, Operational, Financial Personas)"]
    S4["4. Pressing Questions Catalog<br/>(Categorized by Decision Leverage)"]
    S5["5. Mathematical Implementation Catalog<br/>(Measures, Metrics, Benchmarks, Formulas, Lineage)"]
    S6["6. Multi-Horizon Architecture Partitioning<br/>(Access Levels, Temporal Resolution, Visual Views)"]
    S7["7. External Mockup Gap & Backlog Synthesis<br/>(Vendor Parity, Missing Capabilities, Backlog Items)"]

    S1 --> S2 --> S3 --> S4 --> S5 --> S6 --> S7
```

### Stage 1: Domain & Department Operational Reality
Grounding every system design in physical constraints:
- **Scale**: Apparatus, headcounts, annual volumes, physical sites.
- **Shift & Labor Model**: Roster rotations, CBA (Collective Bargaining Agreements), wage growth escalators.
- **Regulatory & Safety Benchmarks**: NFPA standards, legislative compliance, OHS two-in/two-out rules.
- **Source of Truth Systems**: Scheduling truth vs. Payroll/Accounting truth vs. Telemetry truth.

### Stage 2: Measurement Taxonomy & Naming Grammar
Eliminating lexical confusion through rigid semantic grammar:
- **Measures**: Raw or intermediate aggregates (e.g. `Overtime Hour`, `Gross Pay`).
- **Metrics**: Performance scalars of organizational objectives (e.g. `Overtime Gross Pay per Category`).
- **Benchmarks**: Fixed targets or historical baselines for comparison.
- **Naming Rule**: `[Aggregation] [Scope/Dimension] [Unit] [Rate]` (Singular units, full semantic labels, no abbreviations in UI).

### Stage 3 & 4: Persona Worlds & Pressing Questions
Defining distinct personas with contrasting organizational horizons:
- **Executive/Strategic Persona** (e.g., ADC): Budget justification, council reports, macro labor shifts.
- **Operational Persona** (e.g., Station Captain): Daily minimum crew compliance, immediate callback vacancies, apparatus staffing.
- **Financial/Auditing Persona** (e.g., Budget Manager): YTD variance, addressable vs. structural labor splits, acting premium exposures.

### Stage 5: Detailed Mathematical Implementation Catalog
For every single pressing question, specify:
- Explicit Measures, Metrics, and Benchmarks.
- Mathematical calculation formula:
  $$\text{Minimal Expense Work Hour} = \arg\min_h \frac{\text{Standard Gross Pay}(h) + \text{Overtime Backfill Gross Pay}(h)}{\text{Total Duty Hours}(h)}$$
- Upstream and downstream data assumptions (e.g. parity thresholds $>97.5\%$).
- Exact table lineage and join keys.
- Implementation status and Difficulty Score ($1 \sim 5$).

### Stage 6: Multi-Horizon Architecture Partitioning
Partitioning deliverable dashboards/views by:
- **Access Level**: Operational (no salary details) vs. Strategic vs. Financial/Audit (full payroll).
- **Temporal Grain**: Daily shift grain vs. Weekly pay-period grain vs. Monthly/Annual fiscal grain.
- **Concerns**: Roster safety vs. Policy regression vs. Labor cost variance.

### Stage 7: External Mockup Gap Assessment & Backlog Synthesis
Auditing external vendor or client mockups against project capabilities:
- Identifying features already natively supported.
- Surfacing missing operational features into structured backlog tracks with concrete implementation paths.

---

## ⚖️ Check-and-Balance & Dual-Custody Validation in `aurea-poculum`

Following the core Domina Coronam doctrine:
1. **Separation of Author and Validator**:
   - When the agent generates requirements for a persona, the generating subagent cannot approve the specification.
   - A dedicated auditor subagent (e.g. Kazuradrop for data hygiene / consistency, or Violet for schema validation) must verify calculations and data parity assumptions.
2. **Deterministic Parity Gates**:
   - Data join assumptions must include executable validation tests (e.g., `join_parity >= 97.5%`) enforced by Item Construction MCP gates before advancing to implementation phases.
