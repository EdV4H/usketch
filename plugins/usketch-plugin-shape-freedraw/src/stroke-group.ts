// 交わった線を 1 つのグループにまとめる（`crossingJoin: "group"`）。
import { type BoardStore, type Command, generateId, type ShapeData } from "@edv4h/usketch-shared";
import { computeGroupBounds, getChildShapes } from "@edv4h/usketch-store";

/** グループの shape の type（`usketch-plugin-shape-group`）。 */
export const GROUP_TYPE = "group";

interface GroupPlan {
	/** 新しく作るグループ（既存のグループへ入れるときは無し）。 */
	created?: ShapeData;
	targetId: string;
	/** 入れる線と、そのもとの親。 */
	moves: { id: string; from: string | undefined }[];
	/** 1 つにまとめたので消す、ほかのグループ。 */
	removed: ShapeData[];
}

function planGroup(
	store: BoardStore,
	strokeId: string,
	otherIds: readonly string[],
): GroupPlan | null {
	const stroke = store.getShape(strokeId);
	if (!stroke) return null;
	const groupOf = (s: ShapeData): ShapeData | null | undefined => {
		// undefined = どこにも入っていない、null = グループでない親（フレームなど）に入っている。
		if (s.parentId === undefined || s.parentId === null) return undefined;
		const parent = store.getShape(s.parentId);
		return parent?.type === GROUP_TYPE ? parent : null;
	};
	if (groupOf(stroke) !== undefined) return null;
	const groups: ShapeData[] = [];
	const loose: string[] = [];
	for (const id of new Set(otherIds)) {
		if (id === strokeId) continue;
		const s = store.getShape(id);
		if (!s) continue;
		const g = groupOf(s);
		if (g === null) continue; // フレームなどの中の線は動かさない
		if (g === undefined) loose.push(id);
		else if (!groups.some((x) => x.id === g.id)) groups.push(g);
	}
	if (groups.length === 0 && loose.length === 0) return null;

	const moveIds = [strokeId, ...loose];
	const [keep, ...rest] = groups;
	for (const g of rest) {
		for (const child of getChildShapes(store, g.id)) moveIds.push(child.id);
	}
	const moves = moveIds.map((id) => ({ id, from: store.getShape(id)?.parentId ?? undefined }));
	if (keep) return { targetId: keep.id, moves, removed: rest.map((g) => ({ ...g })) };

	const members = moveIds.map((id) => store.getShape(id)).filter((s): s is ShapeData => !!s);
	const b = computeGroupBounds(members);
	const created: ShapeData = {
		id: generateId(),
		type: GROUP_TYPE,
		x: b.x,
		y: b.y,
		width: b.width,
		height: b.height,
		style: { fill: "transparent", stroke: "transparent", strokeWidth: 0, opacity: 1 },
	};
	return { created, targetId: created.id, moves, removed: [] };
}

/**
 * 描いた線 `strokeId` を、交わった線 `otherIds` と 1 つのグループにまとめるコマンド。
 * 相手がグループに入っていればそのグループへ入れ、別々のグループに入っていれば 1 つに
 * まとめる（残りのグループは消す）。どれもグループに入っていなければ新しく作る。
 * 描いた線がもう何かに入っている、相手がフレームなどグループでないものの中にある線だけ、
 * のときは何もしない。何をするかは最初の execute のときに決め、redo では同じことをする。
 */
export function createJoinGroupCommand(
	store: BoardStore,
	strokeId: string,
	otherIds: readonly string[],
): Command {
	let plan: GroupPlan | null | undefined;
	return {
		execute() {
			if (plan === undefined) plan = planGroup(store, strokeId, otherIds);
			if (!plan) return;
			if (plan.created) store.addShape({ ...plan.created });
			for (const m of plan.moves) store.updateShape(m.id, { parentId: plan.targetId });
			for (const g of plan.removed) store.deleteShape(g.id);
		},
		undo() {
			if (!plan) return;
			for (const g of plan.removed) store.addShape({ ...g });
			for (let k = plan.moves.length - 1; k >= 0; k--) {
				const m = plan.moves[k];
				store.updateShape(m.id, { parentId: m.from });
			}
			if (plan.created) store.deleteShape(plan.created.id);
		},
	};
}
