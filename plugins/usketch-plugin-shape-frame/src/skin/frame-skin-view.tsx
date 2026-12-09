// Draws a frame's skin: its corner and edge pieces, placed by `layoutFrameSkin` on the
// frame's box (inside it, on its edge or around it, by the skin's `placement`). Plain DOM (`<img>` / the pieces' own DOM), so the CSS 3D view shows
// it as is and the GPU 3D view copies it into the frame's picture.
import type { CSSProperties, ReactNode } from "react";
import type { FrameShapeData } from "../types.js";
import { type FrameSkinBox, layoutFrameSkin } from "./frame-skin-layout.js";
import type { FrameCorner, FrameSide, FrameSkin, FrameSkinPiece } from "./frame-skin-types.js";

function boxStyle(box: FrameSkinBox): CSSProperties {
	return {
		position: "absolute",
		left: box.cx - box.width / 2,
		top: box.cy - box.height / 2,
		width: box.width,
		height: box.height,
		transform: box.rotation ? `rotate(${box.rotation}deg)` : undefined,
		transformOrigin: "center center",
	};
}

/**
 * World units each edge reaches under its corners, and each tile over the next one.
 * Pieces meeting at fractional pixels otherwise leave hairline seams (the anti-aliased
 * edges of two boxes don't add up to a full pixel), most visible on a turned frame.
 */
const SEAM_BLEED = 1;

const FILL: CSSProperties = {
	display: "block",
	width: "100%",
	height: "100%",
	objectFit: "fill",
	pointerEvents: "none",
	userSelect: "none",
};

function Piece({
	piece,
	width,
	height,
	position,
	index,
	count,
	shape,
}: {
	piece: FrameSkinPiece;
	width: number;
	height: number;
	position: FrameCorner | FrameSide;
	index: number;
	count: number;
	shape: FrameShapeData;
}): ReactNode {
	if ("src" in piece) return <img src={piece.src} alt="" draggable={false} style={FILL} />;
	return piece.render({ width, height, position, index, count, shape });
}

/** The skin's pieces on a `shape.width` × `shape.height` frame, as absolutely placed DOM. */
export function FrameSkinView({ skin, shape }: { skin: FrameSkin; shape: FrameShapeData }) {
	const layout = layoutFrameSkin(skin, shape.width, shape.height, shape.frameSkin?.scale);
	return (
		<div
			data-frame-skin={skin.id}
			style={{
				position: "absolute",
				inset: 0,
				pointerEvents: "none",
				opacity: shape.style.opacity,
			}}
		>
			{layout.edges.map((edge) => {
				const bleed = Math.min(SEAM_BLEED, layout.thickness / 8);
				// The edge box, longer by `bleed` at both ends (under the corners).
				const box =
					edge.along === "x"
						? { ...edge.box, width: edge.box.width + 2 * bleed }
						: { ...edge.box, height: edge.box.height + 2 * bleed };
				return (
					<div key={edge.position} style={{ ...boxStyle(box), overflow: "hidden" }}>
						{edge.tiles.map((tile, i) => {
							// Each tile reaches `bleed` over the next one (the last one: to the end of
							// the longer box); the first also reaches back to its start.
							const start = i === 0 ? Math.min(0, bleed + tile.offset) : bleed + tile.offset;
							const end = 2 * bleed + tile.offset + tile.length;
							const length = end - start;
							const tileWidth = edge.along === "x" ? length : edge.box.width;
							const tileHeight = edge.along === "x" ? edge.box.height : length;
							return (
								<div
									// biome-ignore lint/suspicious/noArrayIndexKey: tiles are positional
									key={i}
									style={{
										position: "absolute",
										left: edge.along === "x" ? start : 0,
										top: edge.along === "x" ? 0 : start,
										width: tileWidth,
										height: tileHeight,
									}}
								>
									<Piece
										piece={edge.piece}
										width={tileWidth}
										height={tileHeight}
										position={edge.position}
										index={i}
										count={edge.tiles.length}
										shape={shape}
									/>
								</div>
							);
						})}
					</div>
				);
			})}
			{layout.corners.map((corner) => (
				<div key={corner.position} style={boxStyle(corner.box)}>
					<Piece
						piece={corner.piece}
						width={corner.box.width}
						height={corner.box.height}
						position={corner.position}
						index={0}
						count={1}
						shape={shape}
					/>
				</div>
			))}
		</div>
	);
}
