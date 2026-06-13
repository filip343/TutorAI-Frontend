/**
 * Client for the authenticated tutor endpoint, POST /chat/prompt.
 *
 * Auth is handled by `authFetch` (from AuthProvider): it attaches the access
 * token and refreshes on expiry, so this module just shapes the request/response.
 */

import type { ExpressionState } from "./desmos/types";
import type { GraphState } from "./desmos/types/state";
import type { StructuredSimulation } from "./simulations/parser/types";

/** The drawable items the agent returns for the graph (server `DesmosDrawing`). */
export type Drawing = { expressions: ExpressionState[] };

export type ChatResponse = {
  /** Echoes the thread used; the server mints one when none is sent. */
  thread_id: string;
  new_chat: boolean;
  response: {
    /** The tutor's natural-language reply to display in the transcript. */
    reply: string | null;
    problem: string | null;
    solution: string | null;
    graph_structure: Drawing | null;
    simulation_structure: StructuredSimulation | null;
  };
};

export type PromptArgs = {
  prompt: string;
  /** Omit (null) to start a new conversation; the server returns the new id. */
  threadId: string | null;
  /** Current graph snapshot (calculator.getState()), so the agent can edit it. */
  desmosStructure?: GraphState | null;
  /** Current simulation, so the agent can tweak rather than rebuild it. */
  simulationStructure?: StructuredSimulation | null;
};

type AuthFetch = (path: string, init?: RequestInit) => Promise<Response>;

export async function promptTutor(
  authFetch: AuthFetch,
  { prompt, threadId, desmosStructure, simulationStructure }: PromptArgs,
): Promise<ChatResponse> {
  const res = await authFetch("/chat/prompt", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      prompt,
      thread_id: threadId,
      desmos_structure: desmosStructure ?? null,
      simulation_structure: simulationStructure ?? null,
    }),
  });

  if (res.status === 401) {
    throw new Error("Your session expired. Please sign in again.");
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const detail = body?.detail;
    throw new Error(
      typeof detail === "string" ? detail : `Request failed (${res.status}).`,
    );
  }
  return res.json() as Promise<ChatResponse>;
}
