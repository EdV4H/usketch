import type { ShapeData } from "@edv4h/usketch-shared";
import { type ReactElement, useEffect, useReducer, useRef } from "react";
import { type DiceMeta, diceCenter, readDiceMeta } from "./dice-shape.js";
import { diceHull, readFace } from "./hull.js";
import { type Quat, rotate } from "./math.js";
import { type DicePlayback, poseInRoll } from "./playback.js";
import type { DiceRoll } from "./roll-store.js";
import type { DiceSpec, DiceSpecs } from "./spec.js";

/** What a die's look gets. */
export interface DiceRenderProps {
	shape: ShapeData;
	spec: DiceSpec;
	meta: DiceMeta;
	/** How the die is turned now (the track's while it rolls). */
	orientation: Quat;
	/** How high it is off where it rests, pixels (0 when lying still). */
	height: number;
	/** The roll being played, or `null` when it lies still. */
	rolling: DiceRoll | null;
	/** Side of the die's square, pixels. */
	size: number;
}

const reducedMotion = () =>
	typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Re-render on every frame while `active`, and when the playback says something changed. */
function usePlaybackFrame(playback: DicePlayback, active: string | null) {
	const [, tick] = useReducer((n: number) => n + 1, 0);
	useEffect(() => playback.subscribe(tick), [playback]);
	useEffect(() => {
		if (!active || typeof requestAnimationFrame !== "function") return;
		let raf = requestAnimationFrame(function frame() {
			tick();
			raf = requestAnimationFrame(frame);
		});
		return () => cancelAnimationFrame(raf);
	}, [active]);
}

export interface DiceViewProps {
	shape: ShapeData;
	specs: DiceSpecs;
	playback: DicePlayback;
	render: (props: DiceRenderProps) => ReactElement;
	/** What a screen reader hears for the die. */
	describe: (die: { kind: string; value: string; rolling: boolean }) => string;
	onDoubleClick?: () => void;
}

/**
 * A die on the board. While a roll plays, the look is drawn where the track
 * says (the shape itself already sits where the die stops), so everyone sees
 * the same tumble.
 */
export function DiceView({
	shape,
	specs,
	playback,
	render,
	describe,
	onDoubleClick,
}: DiceViewProps) {
	const meta = readDiceMeta(shape, specs.get(readDiceMeta(shape).kind));
	const spec = specs.get(meta.kind);
	const play = reducedMotion() ? null : playback.active(shape.id);
	usePlaybackFrame(playback, play ? play.roll.id : null);
	const center = diceCenter(shape);
	const held = useHeldPose(playback, meta, center);
	if (!spec) return <UnknownDie shape={shape} kind={meta.kind} />;
	const pose = play ? poseInRoll(play.roll, shape.id, play.frame) : held;
	const dx = pose ? pose.cx - center.x : 0;
	const dy = pose ? pose.cy - center.y : 0;
	const height = pose ? Math.max(0, pose.h - diceHull(spec).inradius) : 0;
	const size = Math.min(shape.width, shape.height);
	return (
		<div
			role="img"
			aria-label={describe({ kind: meta.kind, value: meta.value, rolling: !!play })}
			style={{ position: "relative", width: "100%", height: "100%" }}
			onDoubleClick={onDoubleClick}
		>
			<div
				style={{
					position: "absolute",
					left: 0,
					top: 0,
					width: size,
					height: size,
					transform: pose ? `translate(${dx}px, ${dy}px)` : undefined,
					pointerEvents: "none",
				}}
			>
				{render({
					shape,
					spec,
					meta,
					orientation: pose?.orientation ?? meta.orientation,
					height,
					rolling: play?.roll ?? null,
					size,
				})}
			</div>
		</div>
	);
}

/** How long a die waits for a roll it was moved by to arrive before showing where it stopped. */
const WAIT_FOR_ROLL = 3000;

interface Held {
	rollId: string | undefined;
	cx: number;
	cy: number;
	orientation: Quat;
}

/**
 * The rolls and the shapes reach others as separate updates. When a die has
 * been moved by a roll this browser doesn't have yet, keep showing it where it
 * was (for a moment), so the result doesn't show before the tumble.
 */
function useHeldPose(
	playback: DicePlayback,
	meta: DiceMeta,
	center: { x: number; y: number },
): { cx: number; cy: number; h: number; orientation: Quat } | null {
	const last = useRef<Held | null>(null);
	const waiting = useRef<{ rollId: string; since: number } | null>(null);
	const [, tick] = useReducer((n: number) => n + 1, 0);
	const pending =
		!!meta.rollId &&
		!playback.has(meta.rollId) &&
		!!last.current &&
		last.current.rollId !== meta.rollId;
	const now = Date.now();
	if (pending && meta.rollId && waiting.current?.rollId !== meta.rollId) {
		waiting.current = { rollId: meta.rollId, since: now };
	}
	const holding = pending && !!waiting.current && now - waiting.current.since < WAIT_FOR_ROLL;
	useEffect(() => {
		if (!holding) return;
		const timer = setTimeout(tick, WAIT_FOR_ROLL);
		return () => clearTimeout(timer);
	}, [holding]);
	if (holding && last.current) {
		return {
			cx: last.current.cx,
			cy: last.current.cy,
			h: 0,
			orientation: last.current.orientation,
		};
	}
	waiting.current = null;
	last.current = {
		rollId: meta.rollId,
		cx: center.x,
		cy: center.y,
		orientation: meta.orientation,
	};
	return null;
}

function UnknownDie({ shape, kind }: { shape: ShapeData; kind: string }) {
	const s = Math.min(shape.width, shape.height);
	return (
		<svg width={s} height={s} viewBox={`0 0 ${s} ${s}`} role="img" aria-label={kind}>
			<rect
				x={1}
				y={1}
				width={s - 2}
				height={s - 2}
				rx={6}
				fill="#eee"
				stroke="#999"
				strokeDasharray="3 2"
			/>
			<text x={s / 2} y={s / 2} textAnchor="middle" dominantBaseline="central" fontSize={10}>
				{kind}
			</text>
		</svg>
	);
}

/**
 * The plain look for image export: {@link DefaultDie}'s solid, fitted inside
 * the die's square, with the numbers laid over it as text instead of SVG
 * `<text>`. Static (no hooks) and only what Satori draws, so a PNG export can
 * render it.
 */
export function ExportDie({ spec, orientation, size }: DiceRenderProps) {
	const half = size / 2;
	// An image is cut at the die's square (on the board the solid may stick out of it): shrink to fit.
	const reach = Math.max(
		1,
		...projectDie(spec, orientation).flatMap((f) => f.points.map((p) => Math.hypot(p.x, p.y))),
	);
	const fit = Math.min(1, (half * 0.96) / reach);
	const faces = projectDie(spec, orientation).map((f) => ({
		...f,
		points: f.points.map((p) => ({ x: p.x * fit, y: p.y * fit })),
		center: { x: f.center.x * fit, y: f.center.y * fit },
	}));
	const inradius = diceHull(spec).inradius * fit;
	const numbers =
		spec.read === "down"
			? [
					{
						key: "down",
						x: 0,
						y: 0,
						label: readFace(spec, orientation).label,
						fontSize: inradius * 1.1,
						opacity: 1,
					},
				]
			: faces
					.filter((f) => f.facing > 0.45)
					.map((f) => ({
						key: String(f.index),
						x: f.center.x,
						y: f.center.y,
						label: f.label,
						fontSize: inradius * 0.8 * f.facing,
						opacity: Math.min(1, (f.facing - 0.45) * 3),
					}));
	return (
		<div style={{ display: "flex", position: "relative", width: size, height: size }}>
			<svg
				width={size}
				height={size}
				viewBox={`${-half} ${-half} ${size} ${size}`}
				style={{ position: "absolute", left: 0, top: 0 }}
				aria-hidden="true"
			>
				{faces.map((f) => {
					const shade = Math.round(150 + 105 * f.facing);
					return (
						<polygon
							key={f.index}
							points={f.points.map((p) => `${p.x},${p.y}`).join(" ")}
							fill={`rgb(${shade},${shade},${shade})`}
							stroke="#333"
							strokeWidth={1}
							strokeLinejoin="round"
						/>
					);
				})}
			</svg>
			{numbers.map((n) => (
				<span
					key={n.key}
					style={{
						position: "absolute",
						left: half + n.x - n.fontSize,
						top: half + n.y - n.fontSize / 2,
						width: n.fontSize * 2,
						height: n.fontSize,
						display: "flex",
						alignItems: "center",
						justifyContent: "center",
						fontSize: n.fontSize,
						lineHeight: 1,
						fontWeight: 700,
						color: "#222",
						opacity: n.opacity,
					}}
				>
					{n.label}
				</span>
			))}
		</div>
	);
}

/** A face of a turned die as seen from above: its outline on the board and how squarely it faces up. */
export interface ProjectedFace {
	index: number;
	label: string;
	/** Points relative to the die's center, pixels. */
	points: { x: number; y: number }[];
	center: { x: number; y: number };
	/** Up component of the face's normal (1 = facing straight up). */
	facing: number;
	/** Height of the face's center (for drawing order). */
	depth: number;
}

/** The faces of a die turned by `orientation` that can be seen from above, back to front. */
export function projectDie(spec: DiceSpec, orientation: Quat): ProjectedFace[] {
	const hull = diceHull(spec);
	const verts = hull.vertices.map((v) => rotate(orientation, v));
	const faces: ProjectedFace[] = [];
	hull.faces.forEach((face, index) => {
		const n = rotate(orientation, hull.normals[index] ?? [0, 1, 0]);
		if (n[1] <= 0.02) return;
		const c = rotate(orientation, hull.centers[index] ?? [0, 0, 0]);
		faces.push({
			index,
			label: spec.labels[index] ?? "",
			points: face.map((i) => ({ x: verts[i]?.[0] ?? 0, y: verts[i]?.[2] ?? 0 })),
			center: { x: c[0], y: c[2] },
			facing: n[1],
			depth: c[1],
		});
	});
	return faces.sort((a, b) => a.depth - b.depth);
}

/**
 * The plain look: the solid drawn flat from above, lighter where a face looks
 * up, with the numbers on the faces turned up enough to read.
 */
export function DefaultDie({ spec, orientation, height, size }: DiceRenderProps) {
	const faces = projectDie(spec, orientation);
	const half = size / 2;
	// Closer to the eye while it is in the air.
	const lift = 1 + Math.min(0.5, height / 400);
	const shadow = Math.max(0.08, 0.22 - height / 600);
	const inradius = diceHull(spec).inradius;
	return (
		<svg
			width={size}
			height={size}
			viewBox={`${-half} ${-half} ${size} ${size}`}
			style={{ overflow: "visible", display: "block" }}
			aria-hidden="true"
		>
			<ellipse
				cx={height * 0.25}
				cy={height * 0.35 + 2}
				rx={half * 0.8}
				ry={half * 0.7}
				fill="#000"
				opacity={shadow}
			/>
			<g transform={`scale(${lift})`}>
				{faces.map((f) => {
					const shade = Math.round(150 + 105 * f.facing);
					return (
						<g key={f.index}>
							<polygon
								points={f.points.map((p) => `${p.x},${p.y}`).join(" ")}
								fill={`rgb(${shade},${shade},${shade})`}
								stroke="#333"
								strokeWidth={1}
								strokeLinejoin="round"
							/>
							{spec.read !== "down" && f.facing > 0.45 ? (
								<text
									x={f.center.x}
									y={f.center.y}
									textAnchor="middle"
									dominantBaseline="central"
									fontSize={inradius * 0.8 * f.facing}
									fontWeight={700}
									fill="#222"
									opacity={Math.min(1, (f.facing - 0.45) * 3)}
									style={{ fontFamily: "system-ui, sans-serif", userSelect: "none" }}
								>
									{f.label}
								</text>
							) : null}
						</g>
					);
				})}
				{spec.read === "down" ? (
					<text
						x={0}
						y={0}
						textAnchor="middle"
						dominantBaseline="central"
						fontSize={inradius * 1.1}
						fontWeight={700}
						fill="#222"
						style={{ fontFamily: "system-ui, sans-serif", userSelect: "none" }}
					>
						{readFace(spec, orientation).label}
					</text>
				) : null}
			</g>
		</svg>
	);
}
