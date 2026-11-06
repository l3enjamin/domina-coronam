import { writeFileSync, readFileSync, existsSync, unlinkSync } from "fs";
import { resolve } from "path";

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
    while (existsSync(this.lockPath)) {
      if (Date.now() - start > timeoutMs) {
        // Break stale lock if expired (older than 10s)
        try {
          const lockTime = parseInt(readFileSync(this.lockPath, "utf-8"), 10);
          if (Date.now() - lockTime > 10000) {
            unlinkSync(this.lockPath);
            break;
          }
        } catch {
          // ignore
        }
        throw new Error(`Timeout acquiring lock for state file at ${this.lockPath}`);
      }
      // Sleep 50ms synchronously
      const end = Date.now() + 50;
      while (Date.now() < end) {}
    }

    try {
      writeFileSync(this.lockPath, String(Date.now()), { flag: "wx" });
    } catch {
      // Retry once if race condition
      this.acquire(timeoutMs);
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
