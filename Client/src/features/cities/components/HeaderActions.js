import React, { useContext } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AppContext from '../../../core/context/AppContext';
import { AnnouncementsContext } from '../../announcements/AnnouncementsProvider';

function HeaderButton({ label, icon, onPress, selected = false, unread = false, accent = false }) {
  const { theme } = useContext(AppContext);
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !onPress, selected }}
      style={({ pressed }) => [styles.action, { opacity: pressed ? 0.7 : 1 }]}
    >
      <View>
        <MaterialCommunityIcons name={icon} size={25} color={selected || accent ? theme.red : theme.text} />
        {unread ? <View style={[styles.unread, { backgroundColor: theme.red, borderColor: theme.bg }]} /> : null}
      </View>
    </Pressable>
  );
}

export default function HeaderActions({ city, navigation, contactsActive, favoritesActive }) {
  const announcements = useContext(AnnouncementsContext);
  const openCityTab = (screen) => {
    if (navigation.getState?.()?.type === 'tab') {
      navigation.navigate(screen);
    } else {
      navigation.navigate('Main', { screen, initial: false }, { pop: true });
    }
  };
  const openContacts = () => city ? openCityTab('Contacts') : navigation.navigate('StandaloneContacts');
  return (
    <View style={styles.actions}>
      <HeaderButton label="Контакти" icon="phone" selected={contactsActive} onPress={contactsActive ? undefined : openContacts} />
      <HeaderButton
        label={announcements?.hasUnread ? 'Оголошення, є нові' : 'Оголошення'}
        icon="bell-outline"
        onPress={announcements?.open}
        unread={announcements?.hasUnread}
      />
      <HeaderButton
        label="Обране"
        icon={favoritesActive ? 'heart' : 'heart-outline'}
        selected={favoritesActive}
        accent
        onPress={city && !favoritesActive ? () => openCityTab('Saved') : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', marginLeft: 'auto' },
  action: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  unread: { position: 'absolute', top: 1, right: 0, width: 9, height: 9, borderRadius: 5, borderWidth: 1 },
});
