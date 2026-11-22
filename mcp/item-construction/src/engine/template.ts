import { isForbiddenKey, shellQuote } from "../security";

export interface InterpolateOptions {
  /** Single-quote every interpolated value so it is inert inside a POSIX shell command. */
  shell?: boolean;
  /** Throw on undefined/null variables instead of silently substituting an empty string. */
  strict?: boolean;
}

/**
 * Simple Mustache-like template interpolator for prompt strings & paths.
 * Supports {{variable_name}} and {{inputs.key}} / {{variables.key}}.
 */
export function interpolateTemplate(
  template: string,
  variables: Record<string, unknown>,
  options: InterpolateOptions = {}
): string {
  if (!template) return "";

  return template.replace(/\{\{\s*([\w\.-]+)\s*\}\}/g, (_, key) => {
    const value = getNestedValue(variables, key);
    if (value === undefined || value === null) {
      if (options.strict) {
        throw new Error(`Template variable '${key}' is not defined.`);
      }
      return "";
    }
    const text = typeof value === "object" ? JSON.stringify(value) : String(value);
    return options.shell ? shellQuote(text) : text;
  });
}

function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
  const parts = path.split(".");
  let current: any = obj;

  for (const part of parts) {
    if (current === null || current === undefined) {
      return undefined;
    }
    // Handle 'inputs.x' or 'variables.x' aliases
    if ((part === "inputs" || part === "variables") && current === obj) {
      continue;
    }
    if (isForbiddenKey(part)) {
      return undefined;
    }
    if (typeof current !== "object" || !Object.prototype.hasOwnProperty.call(current, part)) {
      return undefined;
    }
    current = current[part];
  }

  return current;
}
