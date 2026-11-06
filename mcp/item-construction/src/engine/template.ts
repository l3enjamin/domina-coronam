/**
 * Simple Mustache-like template interpolator for prompt strings & paths.
 * Supports {{variable_name}} and {{inputs.key}} / {{variables.key}}.
 */
export function interpolateTemplate(
  template: string,
  variables: Record<string, unknown>
): string {
  if (!template) return "";
  
  return template.replace(/\{\{\s*([\w\.-]+)\s*\}\}/g, (_, key) => {
    const value = getNestedValue(variables, key);
    if (value === undefined || value === null) {
      return "";
    }
    if (typeof value === "object") {
      return JSON.stringify(value);
    }
    return String(value);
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
    current = current[part];
  }
  
  return current;
}
