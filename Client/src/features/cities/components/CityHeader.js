import { useLanguage } from '../../../core/i18n/LanguageProvider';
import React, { useContext, useRef, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import AppContext from '../../../core/context/AppContext';
import StorageNotice from '../../../shared/components/StorageNotice';

import CityMenu from './CityMenu';
import CityLabel from './CityLabel';
import HeaderActions from './HeaderActions';

export default function CityHeader({ city, navigation, showBack = false }) {
  const { tr } = useLanguage();
  const { theme, favoriteStorage, planStorage } = useContext(AppContext);
  const { height, width } = useWindowDimensions();
  const triggerRef = useRef(null);
  const [menuAnchor, setMenuAnchor] = useState(null);

  const openMenu = () => {
    triggerRef.current?.measureInWindow((x, y, width, height) => {
      setMenuAnchor({ x, y, width, height });
    });
  };

  return (
    <>
      <View style={[styles.header, width < 398 && styles.narrowHeader, height < 620 && styles.shortHeader]}>
        {city ? <Pressable
          ref={triggerRef}
          collapsable={false}
          onPress={openMenu}
          accessibilityRole="button"
          accessibilityLabel={`${tr(city)}. ${tr('Змінити місто')}`}
          accessibilityState={{ expanded: menuAnchor !== null }}
          style={[styles.cityFrame, { backgroundColor: theme.card, borderColor: theme.border, boxShadow: `4px 4px 0px ${theme.border}`, opacity: menuAnchor ? 0 : 1 }]}
        >
          <CityLabel city={tr(city)} expanded={false} />
        </Pressable> : null}
        <HeaderActions navigation={navigation} showBack={showBack} />
      </View>
      <StorageNotice storage={favoriteStorage} label={tr('Обране')} theme={theme} />
      <StorageNotice storage={planStorage} label={tr('Плани')} theme={theme} />
      {menuAnchor ? (
        <CityMenu anchor={menuAnchor} city={city} navigation={navigation} onClose={() => setMenuAnchor(null)} />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: 8, marginHorizontal: 20, marginTop: 16, marginBottom: 24 },
  narrowHeader: { marginHorizontal: 10, gap: 2 },
  shortHeader: { marginTop: 10, marginBottom: 14 },
  cityFrame: { flex: 1, minWidth: 0, borderWidth: 2 },
});
