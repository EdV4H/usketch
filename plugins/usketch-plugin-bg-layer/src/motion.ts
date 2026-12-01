import { useSyncExternalStore } from "react";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(cb: () => void): () => void {
	if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => {};
	const mql = window.matchMedia(REDUCED_MOTION_QUERY);
	mql.addEventListener("change", cb);
	return () => mql.removeEventListener("change", cb);
}

function getReducedMotion(): boolean {
	if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
	return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

/** Whether the viewer prefers reduced motion (follows changes). */
export function useReducedMotion(): boolean {
	return useSyncExternalStore(subscribeReducedMotion, getReducedMotion, () => false);
}

function subscribeHidden(cb: () => void): () => void {
	if (typeof document === "undefined") return () => {};
	document.addEventListener("visibilitychange", cb);
	return () => document.removeEventListener("visibilitychange", cb);
}

function getHidden(): boolean {
	return typeof document !== "undefined" && document.visibilityState === "hidden";
}

/** Whether the page is hidden (a background tab), so animations can stop. */
export function usePageHidden(): boolean {
	return useSyncExternalStore(subscribeHidden, getHidden, () => false);
}
