import { isBgColor } from "@edv4h/usketch-shared";
import type { BackdropKind } from "../types.js";

export interface ColorBackdropParams {
	/** `#rgb` / `#rrggbb` / `#rrggbbaa` / `rgb()` / `rgba()`. */
	color: string;
}

export function parseColorParams(raw: unknown): ColorBackdropParams | null {
	const color = (raw as { color?: unknown } | null | undefined)?.color;
	return isBgColor(color) ? { color: color.trim() } : null;
}

/** A solid color. It looks the same either way, so both anchors are allowed. */
export const colorBackdropKind: BackdropKind<ColorBackdropParams> = {
	anchors: ["screen", "world"],
	defaultAnchor: "screen",
	parseParams: parseColorParams,
	render: ({ params, overscan }) => (
		<div
			style={{
				position: "absolute",
				inset: -overscan,
				background: params.color,
				pointerEvents: "none",
			}}
		/>
	),
	renderExport: ({ params, rect }) => (
		<rect x={rect.x} y={rect.y} width={rect.width} height={rect.height} fill={params.color} />
	),
};
