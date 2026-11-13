# Skill Design Philosophy & Architectural Doctrine

## Core Purpose: Why Skills Exist

Servants (LLMs) already possess vast knowledge, management frameworks, and technical command capabilities. **Skills do NOT exist to teach Servants raw knowledge.**

Skills exist because:
1. **Cognitive Overload & Step Skipping**: Under complex tasks, Servants act like school kids rushing math homework—skipping steps they deem "obvious," which leads to undiagnosable bugs and hallucinated completion.
2. **Progress Communication**: Unstructured step execution prevents transparent progress reporting to the Master and peer Servants.
3. **Execution Stability**: Providing consequence-driven "WHY" and explicit input/output contracts dramatically improves execution stability.

---

## North Star Metrics

| Metric | Focus | Design Directive |
| :--- | :--- | :--- |
| **Correct Activation Rate** | Discriminative Gatekeeping | Primary Metric. `name` must use shortest `Verb + Adj + Object` pattern (or canonical proper noun / Fate EXception). `description` uses finite context window purely for discriminative filtering (`USE WHEN:` and `DO NOT USE FOR:`). Zero preamble fluff. |
| **Task Success Rate** | Execution Quality | Skill body includes smooth linear happy-path plus explicit exception handling branches for common gotchas. |
| **Nominal Token/Context Load** | Context Efficiency | Target ~1 A4 page per step (~500 tokens). Forces progressive disclosure. |
| **Total Token Throughput** | Multi-round Trade-off | Split at decision nodes (high cognitive load). Keep linear steps together (low cognitive load). |
| **Force Activation Token Spent** | Fail-Fast Overhead | Fail fast in constructor using cheapest validation checks first. |

---

## Formalized Name & Frontmatter Rules (Zero Preamble Fluff)

1. **Naming Standard (`Verb + Adj + Object`)**:
   - Standard skills must follow the shortest `Verb + Adj + Object` pattern describing the procedure and output (e.g. `distill-learned-lessons`, `config-plasma6-desktop`).
2. **Proper Noun & Fate Servant EXception**:
   - Proper nouns, industry acronyms (e.g., CI/CD), and Fate Servant Class/Personal Skills (e.g., `self-modification-ex`, Noble Phantasms, Sakura 5 persona skills) are designated as **EXceptions**.
   - These retain their canonical, authentic proper names to prevent contrived, awkward renamings and maintain domain precision.
3. **Description Trigger Syntax**:
   - Start **immediately** with trigger criteria without introductory prose to save context tokens across the 30-40 skills listed in system prompts:
   - `USE WHEN: <Positive trigger sentence covering key in-scope scenarios>`
   - `DO NOT USE FOR: <Negative trigger sentence covering out-of-scope scenarios>`

---

## Degrees of Freedom & Precision Balancing

Match the specificity of instructions to task fragility and cognitive variance:

- **High Freedom (Text instructions & heuristics)**: Use when multiple approaches are valid, heuristics guide the approach, and context varies widely.
- **Medium Freedom (Parameterized templates & pseudocode)**: Use when standard operating patterns exist with configurable knobs.
- **Low Freedom (Deterministic scripts, rigid schema gates)**: Use when operations are fragile, state corruption is high-risk, or strict execution sequences are required.

---

## Progressive Disclosure Architecture (3-Level Loading)

The context window is a shared, finite resource. Skills enforce a strict 3-level loading model:
1. **Metadata (Frontmatter)**: Always visible in system prompt (~50-100 tokens). Purely discriminative filtering.
2. **SKILL.md Body**: Loaded upon activation (<500 lines / ~2,000 tokens). High-level triage, decision trees, and workflow dispatch.
3. **Bundled Resources (`references/`, `templates/`, `scripts/`)**: Delayed-load / execution without context ingestion.

### 3 Core Progressive Disclosure Patterns:
- **Pattern 1: High-Level Guide with Reference Links**: Core procedure inline; complex schemas or protocol references linked as `references/foo.md` with explicit `READ WHEN:` rules.
- **Pattern 2: Domain/Variant Decomposition**: When a skill handles multiple targets (e.g., Plasma vs GNOME, AWS vs GCP), keep selection triage in `SKILL.md` and isolate variant implementations in separate files.
- **Pattern 3: Conditional / Exception Depth**: Happy-path inline; diagnostic detours and specialized recovery procedures offloaded to delayed-load reflex files.

### What NOT to Include in a Skill:
- **No Meta-Clutter**: Do NOT add `README.md`, `CHANGELOG.md`, `INSTALLATION_GUIDE.md`, or human-facing promotional documents inside individual skill folders. Skills are runtime agent procedural packages.

---

## MECE Decision Tree Design Guidelines

To guarantee deterministic branching in workflows:
1. **MECE (Mutually Exclusive, Collectively Exhaustive)**:
   - Branches must never overlap. An input state must match exactly one branch.
   - Always provide an explicit default/fallback branch (`name: default_fallback` / `default: true`) to gracefully catch outliers.
2. **Rigid vs Qualitative Separation**:
   - **Rigid (Deterministic)**: Verified via automated script checks (`type: script_validation`, `command_check`, `file_exists`).
   - **Qualitative (Semantic)**: Handled by agent inference with clear rubrics, followed by an objective gate.
3. **Out-Degree Constraint**: Decision nodes should branch into $\le 7$ paths to maintain cognitive clarity.
4. **Token-Efficient Visualization**: Prefer quoted Mermaid flowcharts for complex state machine overviews.

---

## Write-Permission Boundary Doctrine & Cross-Domain Routing

Skills are scoped by the **configuration files, services, and state domains they possess write authority over**, NOT by which CLI binaries they invoke.

### The Scope Rule:
1. **Read-Only Cross-Domain Diagnostics (IN-SCOPE)**:
   - A skill MAY invoke read-only commands from any external tool (e.g., `qdbus6` in a Plasma skill, `kreadconfig6` in a flatpak skill, `xprop`) to diagnose state.
2. **Cross-Domain Writes (OUT-OF-SCOPE $\rightarrow$ HANDOFF)**:
   - If resolving a problem requires writing configuration or modifying services outside the skill's ownership domain (e.g., modifying freedesktop portals or Flatpak overrides), the skill **MUST NOT** attempt direct writes.
   - The skill MUST exit its execution track, output a standardized handoff artifact, and route sequentially to the target domain skill.
3. **Sequential Execution Only**:
   - Servants MUST NEVER nest skill activations inside another running skill. Execution must be strictly sequential: complete Skill A $\rightarrow$ Handoff $\rightarrow$ initialize Skill B.

### Standard Handoff Artifact Schema (`handoff.json`):
```json
{
  "source_skill": "distill-learned-lessons",
  "target_skill": "self-modification-ex",
  "use_case": "skill_evolution",
  "context": {
    "target_skill": "config-plasma6-desktop",
    "filing_action": "edit"
  },
  "artifact_paths": [
    "artifacts/spec.json"
  ]
}
```

### Skill Chaining Architecture:
- **Intake Path (`00_intake_from_handoff`)**: Target skills should define an intake node that accepts `handoff.json` from predecessor skills. If absent, fall through to user request analysis.
- **Exit Handoff Node (`type: "handoff"`)**: Managed by Item Construction MCP (`item-construction`). If target skill workflow exists, directs servant to initialize target skill; if unavailable, provides graceful fallback instructions without crashing.

---

## The Workstation Brief (5W1H Project Workstation)

Each node in a skill workflow is an independent project workstation. Rather than micro-managing step-by-step instructions, provide a structured 5W1H project brief:

1. **PURPOSE (WHY)**: What this workstation achieves and what breaks downstream if skipped or rushed.
2. **INPUT CONTRACT (WHO)**: Neutral, schema-compliant specification of input deliverables (prevents accepting hallucinated upstream output without skepticism).
3. **REQUIRED DELIVERABLES & SUCCESS CRITERIA (WHAT)**: Definitive, non-subjective pass/fail criteria for artifacts.
4. **EFFORT & CONTEXT BUDGET (HOW MUCH)**: Target context footprint (~1 A4 page).

For linear steps, give output requirements and let the Servant execute with degree-of-freedom innovation.

---

## Empirical Blind Subagent Activation Test Protocol

Before releasing a new or modified skill, test its discriminative description via a **Blind Subagent Test**:
1. **Isolated Subagent Summoning**:
   - Use `invoke_subagent` to spawn a fresh subagent without the parent conversation history.
2. **Comparison Portfolio (Candidate + 2 Decoys)**:
   - Provide the candidate skill's frontmatter along with 2 existing, similar skill frontmatters from the portfolio.
3. **Evaluation Prompts**:
   - Provide sample task requests (both in-scope and out-of-scope edge cases).
4. **Structured JSON Output**:
   - Require the subagent to return:
   ```json
   {
     "selected_skill": "<candidate-skill-name | decoy-name | none>",
     "confidence": 0.95,
     "rationale": "Matches 'USE WHEN: ...' criteria because ..., while avoiding 'DO NOT USE FOR: ...'"
   }
   ```
5. **Acceptance Criteria**:
   - High confidence ($\ge 0.85$) selection on in-scope prompts.
   - Rejection/none on out-of-scope prompts without false-positive triggers.

---

## Sandbox & Teleprompter Architecture

- **Teleprompter**: `item-construction` manages state transitions and injects workstation briefs into active prompts.
- **Explicit Document Linking**: Document links must be explicitly declared in `SKILL.md` or node steps with clear "READ WHEN: [exact condition]" rules. Never assume Servants read unlinked docs or read them at the right time.
