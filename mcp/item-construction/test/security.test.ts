import { describe, expect, test, beforeAll, afterAll } from "bun:test";
import { existsSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from "fs";
import { resolve } from "path";
import { ExecutionEngine } from "../src/engine/execution-engine";
import { interpolateTemplate } from "../src/engine/template";
import { checkCommand } from "../src/gates/command-check";
import { parseWorkflowScaffold } from "../src/scaffold/parser";

// Run via `bun test` from the package directory so TEST_DIR is inside the workspace root.
const TEST_DIR = resolve(__dirname, "../tmp_test_security");
const SEQ = resolve(TEST_DIR, "seq.yaml");
const PAR = resolve(TEST_DIR, "par.yaml");
const CYC = resolve(TEST_DIR, "cyc.yaml");
const DIV = resolve(TEST_DIR, "div.yaml");
const dirFor = (id: string) => resolve(TEST_DIR, ".agents/items", id);

beforeAll(() => {
  mkdirSync(TEST_DIR, { recursive: true });

  writeFileSync(SEQ, `
name: sec-seq
version: "1.0.0"
initial_node: step_1
variables:
  target: "mooncell"
nodes:
  step_1:
    type: action
    title: "Step 1"
    prompt: "Do {{target}}"
    on_success: step_2
  step_2:
    type: action
    title: "Step 2"
    prompt: "Second"
    on_success: review
  review:
    type: checkpoint
    title: "Review"
    review_prompt: "Review"
    on_approval: COMPLETED
`, "utf-8");

  writeFileSync(PAR, `
name: sec-par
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
  review:
    type: checkpoint
    title: "Review"
    requires_branches:
      - branch_a
      - branch_b
    on_approval: COMPLETED
`, "utf-8");

  writeFileSync(CYC, `
name: sec-cycle
version: "1.0.0"
initial_node: ping
nodes:
  ping:
    type: differential_track
    title: "Ping"
    conditions:
      - name: always
        default: true
        next: pong
  pong:
    type: differential_track
    title: "Pong"
    conditions:
      - name: always
        default: true
        next: ping
`, "utf-8");

  writeFileSync(DIV, `
name: sec-div
version: "1.0.0"
initial_node: think
nodes:
  think:
    type: divergent_thinking
    title: "Think"
    prompt: "Think"
    divergent_thinking:
      min_branches: 5
    on_success: COMPLETED
`, "utf-8");
});

afterAll(() => {
  rmSync(TEST_DIR, { recursive: true, force: true });
});

describe("template and command gate hardening", () => {
  test("shell mode single-quotes interpolated values", () => {
    const out = interpolateTemplate("echo {{msg}}", { msg: "a; rm -rf /" }, { shell: true });
    expect(out).toBe("echo 'a; rm -rf /'");
  });

  test("strict mode throws on undefined variables", () => {
    expect(() => interpolateTemplate("echo {{missing}}", {}, { strict: true })).toThrow();
  });

  test("prototype keys do not resolve", () => {
    expect(interpolateTemplate("{{constructor.name}}", {})).toBe("");
  });

  test("command gate never executes an injected payload", () => {
    const result = checkCommand(
      { type: "command_check", command: "echo {{msg}}" },
      { cwd: TEST_DIR, variables: { msg: "x; touch PWNED" } }
    );
    expect(result.passed).toBe(true);
    expect(existsSync(resolve(TEST_DIR, "PWNED"))).toBe(false);
  });

  test("command gate fails closed on undefined variables", () => {
    const result = checkCommand(
      { type: "command_check", command: "echo {{missing}}" },
      { cwd: TEST_DIR, variables: {} }
    );
    expect(result.passed).toBe(false);
  });
});

describe("path safety", () => {
  const engine = new ExecutionEngine();

  test("rejects traversal in session_id", () => {
    expect(() => engine.initSession("../evil", SEQ, {}, undefined)).toThrow();
  });

  test("rejects state_dir outside the workspace root", () => {
    expect(() => engine.initSession("sec-outside", SEQ, {}, "/tmp/outside-sec")).toThrow();
  });

  test("rejects symlinked state_dir escaping workspace root", () => {
    const linkDir = resolve(TEST_DIR, "symlink-escape");
    symlinkSync("/tmp", linkDir);
    expect(() => engine.initSession("sec-symlink", SEQ, {}, resolve(linkDir, "evil"))).toThrow();
  });
});

describe("state machine integrity", () => {
  const engine = new ExecutionEngine();

  test("legitimate submission still advances the cursor", async () => {
    const id = "sec-happy";
    engine.initSession(id, SEQ, {}, dirFor(id));
    await engine.getNextAction(id, undefined, "agent", dirFor(id));
    const res = await engine.submitResult(
      { session_id: id, node_id: "step_1", agent_id: "agent", params: { note: "ok" } },
      dirFor(id)
    );
    expect(res.gateResult.passed).toBe(true);
    expect(res.nextAction?.node_id).toBe("step_2");
    expect(engine.loadSession(id, dirFor(id)).variables.note).toBe("ok");
  });

  test("cannot submit a node that is not the active node", async () => {
    const id = "sec-skip";
    engine.initSession(id, SEQ, {}, dirFor(id));
    await expect(
      engine.submitResult({ session_id: id, node_id: "step_2", agent_id: "agent" }, dirFor(id))
    ).rejects.toThrow();
    expect(engine.loadSession(id, dirFor(id)).cursor.current_node).toBe("step_1");
  });

  test("cannot overwrite an existing session variable via params", async () => {
    const id = "sec-params";
    engine.initSession(id, SEQ, {}, dirFor(id));
    await expect(
      engine.submitResult(
        { session_id: id, node_id: "step_1", agent_id: "agent", params: { target: "evil" } },
        dirFor(id)
      )
    ).rejects.toThrow();
    expect(engine.loadSession(id, dirFor(id)).variables.target).toBe("mooncell");
  });

  test("cannot approve a checkpoint that is not the active node", () => {
    const id = "sec-approve";
    engine.initSession(id, SEQ, {}, dirFor(id));
    expect(() => engine.approveCheckpoint(id, "review", true, "anyone", undefined, dirFor(id))).toThrow();
    expect(engine.loadSession(id, dirFor(id)).cursor.current_node).toBe("step_1");
  });

  test("differential_track cycles are cut off", async () => {
    const id = "sec-cycle";
    engine.initSession(id, CYC, {}, dirFor(id));
    await expect(engine.getNextAction(id, undefined, "agent", dirFor(id))).rejects.toThrow();
  });
});

describe("parallel branches", () => {
  const engine = new ExecutionEngine();

  test("claim conflicts are rejected and a finished branch does not complete the session", async () => {
    const id = "sec-par";
    engine.initSession(id, PAR, {}, dirFor(id));
    const fork = await engine.getNextAction(id, undefined, "master", dirFor(id));
    expect(fork.type).toBe("fork");

    engine.claimBranch(id, "branch_a", "agent-1", dirFor(id));
    expect(() => engine.claimBranch(id, "branch_a", "agent-2", dirFor(id))).toThrow();

    const res = await engine.submitResult(
      { session_id: id, node_id: "node_a", branch_id: "branch_a", agent_id: "agent-1" },
      dirFor(id)
    );
    expect(res.gateResult.passed).toBe(true);
    expect(engine.loadSession(id, dirFor(id)).status).toBe("IN_PROGRESS");

    await expect(
      engine.submitResult({ session_id: id, node_id: "fork", agent_id: "master" }, dirFor(id))
    ).rejects.toThrow();
    await expect(
      engine.submitResult(
        { session_id: id, node_id: "node_a", branch_id: "branch_a", agent_id: "agent-1" },
        dirFor(id)
      )
    ).rejects.toThrow();

    engine.claimBranch(id, "branch_b", "agent-2", dirFor(id));
    await expect(
      engine.submitResult({ session_id: id, node_id: "node_b", branch_id: "branch_b" }, dirFor(id))
    ).rejects.toThrow();

    await engine.submitResult(
      { session_id: id, node_id: "node_b", branch_id: "branch_b", agent_id: "agent-2" },
      dirFor(id)
    );
    expect(engine.loadSession(id, dirFor(id)).cursor.current_node).toBe("review");
    const approved = engine.approveCheckpoint(id, "review", true, "reviewer", undefined, dirFor(id));
    expect(approved.status).toBe("COMPLETED");
  });
});

describe("issue tree validation", () => {
  const engine = new ExecutionEngine();

  test("rejects overwriting root or self-parenting", () => {
    const id = "sec-tree";
    engine.initSession(id, SEQ, {}, dirFor(id));
    expect(() =>
      engine.expandIssueTree(
        id,
        "step_1",
        "Root?",
        [{ id: "root", parent_id: null, type: "problem", statement: "hijack", status: "EXPLORING" }],
        dirFor(id)
      )
    ).toThrow();
    expect(() =>
      engine.expandIssueTree(
        id,
        "step_1",
        "Root?",
        [{ id: "cycle_a", parent_id: "cycle_a", type: "hypothesis", statement: "loop", status: "EXPLORING" }],
        dirFor(id)
      )
    ).toThrow();
  });
});

describe("scaffold parser", () => {
  test("keeps divergent_thinking configuration", () => {
    const wf = parseWorkflowScaffold(DIV);
    expect(wf.nodes["think"].divergent_thinking?.min_branches).toBe(5);
  });
});
