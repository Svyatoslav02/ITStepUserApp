import React, { useContext, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather as Icon, MaterialCommunityIcons } from '@expo/vector-icons';
import AppContext from '../../../core/context/AppContext';

import {
  submitFeedback,
} from '../services/feedbackService';

import PageIntro from '../../../shared/components/PageIntro';

import CityHeader from '../../cities/components/CityHeader';

const ERROR_COLOR = '#A33224';
const TOPICS = [
  { id: 'bug', label: 'Помилка', icon: 'alert-circle-outline', placeholder: 'Що сталося і на якому екрані?' },
  { id: 'place', label: 'Порадити місце', icon: 'map-marker-outline', placeholder: 'Чим цікаве це місце? Чому варто його відвідати?' },
  { id: 'review', label: 'Залишити відгук', icon: 'star-outline', placeholder: 'Що сподобалося в застосунку, а що можна покращити?' },
  { id: 'other', label: 'Інше', icon: 'message-text-outline', placeholder: 'Ваше запитання чи пропозиція' },
];
const DETAIL_FIELDS = {
  bug: [{ name: 'screen', label: 'Екран (необов’язково)', placeholder: 'Наприклад, Місця або План' }],
  place: [
    { name: 'placeName', label: 'Назва місця', placeholder: 'Як називається місце?', required: 'Вкажіть назву місця.' },
    { name: 'city', label: 'Місто', placeholder: 'У якому місті воно розташоване?', required: 'Вкажіть місто.' },
    { name: 'address', label: 'Адреса або орієнтир (необов’язково)', placeholder: 'Вулиця й номер або як знайти місце' },
  ],
};

function isValidReplyContact(value) {
  const contact = value.trim();
  const digits = contact.replace(/\D/g, '');
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
  const isPhone = /^\+?[\d\s()-]+$/.test(contact) && digits.length >= 7 && digits.length <= 15;
  return isEmail || isPhone;
}

export default function FeedbackScreen({ navigation }) {
  const { theme, selectedCity } = useContext(AppContext);
  const [replyContact, setReplyContact] = useState('');
  const [message, setMessage] = useState('');
  const [topic, setTopic] = useState('other');
  const [details, setDetails] = useState({ screen: '', placeName: '', city: selectedCity || '', address: '' });
  const [rating, setRating] = useState(0);
  const [starSize, setStarSize] = useState(36);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [focusedField, setFocusedField] = useState(null);
  const submitting = useRef(false);
  const replyInput = useRef(null);
  const messageInput = useRef(null);
  const detailInputs = useRef({});
  const firstStar = useRef(null);
  const selectedTopic = TOPICS.find((item) => item.id === topic);
  const detailFields = DETAIL_FIELDS[topic] || [];
  const isReview = topic === 'review';

  const validate = () => {
    const nextErrors = {};
    for (const field of detailFields) {
      if (field.required && !details[field.name].trim()) nextErrors[field.name] = field.required;
    }
    if (isReview && !rating) nextErrors.rating = 'Оберіть оцінку від 1 до 5 зірок.';
    if (!isReview && !replyContact.trim()) {
      nextErrors.replyContact = 'Вкажіть email або номер телефону.';
    } else if (!isReview && !isValidReplyContact(replyContact)) {
      nextErrors.replyContact = 'Перевірте email або номер телефону.';
    }
    if (!message.trim()) {
      nextErrors.message = 'Напишіть повідомлення.';
    } else if (message.trim().length < 10) {
      nextErrors.message = 'Напишіть трохи детальніше — щонайменше 10 символів.';
    }
    setErrors(nextErrors);
    const firstInvalidDetail = detailFields.find((field) => nextErrors[field.name]);
    if (firstInvalidDetail) detailInputs.current[firstInvalidDetail.name]?.focus();
    else if (nextErrors.rating) firstStar.current?.focus();
    else if (nextErrors.replyContact) replyInput.current?.focus();
    else if (nextErrors.message) messageInput.current?.focus();
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (submitting.current) return;
    setStatus('idle');
    if (!validate()) return;
    submitting.current = true;
    setIsSubmitting(true);
    Keyboard.dismiss();
    try {
      const payload = { message, topic };
      if (isReview) payload.rating = rating;
      else payload.replyContact = replyContact;
      if (topic === 'bug') payload.screen = details.screen;
      if (topic === 'place') payload.place = { name: details.placeName, city: details.city, address: details.address };
      await submitFeedback(payload);
      setReplyContact('');
      setMessage('');
      setDetails({ screen: '', placeName: '', city: selectedCity || '', address: '' });
      setRating(0);
      setTopic('other');
      setErrors({});
      setStatus('success');
    } catch {
      setStatus('error');
    } finally {
      submitting.current = false;
      setIsSubmitting(false);
    }
  };

  const fieldStyle = (name) => ({
    backgroundColor: theme.card,
    color: theme.text,
    fontFamily: theme.fonts.body,
    borderColor: errors[name] ? ERROR_COLOR : focusedField === name ? theme.red : theme.border,
  });

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.bg }]}>
      <StatusBar barStyle="dark-content" backgroundColor={theme.bg} />
      <CityHeader city={selectedCity} navigation={navigation} contactsActive />
      <KeyboardAvoidingView style={styles.body} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.intro}>
            <PageIntro title="НАПИШІТЬ НАМ" description="Знайшли помилку чи знаєте класне місце? Напишіть нам — візьмемо це до уваги." theme={theme} />
          </View>

          <View style={styles.section}>
            <View style={styles.form}>
              <View style={styles.topicField}>
                <Text style={[styles.label, styles.topicLabel, { color: theme.text, fontFamily: theme.fonts.heading }]}>Тема</Text>
                <ScrollView horizontal style={styles.topicsScroll} contentContainerStyle={styles.topics} showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" accessibilityRole="radiogroup" accessibilityLabel="Тема звернення">
                  {TOPICS.map((item) => {
                    const selected = topic === item.id;
                    const color = selected ? '#FFFFFF' : theme.text;
                    return (
                      <Pressable
                        key={item.id}
                        onPress={() => {
                          setTopic(item.id);
                          setErrors({});
                          setStatus('idle');
                        }}
                        disabled={isSubmitting}
                        accessibilityRole="radio"
                        accessibilityLabel={item.label}
                        accessibilityState={{ checked: selected, disabled: isSubmitting }}
                        style={({ pressed }) => [styles.topic, {
                          backgroundColor: selected ? theme.text : theme.card,
                          borderColor: theme.border,
                          boxShadow: pressed ? '0px 0px 0px transparent' : '3px 3px 0px ' + (selected ? theme.red : theme.border),
                          transform: [{ translateX: pressed ? 3 : 0 }, { translateY: pressed ? 3 : 0 }],
                        }]}
                      >
                        <MaterialCommunityIcons name={item.icon} size={21} color={color} />
                        <Text style={[styles.topicText, { color, fontFamily: theme.fonts.heading }]}>{item.label}</Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
              {detailFields.map((field, index) => (
                <View key={field.name} style={styles.field}>
                  <Text style={[styles.label, { color: theme.text, fontFamily: theme.fonts.heading }]}>{field.label}</Text>
                  <TextInput
                    ref={(input) => { detailInputs.current[field.name] = input; }}
                    value={details[field.name]}
                    onChangeText={(value) => {
                      setDetails((current) => ({ ...current, [field.name]: value }));
                      setErrors((current) => ({ ...current, [field.name]: undefined }));
                      setStatus('idle');
                    }}
                    onFocus={() => setFocusedField(field.name)}
                    onBlur={() => setFocusedField(null)}
                    placeholder={field.placeholder}
                    placeholderTextColor={theme.text2}
                    accessibilityLabel={field.label}
                    accessibilityHint={errors[field.name]}
                    editable={!isSubmitting}
                    maxLength={200}
                    returnKeyType="next"
                    onSubmitEditing={() => {
                      const nextField = detailFields[index + 1];
                      if (nextField) detailInputs.current[nextField.name]?.focus();
                      else replyInput.current?.focus();
                    }}
                    underlineColorAndroid="transparent"
                    style={[styles.input, fieldStyle(field.name)]}
                  />
                  {errors[field.name] ? <Text accessibilityRole="alert" style={styles.errorText}>{errors[field.name]}</Text> : null}
                </View>
              ))}
              {isReview ? (
                <View style={styles.field}>
                  <Text style={[styles.label, { color: theme.text, fontFamily: theme.fonts.heading }]}>Ваша оцінка</Text>
                  <View
                    style={styles.stars}
                    onLayout={({ nativeEvent }) => setStarSize(Math.max(0, (nativeEvent.layout.width - 4 * 8) / 5))}
                    accessibilityRole="radiogroup"
                    accessibilityLabel="Оцінка застосунку від 1 до 5 зірок"
                  >
                    {[1, 2, 3, 4, 5].map((value) => (
                      <Pressable
                        key={value}
                        ref={value === 1 ? firstStar : undefined}
                        accessibilityRole="radio"
                        accessibilityLabel={`${value} з 5`}
                        accessibilityState={{ checked: rating === value, disabled: isSubmitting }}
                        disabled={isSubmitting}
                        onPress={() => {
                          setRating(value);
                          setErrors((current) => ({ ...current, rating: undefined }));
                          setStatus('idle');
                        }}
                        style={styles.starButton}
                      >
                        <MaterialCommunityIcons name="star" size={starSize} color={value <= rating ? theme.accent : theme.ratingEmpty} style={{ lineHeight: starSize, includeFontPadding: false }} />
                      </Pressable>
                    ))}
                  </View>
                  {errors.rating ? <Text accessibilityRole="alert" style={styles.errorText}>{errors.rating}</Text> : null}
                </View>
              ) : (
                <View style={styles.field}>
                  <Text style={[styles.label, { color: theme.text, fontFamily: theme.fonts.heading }]}>Email або телефон</Text>
                  <TextInput
                    ref={replyInput}
                    value={replyContact}
                    onChangeText={(value) => {
                      setReplyContact(value);
                      setErrors((current) => ({ ...current, replyContact: undefined }));
                      setStatus('idle');
                    }}
                    onFocus={() => setFocusedField('replyContact')}
                    onBlur={() => setFocusedField(null)}
                    placeholder="name@example.com"
                    placeholderTextColor={theme.text2}
                    accessibilityLabel="Контакт для відповіді"
                    accessibilityHint={errors.replyContact || 'Введіть ваш email або номер телефону.'}
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!isSubmitting}
                    keyboardType="email-address"
                    returnKeyType="next"
                    onSubmitEditing={() => messageInput.current?.focus()}
                    underlineColorAndroid="transparent"
                    style={[styles.input, fieldStyle('replyContact')]}
                  />
                  {errors.replyContact ? <Text accessibilityRole="alert" style={styles.errorText}>{errors.replyContact}</Text> : null}
                </View>
              )}

              <View style={styles.field}>
                <View style={styles.messageLabel}>
                  <Text style={[styles.label, { color: theme.text, fontFamily: theme.fonts.heading }]}>Повідомлення</Text>
                  <Text style={[styles.counter, { color: theme.text2, fontFamily: theme.fonts.body }]}>{message.length} / 1000</Text>
                </View>
                <TextInput
                  ref={messageInput}
                  value={message}
                  onChangeText={(value) => {
                    setMessage(value);
                    setErrors((current) => ({ ...current, message: undefined }));
                    setStatus('idle');
                  }}
                  onFocus={() => setFocusedField('message')}
                  onBlur={() => setFocusedField(null)}
                  placeholder={selectedTopic.placeholder}
                  placeholderTextColor={theme.text2}
                  accessibilityLabel="Повідомлення"
                  accessibilityHint={errors.message || 'Від 10 до 1000 символів.'}
                  editable={!isSubmitting}
                  multiline
                  textAlignVertical="top"
                  maxLength={1000}
                  underlineColorAndroid="transparent"
                  style={[styles.input, styles.messageInput, fieldStyle('message')]}
                />
                {errors.message ? <Text accessibilityRole="alert" style={styles.errorText}>{errors.message}</Text> : null}
              </View>

              {status === 'success' ? (
                <View accessibilityLiveRegion="polite" style={[styles.status, { backgroundColor: theme.card, borderColor: theme.border }]}>
                  <Icon name="check-circle" size={23} color={theme.text} />
                  <View style={styles.statusContent}>
                    <Text style={[styles.statusTitle, { color: theme.text, fontFamily: theme.fonts.heading }]}>Дякуємо за повідомлення!</Text>
                  </View>
                </View>
              ) : null}
              {status === 'error' ? (
                <View accessibilityRole="alert" style={[styles.status, { backgroundColor: theme.card, borderColor: ERROR_COLOR }]}>
                  <Icon name="alert-circle" size={24} color={ERROR_COLOR} />
                  <View style={styles.statusContent}>
                    <Text style={[styles.statusTitle, { color: theme.text, fontFamily: theme.fonts.heading }]}>Не вдалося надіслати</Text>
                    <Text style={[styles.statusText, { color: theme.text2, fontFamily: theme.fonts.body }]}>Текст збережено у формі. Спробуйте ще раз.</Text>
                  </View>
                </View>
              ) : null}

              <Pressable
                onPress={handleSubmit}
                disabled={isSubmitting}
                accessibilityRole="button"
                accessibilityState={{ disabled: isSubmitting, busy: isSubmitting }}
                style={({ pressed }) => [styles.submitButton, { backgroundColor: theme.text, borderColor: theme.border }, {
                  boxShadow: pressed ? '0px 0px 0px transparent' : '3px 3px 0px ' + theme.red,
                  transform: [{ translateX: pressed ? 3 : 0 }, { translateY: pressed ? 3 : 0 }],
                }]}
              >
                {isSubmitting ? <ActivityIndicator size="small" color="#FFFFFF" /> : null}
                <Text style={[styles.submitText, { color: '#FFFFFF', fontFamily: theme.fonts.heading }]}>{isSubmitting ? 'Надсилаємо…' : status === 'error' ? 'Спробувати ще раз' : 'Надіслати'}</Text>
              </Pressable>
              {!selectedCity ? <Pressable onPress={() => navigation.navigate('CitySelect')} accessibilityRole="button" style={styles.chooseCity}><Text style={[styles.chooseCityText, { color: theme.text, fontFamily: theme.fonts.heading }]}>Обрати місто</Text></Pressable> : null}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0 },
  body: { flex: 1, minHeight: 0 },
  scroll: { flex: 1, minHeight: 0 },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingBottom: 24 },
  intro: { marginHorizontal: 20 },
  section: { marginTop: 20 },
  form: { gap: 16 },
  field: { gap: 6, marginHorizontal: 20 },
  topicField: { gap: 6 },
  topicLabel: { marginHorizontal: 20 },
  topicsScroll: { flexGrow: 0, flexShrink: 0 },
  topics: { paddingHorizontal: 20, gap: 12, paddingBottom: 4 },
  topic: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 44, paddingHorizontal: 12, borderWidth: 2 },
  topicText: { fontSize: 17 },
  stars: { width: '70%', alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8 },
  starButton: { flex: 1, minWidth: 0, minHeight: 44, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 17, lineHeight: 22 },
  input: { borderWidth: 2, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, lineHeight: 22, minHeight: 48, ...Platform.select({ web: { outlineStyle: 'none', borderRadius: 0 } }) },
  messageInput: { minHeight: 168 },
  messageLabel: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  counter: { fontSize: 12, lineHeight: 18 },
  errorText: { color: ERROR_COLOR, fontSize: 14, lineHeight: 20 },
  status: { marginHorizontal: 20, borderWidth: 2, padding: 12, flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  statusContent: { flex: 1, minWidth: 0 },
  statusTitle: { fontSize: 20, lineHeight: 24 },
  statusText: { fontSize: 14, lineHeight: 20, marginTop: 4 },
  submitButton: { marginHorizontal: 20, minHeight: 48, borderWidth: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 10 },
  submitText: { fontSize: 19, lineHeight: 24 },
  chooseCity: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  chooseCityText: { fontSize: 17 },
});
