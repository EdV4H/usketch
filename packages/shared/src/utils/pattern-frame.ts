// Pure geometry for drawing a world-anchored repeating pattern (a grid, dots, a tiled
// backdrop…) in a `fixed` screen layer. The viewport maps `screen = R·(zoom·w) + t`.
//
// Under camera rotation the pattern is drawn UNROTATED inside a square turned by
// `rotation` about the screen center `c`. In that square's frame a world point sits
// at `zoom·w + t'` with `t' = c + R⁻¹(t − c)`, so the pattern only needs `t'` as its
// phase. The square's side is the padded screen's diagonal, so it covers the screen
// at any angle.
import type { Viewport } from "../types/geometry.js";
import { viewportRotation } from "./geometry.js";

export interface RotatedPatternFrame {
	/** Square box position/size in the layer's (screen) coordinates. */
	left: number;
	top: number;
	side: number;
	/** CSS rotation for the square (about its own center = the screen center). */
	rotation: number;
	/** Pattern phase inside the square, in [0, size). */
	offsetX: number;
	offsetY: number;
}

const mod = (a: number, n: number) => ((a % n) + n) % n;

/**
 * Where to put the rotated pattern square for a `width × height` screen (plus `pad`
 * overscan on every side) and a pattern cell of `size` screen px. `null` until the
 * screen has been measured.
 */
export function rotatedPatternFrame(
	viewport: Viewport,
	width: number,
	height: number,
	pad: number,
	size: number,
): RotatedPatternFrame | null {
	if (width <= 0 || height <= 0 || size <= 0) return null;
	const deg = viewportRotation(viewport);
	const rad = (deg * Math.PI) / 180;
	const cos = Math.cos(rad);
	const sin = Math.sin(rad);
	const cx = width / 2;
	const cy = height / 2;
	const side = Math.ceil(Math.hypot(width + 2 * pad, height + 2 * pad)) + 2;
	// t' = c + R⁻¹(t − c)
	const dx = viewport.x - cx;
	const dy = viewport.y - cy;
	const tx = cx + dx * cos + dy * sin;
	const ty = cy - dx * sin + dy * cos;
	// The square's local origin is at c − side/2 (in the unrotated frame).
	return {
		left: cx - side / 2,
		top: cy - side / 2,
		side,
		rotation: deg,
		offsetX: mod(tx - cx + side / 2, size),
		offsetY: mod(ty - cy + side / 2, size),
	};
}

/**
 * Pattern phase for the UNROTATED case: a box inset by `-pad` on every side (so it
 * extends `pad` px past the screen) whose pattern cell is `size` screen px. The box's
 * own origin sits at screen `(-pad, -pad)`, so a world-0 line at screen `viewport.x`
 * is at box `viewport.x + pad`. Both offsets are in `[0, size)`; `size <= 0` → 0.
 */
export function flatPatternOffset(
	viewport: Viewport,
	pad: number,
	size: number,
): { offsetX: number; offsetY: number } {
	if (!(size > 0)) return { offsetX: 0, offsetY: 0 };
	return { offsetX: mod(viewport.x + pad, size), offsetY: mod(viewport.y + pad, size) };
}
