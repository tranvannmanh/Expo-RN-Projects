import { useMemo } from 'react';

import { buildAutoFrameText, resolveFrameText } from '../lib/frame-text';
import type { FrameText, PhotoMeta } from '../types/editor.types';

/**
 * Frame text from EXIF (`auto`) and with the user's edits (`text`). Both are
 * memoized, so the recorded frame picture is only rebuilt when they change.
 */
export function useFrameText(meta: PhotoMeta, edits: Partial<FrameText>) {
  const auto = useMemo(() => buildAutoFrameText(meta), [meta]);
  const text = useMemo(() => resolveFrameText(auto, edits), [auto, edits]);
  return { auto, text };
}
