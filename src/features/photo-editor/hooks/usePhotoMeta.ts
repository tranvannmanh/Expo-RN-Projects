import { useQuery } from '@tanstack/react-query';

import { readPhotoMeta } from '../api/photo.api';
import type { PhotoMeta, SourcePhoto } from '../types/editor.types';

const NO_META: PhotoMeta = {};

/** EXIF of the photo being edited (camera, exposure, date) for the frame text. */
export function usePhotoMeta(photo: SourcePhoto | null): PhotoMeta {
  const query = useQuery({
    queryKey: ['photo-editor', 'meta', photo?.uri],
    enabled: photo !== null,
    staleTime: Infinity,
    queryFn: () => (photo ? readPhotoMeta(photo.uri) : NO_META),
  });
  return query.data ?? NO_META;
}
