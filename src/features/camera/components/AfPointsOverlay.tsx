import { StyleSheet, View } from 'react-native';

import type { AfPoint } from '../lib/af-points';

type AfPointsOverlayProps = {
	/** Normalized points (0..1 directly in viewfinder box coordinates) that locked focus. */
	points: AfPoint[];
	/** Viewfinder box size (dp). */
	width: number;
	height: number;
};

/** Small Sony Alpha / Xperia-style AF grid square (dp). */
const SQUARE_SIZE = 12;
const SQUARE_HALF = SQUARE_SIZE / 2;
// const AF_GREEN = '#22C55E';
const AF_GREEN = '#00e800';
const AF_GREEN_OUTLINE = '#001f00ff';

/**
 * Sony-style green AF confirmation squares shown immediately (no animation)
 * while half-pressing the hardware shutter key or touching the shutter button.
 */
export function AfPointsOverlay({
	points,
	width,
	height,
}: AfPointsOverlayProps) {
	if (points.length === 0 || width <= 0 || height <= 0) return null;

	return (
		<View style={StyleSheet.absoluteFill} pointerEvents="none">
			{points.map((pt, i) => {
				const x = pt.x * width;
				const y = pt.y * height;
				if (x < SQUARE_HALF || x > width - SQUARE_HALF) return null;
				if (y < SQUARE_HALF || y > height - SQUARE_HALF) return null;
				return (
					<View
						key={i}
						style={[
							styles.square,
							{ left: x - SQUARE_HALF, top: y - SQUARE_HALF },
						]}
					/>
				);
			})}
		</View>
	);
}

const styles = StyleSheet.create({
	square: {
		position: 'absolute',
		width: SQUARE_SIZE,
		height: SQUARE_SIZE,
		borderWidth: 1.5,
		borderColor: AF_GREEN,
		outlineWidth: 0.5,
		outlineColor: AF_GREEN_OUTLINE,
	},
});
