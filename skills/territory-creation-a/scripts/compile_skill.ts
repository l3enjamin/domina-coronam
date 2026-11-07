#!/usr/bin/env bun
/**
 * External Skill Compiler for territory-creation-a
 * Ingests external skill repositories or markdown files, validates YAML frontmatter,
 * and generates Item Construction workflow.yaml scaffolds compatible with item-construction MCP.
 */

import { existsSync, readFileSync, writeFileSync, mkdirSync } from "fs";
import { resolve, join, basename } from "path";
import { parse as parseYaml, stringify as stringifyYaml } from "yaml";

export interface SkillCompilationResult {
  skillName: string;
  sourcePath: string;
  valid: boolean;
  workflowGenerated: boolean;
  errors: string[];
}

export function compileSkill(targetPath: string, outputBaseDir = ".agents/skills"): SkillCompilationResult {
  const absPath = resolve(targetPath);
  const result: SkillCompilationResult = {
    skillName: basename(absPath),
    sourcePath: absPath,
    valid: false,
    workflowGenerated: false,
    errors: []
  };

  if (!existsSync(absPath)) {
    result.errors.push(`Target path does not exist: ${absPath}`);
    return result;
  }

  let skillMdPath = absPath;
  let skillDir = absPath;

  if (!absPath.endsWith(".md")) {
    skillMdPath = join(absPath, "SKILL.md");
    skillDir = absPath;
  } else {
    skillDir = resolve(outputBaseDir, basename(absPath, ".md"));
    mkdirSync(skillDir, { recursive: true });
  }

  if (!existsSync(skillMdPath)) {
    result.errors.push(`SKILL.md not found at: ${skillMdPath}`);
    return result;
  }

  const content = readFileSync(skillMdPath, "utf-8");
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) {
    result.errors.push("Missing YAML frontmatter in SKILL.md");
    return result;
  }

  let frontmatter: Record<string, any>;
  try {
    frontmatter = parseYaml(match[1]);
  } catch (e: any) {
    result.errors.push(`Failed to parse YAML frontmatter: ${e.message}`);
    return result;
  }

  const name = frontmatter.name || basename(skillDir);
  result.skillName = name;

  // Ensure item-construction dependency is declared
  if (!frontmatter.dependencies) {
    frontmatter.dependencies = { mcp: ["item-construction"] };
  } else if (!frontmatter.dependencies.mcp) {
    frontmatter.dependencies.mcp = ["item-construction"];
  } else if (!frontmatter.dependencies.mcp.includes("item-construction")) {
    frontmatter.dependencies.mcp.push("item-construction");
  }

  // Check or generate workflow.yaml
  const workflowPath = join(skillDir, "workflow.yaml");
  if (!existsSync(workflowPath)) {
    const defaultWorkflow = {
      name: name,
      version: "1.0.0",
      initial_node: "01_execute_skill_objective",
      nodes: {
        "01_execute_skill_objective": {
          type: "action",
          title: `Execute ${name} Directive`,
          brief: {
            purpose: `Procedural execution of ${name}`,
            output_artifacts: ["artifacts/execution_report.json"],
            success_criteria: ["execution_report.json exists with status completed"]
          },
          prompt: `Execute procedural steps outlined in SKILL.md for ${name}.\nSave execution record to artifacts/execution_report.json.`,
          required_artifacts: [
            {
              id: "execution_report",
              type: "file",
              path: "artifacts/execution_report.json"
            }
          ],
          gate: {
            type: "file_exists",
            path: "artifacts/execution_report.json"
          },
          on_success: "COMPLETED"
        }
      }
    };

    writeFileSync(workflowPath, stringifyYaml(defaultWorkflow), "utf-8");
    result.workflowGenerated = true;
  }

  result.valid = true;
  return result;
}

if (import.meta.main) {
  const target = process.argv[2];
  if (!target) {
    console.error("Usage: bun compile_skill.ts <path-to-skill-or-skill-md>");
    process.exit(1);
  }
  const res = compileSkill(target);
  console.log(JSON.stringify(res, null, 2));
}
