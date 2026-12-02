import type { Point } from 'react-native-vision-camera';

/**
 * Viewfinder point (portrait UI, normalized) → the same spot on the photo,
 * which is saved upright for how the phone was held. `degrees` is the turn
 * that makes overlays read upright (ORIENTATION_UI_DEGREES); the saved photo
 * is the viewfinder image turned the same way.
 */
export function rotateFramePoint(point: Point, degrees: number): Point {
  switch (((degrees % 360) + 360) % 360) {
    case 90:
      return { x: 1 - point.y, y: point.x };
    case 180:
      return { x: 1 - point.x, y: 1 - point.y };
    case 270:
      return { x: point.y, y: 1 - point.x };
    default:
      return point;
  }
}
