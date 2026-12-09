import type { ShapeData } from "@edv4h/usketch-shared";

/** A short name for a shape in lists: its text or name, else its type. */
export function shapeLabel(s: ShapeData | undefined, max = 16): string {
	if (!s) return "?";
	const rec = s as { text?: unknown; name?: unknown; label?: unknown };
	for (const v of [rec.name, rec.text, rec.label]) {
		if (typeof v === "string" && v.trim()) return v.trim().slice(0, max);
	}
	return s.type;
}
