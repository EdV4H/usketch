import type {
	CanvasPointerEvent,
	PluginContext,
	Point,
	SelectionHandleDrag,
	ShapeData,
	ToolContext,
	UsketchPlugin,
} from "@edv4h/usketch-shared";
import {
	containerAccepts,
	getContainerAttachHit,
	isContainerAutoAttach,
	isReadOnly,
	isView3dShown,
	safeRotation,
} from "@edv4h/usketch-shared";
import {
	findHandleAtScreenPoint,
	findMultiHandleAtScreenPoint,
	findMultiRotationHandleAtScreenPoint,
	findRotationHandleAtScreenPoint,
	findShapeAtPoint,
	getCursorForHandle,
	getMultiSelectionBounds,
	getRotatedCursorForHandle,
	startDragSession,
	startMarqueeSession,
	startMultiRotateSession,
	startResizeSession,
	startRotateSession,
	trackHover,
} from "@edv4h/usketch-tool-helpers";
import { createDeleteSelectionCommand } from "./delete-selection.js";
import { clearMovingSelectionListeners, setMovingSelection } from "./drag-state.js";
import { createDropTargetFinder } from "./drop-target.js";
import { clearDropTargetListeners, setDropTargetId } from "./drop-target-state.js";
import {
	addDragCopies,
	commitDragCopies,
	type DragCopies,
	removeDragCopies,
	type TransformCopy,
} from "./duplicate-drag.js";
import {
	canEnterGroupEdit,
	clearEditingGroupListeners,
	getEditingGroupId,
	setEditingGroupId,
} from "./group-edit-state.js";
import { createHandleClickTracker } from "./handle-double-click.js";
import { resolveSelectToolKeybindings, type SelectToolKeybindings } from "./keybindings.js";
import { createToggleLockSelectionCommand } from "./lock-selection.js";
import type { MarqueeRect } from "./marquee-state.js";
import { clearMarqueeListeners, setMarquee, setMarqueeMode } from "./marquee-state.js";
import { createOverlayColorStore, type OverlayColors } from "./overlay-colors.js";
import {
	createHandleInteractionStore,
	findHandleAt,
	type HandleHit,
	SELECT_TOOL_LAYER_IDS,
	SelectionHandlesOverlay,
} from "./selection-handles.js";
import {
	createOutline3dSettings,
	type OccludedOutline,
	SELECTION_OUTLINE_3D_LAYER_ID,
	SelectionOutline3d,
} from "./selection-outline-3d.js";
import { SelectionOverlay } from "./selection-overlay.js";

// Hit-test helpers used to live here; they were extracted to
// `@edv4h/usketch-tool-helpers` (Issue #576) so other tools can reuse
// the same shape-vs-container precedence rules.

// ── Icon ──

function SelectIcon() {
	return (
		<svg width="20" height="20" viewBox="0 0 20 20">
			<path
				d="M6 2L6 16L10 12L14 16L16 14L12 10L16 6Z"
				fill="none"
				stroke="currentColor"
				strokeWidth="1.5"
				strokeLinejoin="round"
			/>
		</svg>
	);
}

// ── Shared helper ──

function deleteSelectedShapes(ctx: PluginContext, scope?: "self") {
	if (ctx.store.getActiveToolId() !== "select") return;
	const cmd = createDeleteSelectionCommand(ctx.store, scope);
	if (cmd) ctx.commands.execute(cmd);
	// No explicit clearSelection: `store.deleteShape` already drops deleted ids from
	// the selection, so skipped (locked/hidden) shapes stay selected while a
	// full-delete still ends with an empty selection.
}

function toggleLockSelectedShapes(ctx: PluginContext, scope?: "self") {
	if (ctx.store.getActiveToolId() !== "select") return;
	const cmd = createToggleLockSelectionCommand(ctx.store, scope);
	if (cmd) ctx.commands.execute(cmd);
}

// ── Drag state types ──

/**
 * Active pointer session. The tool delegates the per-mode mechanics to
 * `@edv4h/usketch-tool-helpers` so this enum only tracks `kind` and any
 * tool-specific data (the rotate session needs the rotated shape's id for
 * cursor reset; marquee needs the shift modifier captured at pointerdown
 * because the helper's commit returns a `Set<string>` without context).
 */
type DragState =
	| {
			kind: "move";
			session: ReturnType<typeof startDragSession>;
			movingIds: ReadonlySet<string>;
			/** Drop-target hit test for this drag (containers collected once, excluding `movingIds`). */
			findDropTarget: (point: Point) => string | null;
			toolCtx: ToolContext;
			startPoint: Point;
			/** Selection when the drag started (what a plain move moves). */
			selectedIds: string[];
			/** Shapes the plain move moves (selection + descendants). */
			originalMovingIds: ReadonlySet<string>;
			/** Option(Alt) is held: the drag moves these copies and the originals stay. */
			copies: DragCopies | null;
			/** Last pointer event, replayed when Option toggles mid-drag. */
			lastEvent: CanvasPointerEvent | null;
	  }
	| {
			kind: "resize";
			session: ReturnType<typeof startResizeSession>;
			rotation: number;
	  }
	| {
			kind: "multi-resize";
			session: ReturnType<typeof startResizeSession>;
	  }
	| {
			kind: "rotate";
			session: ReturnType<typeof startRotateSession>;
	  }
	| {
			kind: "marquee";
			session: ReturnType<typeof startMarqueeSession>;
			shiftKey: boolean;
	  }
	| null;

// ── Plugin ──

export interface SelectToolPluginOptions {
	/** 選択オーバーレイ（選択枠/ハンドル）の色。CSS 変数（例 `var(--colors-primary)`）も可。 */
	overlay?: Partial<OverlayColors>;
	/**
	 * 削除・ロックのキー割り当て。指定した操作だけ既定値を置き換え、`[]` で割り当てなし。
	 * 既定値は `DEFAULT_SELECT_TOOL_KEYBINDINGS`。
	 */
	keybindings?: Partial<SelectToolKeybindings>;
	/**
	 * 3D 表示で、選択枠のうち地形に隠れた部分の描き方。`"dashed"`（既定）は薄い点線、
	 * `"hidden"` は描かない。実行時は `select:configure` の `{ occludedOutline }` で変更。
	 */
	occludedOutline?: OccludedOutline;
	/**
	 * Option(Alt)+ドラッグで作った複製を、store に足す前に書き換える（id と参照は付け替え済み）。
	 * 複製を新しく作ったものとして扱うホストが、作成者などを複製した人に書き換えるのに使う。
	 */
	transformCopy?: TransformCopy;
}

export function createSelectToolPlugin(options: SelectToolPluginOptions = {}): UsketchPlugin {
	return {
		id: "usketch-plugin-tool-select",
		name: "選択",

		setup(ctx: PluginContext) {
			// 選択オーバーレイ色は setup(インスタンス)スコープで保持する（#640）。
			// モジュール共有だと複数 App 同時生成時に teardown が他インスタンスの色を壊す。
			const overlayColors = createOverlayColorStore(options.overlay);
			const outline3d = createOutline3dSettings(options.occludedOutline);

			// Wrap setDropTargetId to also emit on EventBus for DomShapeLayer
			function updateDropTarget(id: string | null) {
				setDropTargetId(id);
				ctx.events.emit("drop-target:changed", { id });
			}

			// ── Local drag state (scoped to this setup closure) ──
			let dragState: DragState = null;
			// Handles other plugins add (connector anchors / ends …): drawn, hit-tested
			// and dragged here so they share the stacking, coordinates, cursor and
			// hide rules of the built-in handles. See SelectionHandleProvider.
			const handleRegistry = ctx.ui.selectionHandles;
			const handleInteraction = createHandleInteractionStore();
			let handleDrag: {
				hit: HandleHit;
				drag: SelectionHandleDrag;
				/** The last canvas event of the drag (a release off the canvas ends there). */
				last: CanvasPointerEvent;
				/** Removes the window release listeners. */
				stopWindow: () => void;
			} | null = null;

			function cancelHandleDrag() {
				if (!handleDrag) return;
				const { drag, stopWindow } = handleDrag;
				handleDrag = null;
				stopWindow();
				handleInteraction.set({ dragging: null });
				drag.cancel();
			}

			/**
			 * Shift toggles the shape in the selection; a plain click selects it alone
			 * unless it is already selected (then the selection is kept, so a
			 * multi-selection can be dragged).
			 */
			function clickSelect(toolCtx: ToolContext, id: string, shiftKey: boolean) {
				const selection = toolCtx.store.getSelection();
				if (shiftKey) {
					if (selection.has(id)) toolCtx.store.removeFromSelection(id);
					else toolCtx.store.addToSelection(id);
				} else if (!selection.has(id)) {
					toolCtx.store.setSelection([id]);
				}
			}

			/** End the handle drag at `event`. A press that did nothing clicks the handle's shape. */
			function endHandleDrag(toolCtx: ToolContext, event: CanvasPointerEvent) {
				if (!handleDrag) return;
				const { hit, drag, stopWindow } = handleDrag;
				handleDrag = null;
				stopWindow();
				handleInteraction.set({ dragging: null });
				setOverrideCursor("");
				const shapeId = hit.handle.shapeId;
				if (drag.end(event) === false && shapeId && toolCtx.store.getShape(shapeId)) {
					clickSelect(toolCtx, shapeId, event.shiftKey);
				}
			}

			// A provider removed mid-drag (its plugin torn down) can't finish the drag.
			const offHandleRegistry = handleRegistry?.subscribe(() => {
				if (
					handleDrag &&
					handleRegistry.get(handleDrag.hit.provider.id) !== handleDrag.hit.provider
				) {
					cancelHandleDrag();
					setOverrideCursor("");
				}
			});
			let overrideCursor = "";
			let lastClickTime = 0;
			let lastClickId: string | null = null;
			const trackHandleClick = createHandleClickTracker();

			// ── Option(Alt)+drag duplicate ──
			// Like Figma: while Option is held the drag moves copies and the originals
			// stay where they are. The copies live in the store during the drag (so a
			// collaborator sees the copy move, not the original) without history; the
			// drop replaces them with one undoable add. Toggled by the Alt key itself
			// (not only pointermove) so pressing or releasing Option while the mouse is
			// still switches move ⇔ duplicate.

			const isAttachTarget = (shape: ShapeData) =>
				isContainerAutoAttach(ctx.shapes.get(shape.type), shape);
			// The container plugin's attacher applies each container's attachHit / accepts;
			// the copies' parents must follow the same rules.
			const attachRules = {
				attachHit: (container: ShapeData) =>
					getContainerAttachHit(ctx.shapes.get(container.type), container),
				accepts: (container: ShapeData, shape: ShapeData) =>
					containerAccepts(ctx.shapes.get(container.type), container, shape),
			};

			// Snap must not nudge the shapes put back to their start positions when the
			// drag switches between the originals and the copies.
			function withoutSnap(fn: () => void) {
				let enabled = false;
				ctx.events.emit("snap:get-settings", (settings: { enabled: boolean }) => {
					enabled = settings.enabled;
				});
				if (enabled) ctx.events.emit("snap:configure", { enabled: false });
				try {
					fn();
				} finally {
					if (enabled) ctx.events.emit("snap:configure", { enabled: true });
				}
			}

			function setDuplicating(on: boolean) {
				if (dragState?.kind !== "move" || (dragState.copies !== null) === on) return;
				const state = dragState;
				const { store } = state.toolCtx;
				withoutSnap(() => {
					// Put whatever the current session moved back where it started.
					state.session.cancel();
					if (on) {
						state.copies = addDragCopies(
							store,
							state.selectedIds,
							state.originalMovingIds,
							isAttachTarget,
							attachRules,
							options.transformCopy,
						);
						store.setSelection(state.copies.rootIds);
					} else {
						if (state.copies) removeDragCopies(store, state.copies);
						state.copies = null;
						store.setSelection(state.selectedIds);
					}
				});
				state.session = startDragSession({
					ctx: state.toolCtx,
					startPoint: state.startPoint,
					shapeIds: store.getSelection(),
				});
				state.movingIds = state.session.movingShapeIds;
				state.findDropTarget = createDropTargetFinder(state.toolCtx, state.movingIds);
				if (state.lastEvent) state.session.update(state.lastEvent);
			}

			let keyTracking = false;
			function onDuplicateKey(e: KeyboardEvent) {
				if (e.key !== "Alt") return;
				// Alt alone would focus the menu bar on Windows / Linux.
				e.preventDefault();
				setDuplicating(e.type === "keydown");
			}
			function onDuplicateBlur() {
				setDuplicating(false);
			}
			function startDuplicateKeyTracking() {
				keyTracking = true;
				// Capture phase: a focused text editor stops keydown from bubbling.
				window.addEventListener("keydown", onDuplicateKey, true);
				window.addEventListener("keyup", onDuplicateKey, true);
				window.addEventListener("blur", onDuplicateBlur);
			}
			function stopDuplicateKeyTracking() {
				if (!keyTracking) return;
				keyTracking = false;
				window.removeEventListener("keydown", onDuplicateKey, true);
				window.removeEventListener("keyup", onDuplicateKey, true);
				window.removeEventListener("blur", onDuplicateBlur);
			}

			/** Drop the copies of an unfinished duplicate drag (the originals never moved). */
			function discardCopies() {
				if (dragState?.kind !== "move" || !dragState.copies) return;
				const { store } = dragState.toolCtx;
				removeDragCopies(store, dragState.copies);
				dragState.copies = null;
				store.setSelection(dragState.selectedIds);
			}

			// Inject a <style> tag to override canvas cursor via !important
			const styleEl = document.createElement("style");
			styleEl.dataset.selectTool = "";
			document.head.appendChild(styleEl);

			function setOverrideCursor(cursor: string) {
				if (cursor === overrideCursor) return;
				overrideCursor = cursor;
				styleEl.textContent = cursor ? `* { cursor: ${cursor} !important; }` : "";
			}

			// Prevent text selection during drag operations
			const preventSelect = (e: Event) => e.preventDefault();
			function disableTextSelection() {
				document.addEventListener("selectstart", preventSelect);
			}
			function enableTextSelection() {
				document.removeEventListener("selectstart", preventSelect);
			}

			// ── Tool handlers ──

			function onPointerDown(toolCtx: ToolContext, event: CanvasPointerEvent) {
				// A drag whose release was missed must not run alongside a new press.
				cancelHandleDrag();
				disableTextSelection();
				const viewport = toolCtx.store.getViewport();
				// In a 3D view the handles drawn flat aren't where the pointer sees them:
				// select and move only (resize, rotate and the like go back to flat first).
				// On a read-only page: select only (no handles, no moving).
				const readOnly = isReadOnly(toolCtx.store);
				const handlesShown = !isView3dShown(toolCtx.store) && !readOnly;

				// 0. Rotation handle (outside bbox, no conflict with resize)
				const rotationHit =
					handlesShown &&
					findRotationHandleAtScreenPoint(
						event.screenPoint,
						toolCtx.shapes,
						toolCtx.store,
						viewport,
					);
				if (rotationHit) {
					const shape = toolCtx.store.getShape(rotationHit.shapeId);
					if (shape) {
						const cx = shape.x + shape.width / 2;
						const cy = shape.y + shape.height / 2;
						const startAngle =
							Math.atan2(event.worldPoint.y - cy, event.worldPoint.x - cx) * (180 / Math.PI);
						setOverrideCursor("grabbing");
						dragState = {
							kind: "rotate",
							session: startRotateSession({
								ctx: toolCtx,
								shapeId: rotationHit.shapeId,
								center: { x: cx, y: cy },
								startAngle,
								startRotation: safeRotation(shape.rotation),
							}),
						};
						return;
					}
				}

				// 0b. Multi-selection rotation (outside a corner of the group bbox)
				const preSelection = toolCtx.store.getSelection();
				if (handlesShown && preSelection.size > 1) {
					const groupBounds = getMultiSelectionBounds(toolCtx.store, toolCtx.shapes, preSelection);
					if (
						groupBounds &&
						findMultiRotationHandleAtScreenPoint(event.screenPoint, groupBounds, viewport)
					) {
						const cx = groupBounds.x + groupBounds.width / 2;
						const cy = groupBounds.y + groupBounds.height / 2;
						const startAngle =
							Math.atan2(event.worldPoint.y - cy, event.worldPoint.x - cx) * (180 / Math.PI);
						setOverrideCursor("grabbing");
						dragState = {
							kind: "rotate",
							session: startMultiRotateSession({
								ctx: toolCtx,
								ids: preSelection,
								center: { x: cx, y: cy },
								startAngle,
							}),
						};
						return;
					}
				}

				// 1. Single-shape resize handle
				const handleHit =
					handlesShown &&
					findHandleAtScreenPoint(event.screenPoint, toolCtx.shapes, toolCtx.store, viewport);
				if (handleHit) {
					const shape = toolCtx.store.getShape(handleHit.shapeId);
					if (shape) {
						if (
							trackHandleClick(handleHit.shapeId, handleHit.handle, Date.now()) &&
							toolCtx.shapes
								.get(shape.type)
								?.onHandleDoubleClick?.(toolCtx, shape, handleHit.handle)
						) {
							return;
						}
						const shapeRotation = safeRotation(shape.rotation);
						setOverrideCursor(
							shapeRotation
								? getRotatedCursorForHandle(handleHit.handle, shapeRotation)
								: getCursorForHandle(handleHit.handle),
						);
						dragState = {
							kind: "resize",
							rotation: shapeRotation,
							session: startResizeSession({
								kind: "single",
								ctx: toolCtx,
								shapeId: handleHit.shapeId,
								handle: handleHit.handle,
								startPoint: { x: event.worldPoint.x, y: event.worldPoint.y },
							}),
						};
						return;
					}
				}

				// 1b. Multi-selection resize handle
				const selection = toolCtx.store.getSelection();
				if (handlesShown && selection.size > 1) {
					const groupBounds = getMultiSelectionBounds(toolCtx.store, toolCtx.shapes, selection);
					if (groupBounds) {
						const multiHandle = findMultiHandleAtScreenPoint(
							event.screenPoint,
							groupBounds,
							viewport,
						);
						if (multiHandle) {
							setOverrideCursor(getCursorForHandle(multiHandle));
							dragState = {
								kind: "multi-resize",
								session: startResizeSession({
									kind: "multi",
									ctx: toolCtx,
									selection,
									handle: multiHandle,
									startPoint: { x: event.worldPoint.x, y: event.worldPoint.y },
									groupBounds,
								}),
							};
							return;
						}
					}
				}

				// 1c. A handle another plugin added (after the built-in handles, which
				// win; one sitting on a built-in handle isn't shown or hit at all).
				if (handlesShown && handleRegistry) {
					const hit = findHandleAt(handleRegistry, toolCtx, event.screenPoint);
					const drag = hit?.provider.startDrag(hit.handle, event, toolCtx);
					if (hit && drag) {
						// The canvas captures only touch pointers, so a mouse released off
						// the canvas never reaches onPointerUp: end at the last canvas point.
						const onWindowUp = () => {
							if (handleDrag?.drag === drag) {
								endHandleDrag(toolCtx, handleDrag.last);
								syncBusy();
							}
						};
						const win = typeof window === "undefined" ? undefined : window;
						win?.addEventListener("pointerup", onWindowUp);
						win?.addEventListener("pointercancel", onWindowUp);
						handleDrag = {
							hit,
							drag,
							last: event,
							stopWindow: () => {
								win?.removeEventListener("pointerup", onWindowUp);
								win?.removeEventListener("pointercancel", onWindowUp);
							},
						};
						handleInteraction.set({
							hovered: null,
							dragging: { providerId: hit.provider.id, handleId: hit.handle.id },
						});
						setOverrideCursor(drag.cursor ?? hit.handle.cursor ?? "pointer");
						toolCtx.store.setHoveredShapeId(null);
						return;
					}
				}

				// 2. Double-click detection for group enter/exit
				const now = Date.now();
				const rawHitId = findShapeAtPoint(toolCtx, event.worldPoint, {
					editingGroupId: getEditingGroupId(),
				});

				if (rawHitId && now - lastClickTime < 400 && lastClickId === rawHitId) {
					if (canEnterGroupEdit(toolCtx.shapes, toolCtx.store.getShape(rawHitId))) {
						setEditingGroupId(rawHitId);
						toolCtx.store.clearSelection();
						lastClickTime = 0;
						lastClickId = null;
						return;
					}
				}
				lastClickTime = now;
				lastClickId = rawHitId;
				// Let other plugins react to a click on a shape (e.g. the connector's
				// double-click label editor). They do their own double-click counting.
				if (rawHitId) toolCtx.events.emit("shape:clicked", { shapeId: rawHitId });

				// If clicking outside the editing group, exit group edit mode
				const editingGroupId = getEditingGroupId();
				if (editingGroupId && rawHitId !== editingGroupId) {
					const hitShape = rawHitId ? toolCtx.store.getShape(rawHitId) : null;
					if (!hitShape || hitShape.parentId !== editingGroupId) {
						setEditingGroupId(null);
					}
				}

				const hitId = rawHitId;

				if (hitId) {
					clickSelect(toolCtx, hitId, event.shiftKey);
					if (readOnly) return;

					const currentSelection = toolCtx.store.getSelection();
					setMovingSelection(true);
					const session = startDragSession({
						ctx: toolCtx,
						startPoint: { x: event.worldPoint.x, y: event.worldPoint.y },
						shapeIds: currentSelection,
					});
					// Drop-target hit test must exclude every shape the session
					// touches — including descendants of dragged containers — or
					// the container's own children would falsely register as drop
					// targets.
					dragState = {
						kind: "move",
						session,
						movingIds: session.movingShapeIds,
						findDropTarget: createDropTargetFinder(toolCtx, session.movingShapeIds),
						toolCtx,
						startPoint: { x: event.worldPoint.x, y: event.worldPoint.y },
						selectedIds: [...currentSelection],
						originalMovingIds: session.movingShapeIds,
						copies: null,
						lastEvent: null,
					};
					startDuplicateKeyTracking();
					setDuplicating(event.altKey);
				} else {
					// Click on empty — start marquee selection
					if (!event.shiftKey) {
						toolCtx.store.clearSelection();
					}
					dragState = {
						kind: "marquee",
						shiftKey: event.shiftKey,
						session: startMarqueeSession({
							ctx: toolCtx,
							startWorldPoint: { x: event.worldPoint.x, y: event.worldPoint.y },
							editingGroupId: getEditingGroupId(),
						}),
					};
				}
			}

			function onPointerMove(toolCtx: ToolContext, event: CanvasPointerEvent) {
				if (handleDrag) {
					handleDrag.last = event;
					handleDrag.drag.move(event);
					return;
				}
				if (!dragState) {
					// Hover precedence (rotation handle → resize handle → multi-handle
					// → shape body) is handled by the helper. The cursor is mirrored
					// onto our `<style>` injection so it overrides any per-shape cursor.
					const result = trackHover(toolCtx, event, {
						editingGroupId: getEditingGroupId(),
					});
					// Then a plugin's handle, before the shape body. Its shape stays
					// hovered (the handle may sit just outside it) so its handles stay.
					const handleHit =
						handleRegistry && !result.handleHit && !result.rotationHit
							? findHandleAt(handleRegistry, toolCtx, event.screenPoint)
							: null;
					handleInteraction.set({
						hovered: handleHit
							? { providerId: handleHit.provider.id, handleId: handleHit.handle.id }
							: null,
					});
					if (handleHit) {
						setOverrideCursor(handleHit.handle.cursor ?? "pointer");
						toolCtx.store.setHoveredShapeId(
							handleHit.handle.shapeId ?? toolCtx.store.getHoveredShapeId(),
						);
						return;
					}
					setOverrideCursor(result.cursor);
					toolCtx.store.setHoveredShapeId(
						result.handleHit || result.rotationHit ? null : result.hoveredShapeId,
					);
					return;
				}

				if (dragState.kind === "rotate") {
					dragState.session.update(event);
					return;
				}

				if (dragState.kind === "marquee") {
					const u = dragState.session.update(event);
					setMarqueeMode(u.mode);
					setMarquee(u.rect as MarqueeRect, [...u.hitIds]);
					return;
				}

				if (dragState.kind === "resize" || dragState.kind === "multi-resize") {
					const u = dragState.session.update(event);
					if (u.flippedHandle) {
						setOverrideCursor(
							dragState.kind === "resize" && dragState.rotation
								? getRotatedCursorForHandle(u.flippedHandle, dragState.rotation)
								: getCursorForHandle(u.flippedHandle),
						);
					}
					return;
				}

				// kind === "move"
				dragState.lastEvent = event;
				setDuplicating(event.altKey);
				dragState.session.update(event);

				// Drop target: the auto-attach container under the cursor (excluding dragged shapes).
				updateDropTarget(dragState.findDropTarget(event.worldPoint));
			}

			function onPointerUp(toolCtx: ToolContext, event: CanvasPointerEvent) {
				enableTextSelection();
				updateDropTarget(null);
				if (handleDrag) {
					endHandleDrag(toolCtx, event);
					return;
				}
				if (!dragState) return;

				if (dragState.kind === "rotate") {
					setOverrideCursor("");
					const result = dragState.session.commit();
					if (result) {
						queueMicrotask(() => toolCtx.commands.execute(result.command));
					}
					dragState = null;
					return;
				}

				if (dragState.kind === "marquee") {
					setMarquee(null);
					const result = dragState.session.commit();
					if (result) {
						if (dragState.shiftKey) {
							for (const id of result.selection) toolCtx.store.addToSelection(id);
						} else {
							toolCtx.store.setSelection([...result.selection]);
						}
					}
					dragState = null;
					return;
				}

				if (dragState.kind === "resize" || dragState.kind === "multi-resize") {
					setOverrideCursor("");
					const result = dragState.session.commit();
					if (result) {
						queueMicrotask(() => toolCtx.commands.execute(result.command));
					}
					dragState = null;
					return;
				}

				// kind === "move"
				setMovingSelection(false);
				stopDuplicateKeyTracking();
				const { copies } = dragState;
				if (copies) {
					// Option held at drop: the originals never moved; the copies become one
					// undoable add where they were dropped. A click without moving adds none.
					const moved = copies.shapes.some((s) => {
						const now = toolCtx.store.getShape(s.id);
						return !!now && (now.x !== s.x || now.y !== s.y);
					});
					const add = moved
						? commitDragCopies(toolCtx.store, copies, isAttachTarget, attachRules)
						: null;
					if (!add) discardCopies();
					dragState = null;
					if (add) {
						queueMicrotask(() => {
							toolCtx.commands.execute(add);
							toolCtx.store.setSelection(copies.rootIds);
							toolCtx.events.emit("shapes:move-end", { shapeIds: copies.rootIds });
						});
					}
					return;
				}
				const userSelectedIds = [...toolCtx.store.getSelection()];
				const result = dragState.session.commit();
				if (result) {
					queueMicrotask(() => {
						toolCtx.commands.execute(result.command);
						// Notify after the move command is committed so reparent won't be undone.
						toolCtx.events.emit("shapes:move-end", { shapeIds: userSelectedIds });
					});
				}
				dragState = null;
			}

			function onDeactivate(toolCtx: ToolContext) {
				cancelHandleDrag();
				handleInteraction.set({ hovered: null, busy: false });
				discardCopies();
				stopDuplicateKeyTracking();
				dragState = null;
				enableTextSelection();
				setMovingSelection(false);
				setMarquee(null);
				setOverrideCursor("");
				setEditingGroupId(null);
				toolCtx.store.setHoveredShapeId(null);
				updateDropTarget(null);
			}

			// The plugin handles hide while the tool moves / resizes / rotates shapes or
			// draws a marquee (whatever `dragState` holds after each pointer event).
			const syncBusy = () => handleInteraction.set({ busy: dragState !== null });

			ctx.tools.register("select", {
				// 見るだけのページでも使える（ボードを変えない）。
				readOnlySafe: true,
				icon: SelectIcon,
				cursor: "default",
				shortcut: "v",
				order: 0,
				onPointerDown: (toolCtx, event) => {
					onPointerDown(toolCtx, event);
					syncBusy();
				},
				onPointerMove,
				onPointerUp: (toolCtx, event) => {
					onPointerUp(toolCtx, event);
					syncBusy();
				},
				onDeactivate,
			});

			if (handleRegistry) {
				ctx.layers.register({
					id: SELECT_TOOL_LAYER_IDS.handles,
					view3d: "tilt",
					// Above the selection frame (80): the handles never sit on a built-in
					// handle (those are left out), and they must not be covered by an
					// outline drawn through them (e.g. a connector's line highlight).
					order: 81,
					fixed: true,
					worldOverlay: true,
					render: (renderCtx) => (
						<SelectionHandlesOverlay
							registry={handleRegistry}
							interaction={handleInteraction}
							colors={overlayColors}
							viewport={renderCtx.viewport}
							store={ctx.store}
							shapes={ctx.shapes}
						/>
					),
				});
			}

			// In 3D the flat frame lies on the ground at height 0: outline each selected shape
			// where it is drawn instead, on a layer that isn't tilted.
			ctx.layers.register({
				id: SELECTION_OUTLINE_3D_LAYER_ID,
				view3d: "screen",
				order: 80,
				fixed: true,
				render: () => (
					<SelectionOutline3d
						store={ctx.store}
						services={ctx.services}
						colors={overlayColors}
						settings={outline3d}
						toolId="select"
					/>
				),
			});

			// ── Selection foreground (default) ──
			// Registered at priority 0 so any app option or third-party plugin
			// (recommended: 50) replaces it. See guides/selection-foreground.
			const unregisterSelectionForeground = ctx.ui.registerSelectionForeground({
				id: "tool-select-default",
				priority: 0,
				order: 80,
				fixed: true,
				render: (renderCtx) => (
					<SelectionOverlay
						store={ctx.store}
						shapes={ctx.shapes}
						viewport={renderCtx.viewport}
						colors={overlayColors}
					/>
				),
			});

			// Delete / lock the selection. Each has a "with contents" and a "self"
			// (e.g. frame only) variant; the keys are host-configurable.
			const keys = resolveSelectToolKeybindings(options.keybindings);
			const bindings: Array<[keyof SelectToolKeybindings, () => void, string]> = [
				["delete", () => deleteSelectedShapes(ctx), "削除（中身ごと）"],
				["deleteSelf", () => deleteSelectedShapes(ctx, "self"), "削除（フレームだけ）"],
				["toggleLock", () => toggleLockSelectedShapes(ctx), "ロック切替（中身ごと）"],
				[
					"toggleLockSelf",
					() => toggleLockSelectedShapes(ctx, "self"),
					"ロック切替（フレームだけ）",
				],
			];
			const offShortcuts = bindings.flatMap(([name, run, label]) =>
				keys[name].map((combo) =>
					ctx.shortcuts.register(combo, run, {
						label,
						category: "edit",
						...(options.keybindings?.[name] ? { keysFrom: "host" as const } : {}),
					}),
				),
			);

			// 実行時に色を変更（snap:configure と対になる select:configure）。
			// `{ overlay: { strokeColor, handleFillColor } }` も平坦な形も受け付ける。
			// `{ occludedOutline }` で 3D の隠れた枠の描き方も変えられる。
			const offConfigure = ctx.events.on<
				{
					overlay?: Partial<OverlayColors>;
					occludedOutline?: OccludedOutline;
				} & Partial<OverlayColors>
			>("select:configure", (patch) => {
				overlayColors.set(patch.overlay ?? patch);
				outline3d.set(patch.occludedOutline);
			});

			// ── Teardown ──
			return () => {
				cancelHandleDrag();
				offHandleRegistry?.();
				if (handleRegistry) ctx.layers.unregister(SELECT_TOOL_LAYER_IDS.handles);
				ctx.layers.unregister(SELECTION_OUTLINE_3D_LAYER_ID);
				for (const off of offShortcuts) off();
				offConfigure();
				discardCopies();
				stopDuplicateKeyTracking();
				// overlayColors はインスタンス所有なので reset 不要（GC で破棄）。#640
				setOverrideCursor("");
				setMovingSelection(false);
				setMarquee(null);
				setEditingGroupId(null);
				ctx.store.setHoveredShapeId(null);
				updateDropTarget(null);
				clearMarqueeListeners();
				clearMovingSelectionListeners();
				clearEditingGroupListeners();
				clearDropTargetListeners();
				styleEl.remove();
				unregisterSelectionForeground();
			};
		},
	};
}
