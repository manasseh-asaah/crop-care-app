// Post-capture photo check: block unusably dark or blurry photos before they
// reach the model, with specific coaching instead of a wrong diagnosis.

import { Buffer } from 'buffer';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { decode } from 'jpeg-js';

import { type ImageVerdict, scorePixels, verdictFor } from './score';

const SAMPLE_SIZE = 96;

export type { ImageVerdict };

export async function assessImage(uri: string): Promise<ImageVerdict> {
  try {
    const img = await manipulateAsync(uri, [{ resize: { width: SAMPLE_SIZE, height: SAMPLE_SIZE } }], {
      base64: true,
      compress: 1,
      format: SaveFormat.JPEG,
    });
    const bytes = Buffer.from(img.base64 ?? '', 'base64');
    const { data, width, height } = decode(bytes, { useTArray: true });
    const { meanLuma, sharpness } = scorePixels(data, width, height);
    return verdictFor(meanLuma, sharpness);
  } catch {
    // The guard must never be the reason a farmer can't scan.
    return 'ok';
  }
}
