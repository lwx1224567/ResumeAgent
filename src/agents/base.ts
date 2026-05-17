import type {
  AgentIdentity,
  AgentMessage,
  AgentTask,
  AgentResult,
  AgentTrace,
  AgentStatus,
  ToolCallTrace,
  Tool,
} from "./types";
import { askAI } from "@/lib/ai-client";

// ---- Agent Base Class ----

let agentCounter = 0;

export abstract class Agent {
  readonly id: string;
  abstract readonly identity: AgentIdentity;
  abstract readonly systemPrompt: string;
  abstract readonly tools: Tool[];

  protected trace: AgentTrace;
  private bus: AgentBus | null = null;
  private _nameCache: string | null = null;

  constructor() {
    // Defer identity-dependent init — subclasses set identity before use
    this.id = `agent-${++agentCounter}`;
    this.trace = {
      agentName: "pending",
      role: "pending",
      status: "idle",
      input: null,
      output: null,
      error: null,
      startedAt: 0,
      finishedAt: null,
      toolCalls: [],
    };
  }

  private getTraceTemplate(): AgentTrace {
    return {
      agentName: this.identity?.name || "unknown",
      role: this.identity?.role || "unknown",
      status: "idle",
      input: null,
      output: null,
      error: null,
      startedAt: 0,
      finishedAt: null,
      toolCalls: [],
    };
  }

  // Called by AgentBus to inject the bus reference
  setBus(bus: AgentBus): void {
    this.bus = bus;
  }

  // Main execute method — subclasses implement
  abstract execute(task: AgentTask): Promise<AgentResult>;

  // Ask AI — thin wrapper around the shared client
  async askAI(
    systemPrompt: string,
    userMessage: string,
    options?: { maxTokens?: number; temperature?: number }
  ): Promise<string> {
    return askAI(systemPrompt, userMessage, options);
  }

  // Send a message to another agent and wait for reply
  async sendMessage(to: string, type: AgentMessage["type"], payload: unknown): Promise<AgentMessage> {
    if (!this.bus) throw new Error(`Agent ${this.identity?.name ?? "unknown"} is not connected to a bus`);
    const msg: AgentMessage = {
      id: crypto.randomUUID(),
      from: this.identity?.name ?? "unknown",
      to,
      type,
      payload,
      timestamp: Date.now(),
    };
    return this.bus.send(msg);
  }

  // Broadcast a message to all registered agents
  broadcast(type: AgentMessage["type"], payload: unknown): void {
    if (!this.bus) throw new Error(`Agent ${this.identity?.name ?? "unknown"} is not connected to a bus`);
    const msg: AgentMessage = {
      id: crypto.randomUUID(),
      from: this.identity?.name ?? "unknown",
      to: "*",
      type,
      payload,
      timestamp: Date.now(),
    };
    this.bus.broadcast(msg);
  }

  // Trace helpers
  protected startTrace(input: unknown): void {
    this.trace = this.getTraceTemplate();
    this.trace.startedAt = Date.now();
    this.trace.status = "thinking";
    this.trace.input = input;
  }

  protected finishTrace(output: unknown): void {
    this.trace.finishedAt = Date.now();
    this.trace.status = "done";
    this.trace.output = output;
  }

  setError(error: string): void {
    this.trace.status = "error";
    this.trace.error = error;
  }

  protected addToolCall(name: string, input: unknown, output: unknown, start: number, finish: number): void {
    this.trace.toolCalls.push({ toolName: name, input, output, startedAt: start, finishedAt: finish });
  }

  getTrace(): AgentTrace {
    return { ...this.trace, toolCalls: [...this.trace.toolCalls] };
  }

  protected setStatus(status: AgentStatus): void {
    this.trace.status = status;
  }
}

// ---- AgentBus — Communication hub ----

export class AgentBus {
  private agents = new Map<string, Agent>();
  private traces: AgentTrace[] = [];
  private messageHandlers = new Map<string, (msg: AgentMessage) => Promise<AgentMessage>>();

  register(agent: Agent): void {
    if (!agent.identity?.name) {
      throw new Error(`Cannot register agent: identity.name is ${agent.identity?.name}`);
    }
    this.agents.set(agent.identity.name, agent);
    agent.setBus(this);
  }

  unregister(name: string): void {
    const agent = this.agents.get(name);
    if (agent) {
      agent.setBus(null as unknown as AgentBus);
      this.agents.delete(name);
    }
  }

  getAgent(name: string): Agent | undefined {
    return this.agents.get(name);
  }

  getAllAgents(): Agent[] {
    return Array.from(this.agents.values());
  }

  // Register a handler for when a message arrives at a specific agent
  onMessage(to: string, handler: (msg: AgentMessage) => Promise<AgentMessage>): void {
    this.messageHandlers.set(to, handler);
  }

  // Send a message and wait for the response
  async send(msg: AgentMessage): Promise<AgentMessage> {
    const handler = this.messageHandlers.get(msg.to);
    if (!handler) {
      throw new Error(`No handler registered for agent: ${msg.to}`);
    }
    return handler(msg);
  }

  // Broadcast to all agents matching a pattern
  broadcast(msg: AgentMessage): void {
    for (const [name] of this.agents) {
      const handler = this.messageHandlers.get(name);
      if (handler && (msg.to === "*" || msg.to === name)) {
        handler(msg).catch(console.error);
      }
    }
  }

  // Execute a sequence of tasks, respecting dependencies
  async executePlan(
    steps: { agentName: string; task: AgentTask }[],
    onTrace?: (trace: AgentTrace) => void
  ): Promise<AgentResult[]> {
    this.traces = [];
    const results: AgentResult[] = [];
    const completed = new Map<string, AgentResult>();

    for (const step of steps) {
      const agent = this.agents.get(step.agentName);
      if (!agent) {
        throw new Error(`Agent not found: ${step.agentName}`);
      }

      // Inject prior results into task context
      if (completed.size > 0) {
        step.task.context = {
          ...(step.task.context || {}),
          previousResults: Object.fromEntries(
            Array.from(completed.entries()).map(([name, r]) => [name, r.output])
          ),
        };
      }

      try {
        const result = await agent.execute(step.task);
        results.push(result);
        completed.set(step.agentName, result);
        this.traces.push(agent.getTrace());
        onTrace?.(agent.getTrace());
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : "Unknown error";
        agent.setError(errorMsg);
        this.traces.push(agent.getTrace());
        onTrace?.(agent.getTrace());
        throw err;
      }
    }

    return results;
  }

  getAllTraces(): AgentTrace[] {
    return [...this.traces];
  }
}

// ---- AgentRegistry — Knows about all available agents ----

export class AgentRegistry {
  private registry = new Map<string, { identity: AgentIdentity; factory: () => Agent }>();

  register(identity: AgentIdentity, factory: () => Agent): void {
    if (!identity?.name) {
      throw new Error(`Cannot register agent: identity is ${String(identity)}`);
    }
    this.registry.set(identity.name, { identity, factory });
  }

  getIdentity(name: string): AgentIdentity | undefined {
    return this.registry.get(name)?.identity;
  }

  createAgent(name: string): Agent | undefined {
    const entry = this.registry.get(name);
    return entry?.factory();
  }

  createAll(): Agent[] {
    return Array.from(this.registry.values()).map((e) => e.factory());
  }

  listIdentities(): AgentIdentity[] {
    return Array.from(this.registry.values()).map((e) => e.identity);
  }
}
