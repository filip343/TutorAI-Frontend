"use client";

import { useEffect, useRef } from "react";
import { Composite, Engine, Mouse, MouseConstraint, Render, Runner } from "matter-js";
import { RenderSimJSON } from "./parser/parser";
import { StructuredSimulation } from "./parser/types";

const WIDTH = 800;
const HEIGHT = 600;

// matter-js stores its bound DOM handlers on the Mouse object, but @types/matter-js
// doesn't expose them. We need them to detach listeners on cleanup (the canvas
// element is reused across re-renders, so listeners would otherwise accumulate).
type MouseHandlers = {
    mousemove: (e: Event) => void;
    mousedown: (e: Event) => void;
    mouseup: (e: Event) => void;
    mousewheel: (e: Event) => void;
};

export default function SimulationCanvas({ sim, resetKey = 0 }: { sim: StructuredSimulation; resetKey?: number }) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    // `resetKey` is in the dependency list purely so that bumping it tears down the
    // current engine and rebuilds it from `sim`'s initial positions/velocities —
    // i.e. it replays the scene from the start.
    useEffect(() => {
        if (!canvasRef.current) return;

        const engine = RenderSimJSON(sim);

        const render = Render.create({
            canvas: canvasRef.current,
            engine,
            options: {
                width: WIDTH,
                height: HEIGHT,
                wireframes: false,
                background: "#090c1c",
            },
        });

        // Let the user drag bodies around with the mouse / touch.
        const mouse = Mouse.create(render.canvas);
        const mouseConstraint = MouseConstraint.create(engine, {
            mouse,
            constraint: { stiffness: 0.2, render: { visible: false } },
        });
        Composite.add(engine.world, mouseConstraint);
        render.mouse = mouse;

        Render.run(render);
        const runner = Runner.create();
        Runner.run(runner, engine);

        return () => {
            Render.stop(render);
            Runner.stop(runner);
            Engine.clear(engine);

            // Detach the listeners matter-js attached to the (reused) canvas.
            const el = render.canvas;
            const h = mouse as unknown as MouseHandlers;
            el.removeEventListener("mousemove", h.mousemove);
            el.removeEventListener("mousedown", h.mousedown);
            el.removeEventListener("mouseup", h.mouseup);
            el.removeEventListener("mousewheel", h.mousewheel);
            el.removeEventListener("DOMMouseScroll", h.mousewheel);
            el.removeEventListener("touchmove", h.mousemove);
            el.removeEventListener("touchstart", h.mousedown);
            el.removeEventListener("touchend", h.mouseup);
        };
    }, [sim, resetKey]);

    return (
        <div
            className="mx-auto w-full max-w-[680px] overflow-hidden rounded-xl border border-white/10"
            style={{ boxShadow: "0 0 60px -24px rgba(255,201,135,.45)" }}
        >
            <canvas
                ref={canvasRef}
                width={WIDTH}
                height={HEIGHT}
                className="block aspect-[4/3] h-auto w-full touch-none"
            />
        </div>
    );
}
