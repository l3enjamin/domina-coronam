import {
  WorkflowDefinition,
  SessionState,
  ActionResponse,
  StepSubmission,
  GateResult,
  ExecutionContext
} from "../types";
import { parseWorkflowScaffold } from "../scaffold/parser";
import { StateManager } from "../state/state-manager";
import { defaultRegistry, NodeHandlerRegistry } from "./registry";

export class ExecutionEngine {
  private stateManager: StateManager;
  private registry: NodeHandlerRegistry;

  constructor(stateManager?: StateManager, registry?: NodeHandlerRegistry) {
    this.stateManager = stateManager || new StateManager();
    this.registry = registry || defaultRegistry;
  }

  initSession(
    sessionId: string,
    scaffoldPath: string,
    initialVars: Record<string, unknown> = {},
    customDir?: string,
    gitignore = false
  ): SessionState {
    const workflow = parseWorkflowScaffold(scaffoldPath);
    return this.stateManager.initSession(
      sessionId,
      workflow,
      scaffoldPath,
      initialVars,
      customDir,
      gitignore
    );
  }

  loadSession(sessionId: string, customDir?: string): SessionState {
    return this.stateManager.loadState(sessionId, customDir);
  }

  async getNextAction(
    sessionId: string,
    branchId?: string,
    agentId?: string,
    customDir?: string
  ): Promise<ActionResponse> {
    const state = this.stateManager.loadState(sessionId, customDir);
    const workflow = parseWorkflowScaffold(state.scaffold_path);
    const context: ExecutionContext = {
      cwd: state.config.state_dir,
      variables: state.variables
    };

    // Determine target node & cursor
    let targetNodeId: string | null = null;
    let targetCursor = state.cursor;

    if (branchId && state.branches[branchId]) {
      targetCursor = state.branches[branchId].cursor;
      targetNodeId = targetCursor.current_node;
      if (agentId) {
        state.branches[branchId].agent_id = agentId;
      }
    } else {
      targetNodeId = state.cursor.current_node;
      if (agentId) {
        state.cursor.agent_id = agentId;
      }
    }

    if (!targetNodeId || targetNodeId === "COMPLETED") {
      state.status = "COMPLETED";
      this.stateManager.saveState(state);
      return {
        type: "completed",
        session_id: sessionId,
        summary: `Workflow '${state.workflow_name}' has completed all steps.`
      };
    }

    const node = workflow.nodes[targetNodeId];
    if (!node) {
      throw new Error(`Current node '${targetNodeId}' not found in workflow definition.`);
    }

    const handler = this.registry.get(node.type);
    const evalResult = await handler.evaluate(node, state, context);

    // If deterministic transition (e.g. differential track)
    if (evalResult.transition) {
      this.stateManager.recordExecution(
        state,
        targetNodeId,
        "SKIPPED",
        branchId,
        agentId,
        { autoTransitionTo: evalResult.transition }
      );

      if (branchId && state.branches[branchId]) {
        state.branches[branchId].cursor.current_node = evalResult.transition;
      } else {
        state.cursor.current_node = evalResult.transition;
      }

      this.stateManager.saveState(state);
      // Recursively step to next action
      return this.getNextAction(sessionId, branchId, agentId, customDir);
    }

    if (evalResult.actionResponse) {
      this.stateManager.recordExecution(
        state,
        targetNodeId,
        "PROMPTED",
        branchId,
        agentId
      );
      this.stateManager.saveState(state);

      return {
        session_id: sessionId,
        node_id: targetNodeId,
        branch_id: branchId,
        ...evalResult.actionResponse
      } as ActionResponse;
    }

    throw new Error(`Node evaluation for '${targetNodeId}' produced neither action response nor transition.`);
  }

  async submitResult(
    submission: StepSubmission,
    customDir?: string
  ): Promise<{ gateResult: GateResult; nextAction?: ActionResponse }> {
    const state = this.stateManager.loadState(submission.session_id, customDir);
    const workflow = parseWorkflowScaffold(state.scaffold_path);
    const node = workflow.nodes[submission.node_id];

    if (!node) {
      throw new Error(`Node '${submission.node_id}' not found in workflow.`);
    }

    const context: ExecutionContext = {
      cwd: state.config.state_dir,
      variables: { ...state.variables, ...submission.params }
    };

    // Store submitted parameters into session variables
    if (submission.params) {
      Object.assign(state.variables, submission.params);
    }

    // Store submitted artifacts
    if (submission.artifacts) {
      for (const art of submission.artifacts) {
        this.stateManager.recordArtifact(
          state,
          submission.node_id,
          art.id,
          art.type,
          art.path,
          art.value,
          submission.branch_id,
          submission.agent_id
        );
      }
    }

    const handler = this.registry.get(node.type);
    const gateResult = await handler.validateGate(node, submission, state, context);

    if (gateResult.passed) {
      this.stateManager.recordExecution(
        state,
        submission.node_id,
        "GATE_PASS",
        submission.branch_id,
        submission.agent_id,
        gateResult.details as Record<string, unknown>
      );

      // Advance cursor
      const nextNode = node.on_success || "COMPLETED";

      if (submission.branch_id && state.branches[submission.branch_id]) {
        if (nextNode === "BRANCH_COMPLETE" || nextNode === "COMPLETED") {
          state.branches[submission.branch_id].status = "COMPLETED";
          state.branches[submission.branch_id].cursor.status = "COMPLETED";
          state.branches[submission.branch_id].cursor.current_node = null;
        } else {
          state.branches[submission.branch_id].cursor.current_node = nextNode;
        }
      } else {
        state.cursor.current_node = nextNode;
        if (nextNode === "COMPLETED") {
          state.status = "COMPLETED";
          state.cursor.status = "COMPLETED";
        }
      }

      this.stateManager.saveState(state);

      // Fetch next action automatically
      const nextAction = await this.getNextAction(
        submission.session_id,
        submission.branch_id,
        submission.agent_id,
        customDir
      );

      return { gateResult, nextAction };
    } else {
      this.stateManager.recordExecution(
        state,
        submission.node_id,
        "GATE_FAIL",
        submission.branch_id,
        submission.agent_id,
        { reason: gateResult.reason }
      );
      this.stateManager.saveState(state);
      return { gateResult };
    }
  }

  approveCheckpoint(
    sessionId: string,
    checkpointId: string,
    approved: boolean,
    approvedBy: string,
    notes?: string,
    customDir?: string
  ): SessionState {
    const state = this.stateManager.loadState(sessionId, customDir);
    this.stateManager.recordApproval(state, checkpointId, approved, approvedBy, notes);

    const workflow = parseWorkflowScaffold(state.scaffold_path);
    const node = workflow.nodes[checkpointId];

    if (node) {
      const nextNode = approved ? (node.on_approval || node.on_success || "COMPLETED") : (node.on_rejection || node.on_failure || checkpointId);
      state.cursor.current_node = nextNode;
      if (nextNode === "COMPLETED") {
        state.status = "COMPLETED";
      }
    }

    this.stateManager.saveState(state);
    return state;
  }

  claimBranch(
    sessionId: string,
    branchId: string,
    agentId: string,
    customDir?: string
  ): BranchState {
    const state = this.stateManager.loadState(sessionId, customDir);
    const branch = state.branches[branchId];
    if (!branch) {
      throw new Error(`Branch '${branchId}' does not exist in session '${sessionId}'.`);
    }

    branch.agent_id = agentId;
    branch.status = "ACTIVE";
    this.stateManager.saveState(state);
    return branch;
  }

  expandIssueTree(
    sessionId: string,
    nodeId: string,
    rootStatement: string,
    nodesToAdd: any[],
    customDir?: string
  ) {
    const state = this.stateManager.loadState(sessionId, customDir);
    const tree = this.stateManager.expandIssueTree(state, nodeId, rootStatement, nodesToAdd);
    this.stateManager.saveState(state);
    return tree;
  }

  recordDecision(
    sessionId: string,
    record: any,
    customDir?: string
  ) {
    const state = this.stateManager.loadState(sessionId, customDir);
    this.stateManager.recordDecision(state, record);
    this.stateManager.saveState(state);
    return record;
  }
}
