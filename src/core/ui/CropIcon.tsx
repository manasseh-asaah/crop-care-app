// Hand-drawn duotone crop glyphs. These replace emoji as the app's iconography:
// consistent on every device (OEM emoji fonts differ wildly) and on-brand.

import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

interface Props {
  crop: string;
  size?: number;
  /** Render on a soft tinted tile (lists); false = bare glyph (heroes, dark chips). */
  tile?: boolean;
  radius?: number;
}

const TINTS: Record<string, string> = {
  maize: 'rgba(217,119,6,0.14)',
  tomato: 'rgba(220,38,38,0.12)',
  cocoa: 'rgba(146,64,14,0.14)',
  cassava: 'rgba(5,150,105,0.13)',
  cashew: 'rgba(234,88,12,0.13)',
  leaf: 'rgba(22,163,74,0.13)',
};

function Maize() {
  return (
    <G>
      <Ellipse cx="24" cy="25" rx="7.5" ry="14" fill="#F59E0B" />
      <Path d="M24 12 V38 M18.5 16 C17.5 22 17.5 28 18.5 34 M29.5 16 C30.5 22 30.5 28 29.5 34" stroke="#B45309" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      <Path d="M20 20 H28 M19 26 H29 M20 32 H28" stroke="#B45309" strokeWidth="1.6" strokeLinecap="round" />
      <Path d="M15 36 C8 30 8 18 13 11 C13 21 15 29 19 36 Z" fill="#16A34A" />
      <Path d="M33 36 C40 30 40 18 35 11 C35 21 33 29 29 36 Z" fill="#15803D" />
    </G>
  );
}

function Tomato() {
  return (
    <G>
      <Circle cx="24" cy="27" r="13.5" fill="#DC2626" />
      <Circle cx="19" cy="23" r="4" fill="#F87171" opacity="0.55" />
      <Path d="M24 9 C22.5 12.5 22.5 15 24 17.5 C25.5 15 25.5 12.5 24 9 Z" fill="#16A34A" />
      <Path d="M24 14 C20 11.5 16.5 11.5 14 13 C17 15 20.5 16 24 15.5 Z" fill="#15803D" />
      <Path d="M24 14 C28 11.5 31.5 11.5 34 13 C31 15 27.5 16 24 15.5 Z" fill="#16A34A" />
    </G>
  );
}

function Cocoa() {
  return (
    <G>
      <Path d="M24 7 C33 11 36.5 20 34.5 29 C33 37 29 42 24 42 C19 42 15 37 13.5 29 C11.5 20 15 11 24 7 Z" fill="#B45309" />
      <Path d="M24 8 V41 M17.5 12 C15.5 21 16 31 19.5 39 M30.5 12 C32.5 21 32 31 28.5 39" stroke="#78350F" strokeWidth="1.7" strokeLinecap="round" fill="none" />
    </G>
  );
}

function Cassava() {
  return (
    <G>
      <G rotation={-46} originX={24} originY={40}>
        <Path d="M24 40 C21.5 31 21.5 18 24 10 C26.5 18 26.5 31 24 40 Z" fill="#047857" />
      </G>
      <G rotation={-23} originX={24} originY={40}>
        <Path d="M24 40 C21.5 30 21.5 15 24 7 C26.5 15 26.5 30 24 40 Z" fill="#059669" />
      </G>
      <Path d="M24 40 C21.5 30 21.5 14 24 5 C26.5 14 26.5 30 24 40 Z" fill="#10B981" />
      <G rotation={23} originX={24} originY={40}>
        <Path d="M24 40 C21.5 30 21.5 15 24 7 C26.5 15 26.5 30 24 40 Z" fill="#059669" />
      </G>
      <G rotation={46} originX={24} originY={40}>
        <Path d="M24 40 C21.5 31 21.5 18 24 10 C26.5 18 26.5 31 24 40 Z" fill="#047857" />
      </G>
    </G>
  );
}

function Cashew() {
  return (
    <G>
      <Path d="M24 6.5 C31 6.5 34.5 12.5 33.5 19.5 C32.5 25.5 28.5 29 24 29 C19.5 29 15.5 25.5 14.5 19.5 C13.5 12.5 17 6.5 24 6.5 Z" fill="#EA580C" />
      <Circle cx="20" cy="14" r="3.4" fill="#FB923C" opacity="0.6" />
      <Path d="M24 29 C29.5 28.5 33 32.5 31 37 C29 41 22.5 42.5 19 39.5 C16.5 37 18.5 30 24 29 Z" fill="#A8A29E" />
      <Path d="M22 33 C24 35.5 27 36.5 29.5 35.5" stroke="#78716C" strokeWidth="1.5" strokeLinecap="round" fill="none" />
    </G>
  );
}

function Leaf() {
  return (
    <G>
      <Path d="M24 7 C35 13.5 37 28 24 41 C11 28 13 13.5 24 7 Z" fill="#16A34A" />
      <Path d="M24 12 V37 M24 20 C21 18.5 19 16.5 18 14 M24 20 C27 18.5 29 16.5 30 14 M24 29 C20.5 27.5 18 25 16.5 22 M24 29 C27.5 27.5 30 25 31.5 22" stroke="#DCFCE7" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.85" />
    </G>
  );
}

const GLYPHS: Record<string, () => React.JSX.Element> = {
  maize: Maize,
  tomato: Tomato,
  cocoa: Cocoa,
  cassava: Cassava,
  cashew: Cashew,
};

export function CropIcon({ crop, size = 44, tile = true, radius = 12 }: Props) {
  const key = crop.trim().toLowerCase();
  const Glyph = GLYPHS[key] ?? Leaf;
  const icon = (
    <Svg width={tile ? size * 0.72 : size} height={tile ? size * 0.72 : size} viewBox="0 0 48 48">
      <Glyph />
    </Svg>
  );
  if (!tile) return icon;
  return (
    <View style={{ width: size, height: size, borderRadius: radius, backgroundColor: TINTS[key] ?? TINTS.leaf, alignItems: 'center', justifyContent: 'center' }}>
      {icon}
    </View>
  );
}
