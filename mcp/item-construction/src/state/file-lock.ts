import { writeFileSync, readFileSync, existsSync, unlinkSync } from "fs";
import { resolve } from "path";

const STALE_LOCK_MS = 10000;

function sleepSync(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

/**
 * Basic file-level advisory lock helper for state writes.
 */
export class FileLock {
  private lockPath: string;

  constructor(targetDir: string) {
    this.lockPath = resolve(targetDir, ".lock");
  }

  acquire(timeoutMs = 5000): void {
    const start = Date.now();
    let brokeStale = false;
    for (;;) {
      try {
        writeFileSync(this.lockPath, String(Date.now()), { flag: "wx" });
        return;
      } catch (err: any) {
        if (err?.code !== "EEXIST") throw err;
      }

      if (Date.now() - start > timeoutMs) {
        if (!brokeStale && this.isStale()) {
          brokeStale = true;
          try {
            unlinkSync(this.lockPath);
          } catch (err: any) {
            if (err?.code !== "ENOENT") throw err;
          }
          continue;
        }
        throw new Error(`Timeout acquiring lock for state file at ${this.lockPath}`);
      }
      sleepSync(50);
    }
  }

  private isStale(): boolean {
    try {
      const lockTime = parseInt(readFileSync(this.lockPath, "utf-8"), 10);
      return Number.isFinite(lockTime) && Date.now() - lockTime > STALE_LOCK_MS;
    } catch {
      return false;
    }
  }

  release(): void {
    if (existsSync(this.lockPath)) {
      try {
        unlinkSync(this.lockPath);
      } catch {
        // ignore
      }
    }
  }
}
