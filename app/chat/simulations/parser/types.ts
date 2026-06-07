import { z } from "zod";

/**
 * Simulation format for the frontend: the input type for the matter-js renderer
 * and the validation boundary for simulations coming back from the Python server.
 *
 * The matter-js body/render option objects are intentionally NOT mirrored
 * 1:1 here — we expose only the curated subset the server is allowed to set.
 */

export enum Shapes {
    Rectangle = "RECTANGLE",
    Circle = "CIRCLE",
    Polygon = "POLYGON",
    Vertices = "VERTICES",
}

/** Selects which force model the simulation runs under. */
export enum EngineType {
    /** Uniform gravity from engine.gravity — normal falling/stacking scenes. */
    Default = "DEFAULT",
    /** Mutual Newtonian gravitation between all bodies — space / orbital scenes. */
    Orbital = "ORBITAL",
}

const PointSchema = z.object({
    x: z.number(),
    y: z.number(),
});

const RectangleArgs = z.object({
    width: z.number().positive(),
    height: z.number().positive(),
});

const CircleArgs = z.object({
    radius: z.number().positive(),
});

const PolygonArgs = z.object({
    sides: z.number().int().min(3),
    radius: z.number().positive(),
});

const VerticesArgs = z.object({
    vertices: z.array(PointSchema).min(3),
});

const ShapeSchema = z.discriminatedUnion("name", [
    z.object({ name: z.literal(Shapes.Rectangle), args: RectangleArgs }),
    z.object({ name: z.literal(Shapes.Circle), args: CircleArgs }),
    z.object({ name: z.literal(Shapes.Polygon), args: PolygonArgs }),
    z.object({ name: z.literal(Shapes.Vertices), args: VerticesArgs }),
]);

/** Curated subset of matter-js IChamferableBodyDefinition the server may set. */
const BodyOptionsSchema = z
    .object({
        isStatic: z.boolean().optional(),
        restitution: z.number().min(0).max(1).optional(),
        friction: z.number().min(0).max(1).optional(),
        frictionAir: z.number().min(0).optional(),
        frictionStatic: z.number().min(0).optional(),
        density: z.number().positive().optional(),
        densitySlider: z.boolean().optional(),
        angle: z.number().optional(),
        collisionFilter: z
            .object({
                category: z.number().int().optional(),
                mask: z.number().int().optional(),
                group: z.number().int().optional(),
            })
            .strict()
            .optional(),
    })
    .strict();

/** Curated subset of matter-js IBodyRenderOptions (no sprite). */
const RenderOptionsSchema = z
    .object({
        fillStyle: z.string().optional(),
        strokeStyle: z.string().optional(),
        lineWidth: z.number().min(0).optional(),
        opacity: z.number().min(0).max(1).optional(),
        visible: z.boolean().optional(),
    })
    .strict();

export const SimBodySchema = z.object({
    label: z.string().min(1),
    shape: ShapeSchema,
    position: PointSchema,
    velocity: PointSchema.optional(),
    options: BodyOptionsSchema.default({}),
    render_options: RenderOptionsSchema.default({}),
});

export const SimConstraintSchema = z.object({
    bodyA: z.string(),
    bodyB: z.string().optional(),
    damping: z.number().min(0).default(0),
    label: z.string(),
    length: z.number().min(0),
    lengthSlider: z.boolean().optional(),
    pointA: PointSchema,
    pointB: PointSchema,
    stiffness: z.number().min(0).max(1),
    stiffnessSlider: z.boolean().optional(),
});

export const SimEngineSchema = z.object({
    gravity: z.object({
        x: z.number().default(0),
        y: z.number().default(1),
        scale: z.number().default(0.001),
    }),
});

export const StructuredSimulationSchema = z.object({
    engine_type: z.nativeEnum(EngineType).default(EngineType.Default),
    engine: SimEngineSchema,
    bodies: z.array(SimBodySchema).min(1),
    constraints: z.array(SimConstraintSchema).default([]),
});

export type Point = z.infer<typeof PointSchema>;
export type SimBodies = z.infer<typeof SimBodySchema>;
export type SimConstraint = z.infer<typeof SimConstraintSchema>;
export type SimEngine = z.infer<typeof SimEngineSchema>;
export type StructuredSimulation = z.infer<typeof StructuredSimulationSchema>;
