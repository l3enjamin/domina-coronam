#!/usr/bin/env bun
/**
 * Skill Validator Script for Agent Skills
 * Validates SKILL.md frontmatter, naming conventions, discriminative trigger description, dependencies, and body structure.
 */

import { readFileSync, existsSync, readdirSync } from "fs";
import { resolve, join } from "path";
import { parse as parseYaml } from "yaml";

const ALLOWED_FRONTMATTER_KEYS = new Set([
  "name",
  "description",
  "dependencies",
  "license",
  "metadata",
  "allowed-tools",
  "compatibility"
]);

export function validateSkill(skillDir: string): { valid: boolean; errors: string[]; warnings: string[] } {
  const absDir = resolve(skillDir);
  const errors: string[] = [];
  const warnings: string[] = [];

  const skillMdPath = resolve(absDir, "SKILL.md");
  if (!existsSync(skillMdPath)) {
    return { valid: false, errors: ["SKILL.md not found in skill directory"], warnings: [] };
  }

  const content = readFileSync(skillMdPath, "utf-8");
  if (!content.startsWith("---")) {
    return { valid: false, errors: ["No YAML frontmatter delimiter (---) at top of SKILL.md"], warnings: [] };
  }

  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) {
    return { valid: false, errors: ["Invalid YAML frontmatter format (missing closing ---)"], warnings: [] };
  }

  let frontmatter: Record<string, any>;
  try {
    frontmatter = parseYaml(match[1]);
    if (!frontmatter || typeof frontmatter !== "object") {
      return { valid: false, errors: ["Frontmatter must be a YAML dictionary"], warnings: [] };
    }
  } catch (err: any) {
    return { valid: false, errors: [`YAML parsing error in frontmatter: ${err.message}`], warnings: [] };
  }

  // Check unexpected keys
  const keys = Object.keys(frontmatter);
  for (const k of keys) {
    if (!ALLOWED_FRONTMATTER_KEYS.has(k)) {
      errors.push(
        `Unexpected key '${k}' in SKILL.md frontmatter. Allowed keys: ${Array.from(ALLOWED_FRONTMATTER_KEYS).join(", ")}`
      );
    }
  }

  // Validate 'name'
  if (!frontmatter.name) {
    errors.push("Missing required field 'name' in frontmatter");
  } else {
    const name = String(frontmatter.name).trim();
    if (!/^[a-z0-9-]+$/.test(name)) {
      errors.push(`Name '${name}' must be lowercase hyphen-case (a-z, 0-9, and hyphens only)`);
    }
    if (name.startsWith("-") || name.endsWith("-") || name.includes("--")) {
      errors.push(`Name '${name}' cannot start/end with a hyphen or contain consecutive hyphens`);
    }
    if (name.length > 64) {
      errors.push(`Name '${name}' exceeds maximum length of 64 characters`);
    }
  }

  // Validate 'description'
  if (!frontmatter.description) {
    errors.push("Missing required field 'description' in frontmatter");
  } else {
    const desc = String(frontmatter.description).trim();
    if (desc.includes("<") || desc.includes(">")) {
      errors.push("Description cannot contain angle brackets (< or >)");
    }
    if (desc.length > 1024) {
      errors.push(`Description length (${desc.length}) exceeds maximum limit of 1024 characters`);
    }
    // Check for non-fluffy discriminative trigger indication
    const lowerDesc = desc.toLowerCase();
    if (!lowerDesc.includes("when") && !lowerDesc.includes("scope") && !lowerDesc.includes("use")) {
      warnings.push("Description warning: Description should state explicit trigger criteria (e.g. 'USE ONLY WHEN: ...') for discriminative activation");
    }
  }

  // Validate 'dependencies' if present
  if (frontmatter.dependencies) {
    if (typeof frontmatter.dependencies !== "object") {
      errors.push("'dependencies' field must be an object/dictionary (e.g. dependencies: { mcp: [...] })");
    } else if (frontmatter.dependencies.mcp) {
      if (!Array.isArray(frontmatter.dependencies.mcp)) {
        errors.push("'dependencies.mcp' must be an array of MCP server names");
      }
    }
  }

  // Body level checks
  const bodyContent = content.substring(match[0].length);
  const lines = bodyContent.split("\n");
  if (lines.length > 500) {
    warnings.push(`SKILL.md body line count (${lines.length}) exceeds 500 lines. Consider offloading to references/ for progressive disclosure.`);
  }

  // Check bundled resource references
  const referencesDir = resolve(absDir, "references");
  if (existsSync(referencesDir)) {
    const refFiles = readdirSync(referencesDir);
    for (const file of refFiles) {
      if (!bodyContent.includes(file)) {
        warnings.push(`Reference file '${file}' in references/ is not explicitly linked or mentioned in SKILL.md body.`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}

if (import.meta.main) {
  const targetDir = process.argv[2] || ".";
  const result = validateSkill(targetDir);

  if (result.warnings.length > 0) {
    for (const w of result.warnings) {
      console.warn(`⚠️ ${w}`);
    }
  }

  if (result.valid) {
    console.log(`✅ Skill at '${targetDir}' is VALID!`);
    process.exit(0);
  } else {
    console.error(`❌ Validation failed for skill at '${targetDir}':`);
    for (const err of result.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }
}
