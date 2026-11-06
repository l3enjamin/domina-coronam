import { execSync } from "child_process";
import { GateDefinition, GateResult, ExecutionContext } from "../types";
import { interpolateTemplate } from "../engine/template";

export function checkCommand(
  gate: GateDefinition,
  context: ExecutionContext
): GateResult {
  const rawCommand = gate.command;
  if (!rawCommand) {
    return { passed: false, status: "FAIL", reason: "Missing command in command_check gate definition" };
  }

  const command = interpolateTemplate(rawCommand, context.variables);

  try {
    const stdout = execSync(command, {
      cwd: context.cwd,
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 30000
    }).trim();

    if (gate.expect_gte !== undefined) {
      const numVal = parseInt(stdout, 10);
      if (isNaN(numVal) || numVal < gate.expect_gte) {
        return {
          passed: false,
          status: "FAIL",
          reason: `Command output count (${numVal}) is less than expected minimum (${gate.expect_gte}).`
        };
      }
    }

    return { passed: true, status: "PASS", details: { stdout } };
  } catch (err: any) {
    return {
      passed: false,
      status: "FAIL",
      reason: `Command check failed: ${err.message || String(err)}`
    };
  }
}
