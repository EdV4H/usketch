import { PERMISSIONS, type PluginContext } from "@edv4h/usketch-shared";
import type { FreedrawSettingsStore } from "./settings-store.js";

/**
 * 線のつなぎ方（端・途中の交わり）を HUD の設定に出す。値は設定ストアが持ち、
 * `freedraw:set-endpoint-snap` / `freedraw:set-crossing-join` と同じところを変える。返り値は teardown。
 */
export function registerFreedrawHud(
	ctx: PluginContext,
	settings: FreedrawSettingsStore,
): () => void {
	return ctx.hud.registerSettings({
		id: "usketch-plugin-shape-freedraw:joins",
		label: "線をつなぐ",
		order: 10,
		requires: PERMISSIONS.pageEdit,
		fields: [
			{ name: "endpointSnap", label: "端を近くの線へつなぐ", type: "boolean" },
			{ name: "crossingJoin", label: "途中で交わった線もつなぐ", type: "boolean" },
		],
		get(name) {
			const s = settings.getSnapshot();
			if (name === "endpointSnap") return s.endpointSnap;
			if (name === "crossingJoin") return s.crossingJoin;
			return undefined;
		},
		set(name, value) {
			if (typeof value !== "boolean") return;
			if (name === "endpointSnap") settings.update({ endpointSnap: value });
			else if (name === "crossingJoin") settings.update({ crossingJoin: value });
		},
		subscribe: (listener) => settings.subscribe(listener),
	});
}
