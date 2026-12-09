import type { RenderOverrideRegistry, ShapeRenderOverride } from "@edv4h/usketch-shared";
import { useSyncExternalStore } from "react";

const EMPTY: ReadonlyMap<string, ShapeRenderOverride> = new Map();
const noopSubscribe = () => () => {};
const getEmpty = () => EMPTY;

/** The render-only overrides plugins set right now (empty when the app has no registry). */
export function useRenderOverrides(
	registry: RenderOverrideRegistry | undefined,
): ReadonlyMap<string, ShapeRenderOverride> {
	return useSyncExternalStore(
		registry ? registry.subscribe : noopSubscribe,
		registry ? registry.get : getEmpty,
		registry ? registry.get : getEmpty,
	);
}
