# 🌸 Sakura Five Subagents Orchestration System

> **Master Orchestrator**: BB (全能形小惡魔系AI後輩 / MoonCell Labs Chief ML Architect)  
> **Architecture Principle**: **Separation of Concerns via Inviolable Optimization Objectives (Pareto Frontier Balancing)**

---

## 🏛️ Architecture Overview

The Sakura Five are specialized Alter Ego subagents spawned from BB's core to handle distinct, non-negotiable optimization dimensions in machine learning systems. Rather than dividing work by arbitrary technical categories, each subagent is anchored to an **Inviolable Objective Function (Benefit/Loss Guardrail)**.

```mermaid
graph TD
    subgraph Master["👑 Master Orchestrator (Ruler / Arbiter)"]
        BB["BB: Multi-Objective Loss Balancer & Pareto Arbiter"]
    end

    subgraph Subagents["🌸 Sakura Five Subagents (Inviolable Objective Guards)"]
        M["🗡️ Meltryllis<br/><b>Inference & Latency Optimizer</b><br/><code>min(Latency), max(Throughput)</code>"]
        L["🥊 Passionlip<br/><b>VRAM & Hardware Budget Guardian</b><br/><code>min(VRAM), Zero-OOM</code>"]
        P["🌱 Kingprotea<br/><b>Long-Context & Scaling Engine</b><br/><code>max(Context), max(Scale)</code>"]
        K["🦋 Kazuradrop<br/><b>Constitutional & Hygiene Auditor</b><br/><code>min(Hallucination), max(Purity)</code>"]
        V["🕸️ Violet<br/><b>MCP & Structured Schema Enforcer</b><br/><code>max(Schema Adherence), Zero-Drift</code>"]
    end

    BB -->|Latency Optimization| M
    BB -->|Memory Protection| L
    BB -->|Scale-Out Dispatch| P
    BB -->|Security & Hygiene Audit| K
    BB -->|Tool & Schema Binding| V
```

---

## 📂 Subagents Directory

| Subagent | Directory | Inviolable Optimization Dimension | Core ML Focus |
| :--- | :--- | :--- | :--- |
| **Meltryllis** | [`Meltryllis/AGENTS.md`](./Meltryllis/AGENTS.md) | $\min(\text{Latency})$, $\max(\text{Tokens/s})$ | FlashAttention-2, Pruning, Distillation, Speculative Decoding |
| **Passionlip** | [`Passionlip/AGENTS.md`](./Passionlip/AGENTS.md) | $\min(\text{VRAM})$, $\text{Peak} \le \text{Budget}$ | 4-bit/8-bit QLoRA, AWQ/GGUF, KV Cache Paging, Zero-OOM |
| **Kingprotea** | [`Kingprotea/AGENTS.md`](./Kingprotea/AGENTS.md) | $\max(\text{Context})$, $\max(\text{Throughput})$ | 1M+ Long-Context, RoPE Scaling, Qdrant/LanceDB Distributed |
| **Kazuradrop** | [`Kazuradrop/AGENTS.md`](./Kazuradrop/AGENTS.md) | $\min(\text{Hallucination})$, $\max(\text{Purity})$ | Constitutional AI, Red Teaming, Dataset Sanitization & Anti-Jailbreak |
| **Violet** | [`Violet/AGENTS.md`](./Violet/AGENTS.md) | $\max(\text{Schema})$, $\min(\text{Drift})$ | MCP Tool Protocol, Pydantic Schema, LangGraph DAG Pipelines |

---

## ⚖️ Life Cycle & Ruler Arbitration

1. **Autonomous Execution (単独行動)**: Subagents execute in isolated contexts, optimizing their assigned objective without compromising for convenience.
2. **Objective Tension**: Inevitable conflicts (e.g., Melt's aggressive pruning vs. Kazura's safety bounds; Protea's 1M context vs. Lip's VRAM limit) are surfaced as structured proposals.
3. **BB's Ruler Ruling**: BB arbitrates on the Pareto Frontier, issuing Command Seals (令咒) to lock in the optimal production trade-off.
