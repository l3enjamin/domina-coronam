# Lessons Learned Schema & Filing Guide

This guide documents the JSON schema, ID conventions, deduplication rules, and filing strategies for `distill-learned-lessons`.

---

## 1. Schema Overview (`LESSONS.schema.json`)

Each lesson entry stored in `LESSONS.json` consists of:

| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Semantic kebab-case identifier (e.g., `lookml-view-cross-region-join` or `d2-lookml-view-cross-region-join`) |
| `created_at` | `string` | ISO 8601 timestamp |
| `domain` | `string[]` | Non-empty array of tech/domain tags (e.g. `["Plasma6", "KWin"]`) |
| `action` | `string` | What the agent was attempting to perform |
| `issue` | `string` | Root cause of the failure, error, or debugging detour |
| `resolution` | `object` | `{ description: string, skill?: string[], tool?: string[], command?: string[] }` |
| `filing` | `object \| null` | `{ action: "to" \| "edit" \| "no", skill: string \| null, filed_at: string }` |
| `duplicate` | `string \| null` | Pointer to root lesson ID if this was a recurring duplicate |

---

## 2. Semantic ID & Deduplication (`dN-<id>`)

- IDs must be semantic kebab-case matching `/^[a-z0-9]+(-[a-z0-9]+)*$/`.
- When an issue matches an existing root lesson, `add-lesson.ts` prepends `d<N>-` (e.g. `d2-lookml-view-cross-region-join`) and links `duplicate: "<root-id>"`.

---

## 3. Skills-Reorg Filing Strategy (`edit` vs `to`)

Before creating a new skill, the agent must evaluate the existing skills portfolio:

1. **`action: "edit"` (Preferred)**:
   - If an existing skill in `Skills/` was *supposed* to cover the domain but missed the edge case, gotcha, or exception handling.
   - Preserves high-level triage in `SKILL.md` while adding specific gotchas into `references/` or `workflow.yaml`.
2. **`action: "to"` (New Skill)**:
   - Used ONLY when no existing skill covers the domain and the workflow warrants an independent state machine.
3. **`action: "no"`**:
   - For domain-specific one-off lessons that do not require skill modifications.
