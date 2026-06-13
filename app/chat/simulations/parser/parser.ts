import { Bodies, Body, Composite, Constraint, Engine, Events, IConstraintDefinition } from "matter-js";
import { SimBodies, SimConstraint, StructuredSimulation, Shapes, EngineType } from "./types";

// The LLM's structured output serializes every optional field as an explicit
// null (Pydantic Optional[...] = None). matter-js treats those nulls as real
// values instead of falling back to its defaults — e.g. render.visible:null is
// falsy so the body is never drawn, and options.density:null makes Body.setDensity
// produce a NaN mass. Drop every null/undefined key so matter-js uses its defaults.
const stripNullish = <T extends object>(o: T | undefined): Partial<T> =>
    o ? (Object.fromEntries(Object.entries(o).filter(([, v]) => v != null)) as Partial<T>) : {};

const buildBody = (bodyDef: SimBodies): Body => {
    const { position, options, render_options, label, shape } = bodyDef;
    const opts = { ...stripNullish(options), label, render: stripNullish(render_options) };
    // densitySlider is UI-only metadata; keep it out of the matter-js body opts.
    delete (opts as { densitySlider?: boolean }).densitySlider;

    switch (shape.name) {
        case Shapes.Rectangle:
            return Bodies.rectangle(position.x, position.y, shape.args.width, shape.args.height, opts);
        case Shapes.Circle:
            return Bodies.circle(position.x, position.y, shape.args.radius, opts);
        case Shapes.Polygon:
            return Bodies.polygon(position.x, position.y, shape.args.sides, shape.args.radius, opts);
        case Shapes.Vertices:
            return Bodies.fromVertices(position.x, position.y, [shape.args.vertices], opts);
    }
};

const createBody = (bodyDef: SimBodies): Body => {
    const body = buildBody(bodyDef);
    // Initial velocity must be set via setVelocity (which adjusts positionPrev for
    // the Verlet integrator); passing it through body options would be overwritten
    // on the first tick. Needed for ORBITAL scenes where planets start in motion.
    if (bodyDef.velocity) Body.setVelocity(body, bodyDef.velocity);
    return body;
};

const createConstraint = (constraintDef: SimConstraint, bodies: Body[]): Constraint => {
    // Generated constraints carry the same explicit-null fields as bodies
    // (damping/stiffness/length/pointA/pointB/label all serialized as null).
    // Constraint.create mishandles an explicit null length/pointA/pointB, so
    // strip nullish first and let matter-js compute its defaults. The string
    // bodyA/bodyB labels are resolved to real bodies and added after stripping;
    // the UI-only *Slider flags are deliberately not forwarded.
    const opts = stripNullish<IConstraintDefinition>({
        damping: constraintDef.damping,
        label: constraintDef.label,
        length: constraintDef.length,
        pointA: constraintDef.pointA,
        pointB: constraintDef.pointB,
        stiffness: constraintDef.stiffness,
    });
    return Constraint.create({
        ...opts,
        bodyA: bodies.find(b => b.label === constraintDef.bodyA),
        bodyB: constraintDef.bodyB ? bodies.find(b => b.label === constraintDef.bodyB) : undefined,
    });
};

const GetBodiesJSON = (bodiesStr: Array<SimBodies>): Composite => {
    const composite = Composite.create();
    Composite.add(composite, bodiesStr.map(createBody));
    return composite;
};

const GetConstraintsJSON = (constraintsStr: Array<SimConstraint>, bodies: Body[]): Composite => {
    const composite = Composite.create();
    Composite.add(composite, constraintsStr.map(c => createConstraint(c, bodies)));
    return composite;
};

// A constraint at/under this resting length is treated as a rigid pin (a pivot
// or chain link) rather than a spring.
const ZERO_LENGTH_EPSILON = 1;

/**
 * Two bodies pinned together by a near-zero-length constraint sit on top of
 * each other. Left colliding, they fight the constraint and jitter, so we drop
 * each such pair into a shared non-colliding group. Bodies linked through a
 * chain of these constraints are merged into one group so the whole chain
 * passes through itself cleanly.
 *
 * We only touch bodies that still have the default group (0) — a group the
 * simulation set explicitly is left as-is rather than overwritten.
 */
const applyZeroLengthCollisionFilters = (constraintsStr: Array<SimConstraint>, bodies: Body[]): void => {
    const byLabel = new Map(bodies.map(b => [b.label, b]));
    // body -> the non-colliding group we assigned it (only bodies we own)
    const groups = new Map<Body, number>();
    // A body is ours to set if it's still on the default group or we already
    // assigned it; a body with its own explicit group is off-limits.
    const owned = (body: Body): boolean => groups.has(body) || body.collisionFilter.group === 0;

    for (const c of constraintsStr) {
        if (c.length > ZERO_LENGTH_EPSILON) continue;
        const a = byLabel.get(c.bodyA);
        const b = c.bodyB ? byLabel.get(c.bodyB) : undefined;
        if (!a || !b) continue; // need two real bodies to share a group
        if (!owned(a) || !owned(b)) continue; // don't clobber an explicit group

        const groupA = groups.get(a);
        const groupB = groups.get(b);
        let group: number;
        if (groupA === undefined && groupB === undefined) {
            group = Body.nextGroup(true); // fresh negative (non-colliding) group
        } else if (groupA === undefined) {
            group = groupB!;
        } else if (groupB === undefined) {
            group = groupA;
        } else if (groupA !== groupB) {
            // Both already grouped but separately: fold groupB into groupA.
            group = groupA;
            for (const [body, g] of groups) {
                if (g === groupB) {
                    groups.set(body, group);
                    body.collisionFilter.group = group;
                }
            }
        } else {
            group = groupA;
        }

        groups.set(a, group);
        groups.set(b, group);
        a.collisionFilter.group = group;
        b.collisionFilter.group = group;
    }
};

// Newtonian gravitation tuned for the canvas scale (pixels, mass = density*area,
// Engine.update at 1000/60). Softening keeps the force finite when bodies get close.
const GRAVITATIONAL_CONSTANT = 0.01;
const ORBITAL_SOFTENING = 25;

// The bodies the orbital engine acts on: static bodies neither feel the mutual
// gravity nor get re-centered, so they're excluded from both the force loop and
// the center-of-mass calculation.
const orbitalBodies = (engine: Engine): Body[] =>
    Composite.allBodies(engine.world).filter(b => !b.isStatic);

// Mass-weighted average position of the given bodies.
const centerOfMass = (bodies: Body[]): { x: number; y: number } => {
    let totalMass = 0;
    let x = 0;
    let y = 0;
    for (const b of bodies) {
        totalMass += b.mass;
        x += b.mass * b.position.x;
        y += b.mass * b.position.y;
    }
    return totalMass > 0 ? { x: x / totalMass, y: y / totalMass } : { x: 0, y: 0 };
};

/**
 * ORBITAL scenes have no uniform gravity. Instead, on every tick we apply mutual
 * Newtonian attraction between all bodies (F = G*m1*m2/r^2). A heavy central body
 * stays roughly fixed while lighter bodies given a tangential initial velocity
 * orbit it — with no visible tether, unlike a constraint-based approximation.
 *
 * Any net momentum (or integration error) would let the whole system slowly drift
 * across the canvas. To prevent that, after each step we translate every body so
 * the system's center of mass returns to where it started. Body.translate shifts
 * position and positionPrev together, so velocities — and the orbital motion —
 * are preserved; only the common reference frame is pinned.
 */
const applyOrbitalGravity = (engine: Engine): void => {
    const initialCenter = centerOfMass(orbitalBodies(engine));

    Events.on(engine, "beforeUpdate", () => {
        const bodies = orbitalBodies(engine);
        for (const a of bodies) {
            let fx = 0;
            let fy = 0;
            for (const b of Composite.allBodies(engine.world)) {
                if (a === b) continue;
                const dx = b.position.x - a.position.x;
                const dy = b.position.y - a.position.y;
                const distSq = dx * dx + dy * dy + ORBITAL_SOFTENING * ORBITAL_SOFTENING;
                const dist = Math.sqrt(distSq);
                const f = (GRAVITATIONAL_CONSTANT * a.mass * b.mass) / distSq;
                fx += (f * dx) / dist;
                fy += (f * dy) / dist;
            }
            Body.applyForce(a, a.position, { x: fx, y: fy });
        }
    });

    Events.on(engine, "afterUpdate", () => {
        const bodies = orbitalBodies(engine);
        const center = centerOfMass(bodies);
        const dx = initialCenter.x - center.x;
        const dy = initialCenter.y - center.y;
        if (dx === 0 && dy === 0) return;
        for (const b of bodies) Body.translate(b, { x: dx, y: dy });
    });
};

// Initial speeds above this read as a blur and fly off the 800x600 canvas almost
// instantly. Real generated scenes (incl. orbital, ~3-4 px/step) sit well under it;
// only runaway values from an over-literal "super fast" prompt trip the guard.
const MAX_INITIAL_SPEED = 30;
// Effective downward pull ~= gravity.scale * |(x,y)|. matter-js' default scale is
// 0.001; past this cap the whole world falls unwatchably fast.
const MAX_GRAVITY_SCALE = 0.005;

/**
 * Safety net for prompts that push values too high to render sensibly. The model
 * is told to keep speeds watchable (see the backend system prompt), but if it
 * emits a body moving thousands of px/step or a huge gravity scale anyway, the
 * scene is unusable. We scale such values back down WITHOUT mutating the input
 * (SimulationGenerator keeps it in React state and the controls derive from it):
 *
 * - velocities: if the fastest body exceeds MAX_INITIAL_SPEED, scale EVERY body's
 *   velocity by the same factor, so relative motion (and orbital ratios) is preserved;
 * - gravity: clamp engine.gravity.scale to MAX_GRAVITY_SCALE (orbital scenes use
 *   scale 0, so they're untouched).
 *
 * Returns the original object when nothing exceeds the thresholds, so it's a no-op
 * on normal scenes and idempotent across slider-driven replays.
 */
const normalizeSimulationSpeed = (sim: StructuredSimulation): StructuredSimulation => {
    const speed = (b: SimBodies): number =>
        b.velocity ? Math.hypot(b.velocity.x, b.velocity.y) : 0;
    const maxSpeed = sim.bodies.reduce((m, b) => Math.max(m, speed(b)), 0);
    const velocityFactor = maxSpeed > MAX_INITIAL_SPEED ? MAX_INITIAL_SPEED / maxSpeed : 1;

    const { scale } = sim.engine.gravity;
    const clampedScale = Math.min(scale, MAX_GRAVITY_SCALE);

    if (velocityFactor === 1 && clampedScale === scale) return sim;

    return {
        ...sim,
        engine: { ...sim.engine, gravity: { ...sim.engine.gravity, scale: clampedScale } },
        bodies:
            velocityFactor === 1
                ? sim.bodies
                : sim.bodies.map((b) =>
                      b.velocity
                          ? {
                                ...b,
                                velocity: {
                                    x: b.velocity.x * velocityFactor,
                                    y: b.velocity.y * velocityFactor,
                                },
                            }
                          : b,
                  ),
    };
};

export const RenderSimJSON = (rawSim: StructuredSimulation): Engine => {
    const structuredSim = normalizeSimulationSpeed(rawSim);
    const orbital = structuredSim.engine_type === EngineType.Orbital;
    // In ORBITAL mode the uniform gravity field is replaced by mutual gravitation.
    const engine = Engine.create({
        gravity: orbital ? { x: 0, y: 0, scale: 0 } : structuredSim.engine.gravity,
    });
    const bodiesComposite = GetBodiesJSON(structuredSim.bodies);
    const bodies = Composite.allBodies(bodiesComposite);
    applyZeroLengthCollisionFilters(structuredSim.constraints, bodies);
    const constraintsComposite = GetConstraintsJSON(structuredSim.constraints, bodies);
    Composite.add(engine.world, [bodiesComposite, constraintsComposite]);
    if (orbital) applyOrbitalGravity(engine);
    return engine;
};
