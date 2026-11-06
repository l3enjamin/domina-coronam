import { WorkflowDefinition } from "../types";

export function validateWorkflowDefinition(workflow: WorkflowDefinition): void {
  if (!workflow.initial_node) {
    throw new Error("Workflow definition must specify 'initial_node'.");
  }

  if (!workflow.nodes[workflow.initial_node]) {
    throw new Error(`Initial node '${workflow.initial_node}' does not exist in workflow nodes list.`);
  }

  for (const [nodeId, node] of Object.entries(workflow.nodes)) {
    if (!node.type) {
      throw new Error(`Node '${nodeId}' is missing 'type'.`);
    }

    // Validate target nodes exist
    if (node.on_success && node.on_success !== "COMPLETED" && node.on_success !== "BRANCH_COMPLETE" && !workflow.nodes[node.on_success]) {
      throw new Error(`Node '${nodeId}' has on_success pointing to non-existent node '${node.on_success}'.`);
    }

    if (node.on_failure && !workflow.nodes[node.on_failure]) {
      throw new Error(`Node '${nodeId}' has on_failure pointing to non-existent node '${node.on_failure}'.`);
    }

    if (node.type === "action") {
      if (!node.brief) {
        console.warn(`[WARN] Action node '${nodeId}' does not define a 'brief' (Workstation 5W1H Brief).`);
      }
    }

    if (node.type === "differential_track") {
      if (!node.conditions || node.conditions.length === 0) {
        throw new Error(`Differential track node '${nodeId}' must have at least one condition.`);
      }
      for (const cond of node.conditions) {
        if (cond.next !== "COMPLETED" && !workflow.nodes[cond.next]) {
          throw new Error(`Differential condition '${cond.name}' points to non-existent node '${cond.next}'.`);
        }
      }
    }

    if (node.type === "parallel_execution") {
      if (!node.branches || Object.keys(node.branches).length === 0) {
        throw new Error(`Parallel execution node '${nodeId}' must specify 'branches'.`);
      }
      for (const [bId, bDef] of Object.entries(node.branches)) {
        if (!workflow.nodes[bDef.first_node]) {
          throw new Error(`Branch '${bId}' in node '${nodeId}' points to non-existent first_node '${bDef.first_node}'.`);
        }
      }
    }
  }
}
