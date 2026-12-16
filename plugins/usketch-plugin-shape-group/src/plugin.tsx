import type { PluginContext, ShapeData, UsketchPlugin } from "@edv4h/usketch-shared";
import { generateId, PERMISSIONS } from "@edv4h/usketch-shared";
import {
	computeGroupBounds,
	createDeleteWithChildrenCommand,
	createGroupCommand,
	createUngroupCommand,
	getChildShapes,
} from "@edv4h/usketch-store";
import { bindGroupBounds } from "./group-bounds.js";
import {
	createDefaultGroup,
	getBoundsGroup,
	hitTestGroup,
	renderGroup,
	resizeGroup,
} from "./shapes/group.js";

export function createGroupPlugin(): UsketchPlugin {
	return {
		id: "usketch-plugin-shape-group",
		name: "グループ",

		setup(ctx: PluginContext) {
			// Register the "group" shape type
			ctx.shapes.register("group", {
				render: renderGroup,
				getBounds: getBoundsGroup,
				hitTest: hitTestGroup,
				resize: resizeGroup,
				createDefault: createDefaultGroup,
				minSize: { width: 1, height: 1 },
				resizable: false,
				// Its size comes from its children, but it turns as a whole: rotating it
				// rotates the children around its center (they follow as descendants).
				rotatable: true,
				// A group is a container, but clicking a child selects the whole
				// group (selectableChildren omitted → group selection behavior).
				container: {},
			});

			function groupSelected() {
				const selection = ctx.store.getSelection();
				if (selection.size < 2) return;

				const childIds = [...selection];
				const children: ShapeData[] = [];
				for (const id of childIds) {
					const shape = ctx.store.getShape(id);
					if (shape) children.push(shape);
				}
				if (children.length < 2) return;

				const bounds = computeGroupBounds(children);
				const groupId = generateId();
				const groupShape: ShapeData = {
					...createDefaultGroup({ id: groupId, x: bounds.x, y: bounds.y }),
					width: bounds.width,
					height: bounds.height,
				};

				ctx.commands.execute(createGroupCommand(ctx.store, groupShape, childIds));
				ctx.store.setSelection([groupId]);
			}

			function ungroupSelected() {
				const selection = ctx.store.getSelection();
				const groupIds: string[] = [];
				const restoredChildIds: string[] = [];

				for (const id of selection) {
					const shape = ctx.store.getShape(id);
					if (shape?.type === "group") {
						groupIds.push(id);
						const children = getChildShapes(ctx.store, id);
						for (const child of children) {
							restoredChildIds.push(child.id);
						}
					}
				}

				if (groupIds.length === 0) return;

				for (const groupId of groupIds) {
					ctx.commands.execute(createUngroupCommand(ctx.store, groupId));
				}

				ctx.store.setSelection(restoredChildIds);
			}

			// Ctrl+G (Cmd+G on Mac) to group
			ctx.shortcuts.register("Mod+g", groupSelected);
			// Ctrl+Shift+G (Cmd+Shift+G on Mac) to ungroup
			ctx.shortcuts.register("Mod+Shift+g", ungroupSelected);

			// Control HUD からもグループ操作できるよう action 化（選択状態で活性）。
			const selectionHasGroup = () => {
				for (const id of ctx.store.getSelection()) {
					if (ctx.store.getShape(id)?.type === "group") return true;
				}
				return false;
			};
			const unsubGroupAction = ctx.actions.register({
				id: "group:group",
				requires: PERMISSIONS.pageEdit,
				group: "グループ",
				label: "グループ化",
				isEnabled: () => ctx.store.getSelection().size >= 2,
				run: groupSelected,
			});
			const unsubUngroupAction = ctx.actions.register({
				id: "group:ungroup",
				requires: PERMISSIONS.pageEdit,
				group: "グループ",
				label: "グループ解除",
				isEnabled: selectionHasGroup,
				run: ungroupSelected,
			});

			// Override delete for groups to cascade
			ctx.events.on<{ shapeId: string }>("group:delete-request", (data) => {
				const shape = ctx.store.getShape(data.shapeId);
				if (shape?.type === "group") {
					ctx.commands.execute(createDeleteWithChildrenCommand(ctx.store, data.shapeId));
				}
			});

			// Keep group bounds hugging their children as they move.
			const unsubscribe = bindGroupBounds(ctx.store);

			return () => {
				unsubscribe();
				unsubGroupAction();
				unsubUngroupAction();
			};
		},
	};
}
