import { displayPlanTitle } from '../utils/dayPlanUtils';
import { useLanguage } from '../../../core/i18n/LanguageProvider';
import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather as Icon } from '@expo/vector-icons';
import RaisedPressable from '../../../shared/components/RaisedPressable';

const formatPlanDate = value => {
  if (!value) return 'Дата не вказана';
  const [year, month, day] = value.split('-');
  return year && month && day ? `${day}.${month}.${year}` : value;
};

export default function PlanPickerModal({ visible, plans = [], city, place, theme, onClose, onSelect, onCreatePlan }) {
  const { tr } = useLanguage();
  const placeId = place?.id ?? place?.placeId;
  const heading = { color: theme.text, fontFamily: theme.fonts.heading };
  const body = { color: theme.text2, fontFamily: theme.fonts.body };
  const isPlaceInPlan = plan => plan.stops.some(stop => stop.city === city && String(stop.placeId) === String(placeId));
  const handleSelect = plan => {
    if (isPlaceInPlan(plan)) return;
    if (onSelect(plan.id)) onClose();
  };

  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View accessibilityViewIsModal style={[styles.container, { backgroundColor: theme.card, borderColor: theme.border, boxShadow: `4px 4px 0px ${theme.border}` }]}>
          <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
            <View style={styles.header}>
              <View style={styles.headerInfo}>
                <Text accessibilityRole="header" style={[styles.title, heading]}>{tr('Додати до плану')}</Text>
                <Text style={[styles.subtitle, body]}>{place?.name || place?.title || tr('Вибране місце')}</Text>
              </View>
              <Pressable onPress={onClose} style={styles.closeButton} accessibilityRole="button" accessibilityLabel={tr('Закрити')}>
                <Icon name="x" size={23} color={theme.text} />
              </Pressable>
            </View>
            {plans.length === 0 ? <View style={styles.empty}>
              <Icon name="calendar" size={32} color={theme.text} />
              <Text style={[styles.emptyTitle, heading]}>{tr('У вас ще немає планів')}</Text>
              <Text style={[styles.emptyText, body]}>{tr('Спочатку створіть план подорожі, щоб додати до нього це місце.')}</Text>
              {onCreatePlan ? <RaisedPressable theme={theme} shadowColor={theme.red} onPress={onCreatePlan} accessibilityRole="button" style={[styles.createButton, { backgroundColor: theme.text }]}>
                <Text style={[styles.buttonText, { color: theme.card, fontFamily: theme.fonts.heading }]}>{tr('Створити план')}</Text>
              </RaisedPressable> : null}
            </View> : <View style={styles.options}>
              {plans.map(plan => {
                const alreadyAdded = isPlaceInPlan(plan);
                return <RaisedPressable
                  key={plan.id} theme={theme}
                  onPress={() => handleSelect(plan)} disabled={alreadyAdded}
                  accessibilityRole="button" accessibilityState={{ disabled: alreadyAdded }}
                  accessibilityLabel={`${displayPlanTitle(plan, tr)}${alreadyAdded ? tr('. Уже додано до цього плану') : ''}`}
                  style={styles.planItem}
                >
                  <Icon name={alreadyAdded ? 'check-circle' : 'map'} size={23} color={theme.text} />
                  <View style={styles.planInfo}>
                    <Text style={[styles.planTitle, heading]}>{displayPlanTitle(plan, tr)}</Text>
                    <Text style={[styles.planMeta, body]}>{tr(formatPlanDate(plan.date))} · {plan.stops.length} {plan.stops.length === 1 ? tr('місце') : tr('місць')}</Text>
                    {alreadyAdded ? <Text style={[styles.addedText, heading]}>{tr('Уже додано до цього плану')}</Text> : null}
                  </View>
                  {!alreadyAdded ? <Icon name="plus" size={22} color={theme.text} /> : null}
                </RaisedPressable>;
              })}
            </View>}
          </ScrollView>
          <Pressable onPress={onClose} style={styles.cancelButton} accessibilityRole="button">
            <Text style={[styles.buttonText, heading]}>{tr('Скасувати')}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  container: { width: '100%', maxWidth: 420, maxHeight: '80%', padding: 16, borderWidth: 2 },
  header: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 20, gap: 8 },
  headerInfo: { flex: 1, minWidth: 0 },
  title: { fontSize: 26, lineHeight: 30 },
  subtitle: { fontSize: 14, lineHeight: 20, marginTop: 4 },
  closeButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  list: { flexGrow: 0 },
  listContent: { paddingRight: 4, paddingBottom: 4 },
  options: { gap: 12 },
  planItem: { flexDirection: 'row', padding: 12, gap: 10 },
  planInfo: { flex: 1, minWidth: 0 },
  planTitle: { fontSize: 20, lineHeight: 24 },
  planMeta: { fontSize: 13, lineHeight: 18, marginTop: 4 },
  addedText: { fontSize: 14, marginTop: 4 },
  empty: { alignItems: 'center', paddingVertical: 12 },
  emptyTitle: { fontSize: 22, marginTop: 12, textAlign: 'center' },
  emptyText: { fontSize: 14, lineHeight: 20, textAlign: 'center', marginTop: 8, marginBottom: 16 },
  createButton: { paddingHorizontal: 20 },
  buttonText: { fontSize: 18, textAlign: 'center', flexShrink: 1 },
  cancelButton: { alignItems: 'center', justifyContent: 'center', minHeight: 44, marginTop: 16 },
});
