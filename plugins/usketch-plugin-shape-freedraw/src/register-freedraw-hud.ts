import { PERMISSIONS, type PluginContext } from "@edv4h/usketch-shared";
import type { FreedrawSettingsStore } from "./settings-store.js";
import { isCrossingJoinMode } from "./stroke-crossings.js";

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
			{
				name: "crossingJoin",
				label: "途中で交わった線",
				type: "enum",
				options: [
					{ value: "off", label: "つながない" },
					{ value: "record", label: "交点を記録する" },
					{ value: "trim", label: "はみ出しを切ってつなぐ" },
					{ value: "group", label: "グループにまとめる" },
				],
			},
		],
		get(name) {
			const s = settings.getSnapshot();
			if (name === "endpointSnap") return s.endpointSnap;
			if (name === "crossingJoin") return s.crossingJoin;
			return undefined;
		},
		set(name, value) {
			if (name === "endpointSnap" && typeof value === "boolean") {
				settings.update({ endpointSnap: value });
			} else if (name === "crossingJoin" && isCrossingJoinMode(value)) {
				settings.update({ crossingJoin: value });
			}
		},
		subscribe: (listener) => settings.subscribe(listener),
	});
}
