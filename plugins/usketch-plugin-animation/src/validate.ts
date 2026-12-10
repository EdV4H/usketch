// `x-animation` comes from other people's clients: read it defensively, drop what is
// malformed and cap the sizes so a hostile peer can't make every viewer do unbounded work.
import type { ShapeData } from "@edv4h/usketch-shared";
import {
	ANIM_PROPS,
	ANIMATION_KEY,
	type AnimationClip,
	type AnimProp,
	type ClipKind,
	type ClipStart,
	type EaseName,
	type Keyframe,
	type ShapeAnimation,
} from "./types.js";

export const MAX_CLIPS_PER_SHAPE = 16;
export const MAX_KEYS_PER_TRACK = 64;
export const MAX_CLIP_MS = 60_000;
export const MAX_DELAY_MS = 60_000;

const EASES: readonly EaseName[] = ["linear", "ease-in", "ease-out", "ease-in-out", "back-out"];
const STARTS: readonly ClipStart[] = ["click", "with", "after"];
const KINDS: readonly ClipKind[] = ["entrance", "emphasis", "exit", "custom", "camera"];

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function readEase(v: unknown): Keyframe["ease"] | undefined {
	if (typeof v === "string")
		return (EASES as readonly string[]).includes(v) ? (v as EaseName) : undefined;
	if (Array.isArray(v) && v.length === 4 && v.every(isNum)) {
		return [clamp(v[0], 0, 1), v[1], clamp(v[2], 0, 1), v[3]] as const;
	}
	return undefined;
}

function readTrack(raw: unknown, duration: number): Keyframe[] | null {
	if (!Array.isArray(raw)) return null;
	const keys: Keyframe[] = [];
	for (const k of raw.slice(0, MAX_KEYS_PER_TRACK)) {
		if (!k || typeof k !== "object") continue;
		const { t, v, ease } = k as Record<string, unknown>;
		if (!isNum(t) || !isNum(v)) continue;
		const key: Keyframe = { t: clamp(t, 0, duration), v };
		const e = readEase(ease);
		if (e) key.ease = e;
		keys.push(key);
	}
	if (keys.length === 0) return null;
	keys.sort((a, b) => a.t - b.t);
	return keys;
}

function readClip(raw: unknown): AnimationClip | null {
	if (!raw || typeof raw !== "object") return null;
	const r = raw as Record<string, unknown>;
	if (typeof r.id !== "string" || r.id === "") return null;
	if (!isNum(r.duration)) return null;
	const duration = clamp(r.duration, 0, MAX_CLIP_MS);
	const trig = r.trigger as Record<string, unknown> | undefined;
	if (trig?.kind !== "step" || typeof trig.order !== "string") return null;
	const start = (STARTS as readonly unknown[]).includes(trig.start)
		? (trig.start as ClipStart)
		: "click";
	const trigger: AnimationClip["trigger"] = { kind: "step", order: trig.order, start };
	if (isNum(trig.delay) && trig.delay > 0) trigger.delay = clamp(trig.delay, 0, MAX_DELAY_MS);
	const tracks: AnimationClip["tracks"] = {};
	const rawTracks = r.tracks as Record<string, unknown> | undefined;
	if (rawTracks && typeof rawTracks === "object") {
		for (const prop of ANIM_PROPS) {
			const track = readTrack(rawTracks[prop], duration);
			if (track) tracks[prop as AnimProp] = track;
		}
	}
	const kind = (KINDS as readonly unknown[]).includes(r.kind) ? (r.kind as ClipKind) : "custom";
	const clip: AnimationClip = { id: r.id, kind, trigger, duration, tracks };
	if (typeof r.preset === "string") clip.preset = r.preset;
	if (
		r.direction === "up" ||
		r.direction === "down" ||
		r.direction === "left" ||
		r.direction === "right"
	) {
		clip.direction = r.direction;
	}
	return clip;
}

/** A shape's animation, validated; `null` when it has none (or nothing playable). */
export function readAnimation(shape: ShapeData | undefined): ShapeAnimation | null {
	const raw = shape?.[ANIMATION_KEY];
	if (!raw || typeof raw !== "object") return null;
	const clipsRaw = (raw as { clips?: unknown }).clips;
	if (!Array.isArray(clipsRaw)) return null;
	const clips: AnimationClip[] = [];
	const seen = new Set<string>();
	for (const c of clipsRaw.slice(0, MAX_CLIPS_PER_SHAPE)) {
		const clip = readClip(c);
		if (!clip || seen.has(clip.id)) continue;
		seen.add(clip.id);
		clips.push(clip);
	}
	return clips.length > 0 ? { v: 1, clips } : null;
}
