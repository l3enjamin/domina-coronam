import {
  NodeHandler,
  WorkflowNode,
  SessionState,
  ExecutionContext,
  GateResult,
  StepSubmission,
  NodeType,
  BranchState
} from "../types";

export class ParallelExecutionHandler implements NodeHandler {
  readonly type: NodeType = "parallel_execution";

  async evaluate(
    node: WorkflowNode,
    state: SessionState,
    _context: ExecutionContext
  ) {
    if (!node.branches || Object.keys(node.branches).length === 0) {
      throw new Error(`Parallel execution node '${node.id}' has no branches defined.`);
    }

    // Check if all spawned branches have already completed
    const allBranchesExist = Object.keys(node.branches).every(bId => !!state.branches[bId]);
    if (allBranchesExist) {
      const allBranchesCompleted = Object.keys(node.branches).every(
        bId => state.branches[bId]?.status === "COMPLETED"
      );

      if (allBranchesCompleted) {
        const nextNode = node.join || node.on_success || "COMPLETED";
        return {
          transition: nextNode
        };
      }
    }

    const branchInfos: Array<{ branch_id: string; first_node: string; prompt?: string }> = [];

    for (const [branchId, branchDef] of Object.entries(node.branches)) {
      // Create BranchState if it doesn't exist yet
      if (!state.branches[branchId]) {
        const newBranch: BranchState = {
          branch_id: branchId,
          parent_node: node.id,
          join_node: node.join || node.on_success || "",
          cursor: {
            current_node: branchDef.first_node,
            status: "ACTIVE"
          },
          status: "ACTIVE",
          artifacts: {}
        };
        state.branches[branchId] = newBranch;
      }

      branchInfos.push({
        branch_id: branchId,
        first_node: branchDef.first_node
      });
    }

    return {
      actionResponse: {
        type: "fork",
        session_id: state.session_id,
        node_id: node.id,
        branches: branchInfos
      }
    };
  }

  async validateGate(
    _node: WorkflowNode,
    _submission: StepSubmission,
    _state: SessionState,
    _context: ExecutionContext
  ): Promise<GateResult> {
    return { passed: true, status: "PASS" };
  }
}
