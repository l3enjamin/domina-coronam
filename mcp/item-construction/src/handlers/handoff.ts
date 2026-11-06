import { existsSync } from "fs";
import { resolve } from "path";
import {
  NodeHandler,
  WorkflowNode,
  SessionState,
  ExecutionContext,
  GateResult,
  StepSubmission,
  NodeType,
  HandoffTarget
} from "../types";
import { interpolateTemplate } from "../engine/template";

export class HandoffHandler implements NodeHandler {
  readonly type: NodeType = "handoff";

  async evaluate(
    node: WorkflowNode,
    state: SessionState,
    context: ExecutionContext
  ) {
    const rawTarget = node.handoff_target || { skill_name: "unknown-skill" };

    const skillName = interpolateTemplate(rawTarget.skill_name, {
      ...state.variables,
      ...context.variables
    });

    const handoffArtifact = rawTarget.handoff_artifact
      ? interpolateTemplate(rawTarget.handoff_artifact, {
          ...state.variables,
          ...context.variables
        })
      : undefined;

    const fallbackInstructions = rawTarget.fallback_instructions
      ? interpolateTemplate(rawTarget.fallback_instructions, {
          ...state.variables,
          ...context.variables
        })
      : `Target skill '${skillName}' is not installed in the environment. Please perform the remaining steps manually or inform the user.`;

    // Check target workflow existence
    const potentialPaths = [
      rawTarget.workflow_path ? resolve(context.cwd, interpolateTemplate(rawTarget.workflow_path, { ...state.variables, ...context.variables })) : null,
      resolve(process.cwd(), `../Skills/${skillName}/workflow.yaml`),
      resolve(process.cwd(), `.agents/skills/${skillName}/workflow.yaml`),
      resolve(process.cwd(), `Skills/${skillName}/workflow.yaml`),
      resolve("/home/l3enjamin/專案/Machine Learning/Skills", `${skillName}/workflow.yaml`)
    ].filter((p): p is string => p !== null);

    let resolvedWorkflowPath: string | undefined;
    for (const p of potentialPaths) {
      if (existsSync(p)) {
        resolvedWorkflowPath = p;
        break;
      }
    }

    const handoff: HandoffTarget = {
      skill_name: skillName,
      workflow_path: resolvedWorkflowPath,
      intake_node: rawTarget.intake_node,
      handoff_artifact: handoffArtifact,
      fallback_instructions: fallbackInstructions
    };

    let prompt = "";
    if (resolvedWorkflowPath) {
      prompt = `=== SKILL HANDOFF ROUTE ===\n` +
        `BOUNDARY: Cross-domain write boundary reached.\n` +
        `NEXT ACTION: Complete current session, then sequentially initialize target skill '${skillName}'.\n` +
        `TARGET WORKFLOW: ${resolvedWorkflowPath}\n` +
        (handoffArtifact ? `HANDOFF ARTIFACT: ${handoffArtifact}\n` : "") +
        (rawTarget.intake_node ? `INTAKE NODE: ${rawTarget.intake_node}\n` : "") +
        `===========================\n` +
        `Please finalize current workflow step and proceed to start skill '${skillName}'.`;
    } else {
      prompt = `=== SKILL HANDOFF FALLBACK ===\n` +
        `TARGET SKILL UNAVAILABLE: '${skillName}' workflow.yaml was not found in standard paths.\n` +
        `FALLBACK INSTRUCTIONS:\n${fallbackInstructions}\n` +
        `==============================\n`;
    }

    return {
      actionResponse: {
        type: "handoff",
        session_id: state.session_id,
        node_id: node.id,
        prompt,
        handoff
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
