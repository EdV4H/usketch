// The skins a board's frames can use: registered by the host or by plugins (through
// the frame skin service), looked up by the id a frame stores.
import type { FrameSkin } from "./frame-skin-types.js";

export interface FrameSkinRegistry {
	/** Add (or replace) a skin. Returns a function that removes it again. */
	register(skin: FrameSkin): () => void;
	get(id: string): FrameSkin | undefined;
	/** All skins, in the order they were first registered. */
	list(): readonly FrameSkin[];
	/** Called after any register / unregister. Returns an unsubscribe. */
	subscribe(listener: () => void): () => void;
}

export function createFrameSkinRegistry(): FrameSkinRegistry {
	const skins = new Map<string, FrameSkin>();
	const listeners = new Set<() => void>();
	let snapshot: readonly FrameSkin[] = [];
	const changed = () => {
		snapshot = [...skins.values()];
		for (const listener of [...listeners]) listener();
	};
	return {
		register(skin) {
			skins.set(skin.id, skin);
			changed();
			return () => {
				// Only remove it if it wasn't replaced since.
				if (skins.get(skin.id) !== skin) return;
				skins.delete(skin.id);
				changed();
			};
		},
		get: (id) => skins.get(id),
		list: () => snapshot,
		subscribe(listener) {
			listeners.add(listener);
			return () => {
				listeners.delete(listener);
			};
		},
	};
}
