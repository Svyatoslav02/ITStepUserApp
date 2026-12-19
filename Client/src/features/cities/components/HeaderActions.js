import { useLanguage } from '../../../core/i18n/LanguageProvider';
import React, { useContext } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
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
  const { tr, language, toggleLanguage } = useLanguage();
  const { selectedCity, theme, toggleTheme } = useContext(AppContext);
  return (
    <View style={styles.actions}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={language === 'uk' ? 'Switch to English' : 'Перейти на українську'}
        onPress={toggleLanguage}
        style={({ pressed }) => [styles.action, pressed && { opacity: 0.6 }]}
      >
        <Text style={[styles.language, { color: theme.text, fontFamily: theme.fonts.heading, borderColor: theme.text }]}>
          {language === 'uk' ? 'EN' : 'UA'}
        </Text>
      </Pressable>
      <HeaderButton
        label={theme.dark ? tr('Увімкнути світлу тему') : tr('Увімкнути темну тему')}
        icon={theme.dark ? 'white-balance-sunny' : 'weather-night'}
        onPress={toggleTheme}
      />
      {showBack ? (
        <HeaderButton label={tr('Повернутися назад')} icon="arrow-left" onPress={() => navigation.goBack()} />
      ) : (
        <>
          <HeaderButton
            label={tr('Запропонувати відсутнє місце')}
            icon="map-marker-plus-outline"
            onPress={() => navigation.navigate('SuggestPlace', { city: selectedCity || '' })}
          />
          <HeaderButton label={tr('Контакти')} icon="phone" onPress={() => navigation.navigate('Contacts')} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  language: { fontSize: 15, lineHeight: 21, paddingHorizontal: 4, borderWidth: 1.5 },
  actions: { flexDirection: 'row', marginLeft: 'auto' },
  action: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
