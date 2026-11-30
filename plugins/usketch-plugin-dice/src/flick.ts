import type { BoardStore, EventBus } from "@edv4h/usketch-shared";
import { isDice } from "./dice-shape.js";

export interface FlickOptions {
	/** Slowest flick that throws, in screen pixels per second. Default 500. */
	minSpeed?: number;
	/** The drag must still be moving this close to the drop to throw, milliseconds. Default 140. */
	maxPause?: number;
	/** How far back the release speed is measured, milliseconds. Default 80. */
	window?: number;
	now?: () => number;
	/** The dice to throw and the release velocity (board pixels per second). */
	onFlick: (ids: string[], velocity: { x: number; y: number }) => void;
}

interface Sample {
	t: number;
	x: number;
	y: number;
}

type PointerPayload = {
	worldPoint?: { x: number; y: number };
	worldX?: number;
	worldY?: number;
};

const worldOf = (e: PointerPayload): { x: number; y: number } | null => {
	if (e.worldPoint) return e.worldPoint;
	if (typeof e.worldX === "number" && typeof e.worldY === "number")
		return { x: e.worldX, y: e.worldY };
	return null;
};

/** A drop counts as the end of the drag it follows only this soon after the pointer is let go. */
const DROP_GRACE = 500;

/**
 * Tell a flick from a move: the pointer is sampled while it moves, and when a
 * drag of dice ends (`shapes:move-end`) right after the pointer was let go
 * still moving fast, the dragged dice are thrown at the release velocity. A
 * drag that stops before the drop only moves them.
 */
export function setupFlick(
	store: BoardStore,
	events: Pick<EventBus, "on">,
	opts: FlickOptions,
): () => void {
	const minSpeed = opts.minSpeed ?? 500;
	const maxPause = opts.maxPause ?? 140;
	const window = opts.window ?? 80;
	const now =
		opts.now ?? (() => (typeof performance !== "undefined" ? performance.now() : Date.now()));
	let samples: Sample[] = [];
	let release: { t: number; velocity: { x: number; y: number } | null } | null = null;

	const offDown = events.on("canvas:pointerdown", () => {
		samples = [];
		release = null;
	});
	const offMove = events.on("canvas:pointermove", (e: PointerPayload) => {
		const p = worldOf(e);
		if (!p) return;
		const t = now();
		samples.push({ t, x: p.x, y: p.y });
		while (samples.length > 2 && t - (samples[0]?.t ?? t) > window) samples.shift();
	});
	const offUp = events.on("canvas:pointerup", () => {
		const t = now();
		const first = samples[0];
		const last = samples.at(-1);
		let velocity: { x: number; y: number } | null = null;
		// Still moving when let go: the speed over the last few samples.
		if (first && last && first !== last && t - last.t <= maxPause) {
			const dt = Math.max(8, last.t - first.t) / 1000;
			velocity = { x: (last.x - first.x) / dt, y: (last.y - first.y) / dt };
		}
		release = { t, velocity };
		samples = [];
	});

	const offMoveEnd = events.on("shapes:move-end", ({ shapeIds }) => {
		const r = release;
		release = null;
		if (!r?.velocity || now() - r.t > DROP_GRACE) return;
		const dice = shapeIds.filter((id) => isDice(store.getShape(id)));
		if (dice.length === 0) return;
		const zoom = store.getViewport().zoom || 1;
		if (Math.hypot(r.velocity.x, r.velocity.y) * zoom < minSpeed) return;
		opts.onFlick(dice, r.velocity);
	});

	return () => {
		offDown();
		offMove();
		offUp();
		offMoveEnd();
	};
}
