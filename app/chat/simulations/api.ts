import { StructuredSimulation } from "./parser/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

/** Ask the backend to turn a prompt into a StructuredSimulation. */
export async function generateSimulation(prompt: string): Promise<StructuredSimulation> {
    const res = await fetch(`${API_URL}/api/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
    });

    if (!res.ok) {
        const body = await res.json().catch(() => null);
        if (res.status === 429) throw new Error("Rate limited — wait a moment and try again.");
        throw new Error(body?.error ?? `Request failed (${res.status})`);
    }
    return res.json();
}
