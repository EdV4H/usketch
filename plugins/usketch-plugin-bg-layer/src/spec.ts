import { isBgColor } from "@edv4h/usketch-shared";
import type { BackdropAnchor, BackdropKind, BackdropSpec } from "./types.js";

/** The veil color when a spec dims without naming one. */
export const DEFAULT_DIM_COLOR = "#ffffff";

const isAnchor = (v: unknown): v is BackdropAnchor => v === "world" || v === "screen";

/**
 * Read an untrusted value (e.g. from a synced document) as a {@link BackdropSpec}, or
 * `null` when it has no usable `kind`. Bad optional fields are dropped, `dim` is clamped
 * into 0–1 and an unparsable `dimColor` is dropped.
 */
export function parseBackdropSpec(raw: unknown): BackdropSpec | null {
	if (!raw || typeof raw !== "object") return null;
	const r = raw as Record<string, unknown>;
	if (typeof r.kind !== "string" || r.kind === "") return null;
	const spec: BackdropSpec = { kind: r.kind };
	if ("params" in r) spec.params = r.params;
	if (isAnchor(r.anchor)) spec.anchor = r.anchor;
	if (typeof r.dim === "number" && Number.isFinite(r.dim)) {
		spec.dim = Math.min(1, Math.max(0, r.dim));
	}
	if (isBgColor(r.dimColor)) spec.dimColor = r.dimColor.trim();
	return spec;
}

/** The anchor to draw `spec` with: its own when `kind` supports it, else the kind's default. */
export function resolveBackdropAnchor(
	kind: BackdropKind<never>,
	spec: BackdropSpec,
): BackdropAnchor {
	return spec.anchor && kind.anchors.includes(spec.anchor) ? spec.anchor : kind.defaultAnchor;
}

/** A spec ready to draw: the kind, its parsed params and the anchor. */
export interface ResolvedBackdrop {
	kindId: string;
	kind: BackdropKind<unknown>;
	params: unknown;
	anchor: BackdropAnchor;
	dim: number;
	dimColor: string;
}

/**
 * Look up `spec`'s kind and parse its params. `null` when there is no spec, the kind is
 * not registered, or its params don't parse.
 */
export function resolveBackdrop(
	spec: BackdropSpec | null,
	kinds: ReadonlyMap<string, BackdropKind<unknown>>,
): ResolvedBackdrop | null {
	if (!spec) return null;
	const kind = kinds.get(spec.kind);
	if (!kind) return null;
	const params = kind.parseParams ? kind.parseParams(spec.params) : spec.params;
	if (params === null) return null;
	return {
		kindId: spec.kind,
		kind,
		params,
		anchor: resolveBackdropAnchor(kind as BackdropKind<never>, spec),
		dim: spec.dim ?? 0,
		dimColor: spec.dimColor ?? DEFAULT_DIM_COLOR,
	};
}
