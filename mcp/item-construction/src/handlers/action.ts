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
import { evaluateGate } from "../gates/evaluator";

export class ActionHandler implements NodeHandler {
  readonly type: NodeType = "action";

  async evaluate(
    node: WorkflowNode,
    state: SessionState,
    context: ExecutionContext
  ) {
    const interpolatedPrompt = interpolateTemplate(node.prompt || "", {
      ...state.variables,
      ...context.variables
    });

    let fullPrompt = "";

    if (node.brief) {
      const brief = node.brief;
      const purpose = interpolateTemplate(brief.purpose || "", { ...state.variables, ...context.variables });
      const inputFrom = brief.input_from ? interpolateTemplate(brief.input_from, { ...state.variables, ...context.variables }) : undefined;
      const inputStd = brief.input_standard ? interpolateTemplate(brief.input_standard, { ...state.variables, ...context.variables }) : undefined;
      const outputs = brief.output_artifacts ? brief.output_artifacts.map(o => interpolateTemplate(o, { ...state.variables, ...context.variables })).join(", ") : undefined;
      const criteria = brief.success_criteria ? brief.success_criteria.map((c, i) => `${i + 1}. ${interpolateTemplate(c, { ...state.variables, ...context.variables })}`).join("\n  ") : undefined;
      const budget = brief.effort_budget || "~1 A4 page context (~500 tokens)";

      fullPrompt += `=== WORKSTATION BRIEF ===\n`;
      fullPrompt += `PURPOSE (WHY): ${purpose}\n`;
      if (inputFrom || inputStd) {
        fullPrompt += `INPUT SOURCE (WHO): ${inputFrom || "Upstream step / user"}${inputStd ? ` | SCHEMA STANDARD: ${inputStd}` : ""}\n`;
      }
      if (outputs) {
        fullPrompt += `REQUIRED DELIVERABLES (WHAT): ${outputs}\n`;
      }
      if (criteria) {
        fullPrompt += `SUCCESS CRITERIA (DEFINITION OF SUCCESS):\n  ${criteria}\n`;
      }
      fullPrompt += `CONTEXT BUDGET: ${budget}\n`;
      fullPrompt += `=========================\n\n`;
    }

    fullPrompt += interpolatedPrompt;

    const required_artifacts = node.required_artifacts?.map(a => ({
      ...a,
      path: a.path ? interpolateTemplate(a.path, { ...state.variables, ...context.variables }) : undefined
    }));

    return {
      actionResponse: {
        type: "prompt",
        session_id: state.session_id,
        node_id: node.id,
        prompt: fullPrompt,
        brief: node.brief,
        required_artifacts,
        required_params: node.required_params
      }
    };
  }

  async validateGate(
    node: WorkflowNode,
    submission: StepSubmission,
    state: SessionState,
    context: ExecutionContext
  ): Promise<GateResult> {
    // Check gate if defined
    if (node.gate) {
      const gateResult = evaluateGate(node.gate, context);
      if (!gateResult.passed) {
        return gateResult;
      }
    }

    // Check required artifact files presence if specified
    if (node.required_artifacts) {
      for (const req of node.required_artifacts) {
        if (req.type === "file" && req.path) {
          const checkFileGate = { type: "file_exists" as const, path: req.path };
          const fileResult = evaluateGate(checkFileGate, context);
          if (!fileResult.passed) {
            return {
              passed: false,
              status: "FAIL",
              reason: `Required artifact file missing: ${req.path}`
            };
          }
        }
      }
    }

    return { passed: true, status: "PASS" };
  }
}
