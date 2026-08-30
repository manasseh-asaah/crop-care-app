// The tab set, drawn twice: outline for inactive, solid for active. Swapping
// the fill is how the active tab is marked; nothing scales or moves.
//
// `cut` is the colour of the surface behind the icon, used to knock detail out
// of a solid shape (the clock hands, the clipboard tick).

import Svg, { Circle, Path, Rect } from 'react-native-svg';

export interface TabIconProps {
  size?: number;
  color: string;
  filled?: boolean;
  cut: string;
}

const S = 2;

export function HomeIcon({ size = 24, color, filled, cut }: TabIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {filled ? (
        <>
          <Path d="M3 10.6 12 3.2l9 7.4V21a1 1 0 0 1-1 1h-5v-6.4H9V22H4a1 1 0 0 1-1-1z" fill={color} />
          <Path d="M9.9 15.6h4.2V22H9.9z" fill={cut} />
        </>
      ) : (
        <Path
          d="M3.6 10.6 12 3.8l8.4 6.8V21h-5.6v-6.4H9.2V21H3.6z"
          fill="none"
          stroke={color}
          strokeWidth={S}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      )}
    </Svg>
  );
}

export function HistoryIcon({ size = 24, color, filled, cut }: TabIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {filled ? (
        <>
          <Circle cx="12" cy="12" r="9.2" fill={color} />
          <Path d="M12 6.6v5.8l3.6 2.2" fill="none" stroke={cut} strokeWidth={S} strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <Circle cx="12" cy="12" r="8.6" fill="none" stroke={color} strokeWidth={S} />
          <Path d="M12 6.8v5.5l3.4 2.1" fill="none" stroke={color} strokeWidth={S} strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </Svg>
  );
}

export function SpraysIcon({ size = 24, color, filled, cut }: TabIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {filled ? (
        <>
          <Rect x="5" y="4.2" width="14" height="17.6" rx="2.4" fill={color} />
          <Path d="M9.2 4.6a2.8 2.8 0 0 1 5.6 0" fill="none" stroke={color} strokeWidth={S} strokeLinecap="round" />
          <Path d="m9.3 13.4 2.1 2.1 3.7-3.8" fill="none" stroke={cut} strokeWidth={S} strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <Rect x="5.9" y="5.1" width="12.2" height="15.8" rx="2.2" fill="none" stroke={color} strokeWidth={S} />
          <Path d="M9.2 5.2a2.8 2.8 0 0 1 5.6 0" fill="none" stroke={color} strokeWidth={S} strokeLinecap="round" />
          <Path d="m9.3 13.4 2.1 2.1 3.7-3.8" fill="none" stroke={color} strokeWidth={S} strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </Svg>
  );
}

export function InsightsIcon({ size = 24, color, filled }: TabIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M3.6 3.4v17h17" fill="none" stroke={color} strokeWidth={S} strokeLinecap="round" strokeLinejoin="round" />
      {filled ? (
        <>
          <Rect x="6.6" y="12.4" width="3.2" height="5" rx="1.2" fill={color} />
          <Path d="M11.9 7.6h3.2v9.8h-3.2z" fill={color} />
          <Rect x="17.2" y="10" width="3.2" height="7.4" rx="1.2" fill={color} />
        </>
      ) : (
        <>
          <Path d="M8.2 17v-4.2M13.5 17V8.4M18.8 17v-6.4" fill="none" stroke={color} strokeWidth={S} strokeLinecap="round" />
        </>
      )}
    </Svg>
  );
}

export function ScanIcon({ size = 24, color }: { size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M3.4 8.2V5.4a2 2 0 0 1 2-2h2.8M15.8 3.4h2.8a2 2 0 0 1 2 2v2.8M20.6 15.8v2.8a2 2 0 0 1-2 2h-2.8M8.2 20.6H5.4a2 2 0 0 1-2-2v-2.8"
        fill="none"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d="M6.6 12h10.8" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
    </Svg>
  );
}
