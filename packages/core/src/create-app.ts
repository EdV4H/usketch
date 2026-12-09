import {
	type ActionRegistry,
	allowAllPermissions,
	type BoardHeightApi,
	type BoardStore,
	boardHeight,
	type CommandRegistry,
	createRenderOverrideRegistry,
	createShapeSolids,
	type EventBus,
	type ExternalContentRegistry,
	type HudRegistry,
	type LayerManager,
	type LodPolicy,
	PERMISSIONS,
	type PermissionProvider,
	type PluginContext,
	type PluginInfoRegistry,
	type PluginTeardown,
	type RenderMode,
	type RenderOverrideRegistry,
	type SelectionForeground,
	type SelectionForegroundRegistry,
	type SelectionHandleRegistry,
	type ServiceRegistry,
	type ShapeRegistry,
	type ShortcutRegistry,
	shapeSolidsService,
	type ToolRegistry,
	type TransientRegistry,
	type UiRegistry,
	type UsketchPlugin,
} from "@edv4h/usketch-shared";
import { createActionRegistry } from "./action-registry.js";
import { createCommandRegistry } from "./command-registry.js";
import { createEventBus } from "./event-bus.js";
import { createExternalContentRegistry } from "./external-content-registry.js";
import { createHudRegistry } from "./hud-registry.js";
import {
	type CreateKeymapOptions,
	createKeymap,
	describeConflicts,
	type KeymapInternal,
	scopeKeymap,
} from "./keymap.js";
import { createLayerManager } from "./layer-manager.js";
import {
	createCompositeLodPolicy,
	createLodController,
	createShapeCountLodPolicy,
	createZoomLodPolicy,
	type LodControllerInternal,
} from "./lod/index.js";
import { createPluginRegistry } from "./plugin-registry.js";
import { bindReadOnlyToPermissions, denyPermission, keepToolUsable } from "./read-only.js";
import { createSelectionForegroundRegistry } from "./selection-foreground-registry.js";
import { createSelectionHandleRegistry } from "./selection-handle-registry.js";
import { createServiceRegistry } from "./service-registry.js";
import { createShapeRegistry } from "./shape-registry.js";
import { createShortcutRegistry } from "./shortcut-registry.js";
import { createToolRegistry } from "./tool-registry.js";
import { createToolShortcutBridge } from "./tool-shortcut-bridge.js";
import { createTransientRegistry } from "./transient-registry.js";

/** Internal id used when `CreateAppOptions.selectionForeground` is provided. */
const APP_SELECTION_FOREGROUND_ID = "__app:selectionForeground";

export interface AppInstance {
	store: BoardStore;
	layers: LayerManager;
	tools: ToolRegistry;
	shapes: ShapeRegistry;
	commands: CommandRegistry;
	shortcuts: ShortcutRegistry;
	/** Every key binding (shortcuts, tool keys, held keys) + overlap detection. */
	keymap: KeymapInternal;
	events: EventBus;
	transient: TransientRegistry;
	lod: LodControllerInternal;
	ui: UiRegistry;
	/** Exposed so canvas-engine can subscribe to the active entry. */
	selectionForeground: SelectionForegroundRegistry;
	/** Handles plugins add to the selection UI (same object as `ui.selectionHandles`). */
	selectionHandles: SelectionHandleRegistry;
	/** Exposed so canvas-engine can dispatch drop/paste content. */
	externalContent: ExternalContentRegistry;
	/** Enumerable declarative plugin operations (control HUD / command palette). */
	actions: ActionRegistry;
	/** Declarative HUD contributions (live settings + custom panels) by plugin. */
	hud: HudRegistry;
	/** String-keyed slot for plugin-provided services (IoC). */
	services: ServiceRegistry;
	/** The board's height (ground + solid providers); the plugins' `ctx.height`. */
	height: BoardHeightApi;
	/** What the viewer may do (`CreateAppOptions.permissions`, allow-all by default); the plugins' `ctx.permissions`. */
	permissions: PermissionProvider;
	/** Render-only overrides plugins set (`ctx.renderOverrides`); the canvas draws them. Optional until the next major. */
	renderOverrides?: RenderOverrideRegistry;
	plugins: readonly UsketchPlugin[];
	destroy(): void;
}

export interface CreateAppOptions {
	store: BoardStore;
	plugins: UsketchPlugin[];
	/**
	 * Optional LOD configuration. If omitted, a sensible default is used
	 * (zoom + shape-count composite policy, starting in `interactive` mode).
	 */
	lod?: {
		policy?: LodPolicy;
		initialMode?: RenderMode;
	};
	/**
	 * Replace the default selection UI (handles, bounding box, marquee) with
	 * a host-provided implementation. Internally registered at priority 100,
	 * so it wins over plugin defaults (priority 0) and typical third-party
	 * plugin overrides (priority 50 by convention). Pass priority explicitly
	 * to override.
	 */
	selectionForeground?: Pick<SelectionForeground, "render"> &
		Partial<Pick<SelectionForeground, "priority" | "order" | "fixed">>;
	/**
	 * Key bindings: host defaults by binding id (`keys`), the viewer's saved rebindings
	 * (`overrides`), who gets a shared key (`conflictPolicy`, default `"first"`; can be
	 * switched later with `app.keymap.setConflictPolicy`), and whether to `console.warn`
	 * the overlapping keys once the plugins are set up (`warnConflicts`, default false).
	 */
	keymap?: CreateKeymapOptions & { warnConflicts?: boolean };
	/**
	 * What the viewer may do, answered by the permission system the host connects (an adapter
	 * such as `createStaticPermissionProvider`, a CASL adapter, or the host's own API). Plugins
	 * read it as `ctx.permissions`; the HUD hides controls whose `requires` it denies.
	 * Default: everything is allowed.
	 */
	permissions?: PermissionProvider;
	/**
	 * Open the page read-only whatever the permissions say (`page.edit` is then denied):
	 * the viewer's own shape writes are dropped, only `readOnlySafe` tools (select, pan…)
	 * are offered, and the HUD hides controls that need `page.edit`. Without it the page
	 * is read-only while `permissions` denies `page.edit`, and follows it when it changes.
	 */
	readOnly?: boolean;
}

export async function createApp(options: CreateAppOptions): Promise<AppInstance> {
	const { store, plugins } = options;

	const layers = createLayerManager();
	const shapes = createShapeRegistry();
	const commands = createCommandRegistry();
	const keymap = createKeymap(options.keymap);
	const shortcutIds = new Set<string>();
	const shortcuts = createShortcutRegistry(keymap, {}, shortcutIds);
	const baseTools = createToolRegistry();
	const toolBindings = new Map<string, () => void>();
	const tools = createToolShortcutBridge(baseTools, keymap, store, {}, toolBindings);
	const events = createEventBus();
	const transient = createTransientRegistry();
	const actions = createActionRegistry();
	const hud = createHudRegistry();
	const services = createServiceRegistry();
	const renderOverrides = createRenderOverrideRegistry();
	const height = boardHeight(services);
	// The solids 3D shapes make (`view3d.collision`): a solid provider on the board's height.
	const shapeSolids = createShapeSolids({
		shapes: () => store.getShapes(),
		typeView3d: (type) => shapes.getView3d?.(type) ?? shapes.get(type)?.view3d,
		groundAt: (x, y) => height.groundAt(x, y),
		view3dAmount: () => store.getView3d?.().amount ?? 0,
	});
	const unregisterShapeSolids = height.register(shapeSolids.provider);
	const unprovideShapeSolids = shapeSolidsService.provide(services, shapeSolids);
	const offShapeView3d = shapes.subscribeView3d?.(() => shapeSolids.invalidate());
	const selectionForeground = createSelectionForegroundRegistry();
	const selectionHandles = createSelectionHandleRegistry();
	const ui: UiRegistry = {
		registerSelectionForeground: (entry) => selectionForeground.register(entry),
		selectionHandles,
	};
	const externalContent = createExternalContentRegistry(() => ({
		store,
		shapes,
		commands,
		events,
		externalContent,
	}));
	const pluginRegistry = createPluginRegistry();
	const basePermissions = options.permissions ?? allowAllPermissions();
	const permissions = options.readOnly
		? denyPermission(basePermissions, PERMISSIONS.pageEdit)
		: basePermissions;

	const lodPolicy =
		options.lod?.policy ??
		createCompositeLodPolicy([
			createZoomLodPolicy({ enterAt: 0.25, exitAt: 0.4 }),
			createShapeCountLodPolicy({ enterAt: 1000, exitAt: 800 }),
		]);
	const lod = createLodController({
		policy: lodPolicy,
		initialMode: options.lod?.initialMode ?? "interactive",
	});

	// Read-only view of active plugins (id + name) for UIs that group by plugin.
	const pluginInfo: PluginInfoRegistry = {
		getAll: () => pluginRegistry.getAll().map((p) => ({ id: p.id, name: p.name })),
	};

	const ctx: PluginContext = {
		store,
		layers,
		tools,
		shapes,
		commands,
		shortcuts,
		keymap: scopeKeymap(keymap, {}),
		events,
		transient,
		lod,
		ui,
		externalContent,
		actions,
		hud,
		plugins: pluginInfo,
		services,
		height,
		permissions,
		renderOverrides,
	};

	// Bridge store mutations to EventBus
	const unsubMutation = store.onMutation((event) => {
		events.emit(event.type, event.payload);
	});
	// Read-only follows `page.edit` (before the plugins' setup, so what a setup writes on a
	// view-only page is dropped too).
	const unbindReadOnly = bindReadOnlyToPermissions(store, permissions);

	// Register and setup plugins.
	// Each plugin's setup may return a per-instance teardown closure; we collect
	// them here and run them in LIFO order on destroy. If a later setup throws,
	// we run the teardowns we already collected (also LIFO) so partially-set-up
	// plugins don't leak state.
	const teardowns: PluginTeardown[] = [];
	try {
		for (const [index, plugin] of plugins.entries()) {
			pluginRegistry.register(plugin);
			// Per-plugin scoped context: `actions`/`hud` registrations (including any
			// made later from callbacks) are auto-attributed to this plugin's id.
			// Explicit public-surface wrappers (not `{ ...registry }`) so the internal
			// attribution helpers (registerFor/registerSettingsFor/registerPanelFor)
			// are NOT reachable from a plugin's context, even via `as any`.
			const scopedActions: ActionRegistry = {
				register: (action) => actions.registerFor(plugin.id, action),
				unregister: actions.unregister,
				get: actions.get,
				getAll: actions.getAll,
				getOrdered: actions.getOrdered,
				subscribe: actions.subscribe,
			};
			const scopedHud: HudRegistry = {
				registerSettings: (descriptor) => hud.registerSettingsFor(plugin.id, descriptor),
				registerPanel: (panel) => hud.registerPanelFor(plugin.id, panel),
				registerStatus: (status) => hud.registerStatusFor(plugin.id, status),
				getSettings: hud.getSettings,
				getPanels: hud.getPanels,
				getStatuses: hud.getStatuses,
				subscribe: hud.subscribe,
				openSidePanel: hud.openSidePanel,
				toggleSidePanel: hud.toggleSidePanel,
				closeSidePanel: hud.closeSidePanel,
				getOpenSidePanel: hud.getOpenSidePanel,
			};
			// Key bindings (incl. `shortcuts.register` and tool `shortcut`s) are attributed to
			// the plugin and ranked by its position in `plugins` (earlier wins ties).
			const keyOwner = { pluginId: plugin.id, index };
			const scopedCtx: PluginContext = {
				...ctx,
				actions: scopedActions,
				hud: scopedHud,
				keymap: scopeKeymap(keymap, keyOwner),
				shortcuts: createShortcutRegistry(keymap, keyOwner, shortcutIds),
				tools: createToolShortcutBridge(baseTools, keymap, store, keyOwner, toolBindings),
			};
			const teardown = await plugin.setup(scopedCtx);
			if (typeof teardown === "function") {
				teardowns.push(teardown);
			}
		}
	} catch (error) {
		for (const teardown of [...teardowns].reverse()) {
			try {
				await teardown();
			} catch (teardownError) {
				console.error("[usketch] plugin teardown failed during setup rollback", teardownError);
			}
		}
		unsubMutation();
		unbindReadOnly();
		throw error;
	}
	// On a read-only page, switching to a tool that edits goes back to one that doesn't.
	const offToolGuard = keepToolUsable(store, baseTools);

	// Register core shortcuts (Mod = Cmd on macOS, Ctrl elsewhere)
	shortcuts.register("Mod+Z", () => commands.undo(), {
		label: "Undo",
		category: "history",
	});
	shortcuts.register("Mod+Shift+Z", () => commands.redo(), {
		label: "Redo",
		category: "history",
	});

	if (options.keymap?.warnConflicts) {
		const conflicts = keymap.getConflicts();
		if (conflicts.length > 0) {
			const policy = keymap.getConflictPolicy();
			const single = policy === "first" || policy === "last";
			console.warn(
				`[usketch] ${conflicts.length} key(s) are bound by more than one operation (conflict policy: ${typeof policy === "function" ? "custom" : policy}${single ? ", ▶ = gets the key when all act" : ""}):\n${describeConflicts(conflicts, single)}`,
			);
		}
	}

	// App-level selection foreground option is registered AFTER plugin setup
	// so it wins on ties against a plugin that registered priority 100.
	if (options.selectionForeground) {
		const opt = options.selectionForeground;
		selectionForeground.register({
			id: APP_SELECTION_FOREGROUND_ID,
			priority: opt.priority ?? 100,
			order: opt.order ?? 80,
			fixed: opt.fixed ?? true,
			render: opt.render,
		});
	}

	let destroyed = false;
	return {
		store,
		layers,
		tools,
		shapes,
		commands,
		shortcuts,
		keymap,
		events,
		transient,
		lod,
		ui,
		selectionForeground,
		selectionHandles,
		externalContent,
		actions,
		hud,
		services,
		height,
		permissions,
		renderOverrides,
		plugins: pluginRegistry.getAll(),
		destroy() {
			if (destroyed) return;
			destroyed = true;
			for (const teardown of [...teardowns].reverse()) {
				try {
					const result = teardown();
					if (result && typeof (result as Promise<unknown>).catch === "function") {
						(result as Promise<unknown>).catch((error) => {
							console.error("[usketch] async plugin teardown rejected", error);
						});
					}
				} catch (error) {
					console.error("[usketch] plugin teardown threw", error);
				}
			}
			lod.destroy();
			offToolGuard();
			unbindReadOnly();
			unsubMutation();
			offShapeView3d?.();
			unprovideShapeSolids();
			unregisterShapeSolids();
		},
	};
}
