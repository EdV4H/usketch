import { DEFAULT_STYLE, generateId, type ShapeData } from "@edv4h/usketch-shared";

/** The `dice-tray` shape type: a box with walls and a soft floor that keeps rolled dice close. */
export const TRAY_TYPE = "dice-tray";

/** Outer size of a new tray: room for a handful of d6 to tumble. */
export const DEFAULT_TRAY_SIZE = { width: 356, height: 246 } as const;
/** Thickness of the tray's walls, in board pixels. */
export const TRAY_WALL = 13;
/** Smallest tray: a wall on each side and room for one big die. */
export const MIN_TRAY_SIZE = { width: 120, height: 100 } as const;

/** `dice-tray` shape meta. */
export interface DiceTrayMeta {
	/** Shown on the tray (e.g. a player's name). */
	label: string;
}

export const isTray = (shape: Pick<ShapeData, "type"> | undefined): boolean =>
	shape?.type === TRAY_TYPE;

export function readTrayMeta(shape: Pick<ShapeData, "meta">): DiceTrayMeta {
	const m = (shape.meta ?? {}) as Partial<Record<keyof DiceTrayMeta, unknown>>;
	return { label: typeof m.label === "string" ? m.label : "" };
}

export interface CreateTrayShapeParams {
	id?: string;
	x: number;
	y: number;
	width?: number;
	height?: number;
	label?: string;
	zIndex?: string;
}

export function createTrayShape(params: CreateTrayShapeParams): ShapeData {
	const meta: DiceTrayMeta = { label: params.label ?? "" };
	return {
		id: params.id ?? generateId(),
		type: TRAY_TYPE,
		x: params.x,
		y: params.y,
		width: params.width ?? DEFAULT_TRAY_SIZE.width,
		height: params.height ?? DEFAULT_TRAY_SIZE.height,
		...(params.zIndex ? { zIndex: params.zIndex } : {}),
		style: { ...DEFAULT_STYLE },
		meta: meta as unknown as ShapeData["meta"],
	};
}

/** The floor of the tray (inside the walls), in board coordinates. */
export function trayFloor(tray: Pick<ShapeData, "x" | "y" | "width" | "height">) {
	return {
		x: tray.x + TRAY_WALL,
		y: tray.y + TRAY_WALL,
		width: Math.max(0, tray.width - TRAY_WALL * 2),
		height: Math.max(0, tray.height - TRAY_WALL * 2),
	};
}

/** Whether a point is on the tray's floor, `pad` pixels in from the walls. */
export function isOnTrayFloor(
	tray: Pick<ShapeData, "x" | "y" | "width" | "height">,
	point: { x: number; y: number },
	pad = 0,
): boolean {
	const f = trayFloor(tray);
	return (
		point.x >= f.x + pad &&
		point.x <= f.x + f.width - pad &&
		point.y >= f.y + pad &&
		point.y <= f.y + f.height - pad
	);
}
