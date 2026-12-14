import { existsSync } from "fs";
import { delimiter, dirname, resolve } from "path";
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
import { getWorkspaceRoot } from "../security";

const SAFE_SKILL_NAME = /^[A-Za-z0-9][A-Za-z0-9_.-]*$/;

export class HandoffHandler implements NodeHandler {
  readonly type: NodeType = "handoff";

  async evaluate(
    node: WorkflowNode,
    state: SessionState,
    context: ExecutionContext
  ) {
    const rawTarget = node.handoff_target || { skill_name: "unknown-skill" };
    const vars = { ...state.variables, ...context.variables };

    const skillName = interpolateTemplate(rawTarget.skill_name, vars);

    const handoffArtifact = rawTarget.handoff_artifact
      ? interpolateTemplate(rawTarget.handoff_artifact, vars)
      : undefined;

    const fallbackInstructions = rawTarget.fallback_instructions
      ? interpolateTemplate(rawTarget.fallback_instructions, vars)
      : `Target skill '${skillName}' is not installed in the environment. Please perform the remaining steps manually or inform the user.`;

    // Check target workflow existence
    const potentialPaths: string[] = [];
    if (rawTarget.workflow_path) {
      // A relative workflow_path is tried against the scaffold's own directory first,
      // then the workspace root, then the session state directory (legacy behaviour).
      const rel = interpolateTemplate(rawTarget.workflow_path, vars);
      for (const base of [dirname(state.scaffold_path), getWorkspaceRoot(), context.cwd]) {
        potentialPaths.push(resolve(base, rel));
      }
    }
    // Only build skill-name based paths from a name that cannot traverse directories.
    if (SAFE_SKILL_NAME.test(skillName)) {
      potentialPaths.push(
        resolve(process.cwd(), `../Skills/${skillName}/workflow.yaml`),
        resolve(process.cwd(), `.agents/skills/${skillName}/workflow.yaml`),
        resolve(process.cwd(), `Skills/${skillName}/workflow.yaml`)
      );
      // Extra skill roots are opt-in via ITEM_CONSTRUCTION_SKILLS_DIRS (path-delimiter separated).
      for (const dir of (process.env.ITEM_CONSTRUCTION_SKILLS_DIRS || "").split(delimiter).filter(Boolean)) {
        potentialPaths.push(resolve(dir, skillName, "workflow.yaml"));
      }
    }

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
