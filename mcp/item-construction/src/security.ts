import { existsSync, realpathSync } from "fs";
import { dirname, isAbsolute, relative, resolve, sep } from "path";

const SESSION_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/;
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

export function assertSafeSessionId(sessionId: string): string {
  if (typeof sessionId !== "string" || !SESSION_ID_PATTERN.test(sessionId)) {
    throw new Error(
      `Invalid session_id '${String(sessionId)}': use 1-64 characters of letters, digits, '_', '-' or '.', starting with a letter or digit.`
    );
  }
  return sessionId;
}

export function isForbiddenKey(key: string): boolean {
  return FORBIDDEN_KEYS.has(key);
}

export function getWorkspaceRoot(): string {
  return resolve(process.env.ITEM_CONSTRUCTION_ROOT || process.cwd());
}

function resolveWithExistingRealpath(target: string): string {
  const abs = resolve(target);
  if (existsSync(abs)) {
    return realpathSync(abs);
  }
  const parent = dirname(abs);
  if (parent === abs) {
    return abs;
  }
  return resolve(resolveWithExistingRealpath(parent), abs.slice(parent.length + (parent.endsWith(sep) ? 0 : 1)));
}

export function assertWithin(root: string, target: string, label: string): string {
  const realRoot = resolveWithExistingRealpath(root);
  const absTarget = resolve(target);
  const realTarget = resolveWithExistingRealpath(absTarget);
  const rel = relative(realRoot, realTarget);
  if (rel === ".." || rel.startsWith(".." + sep) || isAbsolute(rel)) {
    throw new Error(
      `${label} '${absTarget}' is outside the workspace root '${realRoot}'. Set ITEM_CONSTRUCTION_ROOT to widen the root deliberately.`
    );
  }
  return absTarget;
}

export function shellQuote(value: string): string {
  if (process.platform === "win32") {
    throw new Error("Shell-quoted template interpolation is only supported on POSIX shells.");
  }
  return "'" + value.replace(/'/g, "'\\''") + "'";
}
