import { mkdirSync, readFileSync, writeFileSync, renameSync, existsSync, unlinkSync } from "fs";
import { resolve } from "path";
import {
  SessionState,
  WorkflowDefinition,
  NodeExecutionRecord,
  ArtifactRecord,
  ApprovalRecord,
  IssueTreeState,
  IssueTreeNode,
  DecisionRecord
} from "../types";
import { FileLock } from "./file-lock";
import { assertSafeSessionId, assertWithin, getWorkspaceRoot, isForbiddenKey } from "../security";

const ISSUE_NODE_ID_PATTERN = /^[A-Za-z0-9_-]+$/;
let tmpCounter = 0;

/** Write via temp file + rename so a crash can never leave a half-written JSON file. */
export function atomicWriteFileSync(path: string, data: string): void {
  const tmp = `${path}.${process.pid}.${Date.now()}.${++tmpCounter}.tmp`;
  try {
    writeFileSync(tmp, data, "utf-8");
    renameSync(tmp, path);
  } catch (err) {
    try {
      if (existsSync(tmp)) unlinkSync(tmp);
    } catch {
      // ignore cleanup failure
    }
    throw err;
  }
}

export class StateManager {
  private baseDir: string;

  constructor(baseDir?: string) {
    // Default to .agents/items/ in the workspace root
    this.baseDir = baseDir || resolve(getWorkspaceRoot(), ".agents/items");
  }

  getDirForSession(sessionId: string, customDir?: string): string {
    assertSafeSessionId(sessionId);
    if (customDir) return assertWithin(getWorkspaceRoot(), customDir, "state_dir");
    return resolve(this.baseDir, sessionId);
  }

  getStatePath(sessionId: string, customDir?: string): string {
    return resolve(this.getDirForSession(sessionId, customDir), "state.json");
  }

  initSession(
    sessionId: string,
    workflow: WorkflowDefinition,
    scaffoldPath: string,
    initialVars: Record<string, unknown> = {},
    customDir?: string,
    createGitignore = false
  ): SessionState {
    const dir = this.getDirForSession(sessionId, customDir);
    mkdirSync(dir, { recursive: true });

    if (createGitignore) {
      const gitignorePath = resolve(dir, ".gitignore");
      if (!existsSync(gitignorePath)) {
        writeFileSync(gitignorePath, "*\n", "utf-8");
      }
    }

    const statePath = resolve(dir, "state.json");
    if (existsSync(statePath)) {
      return this.loadState(sessionId, customDir);
    }

    const now = new Date().toISOString();
    const state: SessionState = {
      session_id: sessionId,
      workflow_name: workflow.name,
      workflow_version: workflow.version,
      scaffold_path: resolve(scaffoldPath),
      version: 1,
      created_at: now,
      updated_at: now,
      status: "IN_PROGRESS",
      variables: { ...workflow.variables, ...initialVars },
      cursor: {
        current_node: workflow.initial_node,
        status: "ACTIVE"
      },
      branches: {},
      history: [
        {
          node_id: workflow.initial_node,
          timestamp: now,
          action: "ENTERED"
        }
      ],
      artifacts: {},
      approvals: {},
      issue_trees: {},
      decisions: [],
      config: {
        state_dir: dir,
        gitignore: createGitignore,
        max_retries: 3
      }
    };

    this.saveState(state);
    return state;
  }

  loadState(sessionId: string, customDir?: string): SessionState {
    const statePath = this.getStatePath(sessionId, customDir);
    if (!existsSync(statePath)) {
      throw new Error(`Session state file not found: ${statePath}`);
    }

    const content = readFileSync(statePath, "utf-8");
    const parsed = JSON.parse(content) as SessionState;
    if (!parsed.issue_trees) parsed.issue_trees = {};
    if (!parsed.decisions) parsed.decisions = [];
    return parsed;
  }

  saveState(state: SessionState): void {
    const dir = state.config.state_dir;
    mkdirSync(dir, { recursive: true });

    const lock = new FileLock(dir);
    lock.acquire();

    try {
      const statePath = resolve(dir, "state.json");

      if (existsSync(statePath)) {
        const existingContent = readFileSync(statePath, "utf-8");
        const existing = JSON.parse(existingContent) as SessionState;
        if (existing.version > state.version) {
          throw new Error(
            `Concurrency conflict: State version on disk (${existing.version}) is higher than writing version (${state.version}).`
          );
        }
      }

      state.version += 1;
      state.updated_at = new Date().toISOString();

      atomicWriteFileSync(statePath, JSON.stringify(state, null, 2));
    } finally {
      lock.release();
    }
  }

  recordExecution(
    state: SessionState,
    nodeId: string,
    action: NodeExecutionRecord["action"],
    branchId?: string,
    agentId?: string,
    details?: Record<string, unknown>
  ): void {
    state.history.push({
      node_id: nodeId,
      branch_id: branchId,
      agent_id: agentId,
      timestamp: new Date().toISOString(),
      action,
      details
    });
  }

  recordArtifact(
    state: SessionState,
    nodeId: string,
    artifactId: string,
    type: "file" | "parameter" | "report",
    path?: string,
    value?: unknown,
    branchId?: string,
    agentId?: string
  ): void {
    const record: ArtifactRecord = {
      artifact_id: artifactId,
      node_id: nodeId,
      branch_id: branchId,
      type,
      path,
      value,
      submitted_at: new Date().toISOString(),
      submitted_by: agentId
    };

    state.artifacts[artifactId] = record;
  }

  recordApproval(
    state: SessionState,
    checkpointId: string,
    approved: boolean,
    approvedBy: string,
    notes?: string
  ): void {
    const record: ApprovalRecord = {
      checkpoint_id: checkpointId,
      approved,
      approved_by: approvedBy,
      approved_at: new Date().toISOString(),
      notes
    };

    state.approvals[checkpointId] = record;
  }

  recordDecision(
    state: SessionState,
    record: DecisionRecord
  ): void {
    state.decisions.push(record);

    // Also persist to artifacts/decision_ledger.json
    const artifactsDir = resolve(state.config.state_dir, "artifacts");
    mkdirSync(artifactsDir, { recursive: true });
    const ledgerPath = resolve(artifactsDir, "decision_ledger.json");
    atomicWriteFileSync(ledgerPath, JSON.stringify(state.decisions, null, 2));
  }

  expandIssueTree(
    state: SessionState,
    nodeId: string,
    rootStatement: string,
    nodesToAdd: IssueTreeNode[]
  ): IssueTreeState {
    const knownIds = new Set<string>([
      "root",
      ...Object.keys(state.issue_trees[nodeId]?.nodes ?? {}),
      ...nodesToAdd.map(n => n.id)
    ]);
    for (const n of nodesToAdd) {
      if (n.id === "root" || !ISSUE_NODE_ID_PATTERN.test(n.id) || isForbiddenKey(n.id)) {
        throw new Error(`Invalid issue tree node id '${n.id}': use letters, digits, '_' or '-' (and not 'root').`);
      }
      if ((n.status === "PRUNED" || n.status === "SELECTED") && !n.prune_or_select_rationale?.trim()) {
        throw new Error(`Issue tree node '${n.id}' is ${n.status} but has no prune_or_select_rationale.`);
      }
      if (n.parent_id === n.id || (n.parent_id !== null && n.parent_id !== undefined && !knownIds.has(n.parent_id))) {
        throw new Error(`Issue tree node '${n.id}' references invalid or unknown parent '${n.parent_id}'.`);
      }
    }

    let tree = state.issue_trees[nodeId];
    if (!tree) {
      const rootId = "root";
      tree = {
        root_id: rootId,
        nodes: {
          [rootId]: {
            id: rootId,
            parent_id: null,
            type: "problem",
            statement: rootStatement,
            status: "EXPLORING",
            children: [],
            timestamp: new Date().toISOString()
          }
        }
      };
      state.issue_trees[nodeId] = tree;
    }

    for (const n of nodesToAdd) {
      tree.nodes[n.id] = {
        ...n,
        timestamp: n.timestamp || new Date().toISOString(),
        children: n.children || []
      };

      if (n.parent_id && tree.nodes[n.parent_id]) {
        if (!tree.nodes[n.parent_id].children.includes(n.id)) {
          tree.nodes[n.parent_id].children.push(n.id);
        }
      }
    }

    // Generate Mermaid diagram
    tree.mermaid_diagram = this.renderMermaidTree(tree);

    // Save to artifacts
    const artifactsDir = resolve(state.config.state_dir, "artifacts");
    mkdirSync(artifactsDir, { recursive: true });
    atomicWriteFileSync(
      resolve(artifactsDir, `issue_tree_${nodeId}.json`),
      JSON.stringify(tree, null, 2)
    );
    atomicWriteFileSync(
      resolve(artifactsDir, `issue_tree_${nodeId}.mmd`),
      tree.mermaid_diagram
    );

    return tree;
  }

  private renderMermaidTree(tree: IssueTreeState): string {
    const lines = ["graph TD"];
    for (const [id, node] of Object.entries(tree.nodes)) {
      const cleanLabel = node.statement.replace(/"/g, "'").replace(/\n/g, " ");
      const shape = node.status === "SELECTED" ? `["⭐ ${cleanLabel}"]` :
                    node.status === "PRUNED" ? `["❌ ${cleanLabel}"]` : `["${cleanLabel}"]`;
      lines.push(`    ${id}${shape}`);
      if (node.parent_id) {
        lines.push(`    ${node.parent_id} --> ${id}`);
      }
    }
    return lines.join("\n");
  }
}
