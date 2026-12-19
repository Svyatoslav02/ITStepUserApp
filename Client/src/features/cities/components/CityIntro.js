import React from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import PageIntro from '../../../shared/components/PageIntro';

export default function CityIntro({ city, title, description, theme }) {
  const { width, fontScale } = useWindowDimensions();
  const showLandmark = city === 'Івано-Франківськ' && width >= 520 * (fontScale || 1);

  return (
    <View style={styles.row}>
      <View style={styles.copy}>
        <PageIntro title={title} description={description} theme={theme} />
      </View>
      {showLandmark && (
        <Image
          source={require('../../../../assets/ivano-frankivsk-silhouette.png')}
          style={styles.landmark}
          resizeMode="contain"
          aria-hidden
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  copy: { flex: 1 },
  landmark: { width: 104, height: 66, opacity: 0.48 },
});
