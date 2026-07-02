// Thumbnail of the farmer's scan photo; falls back to the crop glyph when the
// image is missing or its cache file has been purged.

import { useState } from 'react';
import { Image } from 'react-native';

import { CropIcon } from './CropIcon';

interface Props {
  uri: string;
  crop: string;
  size?: number;
}

export function ScanThumb({ uri, crop, size = 52 }: Props) {
  const [failed, setFailed] = useState(false);
  if (!uri || failed) {
    return <CropIcon crop={crop} size={size} />;
  }
  return <Image source={{ uri }} onError={() => setFailed(true)} style={{ width: size, height: size, borderRadius: 12 }} resizeMode="cover" />;
}
