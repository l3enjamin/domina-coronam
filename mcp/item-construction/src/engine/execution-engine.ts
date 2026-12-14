import {
  SessionState,
  ActionResponse,
  StepSubmission,
  GateResult,
  ExecutionContext,
  BranchState,
  WorkflowDefinition
} from "../types";
import { parseWorkflowScaffold } from "../scaffold/parser";
import { StateManager } from "../state/state-manager";
import { defaultRegistry, NodeHandlerRegistry } from "./registry";
import { isForbiddenKey } from "../security";

const MAX_AUTO_TRANSITIONS = 50;
const AUTO_ONLY_NODE_TYPES = new Set(["parallel_execution", "differential_track"]);

export class ExecutionEngine {
  private stateManager: StateManager;
  private registry: NodeHandlerRegistry;

  constructor(stateManager?: StateManager, registry?: NodeHandlerRegistry) {
    this.stateManager = stateManager || new StateManager();
    this.registry = registry || defaultRegistry;
  }

  /**
   * Moves the main cursor. Entering a parallel_execution node always starts a fresh
   * fan-out: branch state left over from an earlier pass (for example after a
   * checkpoint rejection loops back to the fork) is discarded so the branches really re-run.
   */
  private moveMainCursor(state: SessionState, workflow: WorkflowDefinition, nodeId: string): void {
    const target = workflow.nodes[nodeId];
    if (target?.type === "parallel_execution" && target.branches) {
      for (const bId of Object.keys(target.branches)) {
        delete state.branches[bId];
      }
    }
    state.cursor.current_node = nodeId;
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
    customDir?: string,
    depth = 0
  ): Promise<ActionResponse> {
    if (depth > MAX_AUTO_TRANSITIONS) {
      throw new Error(
        `Exceeded ${MAX_AUTO_TRANSITIONS} automatic transitions in session '${sessionId}'; the workflow probably contains a cycle of differential_track nodes.`
      );
    }

    const state = this.stateManager.loadState(sessionId, customDir);
    const workflow = parseWorkflowScaffold(state.scaffold_path);
    const context: ExecutionContext = {
      cwd: state.config.state_dir,
      variables: state.variables
    };

    let targetNodeId: string | null = null;

    if (branchId) {
      const branch = state.branches[branchId];
      if (!branch) {
        throw new Error(`Branch '${branchId}' does not exist in session '${sessionId}'.`);
      }
      targetNodeId = branch.cursor.current_node;
      if (!targetNodeId || targetNodeId === "COMPLETED") {
        // A finished branch must never mark the whole session as completed.
        return {
          type: "completed",
          session_id: sessionId,
          branch_id: branchId,
          summary: `Branch '${branchId}' has completed all of its steps.`
        };
      }
      if (agentId && !branch.agent_id) {
        branch.agent_id = agentId;
      }
    } else {
      targetNodeId = state.cursor.current_node;
      if (agentId) {
        state.cursor.agent_id = agentId;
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

      if (branchId) {
        state.branches[branchId].cursor.current_node = evalResult.transition;
      } else {
        this.moveMainCursor(state, workflow, evalResult.transition);
      }

      this.stateManager.saveState(state);
      // Recursively step to next action
      return this.getNextAction(sessionId, branchId, agentId, customDir, depth + 1);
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
    if (state.status === "COMPLETED") {
      throw new Error(`Session '${submission.session_id}' is already completed.`);
    }

    const workflow = parseWorkflowScaffold(state.scaffold_path);
    const node = workflow.nodes[submission.node_id];

    if (!node) {
      throw new Error(`Node '${submission.node_id}' not found in workflow.`);
    }
    if (AUTO_ONLY_NODE_TYPES.has(node.type)) {
      throw new Error(`Node '${node.id}' is of type '${node.type}', which is evaluated automatically and cannot be submitted.`);
    }

    // The submission must target the node the cursor is actually on.
    let activeNodeId: string | null;
    if (submission.branch_id) {
      const branch = state.branches[submission.branch_id];
      if (!branch) {
        throw new Error(`Branch '${submission.branch_id}' does not exist in session '${submission.session_id}'.`);
      }
      if (branch.agent_id && branch.agent_id !== submission.agent_id) {
        throw new Error(`Branch '${submission.branch_id}' is claimed by '${branch.agent_id}', not '${submission.agent_id ?? "unidentified"}'.`);
      }
      activeNodeId = branch.cursor.current_node;
    } else {
      activeNodeId = state.cursor.current_node;
    }
    if (activeNodeId !== submission.node_id) {
      throw new Error(
        `Node '${submission.node_id}' is not the active node (active: '${activeNodeId ?? "none"}').`
      );
    }

    // Submitted params may add new variables, but may not silently overwrite
    // existing session variables unless the node declares them in required_params.
    const params = submission.params ?? {};
    const declared = new Set((node.required_params ?? []).map(p => p.name));
    for (const key of Object.keys(params)) {
      if (isForbiddenKey(key)) {
        throw new Error(`Parameter name '${key}' is not allowed.`);
      }
      if (Object.prototype.hasOwnProperty.call(state.variables, key) && !declared.has(key)) {
        throw new Error(
          `Parameter '${key}' already exists as a session variable and is not declared in required_params of node '${node.id}'.`
        );
      }
    }

    const context: ExecutionContext = {
      cwd: state.config.state_dir,
      variables: { ...state.variables, ...params }
    };

    const handler = this.registry.get(node.type);
    const gateResult = await handler.validateGate(node, submission, state, context);

    if (gateResult.passed) {
      // Only commit params and artifacts once the gate has passed.
      Object.assign(state.variables, params);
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

      if (submission.branch_id) {
        const branch = state.branches[submission.branch_id];
        if (!branch.agent_id && submission.agent_id) {
          branch.agent_id = submission.agent_id;
        }
        if (nextNode === "BRANCH_COMPLETE" || nextNode === "COMPLETED") {
          branch.status = "COMPLETED";
          branch.cursor.status = "COMPLETED";
          branch.cursor.current_node = null;

          const parentNode = workflow.nodes[branch.parent_node];
          const siblingIds = Object.keys(parentNode?.branches ?? {});
          if (
            state.cursor.current_node === branch.parent_node &&
            siblingIds.length > 0 &&
            siblingIds.every(id => state.branches[id]?.status === "COMPLETED")
          ) {
            this.moveMainCursor(state, workflow, branch.join_node || parentNode?.on_success || "COMPLETED");
          }
        } else {
          branch.cursor.current_node = nextNode;
        }
      } else {
        this.moveMainCursor(state, workflow, nextNode);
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
    if (state.status === "COMPLETED") {
      throw new Error(`Session '${sessionId}' is already completed.`);
    }

    const workflow = parseWorkflowScaffold(state.scaffold_path);
    const node = workflow.nodes[checkpointId];
    if (!node || node.type !== "checkpoint") {
      throw new Error(`'${checkpointId}' is not a checkpoint node in this workflow.`);
    }
    if (state.cursor.current_node !== checkpointId) {
      throw new Error(
        `Checkpoint '${checkpointId}' is not the active node (active: '${state.cursor.current_node ?? "none"}').`
      );
    }

    const pending = (node.requires_branches || []).filter(
      bId => state.branches[bId]?.status !== "COMPLETED"
    );
    if (pending.length > 0) {
      throw new Error(`Checkpoint '${checkpointId}' is still waiting for branches: ${pending.join(", ")}.`);
    }

    this.stateManager.recordApproval(state, checkpointId, approved, approvedBy, notes);

    const nextNode = approved
      ? (node.on_approval || node.on_success || "COMPLETED")
      : (node.on_rejection || node.on_failure || checkpointId);
    this.moveMainCursor(state, workflow, nextNode);
    if (nextNode === "COMPLETED") {
      state.status = "COMPLETED";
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
    if (branch.status === "COMPLETED") {
      throw new Error(`Branch '${branchId}' is already completed.`);
    }
    if (branch.agent_id && branch.agent_id !== agentId) {
      throw new Error(`Branch '${branchId}' is already claimed by '${branch.agent_id}'.`);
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
