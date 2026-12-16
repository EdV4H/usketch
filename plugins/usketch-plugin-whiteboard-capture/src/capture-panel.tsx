/**
 * HUD のサイドパネル: カメラの映像・見つけた四隅（ドラッグで直せる）・操作ボタン。
 * 操作はすべて {@link WhiteboardCaptureApi} を呼ぶだけ。
 */
import {
	type CSSProperties,
	type PointerEvent,
	useEffect,
	useRef,
	useState,
	useSyncExternalStore,
} from "react";
import type { WhiteboardCaptureApi } from "./capture-service.js";
import type { Pt, Quad } from "./vision/homography.js";

const button: CSSProperties = {
	font: "inherit",
	fontSize: 12,
	padding: "4px 8px",
	borderRadius: 6,
	border: "1px solid rgba(128,128,128,0.45)",
	background: "rgba(128,128,128,0.12)",
	color: "inherit",
	cursor: "pointer",
};

const CORNER_NAMES = ["左上", "右上", "右下", "左下"];

/** A quad 10% in from the edges of a `w × h` image. */
export function defaultQuad(w: number, h: number): Quad {
	const dx = w * 0.1;
	const dy = h * 0.1;
	return [
		[dx, dy],
		[w - dx, dy],
		[w - dx, h - dy],
		[dx, h - dy],
	];
}

export function CapturePanel({ api }: { api: WhiteboardCaptureApi }) {
	const state = useSyncExternalStore(api.subscribe, api.getState, api.getState);
	const live = state.phase === "live";
	return (
		<div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 12, padding: 8 }}>
			{state.phase === "idle" || state.phase === "error" ? (
				<>
					<div style={{ opacity: 0.8 }}>
						カメラで実物のホワイトボードを映すと、書いてある線をボードに取り込みます。映像はこの端末の外に出ません。
					</div>
					<button type="button" style={button} onClick={() => void api.startCamera(state.deviceId)}>
						カメラを開く
					</button>
					{state.error && <div style={{ color: "#e5484d" }}>{state.error}</div>}
				</>
			) : null}
			{state.phase === "starting" && <div>カメラを開いています…</div>}
			{live && (
				<>
					{state.devices.length > 1 && (
						<select
							value={state.deviceId ?? ""}
							onChange={(e) => void api.startCamera(e.target.value)}
							style={{ ...button, cursor: "default" }}
							aria-label="カメラ"
						>
							{state.devices.map((d) => (
								<option key={d.deviceId} value={d.deviceId}>
									{d.label}
								</option>
							))}
						</select>
					)}
					<Preview api={api} />
					{state.exposure && (
						<label style={{ display: "flex", alignItems: "center", gap: 6 }}>
							<span style={{ whiteSpace: "nowrap" }}>
								{state.exposure.kind === "brightness" ? "明るさ" : "露出"}
							</span>
							<input
								type="range"
								min={state.exposure.min}
								max={state.exposure.max}
								step={state.exposure.step}
								value={state.exposure.value}
								onChange={(e) => void api.setExposure(Number(e.target.value))}
								style={{ flex: 1 }}
							/>
						</label>
					)}
					{state.exposure && (
						<div style={{ opacity: 0.7 }}>白く飛んで線が消えるときは左へ下げます。</div>
					)}
					<div style={{ opacity: 0.8 }}>
						{state.corners
							? "枠の角をドラッグしてボードの書ける所に合わせます。"
							: "「ボードを探す」を押すか、「角を手で置く」で合わせてください。"}
					</div>
					<div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
						<button
							type="button"
							style={button}
							disabled={state.busy}
							onClick={() => void api.detectCorners()}
						>
							ボードを探す
						</button>
						{!state.corners && state.videoSize && (
							<button
								type="button"
								style={button}
								onClick={() =>
									state.videoSize &&
									api.setCorners(defaultQuad(state.videoSize.width, state.videoSize.height))
								}
							>
								角を手で置く
							</button>
						)}
						<button
							type="button"
							style={{ ...button, fontWeight: 600 }}
							disabled={state.busy || !state.corners}
							onClick={() => void api.captureOnce()}
						>
							今の板を取り込む
						</button>
						{state.captureId && (
							<button type="button" style={button} onClick={() => api.newCaptureFrame()}>
								次は新しい枠に
							</button>
						)}
						<button type="button" style={button} onClick={() => api.stopCamera()}>
							カメラを止める
						</button>
					</div>
				</>
			)}
			{state.busy && <div>処理中…</div>}
			{state.notice && <div style={{ color: "#f5a524" }}>{state.notice}</div>}
			{state.lastLineCount !== undefined && (
				<div style={{ opacity: 0.8 }}>線を {state.lastLineCount} 本取り込みました。</div>
			)}
		</div>
	);
}

/** The camera image with the board's corners on top (draggable). */
function Preview({ api }: { api: WhiteboardCaptureApi }) {
	const state = useSyncExternalStore(api.subscribe, api.getState, api.getState);
	const videoRef = useRef<HTMLVideoElement>(null);
	const svgRef = useRef<SVGSVGElement>(null);
	const [drag, setDrag] = useState<number | null>(null);
	const stream = api.getStream();

	useEffect(() => {
		const v = videoRef.current;
		if (!v || !stream) return;
		v.srcObject = stream;
		void v.play().catch(() => {});
		return () => {
			v.srcObject = null;
		};
	}, [stream]);

	const size = state.videoSize;
	const corners = state.corners;

	const toImage = (e: PointerEvent): Pt | null => {
		const svg = svgRef.current;
		if (!svg || !size) return null;
		const r = svg.getBoundingClientRect();
		const x = ((e.clientX - r.left) / r.width) * size.width;
		const y = ((e.clientY - r.top) / r.height) * size.height;
		return [Math.min(size.width, Math.max(0, x)), Math.min(size.height, Math.max(0, y))];
	};

	const onMove = (e: PointerEvent) => {
		if (drag === null || !corners) return;
		const p = toImage(e);
		if (!p) return;
		const next = corners.map((c, i) => (i === drag ? p : c)) as unknown as Quad;
		api.setCorners(next);
	};

	const handleR = size ? Math.max(size.width, size.height) * 0.012 : 8;

	return (
		<div style={{ position: "relative", width: "100%", lineHeight: 0 }}>
			<video
				ref={videoRef}
				muted
				playsInline
				style={{ width: "100%", height: "auto", borderRadius: 6 }}
			/>
			{size && (
				<svg
					ref={svgRef}
					viewBox={`0 0 ${size.width} ${size.height}`}
					preserveAspectRatio="none"
					style={{
						position: "absolute",
						inset: 0,
						width: "100%",
						height: "100%",
						touchAction: "none",
					}}
					onPointerMove={onMove}
					onPointerUp={() => setDrag(null)}
					onPointerLeave={() => setDrag(null)}
				>
					<title>ボードの四隅</title>
					{corners && (
						<>
							<polygon
								points={corners.map((c) => c.join(",")).join(" ")}
								fill="rgba(56,132,255,0.12)"
								stroke="#3884ff"
								strokeWidth={handleR / 3}
							/>
							{corners.map(([x, y], i) => (
								<circle
									// biome-ignore lint/suspicious/noArrayIndexKey: the four corners are fixed slots
									key={i}
									cx={x}
									cy={y}
									r={handleR}
									fill={drag === i ? "#3884ff" : "#ffffff"}
									stroke="#3884ff"
									strokeWidth={handleR / 3}
									style={{ cursor: "grab" }}
									aria-label={CORNER_NAMES[i]}
									onPointerDown={(e) => {
										(e.target as Element).setPointerCapture?.(e.pointerId);
										setDrag(i);
									}}
								/>
							))}
						</>
					)}
				</svg>
			)}
		</div>
	);
}
