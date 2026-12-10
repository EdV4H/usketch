// Camera shapes: a box of a fixed aspect ratio that says what the screen shows at a
// stop. With cameras on a page, the page is one timeline and each camera is a stop
// the presentation walks with → (see page-model.ts). A camera draws as a dashed
// outline while editing and is hidden while playing / presenting.
import { createAspectResize } from "@edv4h/usketch-shape-utils";
import {
	type BoardStore,
	type BoundingBox,
	type Command,
	DEFAULT_STYLE,
	generateId,
	type Point,
	type ShapeData,
	type ShapeDefinition,
	screenToWorld,
	type Viewport,
} from "@edv4h/usketch-shared";
import { createAddShapeCommand, createBatchUpdateShapesCommand } from "@edv4h/usketch-store";
import { orderAtEnd } from "./animation-ops.js";
import type { IsSlide } from "./page-model.js";
import { ANIMATION_KEY, type AnimationClip, CAMERA_SHAPE_TYPE } from "./types.js";
import { readAnimation } from "./validate.js";

export interface CameraShapeData extends ShapeData {
	type: typeof CAMERA_SHAPE_TYPE;
	/** Width / height the box is locked to. */
	cameraAspect?: number;
	name?: string;
}

export const CAMERA_ASPECTS: readonly { value: string; label: string; ratio: number }[] = [
	{ value: "16:9", label: "16:9", ratio: 16 / 9 },
	{ value: "4:3", label: "4:3", ratio: 4 / 3 },
	{ value: "1:1", label: "1:1", ratio: 1 },
	{ value: "9:16", label: "9:16（縦）", ratio: 9 / 16 },
];
export const DEFAULT_CAMERA_ASPECT = 16 / 9;
/** How long the view takes to move to a camera, by default (ms). */
export const DEFAULT_CAMERA_MOVE_MS = 800;
const MIN_CAMERA_WIDTH = 80;
/** Clicks within this many world units of the outline pick the camera (its inside stays clickable). */
const EDGE = 10;

export function cameraAspect(data: ShapeData): number {
	const a = (data as CameraShapeData).cameraAspect;
	if (typeof a === "number" && Number.isFinite(a) && a > 0) return a;
	const r = data.width / data.height;
	return Number.isFinite(r) && r > 0 ? r : DEFAULT_CAMERA_ASPECT;
}

export function aspectLabel(ratio: number): string {
	const hit = CAMERA_ASPECTS.find((a) => Math.abs(a.ratio - ratio) < 0.01);
	return hit?.value ?? ratio.toFixed(2);
}

const wideResize = createAspectResize(cameraAspect, { minWidth: MIN_CAMERA_WIDTH });

function getBounds(data: ShapeData): BoundingBox {
	return { x: data.x, y: data.y, width: data.width, height: data.height };
}

function hitTest(data: ShapeData, p: Point): boolean {
	const inX = p.x >= data.x - EDGE && p.x <= data.x + data.width + EDGE;
	const inY = p.y >= data.y - EDGE && p.y <= data.y + data.height + EDGE;
	if (!inX || !inY) return false;
	// The label tab above the top-left corner.
	if (p.y < data.y && p.y >= data.y - 28 && p.x <= data.x + 140) return true;
	const nearX = Math.abs(p.x - data.x) <= EDGE || Math.abs(p.x - (data.x + data.width)) <= EDGE;
	const nearY = Math.abs(p.y - data.y) <= EDGE || Math.abs(p.y - (data.y + data.height)) <= EDGE;
	return nearX || nearY;
}

/** The shape definition; `label` gives the camera's number ("1", "2" …) for its tab. */
export function createCameraShapeDefinition(label: (id: string) => string | null): ShapeDefinition {
	return {
		render: (data) => <CameraView data={data as CameraShapeData} label={label(data.id)} />,
		getBounds,
		hitTest,
		resize: wideResize,
		createDefault: ({ id, x, y }) =>
			({
				id,
				type: CAMERA_SHAPE_TYPE,
				x,
				y,
				width: 640,
				height: 360,
				style: { ...DEFAULT_STYLE },
				cameraAspect: DEFAULT_CAMERA_ASPECT,
			}) as CameraShapeData,
		renderTarget: "html",
		minSize: { width: MIN_CAMERA_WIDTH, height: MIN_CAMERA_WIDTH / 4 },
		rotatable: false,
		renderForExport: () => <g />,
	};
}

function CameraView({ data, label }: { data: CameraShapeData; label: string | null }) {
	const name = typeof data.name === "string" && data.name.trim() ? ` ${data.name.trim()}` : "";
	return (
		<div
			style={{
				position: "relative",
				width: "100%",
				height: "100%",
				boxSizing: "border-box",
				border: "2px dashed #f43f5e",
				borderRadius: 4,
				pointerEvents: "none",
			}}
		>
			<div
				style={{
					position: "absolute",
					left: -2,
					bottom: "100%",
					marginBottom: 2,
					padding: "2px 8px",
					borderRadius: 4,
					background: "#f43f5e",
					color: "#fff",
					font: "600 12px system-ui, sans-serif",
					whiteSpace: "nowrap",
				}}
			>
				📷 {label ?? "?"}
				{name} · {aspectLabel(cameraAspect(data))}
			</div>
		</div>
	);
}

/** A camera clip (the stop) at `order`. */
function cameraClip(order: string, duration = DEFAULT_CAMERA_MOVE_MS): AnimationClip {
	return {
		id: generateId(),
		kind: "camera",
		trigger: { kind: "step", order, start: "click" },
		duration,
		tracks: {},
	};
}

/**
 * Add a camera framing `viewport` (what the screen shows now, `screen` px big) as the
 * page's last stop. Undoable. Returns the command and the new camera's id.
 */
export function addCamera(
	store: BoardStore,
	viewport: Viewport,
	screen: { width: number; height: number },
	opts: { aspect?: number; isSlide: IsSlide },
): { command: Command; id: string } {
	const aspect = opts.aspect ?? DEFAULT_CAMERA_ASPECT;
	const center = screenToWorld(screen.width / 2, screen.height / 2, viewport);
	const zoom = viewport.zoom || 1;
	// 80% of the screen, at the camera's aspect.
	let width = (screen.width * 0.8) / zoom;
	let height = width / aspect;
	const maxHeight = (screen.height * 0.8) / zoom;
	if (height > maxHeight) {
		height = maxHeight;
		width = height * aspect;
	}
	const id = generateId();
	const shape: CameraShapeData = {
		id,
		type: CAMERA_SHAPE_TYPE,
		x: center.x - width / 2,
		y: center.y - height / 2,
		width,
		height,
		style: { ...DEFAULT_STYLE },
		cameraAspect: aspect,
	};
	// After every clip on the page (a new stop goes last).
	const shapes = new Map(store.getShapes());
	shapes.set(id, shape);
	const order = orderAtEnd(shapes, shape, opts.isSlide);
	const withClip = { ...shape, [ANIMATION_KEY]: { v: 1, clips: [cameraClip(order)] } };
	return { command: createAddShapeCommand(store, withClip as ShapeData), id };
}

/** Lock cameras among `ids` to `aspect`, keeping each one's width and centre. Undoable. */
export function setCameraAspect(
	store: BoardStore,
	ids: Iterable<string>,
	aspect: number,
): Command | null {
	const updates: { id: string; from: Partial<ShapeData>; to: Partial<ShapeData> }[] = [];
	for (const id of ids) {
		const s = store.getShape(id) as CameraShapeData | undefined;
		if (!s || s.type !== CAMERA_SHAPE_TYPE) continue;
		const height = s.width / aspect;
		const y = s.y + (s.height - height) / 2;
		updates.push({
			id,
			from: { cameraAspect: s.cameraAspect, height: s.height, y: s.y } as Partial<ShapeData>,
			to: { cameraAspect: aspect, height, y } as Partial<ShapeData>,
		});
	}
	return updates.length > 0 ? createBatchUpdateShapesCommand(store, updates) : null;
}

/** A camera's move time (its clip's duration), or null for a shape that isn't a camera. */
export function cameraMoveMs(shape: ShapeData | undefined): number | null {
	if (shape?.type !== CAMERA_SHAPE_TYPE) return null;
	return readAnimation(shape)?.clips.find((c) => c.kind === "camera")?.duration ?? null;
}
