import { NativeModule, requireOptionalNativeModule } from 'expo';

declare class PhotoExifModule extends NativeModule {
  copyExif(
    sourceUri: string,
    targetUri: string,
    fallbacks: Record<string, string>,
    overrides: Record<string, string>,
  ): Promise<void>;
  /** Camera / exposure tags (ExifInterface names, e.g. `FNumber`); missing tags are left out. */
  readExif(uri: string): Promise<Record<string, string>>;
}

/** Null on platforms / builds without the native module (iOS, web, Expo Go). */
export default requireOptionalNativeModule<PhotoExifModule>('PhotoExif');
