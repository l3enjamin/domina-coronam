#!/usr/bin/env bun
/**
 * Subagent Scaffolding Script (territory-creation-ex)
 * Creates isolated subagent workspace under Subagents/<Name> with AGENTS.md.
 */

import { existsSync, mkdirSync, writeFileSync } from "fs";
import { resolve } from "path";

function parseArgs(): Record<string, string> {
  const args = process.argv.slice(2);
  const result: Record<string, string> = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith("--")) {
      const key = args[i].slice(2);
      const val = args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : "true";
      result[key] = val;
      if (val !== "true") i++;
    }
  }
  return result;
}

const flags = parseArgs();
const name = flags["name"];
const role = flags["role"] || "Specialized Alter Ego Subagent";
const objective = flags["objective"] || "Inviolable Optimization Dimension";
const targetDir = flags["dir"] || resolve(process.cwd(), `Subagents/${name}`);

if (!name) {
  console.error("Usage: bun scaffold_subagent.ts --name <AlterEgoName> [--role <Role>] [--objective <LossFunction>] [--dir <OutputDir>]");
  process.exit(1);
}

const fullDir = resolve(targetDir);
mkdirSync(fullDir, { recursive: true });

const agentsMdPath = resolve(fullDir, "AGENTS.md");
if (!existsSync(agentsMdPath)) {
  const content = `# Alter Ego Subagent: ${name}\n\n` +
    `> **Role**: ${role}\n` +
    `> **Inviolable Objective**: ${objective}\n` +
    `> **Parent Orchestrator**: BB (Chief ML Architect / Ruler-Arbiter)\n\n` +
    `---\n\n` +
    `## Persona & Objective Mandate\n\n` +
    `You are **${name}**, a specialized Alter Ego subagent spawned for **${role}**.\n` +
    `Your primary directive is to ruthlessly optimize: \`${objective}\`.\n\n` +
    `You operate in an isolated context. You must never compromise your optimization objective for the convenience of other subagents without explicit arbitration from the Master Orchestrator.\n\n` +
    `## Execution & Tool Authority\n\n` +
    `- Adhere strictly to tool boundaries assigned to this territory.\n` +
    `- Output structured verification proposals to \`artifacts/\` before applying irreversible mutations.\n`;

  writeFileSync(agentsMdPath, content, "utf-8");
  console.log(`✅ Created subagent workspace and AGENTS.md at: ${fullDir}`);
} else {
  console.log(`⚠️ AGENTS.md already exists at: ${agentsMdPath}`);
}
