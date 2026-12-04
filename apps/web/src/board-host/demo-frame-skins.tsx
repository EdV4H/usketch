// Sample frame skins for the demo app: one drawn from SVG images, one from render
// functions (inline SVG), to show both kinds of piece.
import type { FrameSkin } from "@edv4h/usketch-plugin-shape-frame";

const svgUrl = (markup: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;

// Gold picture frame: a moulding seen in cross-section. Each band runs along the edge
// (the top edge, outside at the top); the corner draws the same bands as an L, cut at
// 45° like a real mitred frame, so they meet the edges seamlessly. All in a 40 × 40 box.
interface Band {
	/** Depth from the outside, 0 … 40. */
	from: number;
	to: number;
	/** Colours from the outer side of the band to the inner side. */
	stops: string[];
}

const GOLD_BANDS: Band[] = [
	{ from: 0, to: 1.5, stops: ["#4a3410", "#5c4114"] },
	{ from: 1.5, to: 11, stops: ["#8f6a26", "#f1dc9a", "#c79b45", "#8a6424"] },
	{ from: 11, to: 12.5, stops: ["#5a3f12", "#6a4b18"] },
	{ from: 12.5, to: 21, stops: ["#a98034", "#d9b862", "#a98034"] },
	{ from: 21, to: 31, stops: ["#7d5a1f", "#b48a3c", "#e7cd83"] },
	{ from: 31, to: 34, stops: ["#f3e2a8", "#c9a254"] },
	{ from: 34, to: 40, stops: ["#6b4c19", "#3b290b"] },
];
/** The band carrying the small beads (centre depth and radius). */
const BEAD = { depth: 16.75, r: 2.4 };

function gradient(id: string, band: Band, vertical: boolean): string {
	const [x1, y1, x2, y2] = vertical ? [0, band.from, 0, band.to] : [band.from, 0, band.to, 0];
	const n = band.stops.length - 1;
	const stops = band.stops
		.map((c, i) => `<stop offset="${n === 0 ? 0 : i / n}" stop-color="${c}"/>`)
		.join("");
	return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops}</linearGradient>`;
}

function bead(cx: number, cy: number): string {
	return (
		`<circle cx="${cx}" cy="${cy + 0.5}" r="${BEAD.r}" fill="#6a4a16" opacity=".45"/>` +
		`<circle cx="${cx}" cy="${cy}" r="${BEAD.r}" fill="url(#bead)"/>`
	);
}

const BEAD_GRADIENT =
	'<radialGradient id="bead" cx=".35" cy=".35" r=".75">' +
	'<stop offset="0" stop-color="#fff6d2"/><stop offset=".45" stop-color="#e2c272"/>' +
	'<stop offset="1" stop-color="#8f6a26"/></radialGradient>';

function goldEdge(): string {
	const defs = GOLD_BANDS.map((b, i) => gradient(`b${i}`, b, true)).join("");
	const rects = GOLD_BANDS.map(
		(b, i) => `<rect x="0" y="${b.from}" width="40" height="${b.to - b.from}" fill="url(#b${i})"/>`,
	).join("");
	const beads = [4, 12, 20, 28, 36].map((x) => bead(x, BEAD.depth)).join("");
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" preserveAspectRatio="none"><defs>${defs}${BEAD_GRADIENT}</defs>${rects}${beads}</svg>`;
}

function goldCorner(): string {
	const defs = GOLD_BANDS.map(
		(b, i) => gradient(`h${i}`, b, true) + gradient(`v${i}`, b, false),
	).join("");
	// Top arm (to the right of the mitre) and left arm (below it) of each band.
	const arms = GOLD_BANDS.map((b, i) => {
		const { from: a, to: z } = b;
		return (
			`<polygon points="${a},${a} 40,${a} 40,${z} ${z},${z}" fill="url(#h${i})"/>` +
			`<polygon points="${a},${a} ${z},${z} ${z},40 ${a},40" fill="url(#v${i})"/>`
		);
	}).join("");
	const d = BEAD.depth;
	const beads =
		[d, 28, 36].map((x) => bead(x, d)).join("") + [28, 36].map((y) => bead(d, y)).join("");
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" preserveAspectRatio="none"><defs>${defs}${BEAD_GRADIENT}</defs>${arms}${beads}</svg>`;
}

const GOLD_CORNER = svgUrl(goldCorner());
const GOLD_EDGE = svgUrl(goldEdge());

export const DEMO_FRAME_SKINS: FrameSkin[] = [
	{
		id: "demo-gold",
		label: "金の額縁",
		thickness: 28,
		corner: { src: GOLD_CORNER },
		edge: { src: GOLD_EDGE },
		edgeFit: "round",
	},
	{
		// Stitches in the frame's stroke colour: one dash per tile.
		id: "demo-stitch",
		label: "ステッチ",
		thickness: 12,
		tileLength: 16,
		edgeFit: "round",
		corner: {
			render: ({ width, height, shape }) => (
				<svg
					width="100%"
					height="100%"
					viewBox={`0 0 ${width} ${height}`}
					style={{ display: "block", overflow: "visible" }}
				>
					<path
						d={`M ${width / 2} ${height} L ${width / 2} ${height / 2} L ${width} ${height / 2}`}
						fill="none"
						stroke={shape.style.stroke}
						strokeWidth={height * 0.25}
						strokeLinecap="round"
						strokeLinejoin="round"
					/>
				</svg>
			),
		},
		edge: {
			render: ({ width, height, shape }) => (
				<svg
					width="100%"
					height="100%"
					viewBox={`0 0 ${width} ${height}`}
					preserveAspectRatio="none"
					style={{ display: "block" }}
				>
					<line
						x1={width * 0.2}
						y1={height / 2}
						x2={width * 0.8}
						y2={height / 2}
						stroke={shape.style.stroke}
						strokeWidth={height * 0.25}
						strokeLinecap="round"
					/>
				</svg>
			),
		},
	},
];
