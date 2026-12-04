// Registers the frame skin controls on the Control HUD (no bespoke panel). `get` reads
// the selection and `set` calls the pure operations — no operation logic in the
// closures (per docs/plugin-system-design.md). The skin list is re-registered whenever
// a skin is added or removed, so the choices stay current.
import type { PluginContext } from "@edv4h/usketch-shared";
import type { FrameSkinRegistry } from "./frame-skin-registry.js";
import {
	getFrameShapes,
	MAX_FRAME_SKIN_SCALE,
	MIN_FRAME_SKIN_SCALE,
	setFrameSkin,
	setFrameSkinScale,
} from "./frame-skin-service.js";

/** The HUD's value for "no skin". */
const NO_SKIN = "";

export function registerFrameSkinHud(ctx: PluginContext, registry: FrameSkinRegistry): () => void {
	const firstSelectedFrame = () => getFrameShapes(ctx.store, ctx.store.getSelection())[0];

	let unregister: (() => void) | null = null;
	const register = () => {
		unregister?.();
		unregister = null;
		const skins = registry.list();
		// Nothing to choose from: keep the HUD clean.
		if (skins.length === 0) return;
		unregister = ctx.hud.registerSettings({
			id: "usketch-plugin-shape-frame:skin",
			label: "フレームの飾り（選択中のフレーム）",
			fields: [
				{
					name: "skin",
					label: "飾り",
					type: "enum",
					options: [
						{ value: NO_SKIN, label: "なし" },
						...skins.map((skin) => ({ value: skin.id, label: skin.label })),
					],
				},
				{
					name: "scale",
					label: "太さの倍率",
					type: "number",
					min: MIN_FRAME_SKIN_SCALE,
					max: MAX_FRAME_SKIN_SCALE,
					step: 0.1,
				},
			],
			get: (name) => {
				const frame = firstSelectedFrame();
				if (name === "skin") return frame?.frameSkin?.id ?? NO_SKIN;
				if (name === "scale") return frame?.frameSkin?.scale ?? 1;
				return undefined;
			},
			set: (name, value) => {
				const ids = ctx.store.getSelection();
				const cmd =
					name === "skin"
						? setFrameSkin(ctx.store, ids, value === NO_SKIN ? null : String(value))
						: name === "scale"
							? setFrameSkinScale(ctx.store, ids, Number(value))
							: null;
				if (cmd) ctx.commands.execute(cmd);
			},
			subscribe: (listener) => ctx.store.subscribe(listener),
		});
	};

	register();
	const unsubscribe = registry.subscribe(register);
	return () => {
		unsubscribe();
		unregister?.();
		unregister = null;
	};
}
