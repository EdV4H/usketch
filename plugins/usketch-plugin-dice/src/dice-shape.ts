import { DEFAULT_STYLE, generateId, type ShapeData } from "@edv4h/usketch-shared";
import { diceHull, highestFace, orientationShowing, readFace } from "./hull.js";
import { isQuat, type Quat } from "./math.js";
import { type DiceSpec, faceValue } from "./spec.js";

/** The `dice` shape type: one die lying on the board. */
export const DICE_TYPE = "dice";

/** `dice` shape meta. */
export interface DiceMeta {
	/** The kind of die (a {@link DiceSpec} `kind`). */
	kind: string;
	/**
	 * How the die is turned, as a quaternion in the roll world (`x` right, `y` up
	 * off the board, `z` down the board). Which face shows follows from it.
	 */
	orientation: Quat;
	/** The label of the face that counts, kept with the orientation for readers without the spec. */
	value: string;
	/** The roll that last moved the die (see the roll store), if any. */
	rollId?: string;
}

export const isDice = (shape: Pick<ShapeData, "type"> | undefined): boolean =>
	shape?.type === DICE_TYPE;

/**
 * The die's square on the board, in pixels: wide enough for the die however it
 * is turned (the solid's widest corner to corner).
 */
export const diceSize = (spec: DiceSpec): number => Math.ceil(diceHull(spec).radius * 2);

/** Read a die's meta. `orientation` falls back to lying flat; `value` is read again when missing. */
export function readDiceMeta(shape: Pick<ShapeData, "meta">, spec?: DiceSpec): DiceMeta {
	const m = (shape.meta ?? {}) as Partial<Record<keyof DiceMeta, unknown>>;
	const kind = typeof m.kind === "string" ? m.kind : "d6";
	const orientation: Quat = isQuat(m.orientation)
		? (m.orientation as Quat)
		: spec
			? orientationShowing(
					spec,
					highestFace(spec, (l) => faceValue(spec, l)),
				)
			: [0, 0, 0, 1];
	const value =
		typeof m.value === "string" ? m.value : spec ? readFace(spec, orientation).label : "";
	return {
		kind,
		orientation,
		value,
		...(typeof m.rollId === "string" ? { rollId: m.rollId } : {}),
	};
}

export interface CreateDiceShapeParams {
	id?: string;
	/** Center of the die on the board. */
	cx: number;
	cy: number;
	spec: DiceSpec;
	/** Face to show (index into the spec's faces). Default: the highest. */
	face?: number;
	/** Turn about the vertical, radians. */
	spin?: number;
	orientation?: Quat;
	parentId?: string;
	zIndex?: string;
}

export function createDiceShape(params: CreateDiceShapeParams): ShapeData {
	const { spec } = params;
	const size = diceSize(spec);
	const orientation =
		params.orientation ??
		orientationShowing(
			spec,
			params.face ?? highestFace(spec, (l) => faceValue(spec, l)),
			params.spin ?? 0,
		);
	const meta: DiceMeta = {
		kind: spec.kind,
		orientation,
		value: readFace(spec, orientation).label,
	};
	return {
		id: params.id ?? generateId(),
		type: DICE_TYPE,
		x: params.cx - size / 2,
		y: params.cy - size / 2,
		width: size,
		height: size,
		style: { ...DEFAULT_STYLE },
		...(params.parentId ? { parentId: params.parentId } : {}),
		...(params.zIndex ? { zIndex: params.zIndex } : {}),
		meta: meta as unknown as ShapeData["meta"],
	} as ShapeData;
}

/** A die's center on the board. */
export const diceCenter = (shape: Pick<ShapeData, "x" | "y" | "width" | "height">) => ({
	x: shape.x + shape.width / 2,
	y: shape.y + shape.height / 2,
});
