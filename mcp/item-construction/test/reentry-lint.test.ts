import { describe, expect, test, beforeAll, afterAll } from "bun:test";
import { mkdirSync, rmSync, writeFileSync } from "fs";
import { dirname, resolve } from "path";
import { ExecutionEngine } from "../src/engine/execution-engine";
import { parseWorkflowScaffold } from "../src/scaffold/parser";

// Run via `bun test` from the package directory so TEST_DIR is inside the workspace root.
const TEST_DIR = resolve(__dirname, "../tmp_test_reentry");
const dirFor = (id: string) => resolve(TEST_DIR, ".agents/items", id);

function write(rel: string, content: string): string {
  const p = resolve(TEST_DIR, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, content, "utf-8");
  return p;
}

const PARALLEL_NODES = `
  node_a:
    type: action
    title: "A"
    prompt: "A"
    on_success: BRANCH_COMPLETE
  node_b:
    type: action
    title: "B"
    prompt: "B"
    on_success: BRANCH_COMPLETE
`;

let REENTRY = "";
let BAD_TYPE = "";
let BAD_JOIN = "";
let BAD_REJECT = "";
let BAD_BRANCH_REF = "";
let HANDOFF_REL = "";
let HANDOFF_ROOT = "";

beforeAll(() => {
  mkdirSync(TEST_DIR, { recursive: true });

  REENTRY = write("reentry.yaml", `
name: reentry
version: "1.0.0"
initial_node: fork
nodes:
  fork:
    type: parallel_execution
    title: "Fork"
    branches:
      branch_a:
        first_node: node_a
      branch_b:
        first_node: node_b
    join: review
${PARALLEL_NODES}
  review:
    type: checkpoint
    title: "Review"
    requires_branches:
      - branch_a
      - branch_b
    on_approval: COMPLETED
    on_rejection: fork
`);

  BAD_TYPE = write("bad-type.yaml", `
name: bad-type
version: "1.0.0"
initial_node: a
nodes:
  a:
    type: review
    title: "A"
    on_success: COMPLETED
`);

  BAD_JOIN = write("bad-join.yaml", `
name: bad-join
version: "1.0.0"
initial_node: fork
nodes:
  fork:
    type: parallel_execution
    title: "Fork"
    branches:
      branch_a:
        first_node: node_a
      branch_b:
        first_node: node_b
    join: nowhere
${PARALLEL_NODES}
`);

  BAD_REJECT = write("bad-reject.yaml", `
name: bad-reject
version: "1.0.0"
initial_node: review
nodes:
  review:
    type: checkpoint
    title: "Review"
    on_approval: COMPLETED
    on_rejection: nowhere
`);

  BAD_BRANCH_REF = write("bad-branch-ref.yaml", `
name: bad-branch-ref
version: "1.0.0"
initial_node: review
nodes:
  review:
    type: checkpoint
    title: "Review"
    requires_branches:
      - ghost
    on_approval: COMPLETED
`);

  write("skills/target/workflow.yaml", `
name: target
version: "1.0.0"
initial_node: only
nodes:
  only:
    type: action
    title: "Only"
    prompt: "x"
    on_success: COMPLETED
`);

  HANDOFF_REL = write("skills/src/workflow.yaml", `
name: handoff-rel
version: "1.0.0"
initial_node: go
nodes:
  go:
    type: handoff
    title: "Go"
    handoff_target:
      skill_name: target
      workflow_path: "../target/workflow.yaml"
    on_success: COMPLETED
`);

  HANDOFF_ROOT = write("skills/src2/workflow.yaml", `
name: handoff-root
version: "1.0.0"
initial_node: go
nodes:
  go:
    type: handoff
    title: "Go"
    handoff_target:
      skill_name: target
      workflow_path: "skills/target/workflow.yaml"
    on_success: COMPLETED
`);
});

afterAll(() => {
  rmSync(TEST_DIR, { recursive: true, force: true });
});

describe("workflow validator", () => {
  test("rejects unsupported node types", () => {
    expect(() => parseWorkflowScaffold(BAD_TYPE)).toThrow(/unsupported type 'review'/);
  });

  test("rejects a parallel join that points nowhere", () => {
    expect(() => parseWorkflowScaffold(BAD_JOIN)).toThrow(/join pointing to non-existent node/);
  });

  test("rejects a checkpoint on_rejection that points nowhere", () => {
    expect(() => parseWorkflowScaffold(BAD_REJECT)).toThrow(/on_rejection pointing to non-existent node/);
  });

  test("rejects a checkpoint that requires an unknown branch", () => {
    expect(() => parseWorkflowScaffold(BAD_BRANCH_REF)).toThrow(/unknown branch 'ghost'/);
  });

  test("accepts a well-formed fan-out with a looping rejection", () => {
    expect(() => parseWorkflowScaffold(REENTRY)).not.toThrow();
  });
});

describe("parallel re-entry after rejection", () => {
  const engine = new ExecutionEngine();

  test("a rejected checkpoint that loops back to the fork re-runs the branches", async () => {
    const id = "re-entry";
    const dir = dirFor(id);
    engine.initSession(id, REENTRY, {}, dir);
    await engine.getNextAction(id, undefined, "master", dir);

    engine.claimBranch(id, "branch_a", "agent-1", dir);
    engine.claimBranch(id, "branch_b", "agent-2", dir);
    await engine.submitResult({ session_id: id, node_id: "node_a", branch_id: "branch_a", agent_id: "agent-1" }, dir);
    await engine.submitResult({ session_id: id, node_id: "node_b", branch_id: "branch_b", agent_id: "agent-2" }, dir);
    expect(engine.loadSession(id, dir).cursor.current_node).toBe("review");

    engine.approveCheckpoint(id, "review", false, "reviewer", undefined, dir);
    const rejected = engine.loadSession(id, dir);
    expect(rejected.cursor.current_node).toBe("fork");
    expect(Object.keys(rejected.branches)).toEqual([]);

    const again = await engine.getNextAction(id, undefined, "master", dir);
    expect(again.type).toBe("fork");

    const fresh = engine.loadSession(id, dir);
    expect(fresh.branches["branch_a"].status).toBe("ACTIVE");
    expect(fresh.branches["branch_a"].cursor.current_node).toBe("node_a");
    expect(fresh.branches["branch_a"].agent_id).toBeUndefined();

    engine.claimBranch(id, "branch_a", "agent-1", dir);
    const res = await engine.submitResult(
      { session_id: id, node_id: "node_a", branch_id: "branch_a", agent_id: "agent-1" },
      dir
    );
    expect(res.gateResult.passed).toBe(true);
  });
});

describe("handoff workflow_path resolution", () => {
  const engine = new ExecutionEngine();

  test("resolves a relative path against the scaffold directory", async () => {
    const id = "handoff-rel";
    engine.initSession(id, HANDOFF_REL, {}, dirFor(id));
    const action = await engine.getNextAction(id, undefined, "agent", dirFor(id));
    expect(action.type).toBe("handoff");
    expect(action.handoff?.workflow_path).toBe(resolve(TEST_DIR, "skills/target/workflow.yaml"));
  });

  test("resolves a relative path against the workspace root", async () => {
    const previous = process.env.ITEM_CONSTRUCTION_ROOT;
    process.env.ITEM_CONSTRUCTION_ROOT = TEST_DIR;
    try {
      const id = "handoff-root";
      engine.initSession(id, HANDOFF_ROOT, {}, dirFor(id));
      const action = await engine.getNextAction(id, undefined, "agent", dirFor(id));
      expect(action.type).toBe("handoff");
      expect(action.handoff?.workflow_path).toBe(resolve(TEST_DIR, "skills/target/workflow.yaml"));
    } finally {
      if (previous === undefined) {
        delete process.env.ITEM_CONSTRUCTION_ROOT;
      } else {
        process.env.ITEM_CONSTRUCTION_ROOT = previous;
      }
    }
  });
});
