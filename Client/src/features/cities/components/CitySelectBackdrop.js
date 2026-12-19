import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

export default function CitySelectBackdrop({ height, theme }) {
  const imageHeight = Math.round(height * 0.9);

  return (
    <View aria-hidden style={[styles.backdrop, { height: imageHeight, backgroundColor: theme.bg }]}>
      <Image
        source={require('../../../../assets/city-selection-map.png')}
        style={[styles.image, theme.dark && { opacity: 0.38 }]}
        resizeMode="cover"
      />
      <Svg width="100%" height={imageHeight} viewBox="0 0 100 100" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="cityMapFade" gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={0} y2={100}>
            <Stop offset="0" stopColor={theme.bg} stopOpacity={0.08} />
            <Stop offset="0.12" stopColor={theme.bg} stopOpacity={0} />
            <Stop offset="0.54" stopColor={theme.bg} stopOpacity={0} />
            <Stop offset="0.78" stopColor={theme.bg} stopOpacity={0.28} />
            <Stop offset="0.9" stopColor={theme.bg} stopOpacity={0.76} />
            <Stop offset="0.96" stopColor={theme.bg} stopOpacity={1} />
            <Stop offset="1" stopColor={theme.bg} stopOpacity={1} />
          </LinearGradient>
          <RadialGradient id="cityMapActionsFade" gradientUnits="userSpaceOnUse" cx={88} cy={14} rx={35} ry={40}>
            <Stop offset="0" stopColor={theme.bg} stopOpacity={0.9} />
            <Stop offset="0.45" stopColor={theme.bg} stopOpacity={0.65} />
            <Stop offset="1" stopColor={theme.bg} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={100} height={100} fill="url(#cityMapFade)" />
        <Rect width={100} height={100} fill="url(#cityMapActionsFade)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { pointerEvents: 'none', position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
});
