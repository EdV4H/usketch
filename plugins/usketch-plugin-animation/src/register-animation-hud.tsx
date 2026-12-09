// The animation controls on the Control HUD (no bespoke toolbar). `get` reads the
// selection, `set` / `run` call the service — no operation logic in the closures
// (per docs/plugin-system-design.md).
import { PERMISSIONS, type PluginContext, type ShapeData } from "@edv4h/usketch-shared";
import { useSyncExternalStore } from "react";
import type { AnimationApi } from "./animation-service.js";
import { aspectLabel, CAMERA_ASPECTS, cameraAspect, cameraMoveMs } from "./camera.js";
import { DECK_TIMELINE_PANEL_ID, DeckTimelinePanel } from "./deck-timeline-panel.js";
import { isCamera } from "./page-model.js";
import { DIRECTIONS, type PresetRegistry, type SlideDirection } from "./presets.js";
import { shapeLabel } from "./shape-label.js";
import { type IsSlide, PAGE_SCENE_ID } from "./timeline.js";
import type { ClipKind, ClipStart } from "./types.js";

const NONE = "";
const KIND_LABEL: Record<ClipKind, string> = {
	entrance: "登場",
	emphasis: "強調",
	exit: "退場",
	custom: "カスタム",
	camera: "カメラ",
};
const START_OPTIONS: { value: ClipStart; label: string }[] = [
	{ value: "click", label: "クリック時（→）" },
	{ value: "with", label: "直前と同時" },
	{ value: "after", label: "直前の後" },
];

export function registerAnimationHud(
	ctx: PluginContext,
	api: AnimationApi,
	presets: PresetRegistry,
	isSlide: IsSlide,
): () => void {
	const selectedShapes = (): ShapeData[] =>
		[...ctx.store.getSelection()]
			.map((id) => ctx.store.getShape(id))
			.filter((s): s is ShapeData => !!s && !isSlide(s));
	const firstClip = () => {
		const s = selectedShapes()[0];
		return s ? api.get(s.id)?.clips[0] : undefined;
	};
	const ids = () => selectedShapes().map((s) => s.id);
	/**
	 * The scene to preview / list: the selected slide, the slide of the selected shape,
	 * or the page's own scene for a selected shape that is in no slide.
	 */
	const targetScene = (): string | null => {
		for (const id of ctx.store.getSelection()) {
			const s = ctx.store.getShape(id);
			if (!s) continue;
			if (isSlide(s)) return s.id;
			return api.sceneOf(id) ?? PAGE_SCENE_ID;
		}
		return null;
	};

	const offs: Array<() => void> = [];
	let offSettings: (() => void) | null = null;
	const registerSettings = () => {
		offSettings?.();
		offSettings = ctx.hud.registerSettings({
			id: "usketch-plugin-animation:clip",
			label: "アニメーション（選択中の Shape）",
			requires: PERMISSIONS.pageEdit,
			fields: [
				{
					name: "effect",
					label: "効果",
					type: "enum",
					options: [
						{ value: NONE, label: "なし" },
						...presets
							.list()
							.map((p) => ({ value: p.id, label: `${KIND_LABEL[p.kind]}: ${p.label}` })),
					],
				},
				{
					name: "direction",
					label: "向き（スライド）",
					type: "enum",
					options: DIRECTIONS.map((d) => ({ value: d.value, label: d.label })),
				},
				{ name: "start", label: "開始", type: "enum", options: START_OPTIONS },
				{ name: "duration", label: "長さ（秒）", type: "number", min: 0.05, max: 60, step: 0.05 },
				{ name: "delay", label: "遅れ（秒）", type: "number", min: 0, max: 60, step: 0.1 },
			],
			get: (name) => {
				const clip = firstClip();
				switch (name) {
					case "effect":
						return clip?.preset ?? NONE;
					case "direction":
						return clip?.direction ?? "down";
					case "start":
						return clip?.trigger.start ?? "click";
					case "duration":
						return clip ? clip.duration / 1000 : 0.5;
					case "delay":
						return clip ? (clip.trigger.delay ?? 0) / 1000 : 0;
					default:
						return undefined;
				}
			},
			set: (name, value) => {
				const targets = ids();
				if (targets.length === 0) return;
				if (name === "effect") {
					if (value === NONE) api.clear(targets);
					else api.applyPreset(targets, String(value));
				} else if (name === "direction") {
					const preset = firstClip()?.preset;
					if (preset) api.applyPreset(targets, preset, { direction: value as SlideDirection });
				} else if (name === "start") {
					api.setTiming(targets, { start: value as ClipStart });
				} else if (name === "duration") {
					api.setTiming(targets, { duration: Number(value) * 1000 });
				} else if (name === "delay") {
					api.setTiming(targets, { delay: Number(value) * 1000 });
				}
			},
			subscribe: (listener) => ctx.store.subscribe(listener),
		});
	};
	registerSettings();
	offs.push(presets.subscribe(registerSettings));
	offs.push(() => offSettings?.());

	const selectedAnimatedId = (): string | null => {
		const s = selectedShapes()[0];
		return s && api.get(s.id) ? s.id : null;
	};
	offs.push(
		ctx.actions.register({
			id: "animation:preview-slide",
			label: "アニメをプレビュー（このスライド / ページ）",
			group: "アニメーション",
			run: () => {
				const scene = targetScene();
				if (scene) api.preview(scene);
			},
			isEnabled: () => targetScene() !== null,
		}),
	);
	offs.push(
		ctx.actions.register({
			id: "animation:stop",
			label: "プレビューを止める",
			group: "アニメーション",
			run: () => api.stop(),
			isEnabled: () => api.getState()?.mode === "preview",
		}),
	);
	offs.push(
		ctx.actions.register({
			id: "animation:order-earlier",
			label: "順番を前へ",
			group: "アニメーション",
			requires: PERMISSIONS.pageEdit,
			run: () => {
				const id = selectedAnimatedId();
				if (id) api.moveOrder(id, -1);
			},
			isEnabled: () => selectedAnimatedId() !== null,
		}),
	);
	offs.push(
		ctx.actions.register({
			id: "animation:order-later",
			label: "順番を後ろへ",
			group: "アニメーション",
			requires: PERMISSIONS.pageEdit,
			run: () => {
				const id = selectedAnimatedId();
				if (id) api.moveOrder(id, 1);
			},
			isEnabled: () => selectedAnimatedId() !== null,
		}),
	);

	offs.push(
		ctx.hud.registerPanel({
			id: "usketch-plugin-animation:order",
			title: "アニメの順番",
			order: 10,
			render: () => <SlideOrderPanel ctx={ctx} api={api} targetScene={targetScene} />,
		}),
	);

	// Cameras: add one framing this screen; the selected one's aspect and move time.
	const selectedCameras = (): ShapeData[] =>
		[...ctx.store.getSelection()]
			.map((id) => ctx.store.getShape(id))
			.filter((s): s is ShapeData => isCamera(s));
	offs.push(
		ctx.actions.register({
			id: "animation:add-camera",
			label: "カメラを追加（今の画面）",
			group: "アニメーション",
			requires: PERMISSIONS.pageEdit,
			run: () => {
				api.addCamera();
			},
		}),
	);
	offs.push(
		ctx.hud.registerSettings({
			id: "usketch-plugin-animation:camera",
			label: "カメラ（選択中）",
			requires: PERMISSIONS.pageEdit,
			fields: [
				{
					name: "aspect",
					label: "縦横比",
					type: "enum",
					options: CAMERA_ASPECTS.map((a) => ({ value: a.value, label: a.label })),
				},
				{ name: "move", label: "移動の長さ（秒）", type: "number", min: 0, max: 10, step: 0.1 },
			],
			get: (name) => {
				const cam = selectedCameras()[0];
				if (!cam) return undefined;
				if (name === "aspect") return aspectLabel(cameraAspect(cam));
				if (name === "move") return (cameraMoveMs(cam) ?? 0) / 1000;
				return undefined;
			},
			set: (name, value) => {
				const ids = selectedCameras().map((c) => c.id);
				if (ids.length === 0) return;
				if (name === "aspect") {
					const ratio = CAMERA_ASPECTS.find((a) => a.value === value)?.ratio;
					if (ratio) api.setCameraAspect(ids, ratio);
				} else if (name === "move") {
					api.setTiming(ids, { duration: Number(value) * 1000 });
				}
			},
			subscribe: (listener) => ctx.store.subscribe(listener),
		}),
	);

	offs.push(
		ctx.hud.registerPanel({
			id: DECK_TIMELINE_PANEL_ID,
			title: "発表のタイムライン",
			placement: "side",
			order: 20,
			icon: () => <span aria-hidden>⏱</span>,
			render: () => <DeckTimelinePanel ctx={ctx} api={api} openScene={targetScene} />,
		}),
	);
	offs.push(
		ctx.actions.register({
			id: "animation:open-timeline",
			label: "発表のタイムラインを開く",
			group: "アニメーション",
			run: () => ctx.hud.openSidePanel?.(DECK_TIMELINE_PANEL_ID),
			isEnabled: () => typeof ctx.hud.openSidePanel === "function",
		}),
	);

	return () => {
		for (const off of offs.splice(0)) off();
	};
}

const rowStyle = {
	display: "flex",
	gap: 6,
	alignItems: "center",
	padding: "2px 4px",
	borderRadius: 4,
	cursor: "pointer",
	border: "none",
	background: "transparent",
	color: "inherit",
	font: "inherit",
	textAlign: "left" as const,
	width: "100%",
};

/** The selected scene's clips in play order, grouped by step. Click a row to select its shape. */
function SlideOrderPanel({
	ctx,
	api,
	targetScene,
}: {
	ctx: PluginContext;
	api: AnimationApi;
	targetScene: () => string | null;
}) {
	// Re-read on any store change (selection or shapes). The snapshot is the shapes map +
	// selection, both kept by reference by the store until they change.
	useSyncExternalStore(
		(cb) => ctx.store.subscribe(cb),
		() => ctx.store.getShapes(),
	);
	useSyncExternalStore(
		(cb) => ctx.store.subscribe(cb),
		() => ctx.store.getSelection(),
	);
	const scene = targetScene();
	if (!scene) {
		return <div style={{ opacity: 0.6 }}>スライド（フレーム）か Shape を選ぶと順番が出ます</div>;
	}
	const tl = api.timeline(scene);
	const title = scene === PAGE_SCENE_ID ? "ページ全体（フレームの外）" : null;
	if (!tl || tl.clips.length === 0) {
		return <div style={{ opacity: 0.6 }}>ここにはアニメーションがありません</div>;
	}
	const selection = ctx.store.getSelection();
	return (
		<div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
			<div style={{ opacity: 0.6 }}>
				{title ? `${title} · ` : ""}
				{tl.stepCount} ステップ（→ の回数）
			</div>
			{tl.clips.map((c) => {
				const shape = ctx.store.getShape(c.shapeId);
				const preset = c.clip.preset
					? api.presets().find((p) => p.id === c.clip.preset)
					: undefined;
				const mark =
					c.clip.trigger.start === "click"
						? String(c.step)
						: c.clip.trigger.start === "with"
							? "└ 同時"
							: "└ 後";
				return (
					<button
						type="button"
						key={`${c.shapeId}:${c.clip.id}`}
						style={{
							...rowStyle,
							background: selection.has(c.shapeId) ? "rgba(99,102,241,0.25)" : "transparent",
						}}
						onClick={() => ctx.store.setSelection([c.shapeId])}
					>
						<span style={{ width: 44, opacity: c.clip.trigger.start === "click" ? 1 : 0.6 }}>
							{c.step === 0 && c.clip.trigger.start !== "click" ? "自動" : mark}
						</span>
						<span style={{ flexGrow: 1 }}>
							{shapeLabel(shape)} · {preset?.label ?? c.clip.kind}
						</span>
						<span style={{ opacity: 0.6 }}>{(c.clip.duration / 1000).toFixed(2)}s</span>
					</button>
				);
			})}
		</div>
	);
}
