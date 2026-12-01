import {
	type BoardStore,
	type BoundingBox,
	type CanvasPointerEvent,
	type Command,
	type CommandRegistry,
	DEFAULT_STYLE,
	generateId,
	type ShapeData,
	type ToolContext,
} from "@edv4h/usketch-shared";
import { createAddShapeCommand, createBatchUpdateShapesCommand } from "@edv4h/usketch-store";
import { TUNING } from "./config.js";
import { type FreedrawPenDefinition, getPenDefinition } from "./custom-pens.js";
import { snapEndpoints } from "./endpoint-snap.js";
import { createEraseStrokesCommand, findErasedStrokes } from "./eraser.js";
import { smoothPressure, speedPressure } from "./geometry/brush-outline.js";
import { penHalfWidth } from "./geometry/hit.js";
import { simplifyPoints } from "./geometry/simplify.js";
import { DEFAULT_PEN, penMeta } from "./pen-meta.js";
import { type FreedrawSettingsStore, penSize } from "./settings-store.js";
import {
	findStrokeCrossings,
	mergeCrossings,
	strokeJoinModes,
	trimOvershoots,
} from "./stroke-crossings.js";
import { createJoinGroupCommand, GROUP_TYPE } from "./stroke-group.js";
import type {
	FreedrawShapeData,
	PenId,
	StrokeCrossing,
	StrokeJoins,
	StrokePoint,
} from "./types.js";
import type { PointerStore } from "./ui/cursor-overlay.js";

interface StrokeState {
	id: string;
	pen: PenId;
	size: number;
	color: string;
	alpha: number;
	variable: boolean;
	points: StrokePoint[];
	lastScreenX: number;
	lastScreenY: number;
	lastT: number;
	prevP: number;
}

interface EraseState {
	removed: Map<string, ShapeData>;
}

function boundsOf(points: StrokePoint[], pad: number): BoundingBox {
	let minX = Number.POSITIVE_INFINITY;
	let minY = Number.POSITIVE_INFINITY;
	let maxX = Number.NEGATIVE_INFINITY;
	let maxY = Number.NEGATIVE_INFINITY;
	for (const p of points) {
		if (p.x < minX) minX = p.x;
		if (p.y < minY) minY = p.y;
		if (p.x > maxX) maxX = p.x;
		if (p.y > maxY) maxY = p.y;
	}
	return {
		x: minX - pad,
		y: minY - pad,
		width: maxX - minX + pad * 2,
		height: maxY - minY + pad * 2,
	};
}

const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

export interface DrawController {
	onPointerDown(toolCtx: ToolContext, event: CanvasPointerEvent): void;
	onPointerMove(toolCtx: ToolContext, event: CanvasPointerEvent): void;
	onPointerUp(toolCtx: ToolContext, event: CanvasPointerEvent): void;
	/** ツール無効化時のクリーンアップ。 */
	reset(): void;
}

/** つなぐ相手: 同じペンの、確定した freedraw の線。 */
function snapTargets(toolCtx: ToolContext, pen: PenId, selfId: string): FreedrawShapeData[] {
	const out: FreedrawShapeData[] = [];
	for (const [, shape] of toolCtx.store.getShapes()) {
		if (shape.type !== "freedraw" || shape.id === selfId) continue;
		const f = shape as FreedrawShapeData;
		if (f.draft || (f.pen ?? DEFAULT_PEN) !== pen) continue;
		out.push(f);
	}
	return out;
}

export function createDrawController(
	settings: FreedrawSettingsStore,
	pointer: PointerStore,
): DrawController {
	let stroke: StrokeState | null = null;
	let erase: EraseState | null = null;
	let raf = 0;

	function buildStyle(color: string, size: number, alpha: number) {
		return { ...DEFAULT_STYLE, stroke: color, strokeWidth: size, opacity: alpha };
	}

	function flush(toolCtx: ToolContext) {
		if (raf) return;
		raf = requestAnimationFrame(() => {
			raf = 0;
			if (!stroke) return;
			const pad = penHalfWidth(stroke.pen, stroke.size);
			const b = boundsOf(stroke.points, pad);
			toolCtx.store.updateShape(stroke.id, {
				x: b.x,
				y: b.y,
				width: b.width,
				height: b.height,
				points: [...stroke.points],
			} as Partial<FreedrawShapeData>);
		});
	}

	function doErase(toolCtx: ToolContext, world: { x: number; y: number }) {
		if (!erase) return;
		const eraserSize = settings.getSnapshot().eraserSize;
		const hits = findErasedStrokes(toolCtx.store, world, eraserSize);
		for (const s of hits) {
			if (!erase.removed.has(s.id)) {
				erase.removed.set(s.id, { ...s });
				toolCtx.store.deleteShape(s.id);
			}
		}
	}

	return {
		onPointerDown(toolCtx, event) {
			if (event.button !== 0) return;
			pointer.set(event.worldPoint);
			const s = settings.getSnapshot();

			if (s.mode === "eraser") {
				erase = { removed: new Map() };
				doErase(toolCtx, event.worldPoint);
				return;
			}

			const pen = s.pen;
			const size = penSize(s, pen);
			const m = penMeta(pen);
			const id = generateId();
			const first: StrokePoint = {
				x: event.worldPoint.x,
				y: event.worldPoint.y,
				p: m.variable ? TUNING.startPressure : undefined,
			};
			stroke = {
				id,
				pen,
				size,
				color: s.color,
				alpha: m.alpha,
				variable: m.variable,
				points: [first],
				lastScreenX: event.screenPoint.x,
				lastScreenY: event.screenPoint.y,
				lastT: now(),
				prevP: TUNING.startPressure,
			};
			const shape: FreedrawShapeData = {
				id,
				type: "freedraw",
				x: event.worldPoint.x,
				y: event.worldPoint.y,
				width: 0,
				height: 0,
				style: buildStyle(s.color, size, m.alpha),
				points: [first],
				pen,
				draft: true,
			};
			toolCtx.store.addShape(shape);
		},

		onPointerMove(toolCtx, event) {
			pointer.set(event.worldPoint);
			const s = settings.getSnapshot();

			if (s.mode === "eraser") {
				if (erase) doErase(toolCtx, event.worldPoint);
				return;
			}
			if (!stroke) return;

			const world = event.worldPoint;
			const last = stroke.points[stroke.points.length - 1];
			const movedWorld = Math.hypot(world.x - last.x, world.y - last.y);
			const zoom = toolCtx.store.getViewport().zoom || 1;
			// 間引き（screen px 基準を world に換算）。最初の点は除く。
			if (movedWorld < TUNING.minSampleDist / zoom && stroke.points.length > 1) {
				stroke.lastScreenX = event.screenPoint.x;
				stroke.lastScreenY = event.screenPoint.y;
				stroke.lastT = now();
				return;
			}

			let p: number | undefined;
			if (stroke.variable) {
				const t = now();
				const movedScreen = Math.hypot(
					event.screenPoint.x - stroke.lastScreenX,
					event.screenPoint.y - stroke.lastScreenY,
				);
				const target = speedPressure(movedScreen, t - stroke.lastT, s.brushDynamics);
				const sm = smoothPressure(stroke.prevP, target, TUNING.widthSmoothing);
				stroke.prevP = sm;
				p = sm;
			}
			stroke.points.push({ x: world.x, y: world.y, p });
			stroke.lastScreenX = event.screenPoint.x;
			stroke.lastScreenY = event.screenPoint.y;
			stroke.lastT = now();
			flush(toolCtx);
		},

		onPointerUp(toolCtx, event) {
			const s = settings.getSnapshot();

			if (s.mode === "eraser") {
				if (erase) {
					const removed = [...erase.removed.values()];
					erase = null;
					if (removed.length > 0) {
						toolCtx.commands.execute(createEraseStrokesCommand(toolCtx.store, removed));
					}
				}
				return;
			}

			if (!stroke) return;
			if (raf) {
				cancelAnimationFrame(raf);
				raf = 0;
			}
			const cur = stroke;
			stroke = null;

			// 確定: scratch を削除 → 間引き →（外から足したペンは finalize）→ undo 可能な追加コマンド。
			toolCtx.store.deleteShape(cur.id);
			const simplified = simplifyPoints(cur.points, TUNING.simplifyTolerance);
			const def = getPenDefinition(cur.pen);
			const finalized = def?.finalize?.(simplified, { size: cur.size });
			let points = finalized?.points ?? simplified;
			if (points.length === 0) return;
			let joins: StrokeJoins | undefined;
			let crossings: StrokeCrossing[] | undefined;
			let crossed: { id: string; crossings: StrokeCrossing[] }[] = [];
			let groupWith: string[] = [];
			const modes = strokeJoinModes(settings.getSnapshot(), event.ctrlKey || event.metaKey);
			if (modes.ends || modes.crossings !== "off") {
				const targets = snapTargets(toolCtx, cur.pen, cur.id);
				const ends = finalized?.snapEnds !== false;
				const zoom = toolCtx.store.getViewport().zoom || 1;
				const snapDist =
					def?.snapDistance?.(cur.size) ??
					TUNING.endpointSnapDist / zoom + penHalfWidth(cur.pen, cur.size);
				if (modes.crossings === "trim" && ends) {
					const found = findStrokeCrossings(cur.id, points, targets);
					const trimmed = trimOvershoots(
						points,
						found.crossings,
						TUNING.overshootTrimDist / zoom + penHalfWidth(cur.pen, cur.size),
					);
					points = trimmed.points;
					joins = trimmed.joins;
				}
				if (modes.ends && ends) {
					const snapped = snapEndpoints(points, targets, snapDist, joins);
					points = snapped.points;
					joins = snapped.joins;
					if (snapped.joinedTo?.start) groupWith.push(snapped.joinedTo.start);
					if (snapped.joinedTo?.end) groupWith.push(snapped.joinedTo.end);
				}
				if (modes.crossings === "record") {
					const found = findStrokeCrossings(cur.id, points, targets, joins);
					if (found.crossings.length > 0) crossings = found.crossings;
					crossed = found.crossed;
				}
				if (modes.crossings === "group" && toolCtx.shapes?.get(GROUP_TYPE)) {
					const found = findStrokeCrossings(cur.id, points, targets);
					// 端が相手の線に乗っている（中心どうしは交わらない）ものもまとめる。点は変えない。
					const touching = snapEndpoints(points, targets, snapDist, joins).joinedTo;
					groupWith = [
						...groupWith,
						...found.crossed.map((c) => c.id),
						...(touching?.start ? [touching.start] : []),
						...(touching?.end ? [touching.end] : []),
					];
				} else {
					groupWith = [];
				}
			}
			const pad = penHalfWidth(cur.pen, cur.size);
			const b = boundsOf(points, pad);
			const shape: FreedrawShapeData = {
				id: cur.id,
				type: "freedraw",
				x: b.x,
				y: b.y,
				width: b.width,
				height: b.height,
				style: buildStyle(cur.color, cur.size, cur.alpha),
				points,
				pen: cur.pen,
				...(finalized?.penData ? { penData: finalized.penData } : {}),
				...(joins ? { joins } : {}),
				...(crossings ? { crossings } : {}),
			};
			// 交わった相手の線にも交点を足す（線の追加と同じ 1 回の undo）。
			const linked = crossed.flatMap(({ id, crossings: add }) => {
				const other = toolCtx.store.getShape(id) as FreedrawShapeData | undefined;
				if (!other) return [];
				return [
					{
						id,
						from: { crossings: other.crossings } as Partial<ShapeData>,
						to: { crossings: mergeCrossings(other.crossings, add) } as Partial<ShapeData>,
					},
				];
			});
			const after: Command[] = [];
			if (linked.length > 0) after.push(createBatchUpdateShapesCommand(toolCtx.store, linked));
			if (groupWith.length > 0) {
				after.push(createJoinGroupCommand(toolCtx.store, cur.id, groupWith));
			}
			toolCtx.commands.execute(commitStroke(toolCtx.store, shape, def, after));
		},

		reset() {
			if (raf) {
				cancelAnimationFrame(raf);
				raf = 0;
			}
			stroke = null;
			erase = null;
			pointer.set(null);
		},
	};
}

/**
 * The command that adds a finished stroke, then `after` (e.g. marking the strokes it
 * crosses), plus whatever the pen's `onCommit` runs right after that (on the first
 * execute only), as one undo step: undo reverts the follow-ups newest first, then
 * `after`, then removes the stroke; redo replays them in order.
 */
export function commitStroke(
	store: BoardStore,
	shape: FreedrawShapeData,
	def: FreedrawPenDefinition | undefined,
	after: readonly Command[] = [],
): Command {
	const base = createAddShapeCommand(store, shape);
	const add: Command = {
		execute: () => {
			base.execute();
			for (const c of after) c.execute();
		},
		undo: () => {
			for (let k = after.length - 1; k >= 0; k--) after[k].undo();
			base.undo();
		},
	};
	const followUps: Command[] = [];
	let first = true;
	return {
		execute: () => {
			add.execute();
			if (!first) {
				for (const c of followUps) c.execute();
				return;
			}
			first = false;
			const added = store.getShape(shape.id) as FreedrawShapeData | undefined;
			if (!def?.onCommit || !added) return;
			const commands: CommandRegistry = {
				execute: (c) => {
					followUps.push(c);
					c.execute();
				},
				undo: () => {},
				redo: () => {},
				canUndo: () => false,
				canRedo: () => false,
				getHistorySize: () => 0,
				getCursor: () => 0,
			};
			try {
				def.onCommit({ ...added }, { store, commands });
			} catch (err) {
				// A host's follow-up must not lose the stroke or break the pointer-up.
				console.error(`freedraw: onCommit of pen "${def.id}" failed`, err);
			}
		},
		undo: () => {
			for (let k = followUps.length - 1; k >= 0; k--) followUps[k].undo();
			add.undo();
		},
	};
}
