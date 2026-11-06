import {
  NodeHandler,
  WorkflowNode,
  SessionState,
  ExecutionContext,
  GateResult,
  StepSubmission,
  NodeType
} from "../types";
import { evaluateGate } from "../gates/evaluator";

export class DifferentialTrackHandler implements NodeHandler {
  readonly type: NodeType = "differential_track";

  async evaluate(
    node: WorkflowNode,
    state: SessionState,
    context: ExecutionContext
  ) {
    if (!node.conditions || node.conditions.length === 0) {
      throw new Error(`Differential track node '${node.id}' has no conditions defined.`);
    }

    let selectedNext: string | undefined;

    for (const cond of node.conditions) {
      if (cond.default) {
        selectedNext = cond.next;
        break;
      }
      if (cond.check) {
        const result = evaluateGate(cond.check, context);
        if (result.passed) {
          selectedNext = cond.next;
          break;
        }
      }
    }

    if (!selectedNext) {
      // Fall back to on_success if defined, or throw
      selectedNext = node.on_success;
    }

    if (!selectedNext) {
      throw new Error(`Differential track node '${node.id}' failed to match any condition and no default/on_success was specified.`);
    }

    return {
      transition: selectedNext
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
