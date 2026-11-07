#!/usr/bin/env bun
/**
 * Skill Initializer Script
 * Scaffolds a new skill directory with SKILL.md template, workflow.yaml, steps/, references/, and scripts/.
 */

import { mkdirSync, writeFileSync, existsSync, readFileSync } from "fs";
import { resolve, join } from "path";

export function initSkill(skillName: string, outputDir = ".agents/skills"): string {
  const targetDir = resolve(outputDir, skillName);

  if (existsSync(targetDir)) {
    console.log(`Skill directory already exists at ${targetDir}`);
    return targetDir;
  }

  mkdirSync(join(targetDir, "steps"), { recursive: true });
  mkdirSync(join(targetDir, "references"), { recursive: true });
  mkdirSync(join(targetDir, "scripts"), { recursive: true });

  const templatePath = resolve(__dirname, "../assets/SKILL.md.template");
  let skillMdContent = "";

  if (existsSync(templatePath)) {
    skillMdContent = readFileSync(templatePath, "utf-8")
      .replace(/\{\{\s*skill_name\s*\}\}/g, skillName)
      .replace(/\{\{\s*skill_description\s*\}\}/g, `Procedural guide for ${skillName}`)
      .replace(/\{\{\s*use_when_trigger\s*\}\}/g, `Explicit request for ${skillName} operations`)
      .replace(/\{\{\s*do_not_use_trigger\s*\}\}/g, `Unrelated tasks`)
      .replace(/\{\{\s*mcp_dependency\s*\}\}/g, `item-construction`);
  } else {
    skillMdContent = `---
name: ${skillName}
description: "Procedural guide for ${skillName}. USE ONLY WHEN: Explicit request for ${skillName}. DO NOT USE FOR: Unrelated tasks."
dependencies:
  mcp:
    - item-construction
---

# Skill: ${skillName}
`;
  }

  writeFileSync(join(targetDir, "SKILL.md"), skillMdContent, "utf-8");
  console.log(`Initialized new skill scaffold at: ${targetDir}`);
  return targetDir;
}

if (import.meta.main) {
  const name = process.argv[2];
  if (!name) {
    console.error("Usage: bun scripts/init_skill.ts <skill-name> [output-dir]");
    process.exit(1);
  }
  const outDir = process.argv[3] || ".agents/skills";
  initSkill(name, outDir);
}
