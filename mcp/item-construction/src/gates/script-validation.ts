import { execSync } from "child_process";
import { GateDefinition, GateResult, ExecutionContext } from "../types";
import { interpolateTemplate } from "../engine/template";

export function checkScriptValidation(
  gate: GateDefinition,
  context: ExecutionContext
): GateResult {
  const rawScript = gate.script || gate.command;
  if (!rawScript) {
    return { passed: false, status: "FAIL", reason: "Missing script command in script_validation gate definition" };
  }

  let scriptCmd: string;
  try {
    scriptCmd = interpolateTemplate(rawScript, context.variables, { shell: true, strict: true });
  } catch (err: any) {
    return { passed: false, status: "FAIL", reason: `Script validation rejected: ${err.message || String(err)}` };
  }

  try {
    const stdout = execSync(scriptCmd, {
      cwd: context.cwd,
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 60000,
      maxBuffer: 1024 * 1024
    }).trim();

    return { passed: true, status: "PASS", details: { output: stdout } };
  } catch (err: any) {
    const stderr = err.stderr ? String(err.stderr) : err.message;
    return {
      passed: false,
      status: "FAIL",
      reason: `Validation script failed with non-zero exit code: ${stderr}`
    };
  }
}
