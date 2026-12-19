import React, { useContext } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AppContext from '../../../core/context/AppContext';

function HeaderButton({ label, icon, onPress }) {
  const { theme } = useContext(AppContext);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.action, { opacity: pressed ? 0.7 : 1 }]}
    >
      <MaterialCommunityIcons name={icon} size={25} color={theme.text} />
    </Pressable>
  );
}

export default function HeaderActions({ navigation, showBack }) {
  const { selectedCity, theme, toggleTheme } = useContext(AppContext);
  return (
    <View style={styles.actions}>
      <HeaderButton
        label={theme.dark ? 'Увімкнути світлу тему' : 'Увімкнути темну тему'}
        icon={theme.dark ? 'white-balance-sunny' : 'weather-night'}
        onPress={toggleTheme}
      />
      {showBack ? (
        <HeaderButton label="Повернутися назад" icon="arrow-left" onPress={() => navigation.goBack()} />
      ) : (
        <>
          <HeaderButton
            label="Запропонувати відсутнє місце"
            icon="map-marker-plus-outline"
            onPress={() => navigation.navigate('SuggestPlace', { city: selectedCity || '' })}
          />
          <HeaderButton label="Контакти" icon="phone" onPress={() => navigation.navigate('Contacts')} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', marginLeft: 'auto' },
  action: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
