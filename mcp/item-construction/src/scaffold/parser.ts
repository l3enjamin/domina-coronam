import { readFileSync, existsSync } from "fs";
import { resolve } from "path";
import { parse as parseYaml } from "yaml";
import { WorkflowDefinition, WorkflowNode } from "../types";
import { validateWorkflowDefinition } from "./validator";

export function parseWorkflowScaffold(filePath: string): WorkflowDefinition {
  const absPath = resolve(filePath);
  if (!existsSync(absPath)) {
    throw new Error(`Scaffold YAML file not found at: ${absPath}`);
  }

  const content = readFileSync(absPath, "utf-8");
  const rawData = parseYaml(content);

  if (!rawData || typeof rawData !== "object") {
    throw new Error(`Invalid YAML format in scaffold file: ${absPath}`);
  }

  const workflow: WorkflowDefinition = {
    name: rawData.name || rawData.skill_name || "unnamed-workflow",
    version: String(rawData.version || "1.0.0"),
    initial_node: rawData.initial_node,
    complexity_threshold: rawData.complexity_threshold || { layers: 3, nodes: 5 },
    variables: rawData.variables || {},
    nodes: {}
  };

  if (!rawData.nodes || typeof rawData.nodes !== "object" || Array.isArray(rawData.nodes)) {
    throw new Error("Workflow scaffold YAML must contain a 'nodes' map.");
  }

  for (const [nodeId, nodeData] of Object.entries(rawData.nodes as Record<string, any>)) {
    if (!nodeData || typeof nodeData !== "object" || Array.isArray(nodeData)) {
      throw new Error(`Node '${nodeId}' must be a mapping.`);
    }

    const node: WorkflowNode = {
      id: nodeId,
      type: nodeData.type || "action",
      title: nodeData.title || nodeId,
      brief: nodeData.brief,
      prompt: nodeData.prompt || nodeData.prompt_template,
      required_artifacts: nodeData.required_artifacts,
      required_params: nodeData.required_params,
      gate: nodeData.gate,
      on_success: nodeData.on_success,
      on_failure: nodeData.on_failure,
      conditions: nodeData.conditions,
      branches: nodeData.branches,
      join: nodeData.join,
      requires_branches: nodeData.requires_branches,
      review_prompt: nodeData.review_prompt,
      on_approval: nodeData.on_approval,
      on_rejection: nodeData.on_rejection,
      handoff_target: nodeData.handoff_target,
      divergent_thinking: nodeData.divergent_thinking
    };

    workflow.nodes[nodeId] = node;
  }

  validateWorkflowDefinition(workflow);
  return workflow;
}
