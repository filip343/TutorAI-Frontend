/**
 * Shared Desmos contract for the AI agent: zod schemas + inferred types for the
 * data the agent writes to and reads from the graphing calculator.
 *
 * - expression.ts — what the agent draws (setExpression payloads)
 * - state.ts      — full graph snapshots (getState / setState)
 * - evaluation.ts — computed values read back (HelperExpression, expressionAnalysis)
 */
export * from "./expression";
export * from "./state";
export * from "./evaluation";
