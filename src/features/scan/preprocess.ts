// Turn a photo URI into the model's input tensor: resize to size×size, decode to
// RGB, normalise to [0,1] float32 (matches calibration.json's input_range).

import { Buffer } from 'buffer';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { decode } from 'jpeg-js';

export async function preprocess(uri: string, size: number): Promise<Float32Array> {
  const result = await manipulateAsync(uri, [{ resize: { width: size, height: size } }], {
    base64: true,
    compress: 1,
    format: SaveFormat.JPEG,
  });
  const bytes = Buffer.from(result.base64 ?? '', 'base64');
  const { data } = decode(bytes, { useTArray: true }); // RGBA, length size*size*4

  const out = new Float32Array(size * size * 3);
  for (let p = 0, o = 0; p < data.length; p += 4) {
    out[o++] = data[p] / 255; // R
    out[o++] = data[p + 1] / 255; // G
    out[o++] = data[p + 2] / 255; // B
  }
  return out;
}
