import {
  NodeHandler,
  WorkflowNode,
  SessionState,
  ExecutionContext,
  GateResult,
  StepSubmission,
  NodeType
} from "../types";
import { interpolateTemplate } from "../engine/template";

export class DivergentThinkingHandler implements NodeHandler {
  readonly type: NodeType = "divergent_thinking";

  async evaluate(
    node: WorkflowNode,
    state: SessionState,
    context: ExecutionContext
  ) {
    const config = node.divergent_thinking || {};
    const rootQuestion = interpolateTemplate(
      config.root_question || node.prompt || "Decompose the problem into a MECE Issue Tree & Hypotheses.",
      { ...state.variables, ...context.variables }
    );

    const activeTree = state.issue_trees[node.id];

    return {
      actionResponse: {
        type: "divergent_thinking",
        session_id: state.session_id,
        node_id: node.id,
        prompt: `[DIVERGENT THINKING WORKSTATION: ${node.title}]\n\n${node.prompt || ""}\n\nObjective: Construct an Issue Tree DAG using tool 'item_expand_issue_tree'. Do NOT jump to the nearest intuitive answer. Systematically generate at least ${config.min_branches || 3} MECE branches, score them, prune dead-ends with rationales, and select the winning hypothesis branch.`,
        brief: node.brief,
        required_artifacts: node.required_artifacts,
        divergent_thinking: {
          root_question: rootQuestion,
          min_branches: config.min_branches || 3,
          active_tree: activeTree
        }
      }
    };
  }

  async validateGate(
    node: WorkflowNode,
    submission: StepSubmission,
    state: SessionState,
    _context: ExecutionContext
  ): Promise<GateResult> {
    const config = node.divergent_thinking || {};
    const minBranches = config.min_branches || 3;
    const tree = state.issue_trees[node.id];

    if (!tree) {
      return {
        passed: false,
        status: "FAIL",
        reason: `Divergent thinking node '${node.id}' requires an expanded Issue Tree. Call 'item_expand_issue_tree' first.`
      };
    }

    const nodeCount = Object.keys(tree.nodes).length;
    if (nodeCount < minBranches + 1) { // root + minBranches
      return {
        passed: false,
        status: "FAIL",
        reason: `Issue Tree has only ${nodeCount - 1} branches; requires at least ${minBranches} MECE branches to prevent greedy token selection.`
      };
    }

    // Check if at least one node is marked SELECTED
    const hasSelected = Object.values(tree.nodes).some(n => n.status === "SELECTED");
    if (!hasSelected) {
      return {
        passed: false,
        status: "FAIL",
        reason: "Issue Tree must designate at least one branch as 'SELECTED' with clear rationale."
      };
    }

    // Check if at least one node is marked PRUNED with rationale
    const hasPruned = Object.values(tree.nodes).some(n => n.status === "PRUNED" && !!n.prune_or_select_rationale);
    if (!hasPruned && nodeCount > 2) {
      return {
        passed: false,
        status: "FAIL",
        reason: "Issue Tree must document at least one 'PRUNED' inferior branch with explicit justification to confirm deliberate exploration."
      };
    }

    return { passed: true, status: "PASS", details: { tree_nodes: nodeCount, root_id: tree.root_id } };
  }
}
