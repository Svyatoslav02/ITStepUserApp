import React from 'react';
import Svg, { Path } from 'react-native-svg';

const HEART = 'M352.92,80C288,80,256,144,256,144s-32-64-96.92-64C106.32,80,64.54,124.14,64,176.81c-1.1,109.33,86.73,187.08,183,252.42a16,16,0,0,0,18,0c96.26-65.34,184.09-143.09,183-252.42C447.46,124.14,405.68,80,352.92,80Z';

export default function FavoriteIcon({ selected, pressed, theme }) {
  return (
    <Svg width={36} height={36} viewBox="0 0 544 544">
      {!pressed ? <Path d={HEART} fill={theme.border} stroke={theme.border} strokeWidth={32} strokeLinejoin="round" transform="translate(40 40)" /> : null}
      <Path
        d={HEART}
        fill={selected ? theme.red : '#FFFFFF'}
        stroke={theme.border}
        strokeWidth={32}
        strokeLinejoin="round"
        transform={pressed ? 'translate(40 40)' : undefined}
      />
    </Svg>
  );
}
