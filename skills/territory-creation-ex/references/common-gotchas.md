# Common Gotchas & Hiccup Prevention Reference

This reference documents known pitfalls during skill creation, testing, and execution to prevent repeated hiccups.

---

## 1. Bun Test & Runtime Invocations

### ❌ Incorrect:
```bash
# Running test file directly as normal script (causes beforeAll / test runner error)
bun test/workflow.test.ts
```

### ✅ Correct:
```bash
# Always use 'bun test' subcommand
bun test
bun test test/workflow.test.ts
```

---

## 2. Dependency Resolution

Always ensure packages are installed before running tests or validators:
```bash
# Run install first
bun install
```

---

## 3. Test Fixture Completeness & Validator Warnings

When creating mock `workflow.yaml` fixtures for tests:
- Ensure all `action` nodes include a `brief:` object (`purpose`, `output_artifacts`, `success_criteria`).
- Omission triggers `[WARN] Action node does not define a 'brief'` during parsing.

---

## 4. Shell Command Construction in Sandboxes

- Avoid brace expansion like `mkdir -p dir/{steps,references,scripts}` which can fail in non-bash POSIX sandboxes.
- Use explicit separate paths: `mkdir -p dir/steps dir/references dir/scripts`.

---

## 5. Sequential Execution & No Nested Activations

- Never prompt a Servant to "activate skill B while executing skill A".
- Follow the Skill Chaining Protocol: Complete Skill A $\rightarrow$ emit `handoff.json` $\rightarrow$ complete session $\rightarrow$ initiate Skill B.

---

## 6. Cross-Reference Invalidation During Skill Renaming or Reorganization

- When renaming a skill or moving references during portfolio consolidation, links in other skills break silently.
- Always run portfolio-wide search:
  ```bash
  grep -rn "old-skill-name" .
  ```
- Update all occurrences of markdown links (e.g., `file:///.../old-skill-name/...`) and relative links before completing reorganization.
- Run `validate_skill.ts` across all touched skills to verify link integrity.
