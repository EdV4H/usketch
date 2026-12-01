// 線の途中が同じペンの線と交わったら、その位置を両方の線に残す（`crossingJoin`）。
import type { FreedrawShapeData, StrokeCrossing, StrokeJoins, StrokePoint } from "./types.js";

/** 2 本の折れ線の交点。`a` / `b` はそれぞれの線の上の位置（{@link StrokeCrossing.at} と同じ形）。 */
export interface PolylineCrossing {
	a: number;
	b: number;
}

const EPS = 1e-9;

/**
 * 2 本の折れ線（中心線）が交わる位置をすべて返す（`a` の順）。平行に重なっている区間は
 * 交点にしない。頂点の上で交わったときに隣りあう 2 つの線分で二重に数えないよう、まとめる。
 */
export function polylineCrossings(
	a: readonly StrokePoint[],
	b: readonly StrokePoint[],
): PolylineCrossing[] {
	const out: PolylineCrossing[] = [];
	for (let i = 0; i + 1 < a.length; i++) {
		const p = a[i];
		const p2 = a[i + 1];
		const rx = p2.x - p.x;
		const ry = p2.y - p.y;
		const aMinX = Math.min(p.x, p2.x);
		const aMaxX = Math.max(p.x, p2.x);
		const aMinY = Math.min(p.y, p2.y);
		const aMaxY = Math.max(p.y, p2.y);
		for (let j = 0; j + 1 < b.length; j++) {
			const q = b[j];
			const q2 = b[j + 1];
			if (
				Math.max(q.x, q2.x) < aMinX ||
				Math.min(q.x, q2.x) > aMaxX ||
				Math.max(q.y, q2.y) < aMinY ||
				Math.min(q.y, q2.y) > aMaxY
			) {
				continue;
			}
			const sx = q2.x - q.x;
			const sy = q2.y - q.y;
			const denom = rx * sy - ry * sx;
			if (Math.abs(denom) < EPS) continue; // 平行（重なっていても交点にしない）
			const qpx = q.x - p.x;
			const qpy = q.y - p.y;
			const t = (qpx * sy - qpy * sx) / denom;
			const u = (qpx * ry - qpy * rx) / denom;
			if (t < -EPS || t > 1 + EPS || u < -EPS || u > 1 + EPS) continue;
			const at = i + Math.min(1, Math.max(0, t));
			const bt = j + Math.min(1, Math.max(0, u));
			if (out.some((c) => Math.abs(c.a - at) < 1e-6 && Math.abs(c.b - bt) < 1e-6)) continue;
			out.push({ a: at, b: bt });
		}
	}
	return out.sort((x, y) => x.a - y.a);
}

function boundsOf(points: readonly StrokePoint[]) {
	let minX = Number.POSITIVE_INFINITY;
	let minY = Number.POSITIVE_INFINITY;
	let maxX = Number.NEGATIVE_INFINITY;
	let maxY = Number.NEGATIVE_INFINITY;
	for (const p of points) {
		if (p.x < minX) minX = p.x;
		if (p.y < minY) minY = p.y;
		if (p.x > maxX) maxX = p.x;
		if (p.y > maxY) maxY = p.y;
	}
	return { minX, minY, maxX, maxY };
}

/** {@link findStrokeCrossings} の結果。 */
export interface StrokeCrossings {
	/** 新しい線に入れる交点（`at` の順）。 */
	crossings: StrokeCrossing[];
	/** 交わった相手の線ごとに、足す交点（`with` は新しい線の id）。 */
	crossed: { id: string; crossings: StrokeCrossing[] }[];
}

/**
 * 新しい線 `points`（id は `selfId`）が `targets` のどれかと途中で交わる位置を集める。
 * つないだ端（`joins`）の上の交点は端の結合なので数えない。2 点未満の線は交わらない。
 */
export function findStrokeCrossings(
	selfId: string,
	points: readonly StrokePoint[],
	targets: readonly FreedrawShapeData[],
	joins?: StrokeJoins,
): StrokeCrossings {
	const result: StrokeCrossings = { crossings: [], crossed: [] };
	if (points.length < 2) return result;
	const last = points.length - 1;
	const box = boundsOf(points);
	for (const t of targets) {
		const tp = t.points ?? [];
		if (tp.length < 2 || t.id === selfId) continue;
		// 外接矩形で先に弾く（shape.x/y/width/height は太さぶん広げてある）。
		if (box.maxX < t.x || box.maxY < t.y || box.minX > t.x + t.width || box.minY > t.y + t.height) {
			continue;
		}
		const hits = polylineCrossings(points, tp).filter(
			(c) => !(joins?.start && c.a < 1e-6) && !(joins?.end && c.a > last - 1e-6),
		);
		if (hits.length === 0) continue;
		for (const c of hits) result.crossings.push({ at: c.a, with: t.id });
		result.crossed.push({
			id: t.id,
			crossings: hits.map((c) => ({ at: c.b, with: selfId })).sort((x, y) => x.at - y.at),
		});
	}
	result.crossings.sort((x, y) => x.at - y.at);
	return result;
}

/** 線上の位置 `at`（{@link StrokeCrossing.at}）の座標。範囲の外は端に丸める。 */
export function pointAt(points: readonly StrokePoint[], at: number): { x: number; y: number } {
	if (points.length === 0) return { x: 0, y: 0 };
	const clamped = Math.min(points.length - 1, Math.max(0, at));
	const i = Math.min(points.length - 2, Math.floor(clamped));
	if (i < 0) return { x: points[0].x, y: points[0].y };
	const f = clamped - i;
	const a = points[i];
	const b = points[i + 1];
	return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}

/** 交点の一覧に足す（同じ相手・同じ位置は二重にしない）。`at` の順に並べて返す。 */
export function mergeCrossings(
	prev: readonly StrokeCrossing[] | undefined,
	add: readonly StrokeCrossing[],
): StrokeCrossing[] {
	const out = [...(prev ?? [])];
	for (const c of add) {
		if (out.some((o) => o.with === c.with && Math.abs(o.at - c.at) < 1e-6)) continue;
		out.push(c);
	}
	return out.sort((x, y) => x.at - y.at);
}

/** 線の長さ（点列に沿って）。`from`〜`to` は {@link StrokeCrossing.at} と同じ位置。 */
export function lengthAlong(points: readonly StrokePoint[], from: number, to: number): number {
	if (points.length < 2) return 0;
	const a = Math.max(0, Math.min(from, to));
	const b = Math.min(points.length - 1, Math.max(from, to));
	let len = 0;
	let cur = pointAt(points, a);
	for (let k = Math.floor(a) + 1; k < b; k++) {
		len += Math.hypot(points[k].x - cur.x, points[k].y - cur.y);
		cur = points[k];
	}
	const end = pointAt(points, b);
	return len + Math.hypot(end.x - cur.x, end.y - cur.y);
}

/** 点列の `from`〜`to`（{@link StrokeCrossing.at} と同じ位置）を切り出す。切り口は点を足す。 */
function slicePoints(points: readonly StrokePoint[], from: number, to: number): StrokePoint[] {
	const out: StrokePoint[] = [];
	const head = pointAt(points, from);
	out.push({ ...head, p: points[Math.floor(from)]?.p });
	for (let k = Math.floor(from) + 1; k < to; k++) {
		if (k - from > 1e-6) out.push(points[k]);
	}
	const tail = pointAt(points, to);
	const last = out[out.length - 1];
	if (Math.hypot(tail.x - last.x, tail.y - last.y) > 1e-6) {
		out.push({ ...tail, p: points[Math.min(points.length - 1, Math.ceil(to))]?.p });
	}
	return out;
}

/**
 * 端が相手の線を越えて少しだけはみ出していたら（越えたところから端までが `maxLength` 以内）、
 * はみ出しを切って、交点で止める。切った端は `joins` に入る。すでにつないだ端（`joins`）と、
 * 両端のはみ出しが重なってしまう短い線はそのまま。`crossings` は新しい線の上の交点（`at` の順）。
 */
export function trimOvershoots(
	points: readonly StrokePoint[],
	crossings: readonly StrokeCrossing[],
	maxLength: number,
	joins: StrokeJoins = {},
): { points: StrokePoint[]; joins?: StrokeJoins } {
	const keep = (): { points: StrokePoint[]; joins?: StrokeJoins } =>
		joins.start || joins.end
			? { points: [...points], joins: { ...joins } }
			: { points: [...points] };
	if (points.length < 2 || crossings.length === 0 || !(maxLength > 0)) return keep();
	const last = points.length - 1;
	let from = 0;
	let to = last;
	const out: StrokeJoins = { ...joins };
	const first = crossings[0].at;
	if (!joins.start && first > 1e-6 && lengthAlong(points, 0, first) <= maxLength) {
		from = first;
		out.start = true;
	}
	const end = crossings[crossings.length - 1].at;
	if (
		!joins.end &&
		end < last - 1e-6 &&
		end > from + 1e-6 &&
		lengthAlong(points, end, last) <= maxLength
	) {
		to = end;
		out.end = true;
	}
	if (from === 0 && to === last) return keep();
	return { points: slicePoints(points, from, to), joins: out };
}

/**
 * 線の途中が同じペンの線と交わったときの扱い（`crossingJoin`）。
 * - `"off"`: 何もしない
 * - `"record"`: 交わった位置を両方の線の `crossings` に残す
 * - `"trim"`: 端が相手の線を少し越えていたら、はみ出しを切って交点でつなぐ（`joins`）
 * - `"group"`: 交わった（端でつないだものも含む）線と 1 つのグループにまとめる
 */
export type CrossingJoinMode = "off" | "record" | "trim" | "group";

export const CROSSING_JOIN_MODES: readonly CrossingJoinMode[] = ["off", "record", "trim", "group"];

export function isCrossingJoinMode(v: unknown): v is CrossingJoinMode {
	return typeof v === "string" && (CROSSING_JOIN_MODES as readonly string[]).includes(v);
}

/** {@link strokeJoinModes} の結果。 */
export interface StrokeJoinModes {
	/** 端を近くの線へつなぐ（`endpointSnap`）。 */
	ends: boolean;
	/** 途中で交わった線の扱い（`crossingJoin`）。 */
	crossings: CrossingJoinMode;
}

/**
 * 手を離した線で何をつなぐか。Ctrl / ⌘ を押しながら離した線（`invert`）は逆になる:
 * どちらかが有効なら何もつながず、どちらも無効なら端だけつなぐ。
 */
export function strokeJoinModes(
	settings: { endpointSnap: boolean; crossingJoin: CrossingJoinMode },
	invert: boolean,
): StrokeJoinModes {
	const on = settings.endpointSnap || settings.crossingJoin !== "off";
	if (!invert) return { ends: settings.endpointSnap, crossings: settings.crossingJoin };
	return on ? { ends: false, crossings: "off" } : { ends: true, crossings: "off" };
}
