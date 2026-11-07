import { describe, expect, test, beforeAll, afterAll } from "bun:test";
import { rmSync, mkdirSync, writeFileSync } from "fs";
import { resolve } from "path";
import { ExecutionEngine } from "../src/engine/execution-engine";

const TEST_DIR = resolve(__dirname, "../tmp_test_workflow");
const SCAFFOLD_PATH = resolve(TEST_DIR, "workflow.yaml");
const HANDOFF_SCAFFOLD_PATH = resolve(TEST_DIR, "handoff_workflow.yaml");

beforeAll(() => {
  mkdirSync(TEST_DIR, { recursive: true });

  const yamlContent = `
name: test-skill-workflow
version: "1.0.0"
initial_node: step_1

variables:
  target: "mooncell"

nodes:
  step_1:
    type: action
    title: "Step 1 Action"
    brief:
      purpose: "Execute step 1 for target"
      output_artifacts:
        - "artifacts/step1.txt"
      success_criteria:
        - "step1.txt exists"
    prompt: "Execute step 1 for {{target}}"
    gate:
      type: file_exists
      path: "artifacts/step1.txt"
    on_success: check_path

  check_path:
    type: differential_track
    title: "Check Branch Path"
    conditions:
      - name: has_step1
        check:
          type: file_exists
          path: "artifacts/step1.txt"
        next: parallel_step
      - name: fallback
        default: true
        next: step_1

  parallel_step:
    type: parallel_execution
    title: "Fork Parallel"
    branches:
      branch_a:
        first_node: node_a
      branch_b:
        first_node: node_b
    join: final_checkpoint

  node_a:
    type: action
    title: "Node A"
    brief:
      purpose: "Run Node A"
    prompt: "Run Node A"
    on_success: BRANCH_COMPLETE

  node_b:
    type: action
    title: "Node B"
    brief:
      purpose: "Run Node B"
    prompt: "Run Node B"
    on_success: BRANCH_COMPLETE

  final_checkpoint:
    type: checkpoint
    title: "Final Checkpoint"
    requires_branches:
      - branch_a
      - branch_b
    review_prompt: "Review both branch outputs"
    on_approval: COMPLETED
`;

  writeFileSync(SCAFFOLD_PATH, yamlContent, "utf-8");

  const handoffYaml = `
name: test-handoff-workflow
version: "1.0.0"
initial_node: handoff_step

nodes:
  handoff_step:
    type: handoff
    title: "Handoff to Target Skill"
    handoff_target:
      skill_name: "test-target-skill"
      handoff_artifact: "artifacts/handoff.json"
      fallback_instructions: "Perform target operations manually."
`;
  writeFileSync(HANDOFF_SCAFFOLD_PATH, handoffYaml, "utf-8");
});

afterAll(() => {
  rmSync(TEST_DIR, { recursive: true, force: true });
});

describe("Item Construction MCP Engine Test Suite", () => {
  const engine = new ExecutionEngine();
  const sessionId = "test-session-001";
  const sessionDir = resolve(TEST_DIR, ".agents/items", sessionId);

  test("1. Init Session from Scaffold", async () => {
    const state = engine.initSession(sessionId, SCAFFOLD_PATH, { target: "mooncell" }, sessionDir);
    expect(state.session_id).toBe(sessionId);
    expect(state.status).toBe("IN_PROGRESS");
    expect(state.cursor.current_node).toBe("step_1");
  });

  test("2. Fetch First Action Prompt with Workstation Brief", async () => {
    const action = await engine.getNextAction(sessionId, undefined, "servant-bb", sessionDir);
    expect(action.type).toBe("prompt");
    expect(action.node_id).toBe("step_1");
    expect(action.prompt).toContain("=== WORKSTATION BRIEF ===");
    expect(action.prompt).toContain("Execute step 1 for mooncell");
  });

  test("3. Submit Step 1 Output Artifact & Gate Pass", async () => {
    const artifactFile = resolve(sessionDir, "artifacts/step1.txt");
    mkdirSync(resolve(sessionDir, "artifacts"), { recursive: true });
    writeFileSync(artifactFile, "Step 1 complete", "utf-8");

    const result = await engine.submitResult(
      {
        session_id: sessionId,
        node_id: "step_1",
        agent_id: "servant-bb",
        artifacts: [{ id: "step1_txt", type: "file", path: "artifacts/step1.txt" }]
      },
      sessionDir
    );

    expect(result.gateResult.passed).toBe(true);
    expect(result.nextAction?.type).toBe("fork");
    expect(result.nextAction?.branches?.length).toBe(2);
  });

  test("4. Claim & Execute Parallel Branches", async () => {
    const branchA = engine.claimBranch(sessionId, "branch_a", "subagent-1", sessionDir);
    expect(branchA.agent_id).toBe("subagent-1");

    const resA = await engine.submitResult(
      {
        session_id: sessionId,
        node_id: "node_a",
        branch_id: "branch_a",
        agent_id: "subagent-1"
      },
      sessionDir
    );
    expect(resA.gateResult.passed).toBe(true);

    const resB = await engine.submitResult(
      {
        session_id: sessionId,
        node_id: "node_b",
        branch_id: "branch_b",
        agent_id: "subagent-2"
      },
      sessionDir
    );
    expect(resB.gateResult.passed).toBe(true);

    const mainAction = await engine.getNextAction(sessionId, undefined, "master-bb", sessionDir);
    expect(mainAction.type).toBe("review");
    expect(mainAction.checkpoint_id).toBe("final_checkpoint");
  });

  test("5. Approve Checkpoint and Complete Workflow", async () => {
    const updatedState = engine.approveCheckpoint(
      sessionId,
      "final_checkpoint",
      true,
      "master-bb",
      "All branches verified clean",
      sessionDir
    );

    expect(updatedState.status).toBe("COMPLETED");

    const nextAction = await engine.getNextAction(sessionId, undefined, "master-bb", sessionDir);
    expect(nextAction.type).toBe("completed");
  });

  test("6. Resume Session from Disk State", async () => {
    const state = engine.loadSession(sessionId, sessionDir);
    expect(state.status).toBe("COMPLETED");
    expect(state.history.length).toBeGreaterThan(5);
  });

  test("7. Evaluate Handoff Node with Fallback", async () => {
    const handoffSessionId = "test-handoff-session";
    const handoffSessionDir = resolve(TEST_DIR, ".agents/items", handoffSessionId);
    engine.initSession(handoffSessionId, HANDOFF_SCAFFOLD_PATH, {}, handoffSessionDir);

    const action = await engine.getNextAction(handoffSessionId, undefined, "servant-bb", handoffSessionDir);
    expect(action.type).toBe("handoff");
    expect(action.handoff?.skill_name).toBe("test-target-skill");
    expect(action.handoff?.handoff_artifact).toBe("artifacts/handoff.json");
    expect(action.prompt).toContain("TARGET SKILL UNAVAILABLE");
  });
});
