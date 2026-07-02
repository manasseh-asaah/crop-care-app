// Thumbnail of the farmer's scan photo; falls back to the crop emoji when the
// image is missing or its cache file has been purged.

import { useState } from 'react';
import { Image, Text, View } from 'react-native';

interface Props {
  uri: string;
  emoji: string;
  size?: number;
  fallbackColor: string;
}

export function ScanThumb({ uri, emoji, size = 52, fallbackColor }: Props) {
  const [failed, setFailed] = useState(false);
  if (!uri || failed) {
    return (
      <View style={{ width: size, height: size, borderRadius: 12, backgroundColor: fallbackColor, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: size / 2 }}>{emoji}</Text>
      </View>
    );
  }
  return <Image source={{ uri }} onError={() => setFailed(true)} style={{ width: size, height: size, borderRadius: 12 }} resizeMode="cover" />;
}
