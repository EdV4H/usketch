import type { ShapeData } from "@edv4h/usketch-shared";
import { type ReactElement, useEffect, useReducer } from "react";
import type { DicePlayback } from "./playback.js";
import type { DiceRoll, DiceRollStore } from "./roll-store.js";
import { type DiceTrayMeta, readTrayMeta, TRAY_WALL } from "./tray-shape.js";

/** What a tray's look gets. */
export interface DiceTrayRenderProps {
	tray: ShapeData;
	meta: DiceTrayMeta;
	/** The newest roll made in this tray, or `null`. */
	lastRoll: DiceRoll | null;
	/** Whether that roll is still playing (its result isn't shown yet). */
	rolling: boolean;
	/** Thickness of the walls, pixels (the floor starts this far in). */
	wall: number;
}

export interface DiceTrayViewProps {
	tray: ShapeData;
	rolls: DiceRollStore;
	playback: DicePlayback;
	render: (props: DiceTrayRenderProps) => ReactElement;
}

/** A tray on the board, re-drawn when one of its rolls starts or ends. */
export function DiceTrayView({ tray, rolls, playback, render }: DiceTrayViewProps) {
	const [, tick] = useReducer((n: number) => n + 1, 0);
	useEffect(() => playback.subscribe(tick), [playback]);
	useEffect(() => rolls.subscribe(tick), [rolls]);
	const lastRoll = rolls.list().find((r) => r.trayId === tray.id) ?? null;
	return render({
		tray,
		meta: readTrayMeta(tray),
		lastRoll,
		rolling: !!lastRoll && playback.isPlaying(lastRoll.id),
		wall: TRAY_WALL,
	});
}

/** "12 (3 + 4 + 5)", or the one die's face. */
export function rollSummary(roll: DiceRoll): string {
	if (roll.dice.length === 1) return roll.dice[0]?.label ?? "";
	return `${roll.total} (${roll.dice.map((d) => d.label).join(" + ")})`;
}

/** The plain look: a box with walls and a floor, the label, and the last result once it has stopped. */
export function DefaultTray({ tray, meta, lastRoll, rolling, wall }: DiceTrayRenderProps) {
	const result = lastRoll && !rolling ? rollSummary(lastRoll) : "";
	return (
		<div
			style={{
				position: "relative",
				width: tray.width,
				height: tray.height,
				boxSizing: "border-box",
				borderRadius: 10,
				border: `${wall}px solid #8a8f98`,
				background: "#2f5d50",
				boxShadow: "inset 0 2px 8px rgba(0,0,0,0.35)",
				fontFamily: "system-ui, sans-serif",
			}}
		>
			{meta.label ? (
				<span
					style={{
						position: "absolute",
						left: 8,
						top: 6,
						fontSize: 12,
						color: "rgba(255,255,255,0.85)",
					}}
				>
					{meta.label}
				</span>
			) : null}
			<span
				aria-live="polite"
				style={{
					position: "absolute",
					right: 8,
					bottom: 6,
					fontSize: 14,
					fontWeight: 700,
					color: "#fff",
				}}
			>
				{result}
			</span>
		</div>
	);
}
