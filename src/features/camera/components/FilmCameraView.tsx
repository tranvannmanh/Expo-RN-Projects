import {
	useEffect,
	useRef,
	useState,
	type MutableRefObject,
	type ReactNode,
} from 'react';
import {
	StyleSheet,
	View,
	type LayoutChangeEvent,
	type ViewStyle,
} from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';
import {
	Camera,
	type CameraController,
	type CameraDevice,
	type CameraOutput,
	type CameraRef,
	type Point,
} from 'react-native-vision-camera';
import {
	SkiaCamera,
	type SkiaCameraRef,
} from 'react-native-vision-camera-skia';

import { ThemedText } from '@/components/themed-text';
import { EditorColors, Radius, Spacing } from '@/constants/theme';

import {
	CameraLayout,
	FALLBACK_PIXEL_FORMAT,
	LIVE_FILM_PREVIEW,
	PHOTO_ORIENTATION_SOURCE,
	PREVIEW_CONSTRAINTS,
	PREVIEW_PIXEL_FORMAT,
	PREVIEW_RESOLUTION,
	TAP_FOCUS_OPTIONS,
} from '../constants/camera.constants';
import { useCameraFocus } from '../hooks/useCameraFocus';
import { useControllerSync } from '../hooks/useControllerSync';
import { detectSharpPoints, type AfPoint } from '../lib/af-points';
import type { FrameRenderer } from '../lib/film-frame';
import { AfPointsOverlay } from './AfPointsOverlay';

type FilmCameraViewProps = {
	/** Viewfinder width / height (portrait UI: short / long edge of the crop). */
	aspect: number;
	device: CameraDevice;
	outputs: CameraOutput[];
	onFrame: FrameRenderer;
	isActive: boolean;
	shutterFlashStyle: AnimatedStyle<ViewStyle>;
	onController: (controller: CameraController) => void;
	/** Tap-to-focus point, normalized to the full (uncropped) camera frame. */
	onFocusPoint?: (point: Point) => void;
	/** Called when the user taps the white focus box to return to auto AF. */
	onFocusReset?: () => void;
	/** Green AF confirmation squares shown while half-pressing shutter. */
	afPoints?: AfPoint[];
	/** Populated with a synchronous JS-thread sharpness scanner for half-press AF. */
	afScannerRef?: MutableRefObject<(() => AfPoint[]) | null>;
	/** Overlays drawn on top of the preview (grid, lens switch, info strip). */
	children?: ReactNode;
};

type Box = { width: number; height: number };

/** Largest box of the given aspect (width / height) that fits the available space. */
function fitBox({ width, height }: Box, aspect: number): Box {
	const w = Math.min(width, height * aspect);
	return { width: w, height: w / aspect };
}

/**
 * The preview draws the full 3:4 frame with `fit="cover"`, so on other aspects
 * part of it is cropped away. SkiaCamera's `focusTo` divides the view point by
 * the canvas size as if the whole frame were visible, which focuses off target
 * (worse the further from the center). Returns the canvas point that
 * SkiaCamera's linear mapping turns into the frame point actually shown at `point`.
 */
function coverToFramePoint(point: Point, view: Box, frame: Box): Point {
	const scale = Math.max(view.width / frame.width, view.height / frame.height);
	const shownWidth = frame.width * scale;
	const shownHeight = frame.height * scale;
	const nx = (point.x + (shownWidth - view.width) / 2) / shownWidth;
	const ny = (point.y + (shownHeight - view.height) / 2) / shownHeight;
	return { x: nx * view.width, y: ny * view.height };
}

/**
 * Live preview rendered through the film shader, framed to the chosen aspect
 * ratio (the 4:3 feed is center-cropped like the saved photo), with tap-to-focus.
 */
export function FilmCameraView({
	aspect,
	device,
	outputs,
	onFrame,
	isActive,
	shutterFlashStyle,
	onController,
	onFocusPoint,
	onFocusReset,
	afPoints = [],
	afScannerRef,
	children,
}: FilmCameraViewProps) {
	const skiaCamera = useRef<SkiaCameraRef>(null);
	const nativeCamera = useRef<CameraRef>(null);
	const [area, setArea] = useState<Box | null>(null);
	const [pixelFormat, setPixelFormat] = useState(PREVIEW_PIXEL_FORMAT);
	const box = area ? fitBox(area, aspect) : null;

	const { gesture, ringStyle } = useCameraFocus(
		(point) => {
			// Both previews show the 3:4 feed cover-cropped; this is the point on the full feed.
			const target = box
				? coverToFramePoint(point, box, PREVIEW_RESOLUTION)
				: point;
			if (box)
				onFocusPoint?.({ x: target.x / box.width, y: target.y / box.height });
			if (skiaCamera.current) {
				// SkiaCamera maps the point linearly over its canvas, ignoring the cover crop.
				return skiaCamera.current.focusTo(target, TAP_FOCUS_OPTIONS);
			}
			// The native preview converts view points through its own cover transform.
			return nativeCamera.current?.focusTo(point, TAP_FOCUS_OPTIONS);
		},
		() => {
			onFocusReset?.();
			return (skiaCamera.current ?? nativeCamera.current)?.resetFocus();
		},
	);

	const onStarted = useControllerSync(
		() => (skiaCamera.current ?? nativeCamera.current)?.controller,
		onController,
		isActive,
	);
	const onLayout = (e: LayoutChangeEvent) => setArea(e.nativeEvent.layout);

	const boxRef = useRef<Box | null>(null);
	boxRef.current = box;

	useEffect(() => {
		if (!afScannerRef) return;
		afScannerRef.current = () => {
			try {
				const currentBox = boxRef.current;
				if (!currentBox) return [];
				const snap = skiaCamera.current?.takeSnapshot();
				if (!snap) return [];
				try {
					return detectSharpPoints(snap, currentBox.width, currentBox.height);
				} finally {
					snap.dispose();
				}
			} catch {
				return [];
			}
		};
		return () => {
			afScannerRef.current = null;
		};
	}, [afScannerRef]);

	// Fall back to CPU (YUV) frames when this camera rejects GPU buffers.
	const onSkiaError = (error: Error) => {
		if (
			pixelFormat !== FALLBACK_PIXEL_FORMAT &&
			/PRIVATE|format/i.test(error.message)
		) {
			setPixelFormat(FALLBACK_PIXEL_FORMAT);
		}
	};

	return (
		<View style={styles.area} onLayout={onLayout}>
			{box ? (
				<GestureDetector gesture={gesture}>
					<View style={[styles.frame, box]}>
						{LIVE_FILM_PREVIEW ? (
							<SkiaCamera
								ref={skiaCamera}
								style={StyleSheet.absoluteFill}
								device={device}
								isActive={isActive}
								outputs={outputs}
								constraints={PREVIEW_CONSTRAINTS}
								onFrame={onFrame}
								onStarted={onStarted}
								orientationSource={PHOTO_ORIENTATION_SOURCE}
								targetResolution={PREVIEW_RESOLUTION}
								enablePreviewSizedOutputBuffers
								warnIfRenderSkipped={false}
								pixelFormat={pixelFormat}
								onError={onSkiaError}
							/>
						) : (
							<>
								<Camera
									ref={nativeCamera}
									style={StyleSheet.absoluteFill}
									device={device}
									isActive={isActive}
									outputs={outputs}
									onStarted={onStarted}
									orientationSource={PHOTO_ORIENTATION_SOURCE}
									resizeMode="cover"
								/>
								<View style={styles.notice} pointerEvents="none">
									<ThemedText type="small" style={styles.noticeText}>
										Máy ảo không hỗ trợ xem trước màu phim — ảnh chụp vẫn được
										áp dụng.
									</ThemedText>
								</View>
							</>
						)}
						<View style={styles.overlay} pointerEvents="box-none">
							{children}
						</View>
						<AfPointsOverlay
							points={afPoints}
							width={box.width}
							height={box.height}
						/>
						<Animated.View
							pointerEvents="none"
							style={[styles.focusBox, ringStyle]}
						>
							<View style={[styles.corner, styles.cornerTL]} />
							<View style={[styles.corner, styles.cornerTR]} />
							<View style={[styles.corner, styles.cornerBL]} />
							<View style={[styles.corner, styles.cornerBR]} />
						</Animated.View>
						<Animated.View
							pointerEvents="none"
							style={[styles.flash, shutterFlashStyle]}
						/>
					</View>
				</GestureDetector>
			) : null}
		</View>
	);
}

const styles = StyleSheet.create({
	area: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
	},
	frame: {
		overflow: 'hidden',
		backgroundColor: EditorColors.surface,
	},
	overlay: {
		...StyleSheet.absoluteFill,
		justifyContent: 'flex-end',
	},
	notice: {
		position: 'absolute',
		left: Spacing.three,
		right: Spacing.three,
		top: '45%',
		padding: Spacing.two,
		borderRadius: Radius.medium,
		backgroundColor: EditorColors.overlay,
		opacity: CameraLayout.noticeOpacity,
	},
	noticeText: {
		color: EditorColors.text,
		textAlign: 'center',
	},
	focusBox: {
		position: 'absolute',
		width: CameraLayout.focusRingSize,
		height: CameraLayout.focusRingSize,
	},
	corner: {
		position: 'absolute',
		width: 14,
		height: 14,
		borderColor: EditorColors.focusBox,
	},
	cornerTL: {
		top: 0,
		left: 0,
		borderTopWidth: 2,
		borderLeftWidth: 2,
	},
	cornerTR: {
		top: 0,
		right: 0,
		borderTopWidth: 2,
		borderRightWidth: 2,
	},
	cornerBL: {
		bottom: 0,
		left: 0,
		borderBottomWidth: 2,
		borderLeftWidth: 2,
	},
	cornerBR: {
		bottom: 0,
		right: 0,
		borderBottomWidth: 2,
		borderRightWidth: 2,
	},
	flash: {
		...StyleSheet.absoluteFill,
		backgroundColor: EditorColors.accent,
		opacity: 0,
	},
});
