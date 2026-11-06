import { readFileSync, existsSync } from "fs";
import { resolve } from "path";
import { GateDefinition, GateResult, ExecutionContext } from "../types";
import { interpolateTemplate } from "../engine/template";

export function checkJsonField(
  gate: GateDefinition,
  context: ExecutionContext
): GateResult {
  if (!gate.file || !gate.field) {
    return { passed: false, status: "FAIL", reason: "Missing file or field in json_field gate definition" };
  }

  const filePath = resolve(context.cwd, interpolateTemplate(gate.file, context.variables));
  if (!existsSync(filePath)) {
    return { passed: false, status: "FAIL", reason: `JSON file does not exist: ${filePath}` };
  }

  try {
    const content = readFileSync(filePath, "utf-8");
    const json = JSON.parse(content);
    const val = getNestedFieldValue(json, gate.field);

    const operator = gate.operator || "eq";
    let passed = false;

    switch (operator) {
      case "eq":
        passed = val === gate.value;
        break;
      case "neq":
        passed = val !== gate.value;
        break;
      case "is_true":
        passed = Boolean(val) === true;
        break;
      case "gte":
        passed = typeof val === "number" && val >= (gate.value as number);
        break;
      case "lte":
        passed = typeof val === "number" && val <= (gate.value as number);
        break;
      case "length_gte":
        passed = (Array.isArray(val) || typeof val === "string") && val.length >= (gate.value as number);
        break;
    }

    if (passed) {
      return { passed: true, status: "PASS", details: { fieldValue: val } };
    } else {
      return {
        passed: false,
        status: "FAIL",
        reason: `JSON field '${gate.field}' value (${JSON.stringify(val)}) failed operator '${operator}' comparison against (${JSON.stringify(gate.value)}).`
      };
    }
  } catch (err: any) {
    return { passed: false, status: "FAIL", reason: `Error reading/parsing JSON file: ${err.message}` };
  }
}

function getNestedFieldValue(obj: any, path: string): any {
  const parts = path.split(".");
  let curr = obj;
  for (const part of parts) {
    if (curr === null || curr === undefined) return undefined;
    curr = curr[part];
  }
  return curr;
}
