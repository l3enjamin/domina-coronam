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

export class CheckpointHandler implements NodeHandler {
  readonly type: NodeType = "checkpoint";

  async evaluate(
    node: WorkflowNode,
    state: SessionState,
    context: ExecutionContext
  ) {
    // 1. Check if required parallel branches have completed
    const requiredBranches = node.requires_branches || [];
    const pendingBranches: string[] = [];

    for (const bId of requiredBranches) {
      const branchState = state.branches[bId];
      if (!branchState || branchState.status !== "COMPLETED") {
        pendingBranches.push(bId);
      }
    }

    if (pendingBranches.length > 0) {
      return {
        actionResponse: {
          type: "waiting",
          session_id: state.session_id,
          node_id: node.id,
          reason: `Waiting for ${pendingBranches.length} parallel branches to complete.`,
          pending_branches: pendingBranches
        }
      };
    }

    // 2. Check if already approved
    if (state.approvals[node.id]?.approved) {
      return {
        transition: node.on_approval || node.on_success || "COMPLETED"
      };
    }

    // 3. Otherwise return review request
    const reviewPrompt = interpolateTemplate(
      node.review_prompt || node.prompt || "Checkpoint review required. Please inspect artifacts and parameters.",
      { ...state.variables, ...context.variables }
    );

    return {
      actionResponse: {
        type: "review",
        session_id: state.session_id,
        checkpoint_id: node.id,
        review_prompt: reviewPrompt,
        required_params: node.required_params
      }
    };
  }

  async validateGate(
    node: WorkflowNode,
    submission: StepSubmission,
    state: SessionState,
    _context: ExecutionContext
  ): Promise<GateResult> {
    const approval = state.approvals[node.id];
    if (!approval || !approval.approved) {
      return {
        passed: false,
        status: "FAIL",
        reason: `Checkpoint '${node.id}' has not been approved.`
      };
    }
    return { passed: true, status: "PASS" };
  }
}
