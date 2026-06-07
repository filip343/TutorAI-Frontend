import { z } from "zod";

/**
 * Zod schemas for the values an agent reads BACK from the calculator:
 * evaluated numbers/lists. These are the shapes exposed by HelperExpression and
 * by `calculator.expressionAnalysis`.
 * https://www.desmos.com/api/v1.12/docs/index.html
 */

/** The evaluated result of an expression: a single number or a list of numbers. */
export const EvaluationSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("Number"), value: z.number() }),
  z.object({ type: z.literal("ListOfNumber"), value: z.array(z.number()) }),
]);
export type Evaluation = z.infer<typeof EvaluationSchema>;

/**
 * One entry of `calculator.expressionAnalysis`, keyed by expression id.
 * NOTE: expressionAnalysis is populated asynchronously — read it inside an
 * `observe('expressionAnalysis', ...)` callback, not synchronously after
 * setExpression.
 */
export const ExpressionAnalysisEntrySchema = z.object({
  isGraphable: z.boolean(),
  isError: z.boolean(),
  errorMessage: z.string().optional(),
  evaluationDisplayed: z.boolean().optional(),
  evaluation: EvaluationSchema.optional(),
});
export type ExpressionAnalysisEntry = z.infer<
  typeof ExpressionAnalysisEntrySchema
>;

/** The full `calculator.expressionAnalysis` map: expression id -> entry. */
export const ExpressionAnalysisSchema = z.record(
  z.string(),
  ExpressionAnalysisEntrySchema,
);
export type ExpressionAnalysis = z.infer<typeof ExpressionAnalysisSchema>;

/**
 * Readable values of a HelperExpression. `numericValue` is set when the
 * expression evaluates to a number, `listValue` when it evaluates to a list.
 */
export const HelperValueSchema = z.object({
  numericValue: z.number().optional(),
  listValue: z.array(z.number()).optional(),
});
export type HelperValue = z.infer<typeof HelperValueSchema>;
