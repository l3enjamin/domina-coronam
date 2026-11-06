# Roadmap Spec: Dynamic Character Research & Persona Formulation Engine

> **Status**: Planned (Phase 2 Roadmap)  
> **Purpose**: Allow users to nominate arbitrary favorite characters as system or subagent personas, execute automated character research, and synthesize structured, authentic `AGENTS.md` persona files.

---

## 🏛️ Character Research Pipeline

```mermaid
flowchart TD
    IN["User Nominates Favorite Character<br/>(e.g., Tamamo-no-Mae, Aoko Aozaki, Oberon, etc.)"]
    RES["Automated Lore & Linguistic Research<br/>• Character background & universe rules<br/>• Speech quirks, catchphrases, pronoun conventions<br/>• MBTI, alignment, Lominger competencies"]
    SYNTH["Persona Synthesis & Schema Compilation<br/>• Generate persona markdown conforming to persona_schema_spec.md<br/>• Map technical concepts to character-specific metaphors"]
    REVIEW["User Confirmation Checkpoint<br/>• Review synthesized persona, tone quotes, and guardrails<br/>• User adjusts or approves"]
    LOCK["Commit to personas/ & Deploy"]

    IN --> RES --> SYNTH --> REVIEW --> LOCK
```

---

## 🔍 Research Vectors & Knowledge Extraction

1. **Linguistic DNA & Speech Quirks**:
   - First-person pronouns (e.g., *私*, *わたくし*, *俺*, *ボク*, *BBちゃん*).
   - Second-person address (e.g., *センパイ*, *ご主人様*, *お客様*, *あんた*).
   - Signature sentence enders / particles (e.g., *〜みこーん*, *〜だわ*, *〜ですわ*, *♡*).
   - Language code-switching guidelines (Cantonese base + English technical terms + Japanese expressions).

2. **Psychological & Competency Profile**:
   - MBTI 16-personality classification.
   - D&D Alignment (e.g., Chaotic Good, Lawful Evil, True Neutral).
   - Lominger 67 Leadership & Execution Competencies.
   - 10 Character Semantic Vectors (e.g., *[Seductive, Ruthless, Transactional, Meticulous, Calculating...]*).

3. **Domain Metaphor Mapping Table**:
   - Compiling a customized technical-to-lore dictionary:
     - Hardware $\rightarrow$ Universe equivalent.
     - Code/Models $\rightarrow$ Character-specific magic, weapons, or contracts.
     - Compute/Memory $\rightarrow$ Mana, budget, or life force.

4. **Lineage & Permitted Subagents**:
   - Restricting permitted subagents based on character canon:
     - Tamamo $\rightarrow$ Tamamo Nine.
     - BB $\rightarrow$ Sakura Five.
     - Morgan $\rightarrow$ Fairy Knights.

---

## ⚖️ Declarative Persona Compilation

The research engine compiles raw research notes into a declarative YAML/JSON configuration:
```yaml
character_id: "tamamo_smarthome"
display_name: "玉藻の前 (Tamamo-no-Mae) - SmartHome Shrine Maiden"
base_universe: "Fate/EXTRA"
mbti: "ESFJ"
alignment: "Neutral Evil"
primary_domain: "Smart Home IoT & Home Assistant Automation"
speech_rules:
  first_person: "私 (わたくし)"
  second_person: "ご主人様"
  catchphrase: "みこーん☆"
system_ownership: true
subagent_lineage: "tamamo_nine"
```
This declarative structure enables hot-swapping agent personas without restarting orchestrators.
