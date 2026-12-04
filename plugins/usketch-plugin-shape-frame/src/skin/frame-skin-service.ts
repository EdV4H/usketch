// The frame skins' host-facing API. Operation logic lives in plain functions that take
// the BoardStore (per docs/plugin-system-design.md); the HUD and the service only call them.
import {
	type BoardStore,
	type Command,
	type CommandRegistry,
	defineService,
	type ServiceRegistry,
} from "@edv4h/usketch-shared";
import { createBatchUpdateShapesCommand } from "@edv4h/usketch-store";
import type { FrameShapeData } from "../types.js";
import type { FrameSkinRegistry } from "./frame-skin-registry.js";
import type { FrameSkin, FrameSkinRef } from "./frame-skin-types.js";

/** Smallest and largest skin scale the operations accept. */
export const MIN_FRAME_SKIN_SCALE = 0.1;
export const MAX_FRAME_SKIN_SCALE = 10;

type FrameUpdate = { id: string; from: Partial<FrameShapeData>; to: Partial<FrameShapeData> };

/** The frame shapes among `ids` (unknown ids and other shape types are skipped). */
export function getFrameShapes(store: BoardStore, ids: Iterable<string>): FrameShapeData[] {
	const out: FrameShapeData[] = [];
	for (const id of ids) {
		const shape = store.getShape(id);
		if (shape?.type === "frame") out.push(shape as FrameShapeData);
	}
	return out;
}

function toCommand(store: BoardStore, updates: FrameUpdate[]): Command | null {
	return updates.length > 0 ? createBatchUpdateShapesCommand(store, updates) : null;
}

function sameRef(a: FrameSkinRef | undefined, b: FrameSkinRef | undefined): boolean {
	return a?.id === b?.id && a?.scale === b?.scale;
}

/**
 * Undoable command giving the frames among `ids` the skin `skinId` (keeping each
 * frame's scale), or taking their skin off (`null`). Returns `null` when nothing changes.
 */
export function setFrameSkin(
	store: BoardStore,
	ids: Iterable<string>,
	skinId: string | null,
): Command | null {
	const updates: FrameUpdate[] = [];
	for (const frame of getFrameShapes(store, ids)) {
		const scale = frame.frameSkin?.scale;
		const next: FrameSkinRef | undefined =
			skinId === null ? undefined : scale === undefined ? { id: skinId } : { id: skinId, scale };
		if (sameRef(frame.frameSkin, next)) continue;
		updates.push({ id: frame.id, from: { frameSkin: frame.frameSkin }, to: { frameSkin: next } });
	}
	return toCommand(store, updates);
}

/**
 * Undoable command setting the skin scale of the frames among `ids` that have a skin
 * (clamped to {@link MIN_FRAME_SKIN_SCALE} … {@link MAX_FRAME_SKIN_SCALE}; 1 is stored as
 * no scale). Frames without a skin are skipped. Returns `null` when nothing changes.
 */
export function setFrameSkinScale(
	store: BoardStore,
	ids: Iterable<string>,
	scale: number,
): Command | null {
	if (!Number.isFinite(scale)) return null;
	const clamped = Math.min(MAX_FRAME_SKIN_SCALE, Math.max(MIN_FRAME_SKIN_SCALE, scale));
	const updates: FrameUpdate[] = [];
	for (const frame of getFrameShapes(store, ids)) {
		if (!frame.frameSkin) continue;
		const next: FrameSkinRef =
			clamped === 1 ? { id: frame.frameSkin.id } : { id: frame.frameSkin.id, scale: clamped };
		if (sameRef(frame.frameSkin, next)) continue;
		updates.push({ id: frame.id, from: { frameSkin: frame.frameSkin }, to: { frameSkin: next } });
	}
	return toCommand(store, updates);
}

/** Frame skin operations bound to a board's store, undo history and skin registry. */
export interface FrameSkinApi {
	/** Add (or replace) a skin frames can use. Returns a function that removes it. */
	registerSkin(skin: FrameSkin): () => void;
	getSkin(id: string): FrameSkin | undefined;
	listSkins(): readonly FrameSkin[];
	/** Called after a skin is registered or removed. Returns an unsubscribe. */
	subscribe(listener: () => void): () => void;
	/** Give frames a skin, or take it off with `null` (default: the selected frames). */
	setSkin(skinId: string | null, ids?: Iterable<string>): void;
	/** Set the skin scale of frames that have a skin (default: the selected frames). */
	setScale(scale: number, ids?: Iterable<string>): void;
}

/** Typed service handle for the frame skin API. Get it via {@link getFrameSkinApi}. */
export const frameSkinService = defineService<FrameSkinApi>("usketch-plugin-shape-frame:skins");

export function createFrameSkinApi(
	store: BoardStore,
	commands: CommandRegistry,
	registry: FrameSkinRegistry,
): FrameSkinApi {
	const run = (cmd: Command | null) => {
		if (cmd) commands.execute(cmd);
	};
	return {
		registerSkin: (skin) => registry.register(skin),
		getSkin: (id) => registry.get(id),
		listSkins: () => registry.list(),
		subscribe: (listener) => registry.subscribe(listener),
		setSkin: (skinId, ids = store.getSelection()) => run(setFrameSkin(store, ids, skinId)),
		setScale: (scale, ids = store.getSelection()) => run(setFrameSkinScale(store, ids, scale)),
	};
}

/** Host accessor: `getFrameSkinApi(app.services)?.registerSkin({ … })`. */
export function getFrameSkinApi(services: ServiceRegistry): FrameSkinApi | undefined {
	return frameSkinService.get(services);
}
