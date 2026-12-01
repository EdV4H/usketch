import type { Viewport } from "@edv4h/usketch-shared";
import { flatPatternOffset, rotatedPatternFrame, viewportRotation } from "@edv4h/usketch-shared";
import { type ReactElement, type RefObject, useLayoutEffect, useRef, useState } from "react";

/** Track an element's size (needed only to rotate the pattern about the screen center). */
function useBoxSize(ref: RefObject<HTMLDivElement | null>): { width: number; height: number } {
	const [size, setSize] = useState({ width: 0, height: 0 });
	useLayoutEffect(() => {
		const el = ref.current;
		if (!el) return;
		const measure = () => {
			const r = el.getBoundingClientRect();
			setSize((s) =>
				s.width === r.width && s.height === r.height ? s : { width: r.width, height: r.height },
			);
		};
		measure();
		if (typeof ResizeObserver === "undefined") return;
		const ro = new ResizeObserver(measure);
		ro.observe(el);
		return () => ro.disconnect();
	}, [ref]);
	return size;
}

/**
 * A screen-filling box (for a `fixed` layer) that draws a world-anchored repeating
 * pattern whose cell is `cellSize` screen px. `renderPattern` gets the pattern phase
 * to use inside its 100%×100% box. Under camera rotation the box is a diagonal-sized
 * square turned about the screen center (see `rotatedPatternFrame`); otherwise it
 * extends `pad` px past the screen on every side (see `flatPatternOffset`).
 */
export function BackdropPatternBox({
	viewport,
	pad,
	cellSize,
	renderPattern,
}: {
	viewport: Viewport;
	pad: number;
	cellSize: number;
	renderPattern: (offsetX: number, offsetY: number) => ReactElement;
}) {
	// A stable, viewport-sized box: measured for the rotated case, and the positioning
	// parent of whichever pattern box is drawn.
	const boxRef = useRef<HTMLDivElement | null>(null);
	const box = useBoxSize(boxRef);

	let inner: ReactElement | null;
	if (viewportRotation(viewport) !== 0) {
		const f = rotatedPatternFrame(viewport, box.width, box.height, pad, cellSize);
		inner = f && (
			<div
				style={{
					position: "absolute",
					left: f.left,
					top: f.top,
					width: f.side,
					height: f.side,
					transform: `rotate(${f.rotation}deg)`,
					transformOrigin: "50% 50%",
				}}
			>
				{renderPattern(f.offsetX, f.offsetY)}
			</div>
		);
	} else {
		const { offsetX, offsetY } = flatPatternOffset(viewport, pad, cellSize);
		inner = (
			<div style={{ position: "absolute", inset: -pad }}>{renderPattern(offsetX, offsetY)}</div>
		);
	}

	return (
		<div ref={boxRef} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
			{inner}
		</div>
	);
}
