import { GateDefinition, GateResult, ExecutionContext } from "../types";
import { checkFileExists } from "./file-exists";
import { checkCommand } from "./command-check";
import { checkScriptValidation } from "./script-validation";
import { checkJsonField } from "./json-field";

export function evaluateGate(
  gate: GateDefinition,
  context: ExecutionContext
): GateResult {
  switch (gate.type) {
    case "file_exists":
      return checkFileExists(gate, context);
    case "command_check":
      return checkCommand(gate, context);
    case "script_validation":
      return checkScriptValidation(gate, context);
    case "json_field":
      return checkJsonField(gate, context);
    default:
      return {
        passed: false,
        status: "FAIL",
        reason: `Unknown gate type: ${(gate as any).type}`
      };
  }
}
