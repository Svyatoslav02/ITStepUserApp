import { useLanguage } from '../../../core/i18n/LanguageProvider';
import React, { useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather as Icon } from '@expo/vector-icons';
import CityHeader from '../../cities/components/CityHeader';
import ChoiceGrid from '../../../shared/components/ChoiceGrid';
import PageIntro from '../../../shared/components/PageIntro';
import RaisedPressable from '../../../shared/components/RaisedPressable';
import Toast from '../../../shared/components/Toast';
import AppContext from '../../../core/context/AppContext';

import {
  isSuggestionDemo,
  submitPlaceSuggestion,
} from '../services/placeSuggestionService';

const CATEGORIES = [
  { id: 'food', label: 'Їжа', icon: 'coffee' },
  { id: 'culture', label: 'Культура', icon: 'book-open' },
  { id: 'nature', label: 'Природа', icon: 'wind' },
  { id: 'shopping', label: 'Шопінг', icon: 'shopping-bag' },
  { id: 'entertainment', label: 'Розваги', icon: 'film' },
  { id: 'hotels', label: 'Готелі', icon: 'moon' },
];

function validateContact(value) {
  const contact = value.trim();
  if (!contact) return true;

  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
  const isWebsite = /^https?:\/\/\S+$/i.test(contact);
  const isPhone = /^[+\d\s().-]+$/.test(contact)
    && contact.replace(/\D/g, '').length >= 7
    && contact.replace(/\D/g, '').length <= 15;

  return isEmail || isWebsite || isPhone;
}

function FormField({
  label,
  value,
  onChangeText,
  placeholder,
  theme,
  error,
  multiline = false,
  keyboardType = 'default',
  maxLength,
  autoCapitalize = 'sentences',
}) {
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: theme.text, fontFamily: theme.fonts.heading }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.text2}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        keyboardType={keyboardType}
        maxLength={maxLength}
        autoCapitalize={autoCapitalize}
        autoCorrect={multiline}
        style={[
          styles.input,
          multiline && styles.multilineInput,
          { color: theme.text, backgroundColor: theme.card, borderColor: theme.border, fontFamily: theme.fonts.body, outlineStyle: 'none' },
        ]}
        accessibilityLabel={label}
        accessibilityHint={error || undefined}
      />
      {error && <Text style={[styles.error, { color: theme.red, fontFamily: theme.fonts.body }]}>{error}</Text>}
    </View>
  );
}

export default function SuggestPlaceScreen({ navigation, route }) {
  const { tr } = useLanguage();
  const { theme, selectedCity } = useContext(AppContext);
  const [city, setCity] = useState(route.params?.city || selectedCity || '');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState('');
  const [placeContacts, setPlaceContacts] = useState('');
  const [senderContact, setSenderContact] = useState('');
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(null);
  const noticeSequence = useRef(0);
  const dismissNotice = useCallback(id => setNotice(current => current?.id === id ? null : current), []);
  const showNotice = (message, kind) => setNotice({ id: ++noticeSequence.current, message, kind });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submissionLockRef = useRef(false);

  useEffect(() => {
    const routeCity = route.params?.city;
    if (!routeCity) return;

    setCity(routeCity);
    setErrors((current) => ({ ...current, city: undefined }));
  }, [route.params?.city]);

  const updateField = (field, setter) => (value) => {
    setter(value);
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const validate = () => {
    const nextErrors = {};
    if (!city.trim()) nextErrors.city = tr('Вкажіть місто.');
    if (!name.trim()) nextErrors.name = tr('Вкажіть назву місця.');
    if (!category) nextErrors.category = tr('Оберіть категорію.');
    if (address.trim().length > 200) nextErrors.address = tr('Адреса має містити не більше 200 символів.');
    if (description.trim().length > 1000) nextErrors.description = tr('Опис має містити не більше 1000 символів.');
    if (!validateContact(placeContacts)) nextErrors.placeContacts = tr('Вкажіть телефон, email або посилання на сайт.');
    if (!validateContact(senderContact)) nextErrors.senderContact = tr('Вкажіть коректний email, телефон або посилання.');

    setErrors(nextErrors);
    const firstError = Object.values(nextErrors)[0];
    if (firstError) showNotice(firstError, 'error');
    return !firstError;
  };

  const handleSubmit = async () => {
    if (submissionLockRef.current || !validate()) return;

    submissionLockRef.current = true;
    setIsSubmitting(true);
    try {
      const result = await submitPlaceSuggestion({
        city,
        name,
        category,
        address,
        description,
        placeContacts,
        senderContact,
      });
      showNotice(result.mode === 'demo'
        ? tr('Форму заповнено правильно. У деморежимі дані не надсилаються.')
        : tr('Дякуємо! Пропозицію надіслано.'), 'success');
      setErrors({});
    } catch {
      showNotice(tr('Не вдалося надіслати пропозицію. Перевірте інтернет і спробуйте ще раз.'), 'error');
    } finally {
      submissionLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>

      <CityHeader city={selectedCity} navigation={navigation} showBack />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <PageIntro
            title={tr('ПОРАДЬТЕ МІСЦЕ')}
            description={isSuggestionDemo
              ? tr('Деморежим. Ця форма лише перевіряє дані. Щоб надіслати пропозицію, відкрийте «Контакти» й виберіть «Порадити місце».')
              : tr('Знаєте цікаву локацію? Розкажіть про неї, щоб ми могли додати її до каталогу.')}
            theme={theme}
          />
          <View style={styles.form}>
            <FormField
              label={tr('Місто *')}
              value={tr(city)}
              onChangeText={updateField('city', setCity)}
              placeholder={tr('Наприклад, Івано-Франківськ')}
              theme={theme}
              error={errors.city}
              maxLength={100}
            />
            <FormField
              label={tr('Назва місця *')}
              value={name}
              onChangeText={updateField('name', setName)}
              placeholder={tr('Назва закладу або локації')}
              theme={theme}
              error={errors.name}
              maxLength={120}
            />

            <View style={styles.field}>
              <Text style={[styles.label, { color: theme.text, fontFamily: theme.fonts.heading }]}>{tr('Категорія *')}</Text>
              <ChoiceGrid inset={false}>
                {CATEGORIES.map((item) => {
                  const isSelected = category === item.id;
                  return (
                    <RaisedPressable
                      theme={theme}
                      shadowColor={isSelected ? theme.red : theme.border}
                      key={item.id}
                      onPress={() => {
                        setCategory(item.id);
                        setErrors((current) => ({ ...current, category: undefined }));
                      }}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: isSelected }}
                      style={[
                        styles.categoryOption,
                        {
                          backgroundColor: isSelected ? theme.text : theme.card,
                        },
                      ]}
                    >
                      <Icon name={item.icon} size={20} color={isSelected ? theme.card : theme.text} />
                      <Text style={[styles.categoryText, { color: isSelected ? theme.card : theme.text, fontFamily: theme.fonts.heading }]}>{tr(item.label)}</Text>
                    </RaisedPressable>
                  );
                })}
              </ChoiceGrid>
              {errors.category && <Text style={[styles.error, { color: theme.red, fontFamily: theme.fonts.body }]}>{errors.category}</Text>}

            </View>

            <FormField
              label={tr('Адреса')}
              value={address}
              onChangeText={updateField('address', setAddress)}
              placeholder={tr('Вулиця, номер будинку')}
              theme={theme}
              error={errors.address}
              maxLength={200}
            />
            <FormField
              label={tr('Опис')}
              value={description}
              onChangeText={updateField('description', setDescription)}
              placeholder={tr('Що варто знати про це місце?')}
              theme={theme}
              error={errors.description}
              multiline
              maxLength={1000}
            />
            <FormField
              label={tr('Контакти місця')}
              value={placeContacts}
              onChangeText={updateField('placeContacts', setPlaceContacts)}
              placeholder={tr('Телефон, email або https://сайт')}
              theme={theme}
              error={errors.placeContacts}
              autoCapitalize="none"
              maxLength={160}
            />
            <FormField
              label={tr('Ваш контакт для уточнень')}
              value={senderContact}
              onChangeText={updateField('senderContact', setSenderContact)}
              placeholder={tr('Email або телефон (необов’язково)')}
              theme={theme}
              error={errors.senderContact}
              autoCapitalize="none"
              maxLength={160}
            />

            <RaisedPressable
              theme={theme}
              shadowColor={theme.red}
              onPress={handleSubmit}
              disabled={isSubmitting}
              accessibilityRole="button"
              accessibilityState={{ disabled: isSubmitting, busy: isSubmitting }}
              style={[styles.submitButton, { backgroundColor: theme.text }]}
            >
              {isSubmitting ? (
                <ActivityIndicator color={theme.card} />
              ) : (
                <Text style={[styles.submitText, { color: theme.card, fontFamily: theme.fonts.heading }]}>{isSuggestionDemo ? tr('Перевірити форму') : tr('Надіслати пропозицію')}</Text>
              )}
            </RaisedPressable>
          </View>
        </ScrollView>
        <Toast notice={notice} theme={theme} onDismiss={dismissNotice} />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, minHeight: 0 },
  content: { paddingHorizontal: 20, paddingBottom: 32 },
  form: { marginTop: 24 },
  field: { marginBottom: 16 },
  error: { fontSize: 15, marginTop: 6 },
  label: { fontSize: 17, marginBottom: 8 },
  input: { borderWidth: 2, minHeight: 48, paddingHorizontal: 12, paddingVertical: 12, fontSize: 16 },
  multilineInput: { minHeight: 160 },
  categoryOption: { flexDirection: 'row', flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 5, minHeight: 48, paddingHorizontal: 6, paddingVertical: 8, borderWidth: 2 },
  categoryText: { fontSize: 16, lineHeight: 20, textAlign: 'center', flexShrink: 1 },
  submitButton: { minHeight: 48, marginTop: 4, marginRight: 3, paddingHorizontal: 12 },
  submitText: { fontSize: 18 },
});
