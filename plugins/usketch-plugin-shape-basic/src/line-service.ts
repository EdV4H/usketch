// The basic line's host-facing API on the `ctx.services` seam (see
// docs/plugin-system-design.md; reference: usketch-plugin-map's map-service.ts).
import type { ArrowHead, LineStyle } from "@edv4h/usketch-shape-utils";
import {
	type BoardStore,
	type CommandRegistry,
	defineService,
	type Point,
	type ServiceRegistry,
} from "@edv4h/usketch-shared";
import {
	getLineEndsById,
	selectedLineIds,
	setLineArrowHead,
	setLineEnd,
	setLineStyle,
} from "./line-ops.js";
import type { LineEnd, LineEnds } from "./shapes/line.js";

/** Operations on basic `line` shapes. Every change is one undo step. */
export interface BasicLineApi {
	/** The selected lines' ids. */
	selectedLineIds(): string[];
	/** Set the arrow heads of the lines among `ids`. `false` if nothing changed. */
	setArrowHead(ids: Iterable<string>, arrowHead: ArrowHead): boolean;
	/** Set the stroke style of the lines among `ids`. `false` if nothing changed. */
	setLineStyle(ids: Iterable<string>, lineStyle: LineStyle): boolean;
	/** The ends of line `id` on the board, or `undefined`. */
	getEnds(id: string): LineEnds | undefined;
	/** Move one end of line `id` (the other stays). `false` if there's no such line. */
	setEnd(id: string, which: LineEnd, point: Point, opts?: { constrain?: boolean }): boolean;
}

export const basicLineService = defineService<BasicLineApi>("usketch-plugin-shape-basic:line");

/** Build the API bound to a board store and its undo history. */
export function createBasicLineApi(store: BoardStore, commands: CommandRegistry): BasicLineApi {
	const run = (command: ReturnType<typeof setLineArrowHead>): boolean => {
		if (!command) return false;
		commands.execute(command);
		return true;
	};
	return {
		selectedLineIds: () => selectedLineIds(store),
		setArrowHead: (ids, arrowHead) => run(setLineArrowHead(store, ids, arrowHead)),
		setLineStyle: (ids, lineStyle) => run(setLineStyle(store, ids, lineStyle)),
		getEnds: (id) => getLineEndsById(store, id),
		setEnd: (id, which, point, opts) => run(setLineEnd(store, id, which, point, opts)),
	};
}

/** The basic line API, when the basic shape plugin is installed. */
export function getBasicLineApi(services: ServiceRegistry): BasicLineApi | undefined {
	return basicLineService.get(services);
}
