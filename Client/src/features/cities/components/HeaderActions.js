import React, { useContext } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AppContext from '../../../core/context/AppContext';

export default function HeaderActions({ navigation, contactsActive = false }) {
  const { theme, selectedCity } = useContext(AppContext);

  return (
    <View style={styles.actions}>
      <Pressable disabled accessibilityRole="button" accessibilityLabel="Профіль, незабаром" accessibilityState={{ disabled: true }} style={styles.action}>
        <MaterialCommunityIcons name="account-outline" size={28} color={theme.text} />
      </Pressable>
      <Pressable
        onPress={() => navigation.navigate('SuggestPlace', { city: selectedCity || '' })}
        accessibilityRole="button"
        accessibilityLabel="Запропонувати відсутнє місце"
        style={({ pressed }) => [styles.action, { opacity: pressed ? 0.7 : 1 }]}
      >
        <MaterialCommunityIcons name="map-marker-plus-outline" size={25} color={theme.text} />
      </Pressable>
      <Pressable
        onPress={() => selectedCity ? navigation.navigate('Main', { screen: 'Contacts' }) : navigation.navigate('Contacts')}
        disabled={contactsActive}
        accessibilityRole="button"
        accessibilityLabel="Контакти"
        accessibilityState={{ selected: contactsActive }}
        style={({ pressed }) => [styles.action, { opacity: pressed ? 0.7 : 1 }]}
      >
        <MaterialCommunityIcons name="phone" size={25} color={contactsActive ? theme.red : theme.text} />
      </Pressable>
      <Pressable disabled accessibilityRole="button" accessibilityLabel="Сповіщення, незабаром" accessibilityState={{ disabled: true }} style={styles.action}>
        <View style={styles.notificationIcon}>
          <MaterialCommunityIcons name="bell-outline" size={27} color={theme.text} style={styles.bell} />
          <View pointerEvents="none" accessible={false} style={[styles.notificationDot, { backgroundColor: theme.red, borderColor: theme.bg }]} />
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', marginLeft: 'auto' },
  action: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  notificationIcon: { width: 27, height: 27 },
  bell: { lineHeight: 27, includeFontPadding: false },
  notificationDot: { position: 'absolute', top: 3, right: 2, width: 9, height: 9, borderRadius: 5, borderWidth: 1.5 },
});
