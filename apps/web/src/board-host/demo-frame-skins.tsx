// Sample frame skins for the demo app: one drawn from SVG images, one from render
// functions (inline SVG), to show both kinds of piece.
import type { FrameSkin } from "@edv4h/usketch-plugin-shape-frame";

const svgUrl = (markup: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;

// Gold picture frame. The corner is the top-left one; the edge is the top one with its
// outside at the top. `preserveAspectRatio="none"` lets the tiles stretch to fit.
const GOLD_CORNER = svgUrl(
	`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" preserveAspectRatio="none">
	<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
		<stop offset="0" stop-color="#f7e08a"/><stop offset=".5" stop-color="#c8962e"/><stop offset="1" stop-color="#8a5a12"/>
	</linearGradient></defs>
	<rect width="40" height="40" fill="url(#g)"/>
	<rect x="5" y="5" width="30" height="30" fill="none" stroke="#6b430c" stroke-width="2"/>
	<circle cx="20" cy="20" r="9" fill="#fff3c4" stroke="#6b430c" stroke-width="2"/>
	<circle cx="20" cy="20" r="3.5" fill="#8a5a12"/>
</svg>`,
);
const GOLD_EDGE = svgUrl(
	`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" preserveAspectRatio="none">
	<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
		<stop offset="0" stop-color="#8a5a12"/><stop offset=".3" stop-color="#f7e08a"/><stop offset=".7" stop-color="#c8962e"/><stop offset="1" stop-color="#6b430c"/>
	</linearGradient></defs>
	<rect width="40" height="40" fill="url(#g)"/>
	<ellipse cx="20" cy="20" rx="13" ry="7" fill="#fff3c4" stroke="#6b430c" stroke-width="2"/>
</svg>`,
);

export const DEMO_FRAME_SKINS: FrameSkin[] = [
	{
		id: "demo-gold",
		label: "金の額縁",
		thickness: 24,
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
