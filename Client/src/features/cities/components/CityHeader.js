import React, { useContext, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import AppContext from '../../../core/context/AppContext';
import StorageNotice from '../../../shared/components/StorageNotice';

import CityMenu from './CityMenu';
import CityLabel from './CityLabel';
import HeaderActions from './HeaderActions';

export default function CityHeader({ city, navigation, contactsActive = false, favoritesActive = false }) {
  const { theme, favoriteStorage, planStorage } = useContext(AppContext);
  const triggerRef = useRef(null);
  const [menuAnchor, setMenuAnchor] = useState(null);

  const openMenu = () => {
    triggerRef.current?.measureInWindow((x, y, width, height) => {
      setMenuAnchor({ x, y, width, height });
    });
  };

  return (
    <>
      <View style={styles.header}>
        {city ? <Pressable
          ref={triggerRef}
          collapsable={false}
          onPress={openMenu}
          accessibilityRole="button"
          accessibilityLabel={`${city}. Змінити місто`}
          accessibilityState={{ expanded: menuAnchor !== null }}
          style={[styles.cityFrame, { backgroundColor: theme.card, borderColor: theme.border, boxShadow: `4px 4px 0px ${theme.border}`, opacity: menuAnchor ? 0 : 1 }]}
        >
          <CityLabel city={city} expanded={false} />
        </Pressable> : null}
        <HeaderActions city={city} navigation={navigation} contactsActive={contactsActive} favoritesActive={favoritesActive} />
      </View>
      <StorageNotice storage={favoriteStorage} label="Обране" theme={theme} />
      <StorageNotice storage={planStorage} label="Плани" theme={theme} />
      {menuAnchor ? (
        <CityMenu anchor={menuAnchor} city={city} navigation={navigation} onClose={() => setMenuAnchor(null)} />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: 8, marginHorizontal: 20, marginTop: 16, marginBottom: 24 },
  cityFrame: { flex: 1, minWidth: 0, maxWidth: 256, borderWidth: 2 },
});
