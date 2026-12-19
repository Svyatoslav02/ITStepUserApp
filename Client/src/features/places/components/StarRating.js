import { useLanguage } from '../../../core/i18n/LanguageProvider';
import React, { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { ClipPath, Defs, Path, Rect } from 'react-native-svg';

const SIZE = 18;
const STAR = 'M394,480a16,16,0,0,1-9.39-3L256,383.76,127.39,477a16,16,0,0,1-24.55-18.08L153,310.35,23,221.2A16,16,0,0,1,32,192H192.38l48.4-148.95a16,16,0,0,1,30.44,0l48.4,149H480a16,16,0,0,1,9.05,29.2L359,310.35l50.13,148.53A16,16,0,0,1,394,480Z';

export default function StarRating({ rating, theme }) {
  const { tr, locale } = useLanguage();
  const id = useId().replace(/:/g, '');
  if (!Number.isFinite(rating)) return null;
  const value = Math.min(5, Math.max(0, rating));
  const displayedValue = Math.round(value * 2) / 2;

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${tr('Оцінка')} ${value.toLocaleString(locale)} ${tr('з 5')}`} style={styles.row}>
      {Array.from({ length: 5 }, (_, index) => {
        const remaining = displayedValue - index;
        const clipId = `rating-half-${id}-${index}`;
        return (
          <Svg key={index} width={SIZE} height={SIZE} viewBox="0 0 512 512">
            <Path d={STAR} fill={remaining >= 1 ? theme.ratingFilled ?? theme.accent : theme.ratingEmpty} />
            {remaining === 0.5 ? (
              <>
                <Defs><ClipPath id={clipId}><Rect x={0} y={0} width={256} height={512} /></ClipPath></Defs>
                <Path d={STAR} fill={theme.ratingFilled ?? theme.accent} clipPath={`url(#${clipId})`} />
              </>
            ) : null}
          </Svg>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 1, paddingTop: 3, flexShrink: 0 },
});
