import { z } from "zod";

/**
 * Zod schemas for Desmos expression states — the payloads an agent emits to
 * draw on the calculator via `calculator.setExpression(...)`.
 *
 * Mirrors the Desmos v1.12 API. Field names match the library exactly so a
 * parsed object can be passed straight to `setExpression` / `setExpressions`.
 * https://www.desmos.com/api/v1.12/docs/index.html
 */

// --- Style enums (Desmos.Styles / Desmos.DragModes) ---------------------------

export const LineStyleSchema = z.enum(["SOLID", "DASHED", "DOTTED"]);
export type LineStyle = z.infer<typeof LineStyleSchema>;

export const PointStyleSchema = z.enum(["POINT", "OPEN", "CROSS"]);
export type PointStyle = z.infer<typeof PointStyleSchema>;

export const DragModeSchema = z.enum(["X", "Y", "XY", "NONE", "AUTO"]);
export type DragMode = z.infer<typeof DragModeSchema>;

// Slider/parametric/polar bounds are LaTeX strings (e.g. "0", "10", "2\\pi"),
// not numbers — Desmos accepts any constant LaTeX here.
export const SliderBoundsSchema = z.object({
  min: z.string(),
  max: z.string(),
  step: z.string().optional(),
});
export type SliderBounds = z.infer<typeof SliderBoundsSchema>;

export const DomainSchema = z.object({
  min: z.string(),
  max: z.string(),
});
export type Domain = z.infer<typeof DomainSchema>;

// --- Expression item (type: "expression") ------------------------------------

export const ExpressionItemSchema = z.object({
  type: z.literal("expression"),
  id: z.string(),
  latex: z.string().optional(),
  color: z.string().optional(),
  hidden: z.boolean().optional(),
  secret: z.boolean().optional(),

  // line / point / fill styling
  lineStyle: LineStyleSchema.optional(),
  lineWidth: z.union([z.number(), z.string()]).optional(),
  lineOpacity: z.union([z.number(), z.string()]).optional(),
  pointStyle: PointStyleSchema.optional(),
  pointSize: z.union([z.number(), z.string()]).optional(),
  pointOpacity: z.union([z.number(), z.string()]).optional(),
  points: z.boolean().optional(),
  lines: z.boolean().optional(),
  fill: z.boolean().optional(),
  fillOpacity: z.union([z.number(), z.string()]).optional(),

  // interaction / labels
  dragMode: DragModeSchema.optional(),
  label: z.string().optional(),
  showLabel: z.boolean().optional(),
  labelSize: z.string().optional(),

  // sliders / parametric / polar / animation
  sliderBounds: SliderBoundsSchema.optional(),
  parametricDomain: DomainSchema.optional(),
  polarDomain: DomainSchema.optional(),
  playing: z.boolean().optional(),
});
export type ExpressionItem = z.infer<typeof ExpressionItemSchema>;

// --- Table item (type: "table") ----------------------------------------------

export const TableColumnSchema = z.object({
  latex: z.string(),
  values: z.array(z.string()).optional(),
  color: z.string().optional(),
  hidden: z.boolean().optional(),
  points: z.boolean().optional(),
  lines: z.boolean().optional(),
  lineStyle: LineStyleSchema.optional(),
  pointStyle: PointStyleSchema.optional(),
  dragMode: DragModeSchema.optional(),
});
export type TableColumn = z.infer<typeof TableColumnSchema>;

export const TableItemSchema = z.object({
  type: z.literal("table"),
  id: z.string(),
  columns: z.array(TableColumnSchema),
});
export type TableItem = z.infer<typeof TableItemSchema>;

// --- Text/note item (type: "text") -------------------------------------------

export const TextItemSchema = z.object({
  type: z.literal("text"),
  id: z.string(),
  text: z.string(),
});
export type TextItem = z.infer<typeof TextItemSchema>;

// --- Discriminated union over all expression kinds ---------------------------

export const ExpressionStateSchema = z.discriminatedUnion("type", [
  ExpressionItemSchema,
  TableItemSchema,
  TextItemSchema,
]);
export type ExpressionState = z.infer<typeof ExpressionStateSchema>;

/**
 * Agent-friendly input: a plain expression where `type` defaults to
 * "expression". Use this to parse model output that omits the discriminator,
 * then hand the result to `setExpression`.
 */
export const ExpressionInputSchema = z.preprocess(
  (value: unknown) =>
    value && typeof value === "object" && !("type" in value)
      ? { ...value, type: "expression" }
      : value,
  ExpressionStateSchema,
);
