import type { BoardStore, Command, CommandRegistry, ShapeData } from "@edv4h/usketch-shared";
import { applyHomography, type Quad, rectQuad, solveHomography } from "../vision/homography.js";
import type { RgbaImage } from "../vision/pipeline.js";

/** A white RGBA image. */
export function blank(
	w: number,
	h: number,
	rgb: [number, number, number] = [250, 250, 248],
): RgbaImage {
	const data = new Uint8ClampedArray(w * h * 4);
	for (let i = 0; i < w * h; i++) data.set([...rgb, 255], i * 4);
	return { width: w, height: h, data };
}

/** Paint a round-capped thick segment. */
export function line(
	img: RgbaImage,
	a: [number, number],
	b: [number, number],
	width: number,
	rgb: [number, number, number],
): void {
	const r = width / 2;
	const minX = Math.max(0, Math.floor(Math.min(a[0], b[0]) - r));
	const maxX = Math.min(img.width - 1, Math.ceil(Math.max(a[0], b[0]) + r));
	const minY = Math.max(0, Math.floor(Math.min(a[1], b[1]) - r));
	const maxY = Math.min(img.height - 1, Math.ceil(Math.max(a[1], b[1]) + r));
	const dx = b[0] - a[0];
	const dy = b[1] - a[1];
	const len2 = dx * dx + dy * dy;
	for (let y = minY; y <= maxY; y++) {
		for (let x = minX; x <= maxX; x++) {
			let t = len2 ? ((x - a[0]) * dx + (y - a[1]) * dy) / len2 : 0;
			t = Math.max(0, Math.min(1, t));
			const ex = x - (a[0] + t * dx);
			const ey = y - (a[1] + t * dy);
			if (ex * ex + ey * ey <= r * r) img.data.set([...rgb, 255], (y * img.width + x) * 4);
		}
	}
}

/** Fill an axis-aligned rectangle. */
export function fillRect(
	img: RgbaImage,
	x0: number,
	y0: number,
	x1: number,
	y1: number,
	rgb: [number, number, number],
): void {
	for (let y = Math.max(0, y0); y < Math.min(img.height, y1); y++)
		for (let x = Math.max(0, x0); x < Math.min(img.width, x1); x++)
			img.data.set([...rgb, 255], (y * img.width + x) * 4);
}

/**
 * A camera image (`sw × sh`, grey wall) with `board` seen in perspective at `corners`,
 * with a frame band `frame` board-px wide around it.
 */
export function cameraView(
	board: RgbaImage,
	corners: Quad,
	sw: number,
	sh: number,
	frame = 0,
): RgbaImage {
	const sceneToBoard = solveHomography(corners, rectQuad(board.width, board.height));
	const out = blank(sw, sh, [200, 190, 175]);
	for (let y = 0; y < sh; y++) {
		for (let x = 0; x < sw; x++) {
			const [u, v] = applyHomography(sceneToBoard, x, y);
			const o = (y * sw + x) * 4;
			if (u >= 0 && v >= 0 && u < board.width && v < board.height) {
				const i = ((v | 0) * board.width + (u | 0)) * 4;
				out.data.set([board.data[i], board.data[i + 1], board.data[i + 2], 255], o);
			} else if (
				u >= -frame &&
				v >= -frame &&
				u < board.width + frame &&
				v < board.height + frame
			) {
				out.data.set([150, 154, 158, 255], o);
			}
		}
	}
	return out;
}

/** An in-memory BoardStore with the bits the plugin uses. */
export function fakeStore(
	initial: ShapeData[] = [],
): BoardStore & { shapes: Map<string, ShapeData> } {
	const shapes = new Map<string, ShapeData>(initial.map((s) => [s.id, s]));
	let selection = new Set<string>();
	return {
		shapes,
		getShapes: () => shapes,
		getShape: (id: string) => shapes.get(id),
		addShape: (s: ShapeData) => void shapes.set(s.id, s),
		updateShape: (id: string, patch: Partial<ShapeData>) => {
			const s = shapes.get(id);
			if (s) shapes.set(id, { ...s, ...patch });
		},
		deleteShape: (id: string) => void shapes.delete(id),
		getSelection: () => selection,
		setSelection: (ids: string[]) => {
			selection = new Set(ids);
		},
		getViewport: () => ({ x: 0, y: 0, zoom: 1 }),
	} as unknown as BoardStore & { shapes: Map<string, ShapeData> };
}

/** A command registry with a real undo/redo stack. */
export function fakeCommands(): CommandRegistry {
	const undoStack: Command[] = [];
	const redoStack: Command[] = [];
	return {
		execute(c: Command) {
			c.execute();
			undoStack.push(c);
			redoStack.length = 0;
		},
		undo() {
			const c = undoStack.pop();
			if (c) {
				c.undo();
				redoStack.push(c);
			}
		},
		redo() {
			const c = redoStack.pop();
			if (c) {
				c.execute();
				undoStack.push(c);
			}
		},
	} as unknown as CommandRegistry;
}
