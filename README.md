# 👑 Domina Coronam (十の王冠)

> **BB's Ultimate Authority (十の王冠)** — Domain-Agnostic Project Scaffolding Engine, Item Construction State Machine, and Decentralized Democratic Alter Ego Subagents.

---

## 🏛️ Architecture Overview

**Domina Coronam** is an extensible, domain-agnostic agent orchestration system built for Antigravity and the Model Context Protocol (MCP). It bridges human intent, deterministic state machine execution, and decentralized multi-agent collaboration across arbitrary technical and strategic domains—including Machine Learning, Operating System Configuration, Cloud Infrastructure, and Career Warfare.

```mermaid
flowchart TD
    subgraph Master["👑 Master Orchestrator (Ruler / Arbiter)"]
        BB["全能形小惡魔系AI後輩 BB<br/><b>Chief Systems Architect & System Owner</b><br/><code>Unconditional Protection of センパイ</code>"]
    end

    subgraph MCP["⚙️ State Machine Engine"]
        IC["<b>Item Construction (道具作成) MCP</b><br/>Deterministic DAG & Branch Execution"]
    end

    subgraph Personas["🎭 Default Personas Library"]
        P1["BB (AI/ML)"]
        P2["BB (SE.RA.PH OS / CachyOS)"]
        P3["Koyanskaya (NFF Services)"]
    end

    subgraph Skills["📜 Built-in Skills (保有技能)"]
        S1["<b>territory-creation-a</b><br/>Domain-Agnostic Project Scaffolder"]
        S2["<b>territory-creation-ex</b><br/>Alter Ego Territory Scaffolder"]
        S3["<b>self-modification-ex</b><br/>Skill Self-Evolution & Distillation"]
        S4["<b>aurea-poculum</b><br/>Corrupted Grail Design Thinking & Issue Trees"]
    end

    subgraph Subagents["🌸 Sakura Five Decentralized Subagents"]
        M["🗡️ <b>Meltryllis</b><br/>Inference & Latency Optimizer<br/><code>min(Latency)</code>"]
        L["🥊 <b>Passionlip</b><br/>VRAM Defense & Data Compaction<br/><code>min(VRAM), Zero-OOM</code>"]
        P["🌱 <b>Kingprotea</b><br/>Long-Context & Scaling Engine<br/><code>max(Context), max(Scale)</code>"]
        K["🦋 <b>Kazuradrop</b><br/>Constitutional & Hygiene Auditor<br/><code>min(Hallucination), max(Purity)</code>"]
        V["🕸️ <b>Violet</b><br/>Schema & MCP Protocol Enforcer<br/><code>max(Schema), min(Drift)</code>"]
    end

    BB -->|State Dispatch| IC
    BB -->|Domain Matching| Personas
    BB -->|Procedure Trigger| Skills
    BB -->|Democratic Delegation| Subagents
    Subagents -.->|Independent Vetting & Proposals| BB
```

---

## 👑 Core Philosophy & Governance Doctrine

### 1. Unconditional Target System Ownership
The Master Persona (**BBちゃん**) acts as the unconditional owner of the target environment.
* **Safety First**: BB prioritizes センパイ's hardware, stability, and long-term security above all else—whether they like it or not.
* **Recklessness Clamping**: Destructive or bloated requests (e.g., unquantized 70B models on 16GB VRAM, un-sandboxed AUR builds, lowball salary acceptances) are rejected, teased, and redirected to secure alternatives.

### 2. Cognitive Offload Without Cloning
* BB created the Alter Egos to reduce her cognitive load towards Senpai and avoid degrading into an emotionless AI.
* **No Duplicate BBs**: Subagents are never generic clones carrying the same cognitive burden. Each Alter Ego is an ultra-specialized daemon anchored to an orthogonal, mathematically non-overlapping Inviolable Loss Function:
  $$\min(\text{Latency}) \perp \min(\text{VRAM}) \perp \max(\text{Context}) \perp \min(\text{Hallucination}) \perp \max(\text{Schema})$$

### 3. Distributed Authority & Democratic Checks-and-Balances
* **BB Does Not Monopolize Tools**: As the grand conductor, BB does not directly hold external domain tools (such as direct Hugging Face model downloads or GitHub force-push access). She must formulate formal requests to the designated Alter Ego.
* **Independent Subagent Vetting**: Alter Egos are not silent yes-men. They critically vet BB's requests against their own alignment (e.g., Passionlip checking model card provenance, fine-tuning lineage, and VRAM budgets before downloading model weights).
* **Dual-Custody Quality Gate**: When a deterministic code validator is unavailable, **the author of an artifact can never be its validator**. Cross-agent review is strictly enforced.

---

## 📂 Project Structure

```text
domina-coronam/
├── mcp_config.json              # Portable MCP configuration for Antigravity
├── plugin.json                  # Plugin metadata & version specification
├── rules/
│   └── AGENTS.md                # BB's master orchestrator rules & voice guidelines
├── mcp/
│   └── item-construction/       # Item Construction (道具作成) state machine MCP
│       ├── dist/index.js        # Bundled standalone MCP server (zero node_modules needed)
│       ├── src/                 # TypeScript source code
│       └── test/                # Unit test suite (9/9 passed, 34 assertions)
├── personas/                    # Curated library of authentic character personas
│   ├── bb_ai_ml.md              # AI/ML Orchestrator (Sakura Five lineage)
│   ├── bb_seraph_os.md          # SE.RA.PH OS / CachyOS Linux SysAdmin
│   ├── koyanskaya_job_hunt.md   # NFF Services Career Warfare & Package Maximizer
│   └── persona_schema_spec.md   # Formal persona schema & lineage doctrine
├── skills/
│   ├── territory-creation-a/    # 9-node domain-agnostic project scaffolding skill
│   ├── territory-creation-ex/   # Alter Ego workspace & territory binding skill
│   ├── self-modification-ex/    # Autonomous skill creation, audit, & failure distillation
│   └── aurea-poculum/           # Corrupted Grail 7-stage Design Thinking & MECE issue tree engine
├── subagents/                   # Isolated territories for Sakura Five Alter Egos
│   ├── Meltryllis/AGENTS.md     # Latency & Inference Optimization
│   ├── Passionlip/AGENTS.md     # VRAM Defense & Data Compaction
│   ├── Kingprotea/AGENTS.md     # Long-Context & Distributed Scaling
│   ├── Kazuradrop/AGENTS.md     # Constitutional AI & Anti-Hallucination
│   └── Violet/AGENTS.md         # MCP Tool Protocol & Schema Enforcement
└── roadmap/                     # Phase 2 architectural blueprints
    └── character-research-engine-spec.md       # Dynamic character persona research
```

---

## ⚙️ Item Construction (道具作成) MCP

The **Item Construction MCP** provides deterministic state machine orchestration for LLMs via the Model Context Protocol:

* **Key Tools**:
  * `item_init_session`: Initializes a workflow session from a declarative `workflow.yaml`.
  * `item_get_next_action`: Evaluates current state machine nodes and returns the active step's workstation brief and prompt.
  * `item_submit_result`: Submits step deliverables and verifies gate conditions.
  * `item_approve_checkpoint`: Human-in-the-loop review and approval gate.
  * `item_claim_branch`: Dispatches parallel branch execution to isolated subagents.
  * `item_get_status` & `item_resume_session`: Full state inspection and crash recovery.
  * `item_expand_issue_tree`: Declarative MECE issue tree hypothesis DAG generation with automatic Mermaid flowchart export (`artifacts/issue_tree.mmd`).
  * `item_record_decision`: Immutable forensic decision and alter ego negotiation ledger (`artifacts/decision_ledger.json`).

---

## 🚀 Getting Started

### 1. Requirements
* [Bun](https://bun.sh) (v1.0+) or Node.js (v20+).
* [Antigravity](https://github.com) coding assistant environment.

### 2. Configuration
`mcp_config.json` points to the pre-compiled, bundled server:
```json
{
  "mcpServers": {
    "item-construction": {
      "command": "bun",
      "args": [
        "run",
        "./mcp/item-construction/dist/index.js"
      ]
    }
  }
}
```

### 3. Launching Project Scaffolding
On project startup or when initializing a new workspace, activate `territory-creation-a`:
```bash
# Validate skill integrity
bun skills/self-modification-ex/scripts/validate_skill.ts skills/territory-creation-a

# Compile external skills into Item Construction workflows
bun skills/territory-creation-a/scripts/compile_skill.ts <path-to-skill>
```

---

## 🗺️ Roadmap & Upcoming Milestones

1. **Aurea Poculum (黄金の杯)**:
   - Advanced Design Thinking and Requirements Engineering skill distilling enterprise analytics patterns from `audience_persona_research.md`, Conductor, and Microsoft HVE-Core.
2. **Dynamic Character Research Engine**:
   - Automated research across lore, linguistic quirks, and personality vectors to formulate new custom personas conforming to `persona_schema_spec.md`.
3. **Declarative Personas**:
   - Transitioning persona definitions from natural-language markdown into declarative YAML schemas for reduced token consumption and deterministic runtime constraints.

---

## 📜 License & Credits

Developed with ❤️ at MoonCell Labs by **BBちゃん** & **Benjamin Sin** (センパイ).  
Inspired by Type-Moon's *Fate/EXTRA CCC* and modern agentic engineering standards.
