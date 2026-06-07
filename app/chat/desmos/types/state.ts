import { z } from "zod";

import { ExpressionStateSchema } from "./expression";

/**
 * Zod schema for a Desmos graph snapshot — the value returned by
 * `calculator.getState()` and accepted by `calculator.setState(...)`.
 *
 * Desmos's full state is large and tied to a `version`, so this schema is
 * deliberately lenient (`.loose()` / passthrough): the agent treats the state
 * mostly as an opaque blob to persist and restore, and only needs guaranteed
 * typed access to the viewport and the expression list.
 * https://www.desmos.com/api/v1.12/docs/index.html
 */

export const ViewportSchema = z
  .object({
    xmin: z.number(),
    ymin: z.number(),
    xmax: z.number(),
    ymax: z.number(),
  })
  .loose();
export type Viewport = z.infer<typeof ViewportSchema>;

export const GraphSettingsSchema = z
  .object({
    viewport: ViewportSchema,
  })
  .loose();
export type GraphSettings = z.infer<typeof GraphSettingsSchema>;

/**
 * A single entry in a restored state's expression list. Known kinds
 * (expression/table/text) parse to the typed `ExpressionState`; anything else a
 * real Desmos state may contain (folders, images, future fields) falls back to a
 * lenient object so round-tripping getState()->setState() never throws.
 */
export const StateExpressionSchema = z.union([
  ExpressionStateSchema,
  z.looseObject({ id: z.string().optional(), type: z.string().optional() }),
]);
export type StateExpression = z.infer<typeof StateExpressionSchema>;

export const GraphStateSchema = z
  .object({
    version: z.number(),
    graph: GraphSettingsSchema,
    expressions: z
      .object({
        list: z.array(StateExpressionSchema),
      })
      .loose(),
  })
  .loose();
export type GraphState = z.infer<typeof GraphStateSchema>;
