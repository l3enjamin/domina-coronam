import { existsSync } from "fs";
import { resolve } from "path";
import { GateDefinition, GateResult, ExecutionContext } from "../types";
import { interpolateTemplate } from "../engine/template";

export function checkFileExists(
  gate: GateDefinition,
  context: ExecutionContext
): GateResult {
  const relPath = gate.path || gate.file;
  if (!relPath) {
    return { passed: false, status: "FAIL", reason: "Missing path/file in file_exists gate definition" };
  }

  const targetPath = resolve(context.cwd, interpolateTemplate(relPath, context.variables));
  const exists = existsSync(targetPath);

  if (exists) {
    return { passed: true, status: "PASS", details: { path: targetPath } };
  } else {
    return {
      passed: false,
      status: "FAIL",
      reason: `Required file or directory does not exist: ${targetPath}`
    };
  }
}
