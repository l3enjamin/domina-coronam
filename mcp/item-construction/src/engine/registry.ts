import { NodeHandler, NodeType } from "../types";
import { ActionHandler } from "../handlers/action";
import { DifferentialTrackHandler } from "../handlers/differential-track";
import { ParallelExecutionHandler } from "../handlers/parallel-execution";
import { CheckpointHandler } from "../handlers/checkpoint";
import { HandoffHandler } from "../handlers/handoff";
import { DivergentThinkingHandler } from "../handlers/divergent-thinking";

export class NodeHandlerRegistry {
  private handlers: Map<NodeType, NodeHandler> = new Map();

  constructor() {
    // Register standard built-in node handlers
    this.register(new ActionHandler());
    this.register(new DifferentialTrackHandler());
    this.register(new ParallelExecutionHandler());
    this.register(new CheckpointHandler());
    this.register(new HandoffHandler());
    this.register(new DivergentThinkingHandler());
  }

  register(handler: NodeHandler): void {
    this.handlers.set(handler.type, handler);
  }

  get(type: NodeType): NodeHandler {
    const handler = this.handlers.get(type);
    if (!handler) {
      throw new Error(`No handler registered for node type: '${type}'`);
    }
    return handler;
  }
}

export const defaultRegistry = new NodeHandlerRegistry();
