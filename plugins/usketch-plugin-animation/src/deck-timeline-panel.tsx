// The whole presentation on one time axis, in the HUD's side panel: a row per slide
// (its camera move hatched, its clips as thin bars), the open slide's shapes as their
// own rows, ▼ where a step waits for a click, and the play head. Click the ruler to
// see that moment; drag a bar to change its delay, its right edge to change its length.
// Edits go through the service (AnimationApi.setTiming); nothing here is stored.
import {
	isPermitted,
	PERMISSIONS,
	type PluginContext,
	type ShapeData,
} from "@edv4h/usketch-shared";
import type React from "react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { AnimationApi } from "./animation-service.js";
import type { DeckClip, DeckSlide, DeckTimeline } from "./deck-timeline.js";
import { isCamera } from "./page-model.js";
import { shapeLabel } from "./shape-label.js";
import { PAGE_SCENE_ID } from "./timeline.js";
import type { ClipKind } from "./types.js";

export const DECK_TIMELINE_PANEL_ID = "usketch-plugin-animation:deck-timeline";

const LABEL_W = 92;
const ROW_H = 22;
const RULER_H = 20;
const ZOOMS = [40, 80, 160, 320] as const; // px per second
const MIN_DURATION_MS = 50;

const KIND_COLOR: Record<ClipKind, string> = {
	entrance: "#22c55e",
	emphasis: "#f59e0b",
	exit: "#ef4444",
	custom: "#a78bfa",
	camera: "#f43f5e",
};

interface Row {
	key: string;
	slide: DeckSlide;
	/** null = the slide's own row (all its clips, thin). */
	shapeId: string | null;
	label: string;
	clips: DeckClip[];
}

interface Drag {
	shapeId: string;
	clipId: string;
	mode: "move" | "resize";
	startX: number;
	dx: number;
}

function formatTime(ms: number): string {
	return `${(ms / 1000).toFixed(1)}s`;
}

function slideTitle(slide: ShapeData | undefined, number: number): string {
	const name = (slide as { name?: unknown } | undefined)?.name;
	const fallback = isCamera(slide) ? "カメラ" : "スライド";
	return `${number}. ${typeof name === "string" && name.trim() ? name.trim().slice(0, 12) : fallback}`;
}

function buildRows(deck: DeckTimeline, openSlideId: string | null, ctx: PluginContext): Row[] {
	const rows: Row[] = [];
	let number = 0;
	for (const slide of deck.slides) {
		const isPage = slide.slideId === PAGE_SCENE_ID;
		if (!isPage) number += 1;
		rows.push({
			key: slide.slideId,
			slide,
			shapeId: null,
			label: isPage
				? "ページ全体"
				: `${isCamera(ctx.store.getShape(slide.slideId)) ? "📷 " : ""}${slideTitle(
						ctx.store.getShape(slide.slideId),
						number,
					)}`,
			clips: slide.clips,
		});
		if (slide.slideId !== openSlideId) continue;
		const byShape = new Map<string, DeckClip[]>();
		for (const c of slide.clips) {
			const list = byShape.get(c.shapeId);
			if (list) list.push(c);
			else byShape.set(c.shapeId, [c]);
		}
		for (const [shapeId, clips] of byShape) {
			rows.push({
				key: `${slide.slideId}/${shapeId}`,
				slide,
				shapeId,
				label: shapeLabel(ctx.store.getShape(shapeId), 12),
				clips,
			});
		}
	}
	return rows;
}

export function DeckTimelinePanel({
	ctx,
	api,
	openScene,
}: {
	ctx: PluginContext;
	api: AnimationApi;
	/** The scene to expand (the selection's slide, or the page's own scene). */
	openScene: () => string | null;
}) {
	const shapes = useSyncExternalStore(
		(cb) => ctx.store.subscribe(cb),
		() => ctx.store.getShapes(),
	);
	const selection = useSyncExternalStore(
		(cb) => ctx.store.subscribe(cb),
		() => ctx.store.getSelection(),
	);
	const transport = useSyncExternalStore(api.deck.subscribe, api.deck.getState, api.deck.getState);
	useSyncExternalStore(
		(cb) => ctx.permissions?.subscribe(cb) ?? (() => {}),
		() => ctx.permissions,
	);
	const [zoom, setZoom] = useState(1);
	const [drag, setDrag] = useState<Drag | null>(null);
	const scrollRef = useRef<HTMLDivElement>(null);
	// Closing the panel shows the board as it is again.
	useEffect(() => () => api.deck.stop(), [api]);
	void shapes; // re-render when the shapes change (the deck is rebuilt from them)

	const deck = api.deck.timeline();
	const pxPerMs = (ZOOMS[zoom] ?? 80) / 1000;
	const canEdit = isPermitted(ctx.permissions, PERMISSIONS.pageEdit);

	if (deck.slides.length === 0) {
		return (
			<div style={{ opacity: 0.6, padding: 8 }}>
				Shape にアニメーションを付けるか、スライド（フレーム）を置くと、流れがここに並びます
			</div>
		);
	}

	const playheadSlide = transport.active
		? deck.slides.find((s) => transport.time >= s.start && transport.time < s.end)
		: undefined;
	const openSlideId =
		openScene() ??
		playheadSlide?.slideId ??
		deck.slides.find((s) => s.clips.length > 0)?.slideId ??
		null;
	const rows = buildRows(deck, openSlideId, ctx);
	const width = Math.ceil(deck.duration * pxPerMs) + 24;
	const height = RULER_H + rows.length * ROW_H;

	/** Time under a pointer, from the track's left edge. */
	const timeAt = (clientX: number, el: HTMLElement): number => {
		const rect = el.getBoundingClientRect();
		return Math.max(0, (clientX - rect.left) / pxPerMs);
	};

	const onTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
		if (e.button !== 0) return;
		api.deck.seek(timeAt(e.clientX, e.currentTarget));
	};

	const shownClip = (c: DeckClip): { at: number; until: number } => {
		if (!drag || drag.shapeId !== c.shapeId || drag.clipId !== c.clip.id) {
			return { at: c.at, until: c.until };
		}
		const d = drag.dx / pxPerMs;
		if (drag.mode === "move") {
			const delay = c.clip.trigger.delay ?? 0;
			const shift = Math.max(-delay, d);
			return { at: c.at + shift, until: c.until + shift };
		}
		return { at: c.at, until: Math.max(c.at + MIN_DURATION_MS, c.until + d) };
	};

	const onBarPointerDown = (e: React.PointerEvent<HTMLDivElement>, c: DeckClip, row: Row) => {
		if (e.button !== 0) return;
		e.stopPropagation();
		// Only the shape's first clip is editable here (the one the HUD settings edit).
		const first = api.get(c.shapeId)?.clips[0];
		const editable = canEdit && row.shapeId !== null && first?.id === c.clip.id;
		const rect = e.currentTarget.getBoundingClientRect();
		const mode = e.clientX > rect.right - 6 ? "resize" : "move";
		e.currentTarget.setPointerCapture(e.pointerId);
		setDrag({
			shapeId: c.shapeId,
			clipId: editable ? c.clip.id : "",
			mode,
			startX: e.clientX,
			dx: 0,
		});
	};
	const onBarPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
		if (!drag?.clipId) return;
		setDrag({ ...drag, dx: e.clientX - drag.startX });
	};
	const onBarPointerUp = (e: React.PointerEvent<HTMLDivElement>, c: DeckClip) => {
		const d = drag;
		setDrag(null);
		if (!d) return;
		if (e.currentTarget.hasPointerCapture(e.pointerId)) {
			e.currentTarget.releasePointerCapture(e.pointerId);
		}
		if (!d.clipId || Math.abs(d.dx) < 3) {
			ctx.store.setSelection([c.shapeId]);
			return;
		}
		const ms = d.dx / pxPerMs;
		if (d.mode === "move") {
			const delay = Math.max(0, Math.round(((c.clip.trigger.delay ?? 0) + ms) / 10) * 10);
			api.setTiming([c.shapeId], { delay });
		} else {
			const duration = Math.max(MIN_DURATION_MS, Math.round((c.clip.duration + ms) / 10) * 10);
			api.setTiming([c.shapeId], { duration });
		}
	};

	const ticks: number[] = [];
	const tickEvery = pxPerMs * 1000 >= 120 ? 500 : 1000;
	for (let t = 0; t <= deck.duration; t += tickEvery) ticks.push(t);

	return (
		<div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 11 }}>
			<div style={{ display: "flex", gap: 4, alignItems: "center", flexWrap: "wrap" }}>
				{transport.playing ? (
					<button type="button" style={buttonStyle} onClick={() => api.deck.pause()}>
						⏸ 一時停止
					</button>
				) : (
					<button type="button" style={buttonStyle} onClick={() => api.deck.play()}>
						▶ {transport.waiting ? "続ける" : "通し再生"}
					</button>
				)}
				<button
					type="button"
					style={buttonStyle}
					onClick={() => api.deck.stop()}
					disabled={!transport.active}
				>
					■ 止める
				</button>
				<label style={{ display: "flex", gap: 3, alignItems: "center" }}>
					<input
						type="checkbox"
						checked={transport.stopAtClicks}
						onChange={(e) => api.deck.setStopAtClicks(e.currentTarget.checked)}
					/>
					▼ で止める
				</label>
				<span style={{ marginLeft: "auto", opacity: 0.7, fontVariantNumeric: "tabular-nums" }}>
					{formatTime(transport.time)} / {formatTime(deck.duration)}
				</span>
			</div>
			<div style={{ display: "flex", gap: 6, alignItems: "center", opacity: 0.75 }}>
				<span>拡大</span>
				<input
					type="range"
					min={0}
					max={ZOOMS.length - 1}
					step={1}
					value={zoom}
					onChange={(e) => setZoom(Number(e.currentTarget.value))}
					style={{ flex: 1 }}
				/>
				<span>
					{deck.clicks.length} 回の → ·{" "}
					{deck.slides.filter((x) => x.slideId !== PAGE_SCENE_ID).length} 枚
				</span>
			</div>
			{transport.waiting && <div style={{ color: "#a5b4fc" }}>▼ クリック待ち。▶ で続けます</div>}
			<div
				ref={scrollRef}
				style={{
					overflow: "auto",
					maxHeight: "calc(100vh - 220px)",
					border: "1px solid rgba(255,255,255,0.12)",
					borderRadius: 6,
				}}
				data-testid="animation-deck-timeline"
			>
				<div style={{ display: "flex", width: LABEL_W + width, position: "relative" }}>
					{/* Labels (stay put while the track scrolls sideways) */}
					<div
						style={{
							position: "sticky",
							left: 0,
							zIndex: 3,
							width: LABEL_W,
							flexShrink: 0,
							background: "rgba(24,24,27,0.97)",
						}}
					>
						<div style={{ height: RULER_H, borderBottom: "1px solid rgba(255,255,255,0.12)" }} />
						{rows.map((row) => (
							<button
								type="button"
								key={row.key}
								onClick={() => ctx.store.setSelection([row.shapeId ?? row.slide.slideId])}
								title={row.label}
								style={{
									...labelStyle,
									paddingLeft: row.shapeId ? 14 : 4,
									fontWeight: row.shapeId ? 400 : 600,
									background:
										(row.shapeId && selection.has(row.shapeId)) ||
										(!row.shapeId && selection.has(row.slide.slideId))
											? "rgba(99,102,241,0.3)"
											: "transparent",
								}}
							>
								{row.label}
							</button>
						))}
					</div>
					{/* Track */}
					<div
						style={{ position: "relative", width, height, cursor: "text" }}
						onPointerDown={onTrackPointerDown}
					>
						{/* Ruler */}
						<div
							style={{
								position: "absolute",
								left: 0,
								top: 0,
								width,
								height: RULER_H,
								borderBottom: "1px solid rgba(255,255,255,0.12)",
							}}
						>
							{ticks.map((t) => (
								<div
									key={t}
									style={{
										position: "absolute",
										left: t * pxPerMs,
										top: 0,
										height: RULER_H,
										borderLeft: "1px solid rgba(255,255,255,0.18)",
										paddingLeft: 2,
										fontSize: 9,
										opacity: 0.6,
										pointerEvents: "none",
									}}
								>
									{t % 1000 === 0 ? `${t / 1000}s` : ""}
								</div>
							))}
							{deck.clicks.map((t) => (
								<div
									key={`c${t}`}
									title="クリック（→）を待つ"
									style={{
										position: "absolute",
										left: t * pxPerMs - 5,
										top: 6,
										fontSize: 10,
										color: "#a5b4fc",
										pointerEvents: "none",
									}}
								>
									▼
								</div>
							))}
						</div>
						{/* ▼ lines through the rows */}
						{deck.clicks.map((t) => (
							<div
								key={`l${t}`}
								style={{
									position: "absolute",
									left: t * pxPerMs,
									top: RULER_H,
									height: height - RULER_H,
									borderLeft: "1px dashed rgba(165,180,252,0.45)",
									pointerEvents: "none",
								}}
							/>
						))}
						{rows.map((row, i) => {
							const top = RULER_H + i * ROW_H;
							const slide = row.slide;
							return (
								<div key={row.key}>
									{row.shapeId === null && (
										<>
											{/* The slide's span: camera move (hatched), then its steps */}
											<div
												title="カメラの移動"
												style={{
													position: "absolute",
													left: slide.start * pxPerMs,
													top: top + 3,
													width: (slide.contentStart - slide.start) * pxPerMs,
													height: ROW_H - 6,
													background:
														"repeating-linear-gradient(135deg, rgba(255,255,255,0.12) 0 4px, transparent 4px 8px)",
													borderRadius: 3,
													pointerEvents: "none",
												}}
											/>
											<div
												style={{
													position: "absolute",
													left: slide.contentStart * pxPerMs,
													top: top + 3,
													width: Math.max(2, (slide.end - slide.contentStart) * pxPerMs),
													height: ROW_H - 6,
													background:
														slide.slideId === openSlideId
															? "rgba(99,102,241,0.22)"
															: "rgba(255,255,255,0.07)",
													borderRadius: 3,
													pointerEvents: "none",
												}}
											/>
										</>
									)}
									{row.clips.map((c) => {
										const { at, until } = shownClip(c);
										const thin = row.shapeId === null;
										const selected = selection.has(c.shapeId);
										return (
											<div
												key={`${c.shapeId}:${c.clip.id}`}
												title={`${shapeLabel(ctx.store.getShape(c.shapeId))} · ${
													c.clip.preset ?? c.clip.kind
												} · ${formatTime(c.until - c.at)}`}
												onPointerDown={(e) => onBarPointerDown(e, c, row)}
												onPointerMove={onBarPointerMove}
												onPointerUp={(e) => onBarPointerUp(e, c)}
												onPointerCancel={() => setDrag(null)}
												style={{
													position: "absolute",
													left: at * pxPerMs,
													top: thin ? top + 8 : top + 4,
													width: Math.max(4, (until - at) * pxPerMs),
													height: thin ? 6 : ROW_H - 8,
													background: KIND_COLOR[c.clip.kind] ?? KIND_COLOR.custom,
													opacity: thin ? 0.8 : 1,
													borderRadius: 3,
													boxSizing: "border-box",
													border: selected ? "2px solid #fff" : "none",
													cursor: thin ? "pointer" : canEdit ? "grab" : "pointer",
													zIndex: 2,
												}}
											>
												{!thin && canEdit && (
													<div
														style={{
															position: "absolute",
															right: 0,
															top: 0,
															width: 6,
															height: "100%",
															cursor: "ew-resize",
														}}
													/>
												)}
											</div>
										);
									})}
								</div>
							);
						})}
						{/* Play head */}
						{transport.active && (
							<div
								style={{
									position: "absolute",
									left: transport.time * pxPerMs,
									top: 0,
									height,
									borderLeft: "2px solid #f43f5e",
									pointerEvents: "none",
									zIndex: 4,
								}}
							/>
						)}
					</div>
				</div>
			</div>
			<div style={{ opacity: 0.55, lineHeight: 1.5 }}>
				目盛りをクリックでその時点を表示。棒を横にドラッグで遅れ、右端で長さを変えます。▼ は →
				を待つところ（斜線はカメラの移動）。
			</div>
		</div>
	);
}

const buttonStyle: React.CSSProperties = {
	padding: "3px 8px",
	borderRadius: 4,
	border: "1px solid rgba(255,255,255,0.18)",
	background: "rgba(255,255,255,0.08)",
	color: "inherit",
	font: "inherit",
	cursor: "pointer",
};

const labelStyle: React.CSSProperties = {
	display: "block",
	width: "100%",
	height: ROW_H,
	lineHeight: `${ROW_H}px`,
	border: "none",
	borderBottom: "1px solid rgba(255,255,255,0.05)",
	color: "inherit",
	font: "inherit",
	textAlign: "left",
	overflow: "hidden",
	whiteSpace: "nowrap",
	textOverflow: "ellipsis",
	cursor: "pointer",
	padding: 0,
	boxSizing: "border-box",
};
