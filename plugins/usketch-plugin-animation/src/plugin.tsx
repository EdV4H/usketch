import {
	type LayerRenderContext,
	type PluginContext,
	type ShapeData,
	slideStepService,
	type UsketchPlugin,
} from "@edv4h/usketch-shared";
import { useMemo, useSyncExternalStore } from "react";
import { type AnimationApi, animationService, createAnimationApi } from "./animation-service.js";
import { createCameraShapeDefinition } from "./camera.js";
import { DeckTransport } from "./deck-player.js";
import { isCamera, pageModel } from "./page-model.js";
import { AnimationPlayer } from "./player.js";
import { type AnimationPreset, BUILTIN_PRESETS, PresetRegistry } from "./presets.js";
import { registerAnimationHud } from "./register-animation-hud.js";
import { defaultIsSlide, type IsSlide, PAGE_SCENE_ID } from "./timeline.js";
import { CAMERA_SHAPE_TYPE } from "./types.js";

export const ANIMATION_PLUGIN_ID = "usketch-plugin-animation";

export interface AnimationPluginOptions {
	/** Which shapes are slides (match the presentation's). Default: frames. */
	isSlide?: IsSlide;
	/** Presets on top of (or replacing, by id) the built-in ones. */
	presets?: readonly AnimationPreset[];
	/** Show step numbers next to animated shapes while editing. Default true. */
	stepBadges?: boolean;
}

/**
 * Keyframe animation for presentations: shapes in a slide get clips (presets or
 * keyframes) that play one step per → in the presentation. Playback only draws
 * (render overrides); the board isn't written.
 */
export function createAnimationPlugin(opts: AnimationPluginOptions = {}): UsketchPlugin {
	const isSlide = opts.isSlide ?? defaultIsSlide;
	return {
		id: ANIMATION_PLUGIN_ID,
		name: "アニメーション",
		setup(ctx: PluginContext) {
			const presets = new PresetRegistry([...BUILTIN_PRESETS, ...(opts.presets ?? [])]);
			const player = new AnimationPlayer({
				store: ctx.store,
				overrides: ctx.renderOverrides,
				isSlide,
			});
			const transport = new DeckTransport({ store: ctx.store, player, isSlide });
			const api = createAnimationApi({
				store: ctx.store,
				commands: ctx.commands,
				player,
				presets,
				isSlide,
				transport,
			});
			const offs: Array<() => void> = [];
			offs.push(animationService.provide(ctx.services, api));
			// The presentation asks us for the slide's extra steps and tells us where it is.
			// With cameras on the page, the presentation walks the cameras (in their order)
			// instead of its slides, and shows each exactly (no padding).
			const cameras = (): ShapeData[] | null => {
				const model = pageModel(ctx.store.getShapes(), isSlide);
				if (model.mode !== "camera") return null;
				return model.scenes
					.map((sc) => ctx.store.getShape(sc.id))
					.filter((s): s is ShapeData => !!s);
			};
			offs.push(
				slideStepService.provide(ctx.services, {
					stepCount: (slide) => player.timeline(slide.id)?.stepCount ?? 0,
					showStep: (slide, step, o) => player.showStep(slide.id, step, { animate: o.animate }),
					reset: () => player.reset(),
					slides: cameras,
					fitPadding: (slide) => (isCamera(slide) ? 0 : undefined),
				}),
			);
			// Camera numbers for their tabs (1-based, in stop order).
			const cameraLabel = (id: string): string | null => {
				const list = cameras();
				const i = list ? list.findIndex((c) => c.id === id) : -1;
				return i >= 0 ? String(i + 1) : null;
			};
			ctx.shapes.register(CAMERA_SHAPE_TYPE, createCameraShapeDefinition(cameraLabel));
			offs.push(registerAnimationHud(ctx, api, presets, isSlide));

			if (opts.stepBadges !== false) {
				const layerId = "animation-step-badges";
				ctx.layers.register({
					id: layerId,
					order: 75,
					view3d: "hidden",
					render: (rc: LayerRenderContext) => <StepBadges rc={rc} api={api} isSlide={isSlide} />,
				});
				offs.push(() => ctx.layers.unregister(layerId));
			}

			return () => {
				for (const off of offs.splice(0).reverse()) off();
				transport.destroy();
				player.destroy();
			};
		},
	};
}

/**
 * While editing: a small number by each animated shape — the → press it plays on
 * ("自動" = when the slide is shown). Hidden during playback.
 */
function StepBadges({
	rc,
	api,
	isSlide,
}: {
	rc: LayerRenderContext;
	api: AnimationApi;
	isSlide: IsSlide;
}) {
	const state = useSyncExternalStore(api.subscribe, api.getState, api.getState);
	// Only redone when the shapes change, not on every pan / zoom frame.
	const badges = useMemo(() => {
		const out: { key: string; shape: ShapeData; label: string }[] = [];
		const model = pageModel(rc.shapes, isSlide);
		const scenes =
			model.mode === "camera"
				? model.scenes.map((sc) => sc.id)
				: [PAGE_SCENE_ID, ...rc.shapesSorted.filter((s) => isSlide(s)).map((s) => s.id)];
		scenes.forEach((sceneId, sceneIndex) => {
			const tl = api.timeline(sceneId);
			if (!tl) return;
			// With cameras: "camera·step" (steps restart at each camera).
			const prefix = model.mode === "camera" ? `${sceneIndex + 1}·` : "";
			const firstByShape = new Map<string, string>();
			for (const c of tl.clips) {
				if (firstByShape.has(c.shapeId)) continue;
				firstByShape.set(c.shapeId, `${prefix}${c.step === 0 ? "自動" : String(c.step)}`);
			}
			for (const [id, label] of firstByShape) {
				const shape = rc.shapes.get(id);
				if (shape) out.push({ key: id, shape, label });
			}
		});
		return out;
	}, [rc.shapesSorted, rc.shapes, api, isSlide]);
	if (state || badges.length === 0) return null;
	const zoom = rc.viewport.zoom || 1;
	return (
		<div style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }}>
			{badges.map(({ key, shape, label }) => (
				<div
					key={key}
					style={{
						position: "absolute",
						left: shape.x,
						top: shape.y,
						transform: `translate(-50%, -50%) scale(${1 / zoom})`,
						minWidth: 20,
						height: 20,
						padding: "0 5px",
						boxSizing: "border-box",
						borderRadius: 10,
						background: "#6366f1",
						color: "#fff",
						fontSize: 11,
						fontWeight: 700,
						fontFamily: "system-ui, sans-serif",
						display: "flex",
						alignItems: "center",
						justifyContent: "center",
						whiteSpace: "nowrap",
					}}
				>
					{label}
				</div>
			))}
		</div>
	);
}
