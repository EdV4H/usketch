// Draws a frame's skin: its corner and edge pieces, placed by `layoutFrameSkin`, inside
// the frame's box. Plain DOM (`<img>` / the pieces' own DOM), so the CSS 3D view shows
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
			{layout.edges.map((edge) => (
				<div key={edge.position} style={{ ...boxStyle(edge.box), overflow: "hidden" }}>
					{edge.tiles.map((tile, i) => {
						const tileWidth = edge.along === "x" ? tile.length : edge.box.width;
						const tileHeight = edge.along === "x" ? edge.box.height : tile.length;
						return (
							<div
								// biome-ignore lint/suspicious/noArrayIndexKey: tiles are positional
								key={i}
								style={{
									position: "absolute",
									left: edge.along === "x" ? tile.offset : 0,
									top: edge.along === "x" ? 0 : tile.offset,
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
			))}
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
