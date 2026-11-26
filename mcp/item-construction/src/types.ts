/**
 * Item Construction (道具作成) MCP - Type Definitions
 * All state models are object-oriented for clean serialization and inspection.
 */

// --- Node & Workflow Definitions ---

export type NodeType =
  | "action"
  | "differential_track"
  | "parallel_execution"
  | "checkpoint"
  | "handoff"
  | "divergent_thinking";

export interface ArtifactRequirement {
  id: string;
  type: "file" | "parameter" | "report";
  path?: string;
  description?: string;
}

export interface GateDefinition {
  type: "file_exists" | "command_check" | "script_validation" | "json_field";
  path?: string;
  command?: string;
  script?: string;
  file?: string;
  field?: string;
  operator?: "eq" | "neq" | "gte" | "lte" | "length_gte" | "is_true";
  value?: unknown;
  expect_gte?: number;
}

export interface DifferentialCondition {
  name: string;
  check?: GateDefinition;
  default?: boolean;
  next: string;
}

export interface WorkstationBrief {
  purpose: string;
  input_from?: string;
  input_standard?: string;
  output_artifacts?: string[];
  success_criteria?: string[];
  effort_budget?: string;
}

export interface HandoffTarget {
  skill_name: string;
  workflow_path?: string;
  intake_node?: string;
  handoff_artifact?: string;
  fallback_instructions?: string;
}

export interface DivergentThinkingConfig {
  root_question?: string;
  min_branches?: number;
  mece_criteria?: string[];
  evaluation_metrics?: string[]; // e.g. ["impact", "feasibility", "risk"]
  prune_rationale_required?: boolean;
  export_mermaid?: boolean;
}

export interface WorkflowNode {
  id: string;
  type: NodeType;
  title: string;
  brief?: WorkstationBrief;
  prompt?: string;
  required_artifacts?: ArtifactRequirement[];
  required_params?: Array<{
    name: string;
    type: string;
    description?: string;
  }>;
  gate?: GateDefinition;
  on_success?: string;
  on_failure?: string;

  // Differential track specifics
  conditions?: DifferentialCondition[];

  // Parallel execution specifics
  branches?: Record<string, { first_node: string }>;
  join?: string;

  // Checkpoint specifics
  requires_branches?: string[];
  review_prompt?: string;
  on_approval?: string;
  on_rejection?: string;

  // Handoff specifics
  handoff_target?: HandoffTarget;

  // Divergent thinking specifics
  divergent_thinking?: DivergentThinkingConfig;
}

export interface WorkflowDefinition {
  name: string;
  version: string;
  initial_node: string;
  complexity_threshold?: {
    layers?: number;
    nodes?: number;
  };
  variables?: Record<string, unknown>;
  nodes: Record<string, WorkflowNode>;
}

// --- Divergent-Thinking & Issue Tree Models ---

export interface IssueTreeNode {
  id: string;
  parent_id: string | null;
  type: "problem" | "question" | "hypothesis" | "solution" | "evidence";
  statement: string;
  status: "EXPLORING" | "VALIDATED" | "PRUNED" | "SELECTED";
  metrics?: {
    impact_score?: number;      // 1-10
    feasibility_score?: number; // 1-10
    evidence_strength?: string;
  };
  prune_or_select_rationale?: string;
  children: string[];
  created_by?: string;
  timestamp: string;
}

export interface IssueTreeState {
  root_id: string;
  nodes: Record<string, IssueTreeNode>;
  mermaid_diagram?: string;
}

// --- Forensic Decision & Negotiation Record Models ---

export interface DecisionRecord {
  decision_id: string;
  node_id: string;
  timestamp: string;
  decision_type:
    | "persona_selection"
    | "alterego_proposal"
    | "hypothesis_verdict"
    | "architecture_tradeoff"
    | "checkpoint_ruling";
  requester: string;           // e.g. "BB" or "Senpai"
  responder: string;           // e.g. "Passionlip", "Violet", "Kazuradrop"
  request_summary: string;     // What was asked
  decision: "ACCEPTED" | "REJECTED" | "COUNTER_PROPOSED";
  rationale: string;           // Why this decision was made (anchored to loss function)
  counter_proposal?: string;   // What alternative was proposed if rejected/modified
  final_result: string;        // Final enacted configuration
  artifact_path?: string;
}

// --- Session & State Objects ---

export interface CursorState {
  current_node: string | null;
  status: "ACTIVE" | "WAITING" | "COMPLETED" | "FAILED" | "HANDOFF";
  agent_id?: string;
}

export interface BranchState {
  branch_id: string;
  parent_node: string;
  join_node: string;
  cursor: CursorState;
  agent_id?: string;
  status: "PENDING" | "ACTIVE" | "COMPLETED" | "FAILED";
  artifacts: Record<string, ArtifactRecord>;
}

export interface NodeExecutionRecord {
  node_id: string;
  branch_id?: string;
  agent_id?: string;
  timestamp: string;
  action: "ENTERED" | "PROMPTED" | "SUBMITTED" | "GATE_PASS" | "GATE_FAIL" | "SKIPPED" | "HANDOFF";
  details?: Record<string, unknown>;
}

export interface ArtifactRecord {
  artifact_id: string;
  node_id: string;
  branch_id?: string;
  type: "file" | "parameter" | "report";
  path?: string;
  value?: unknown;
  submitted_at: string;
  submitted_by?: string;
}

export interface ApprovalRecord {
  checkpoint_id: string;
  approved_by: string;
  approved_at: string;
  notes?: string;
  approved: boolean;
}

export interface SessionConfig {
  state_dir: string;
  gitignore: boolean;
  max_retries: number;
}

export interface SessionState {
  session_id: string;
  workflow_name: string;
  workflow_version: string;
  scaffold_path: string;
  version: number; // Optimistic concurrency version
  created_at: string;
  updated_at: string;
  status: "INITIALIZED" | "IN_PROGRESS" | "PAUSED" | "COMPLETED" | "FAILED" | "HANDOFF";
  variables: Record<string, unknown>;
  cursor: CursorState;
  branches: Record<string, BranchState>;
  history: NodeExecutionRecord[];
  artifacts: Record<string, ArtifactRecord>;
  approvals: Record<string, ApprovalRecord>;
  issue_trees: Record<string, IssueTreeState>;
  decisions: DecisionRecord[];
  config: SessionConfig;
}

// --- Handler & Execution Interface ---

export interface ExecutionContext {
  cwd: string;
  variables: Record<string, unknown>;
}

export interface StepSubmission {
  session_id: string;
  node_id: string;
  branch_id?: string;
  agent_id?: string;
  artifacts?: Array<{
    id: string;
    type: "file" | "parameter" | "report";
    path?: string;
    value?: unknown;
  }>;
  params?: Record<string, unknown>;
}

export interface GateResult {
  passed: boolean;
  status: "PASS" | "FAIL" | "RETRY";
  reason?: string;
  details?: unknown;
}

export interface ActionResponse {
  type: "prompt" | "fork" | "review" | "waiting" | "completed" | "failed" | "handoff" | "divergent_thinking";
  session_id: string;
  node_id?: string;
  branch_id?: string;
  prompt?: string;
  brief?: WorkstationBrief;
  required_artifacts?: ArtifactRequirement[];
  required_params?: Array<{ name: string; type: string; description?: string }>;
  branches?: Array<{ branch_id: string; first_node: string; prompt?: string }>;
  review_prompt?: string;
  checkpoint_id?: string;
  pending_branches?: string[];
  reason?: string;
  summary?: string;
  handoff?: HandoffTarget;
  divergent_thinking?: {
    root_question?: string;
    min_branches?: number;
    active_tree?: IssueTreeState;
  };
}

export interface NodeHandler {
  readonly type: NodeType;
  evaluate(
    node: WorkflowNode,
    state: SessionState,
    context: ExecutionContext
  ): Promise<{
    transition?: string; // Direct node jump (e.g. differential track)
    actionResponse?: Partial<ActionResponse>;
  }>;
  validateGate(
    node: WorkflowNode,
    submission: StepSubmission,
    state: SessionState,
    context: ExecutionContext
  ): Promise<GateResult>;
}
