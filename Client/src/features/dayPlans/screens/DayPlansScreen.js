import { displayPlanTitle } from '../utils/dayPlanUtils';
import { useLanguage } from '../../../core/i18n/LanguageProvider';
import React, {
  useContext,
  useMemo,
  useState,
} from 'react';

import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  Pressable,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather as Icon } from '@expo/vector-icons';

import AppContext from '../../../core/context/AppContext';

import CityHeader from '../../cities/components/CityHeader';
import RaisedPressable from '../../../shared/components/RaisedPressable';
import PageIntro from '../../../shared/components/PageIntro';

import { EmptyState } from '../../../shared/components/StateViews';

import {
  MONTHS,
  WEEK_DAYS,
  formatDateKey,
  parseDateKey,
  formatDateDisplay,
  getCalendarDays,
} from '../utils/dateUtils';

export default function DayPlansScreen({
  navigation
}) {
  const { tr } = useLanguage();
  const {
    dayPlans = [],
    createDayPlan,
    deleteDayPlan,
    planStorage,
    selectedCity,
    theme
  } = useContext(AppContext);
  const styles = useMemo(
    () => createStyles(theme),
    [theme]
  );
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [createError, setCreateError] = useState('');
  const [isDatePickerVisible, setIsDatePickerVisible] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => new Date());
  const [planToDelete, setPlanToDelete] = useState(null);
  const handleCreatePlan = () => {
    if (!title.trim() && !date.trim()) {
      setCreateError(tr('Вкажіть назву плану або дату подорожі.'));
      return;
    }
    const newPlan = createDayPlan({
      title,
      date
    });
    if (!newPlan) {
      setCreateError(tr('Не вдалося створити план.'));
      return;
    }
    setCreateError('');
    setTitle('');
    setDate('');
  };
  const handleDeletePlan = plan => {
    setPlanToDelete(plan);
  };
  const confirmDeletePlan = () => {
    if (!planToDelete) return;
    deleteDayPlan(planToDelete.id);
    setPlanToDelete(null);
  };
  const openDatePicker = () => {
    const selectedDate = parseDateKey(date);
    setCalendarMonth(selectedDate || new Date());
    setIsDatePickerVisible(true);
  };
  const selectCalendarDate = day => {
    const selectedDate = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day);
    setDate(formatDateKey(selectedDate));
    setCreateError('');
    setIsDatePickerVisible(false);
  };
  const calendarDays = getCalendarDays(calendarMonth);
  if (planStorage?.blocked) {
    return (
      <SafeAreaView edges={['top']} style={[styles.container, { backgroundColor: theme.bg }]}>
        <CityHeader city={selectedCity} navigation={navigation} />
      </SafeAreaView>
    );
  }
  return <SafeAreaView edges={['top']} style={[styles.container, {
    backgroundColor: theme.bg
  }]}>


    <CityHeader city={selectedCity} navigation={navigation} />
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      <View style={styles.intro}><PageIntro
        title={tr('МОЇ ПЛАНИ')}
        description={tr('Створіть подорож і зберіть місця для кожного дня.')}
        theme={theme}
      /></View>
      <View style={[styles.card, {
        backgroundColor: theme.card
      }]}>
        <Text style={[styles.sectionTitle, {
          color: theme.text
        }]}>
          {tr('Створити новий план')}
        </Text>

        <TextInput style={[styles.input, {
          backgroundColor: theme.card,
          color: theme.text,
          borderColor: theme.border
        }]} placeholder={tr('Назва подорожі...')} placeholderTextColor={theme.text2} value={title} onChangeText={value => {
          setTitle(value);
          setCreateError('');
        }} maxLength={60} />

        <View style={[styles.dateField, {
          backgroundColor: theme.card,
          borderColor: theme.border
        }]}>
          <Pressable style={styles.datePickerButton} onPress={openDatePicker} accessibilityRole="button" accessibilityLabel={tr('Вибрати дату подорожі')}>
            <Icon name="calendar" size={19} color={theme.red} />

            <Text style={[styles.datePickerText, {
              color: date ? theme.text : theme.text2
            }]}>
              {date ? formatDateDisplay(date) : tr('Дата (необов’язково)')}
            </Text>

            <Icon name="chevron-down" size={19} color={theme.text2} />
          </Pressable>

          {date ? <Pressable onPress={() => setDate('')} style={styles.clearDateButton} accessibilityRole="button" accessibilityLabel={tr('Очистити дату')}>
            <Icon name="x-circle" size={19} color={theme.text2} />
          </Pressable> : null}
        </View>

        <RaisedPressable theme={theme} shadowColor={theme.red} onPress={handleCreatePlan} style={[styles.createButton, {
          backgroundColor: theme.text
        }]} accessibilityRole="button">
          <Icon name="plus" size={19} color={theme.card} />

          <Text style={[styles.createButtonText, {
            color: theme.card
          }]}>
            {tr('Створити план')}
          </Text>
        </RaisedPressable>
        {createError ? (
          <Text accessibilityRole="alert" style={styles.createError}>{createError}</Text>
        ) : null}
      </View>

      {dayPlans.length > 0 && (
        <Text style={[styles.sectionTitle, styles.listTitle, { color: theme.text }]}>
          {tr('Ваші подорожі (')}{dayPlans.length})
        </Text>
      )}

      {dayPlans.length === 0 ? <EmptyState message={tr('У вас поки немає планів. Створіть свій перший план подорожі!')} theme={theme} framed={false} /> : dayPlans.map(plan => <View key={plan.id} style={[styles.planCard, {
        backgroundColor: theme.card
      }]}>
        <Pressable style={styles.planMain} onPress={() => navigation.navigate('PlanDetails', {
          planId: plan.id
        })} accessibilityRole="button" accessibilityLabel={`${tr('Відкрити план')} ${displayPlanTitle(plan, tr)}`}>
          <View style={[styles.planIcon, {
            backgroundColor: theme.card
          }]}>
            <Icon name="map" size={23} color={theme.red} />
          </View>

          <View style={styles.planInfo}>
            <Text style={[styles.planTitle, {
              color: theme.text
            }]}>
              {displayPlanTitle(plan, tr)}
            </Text>

            <Text style={[styles.planSubtitle, {
              color: theme.text2
            }]}>
              {tr(formatDateDisplay(plan.date))}
            </Text>

            <Text style={[styles.planSubtitle, {
              color: theme.text2
            }]}>
              {plan.stops.length}{' '}
              {plan.stops.length === 1 ? tr('місце') : tr('місць')}
            </Text>
          </View>

          <Icon name="chevron-right" size={22} color={theme.text2} />
        </Pressable>

        <View style={[styles.planActions, {
          borderTopColor: theme.text2
        }]}>
          <Pressable onPress={() => handleDeletePlan(plan)} style={styles.deleteButton} accessibilityRole="button" accessibilityLabel={`${tr('Видалити план')} ${displayPlanTitle(plan, tr)}`}>
            <Icon name="trash-2" size={17} color={theme.red} />
            <Text style={styles.deleteText}>{tr('Видалити план')}</Text>
          </Pressable>
        </View>
      </View>)}
    </ScrollView>
    <Modal transparent animationType="fade" visible={isDatePickerVisible} onRequestClose={() => setIsDatePickerVisible(false)}>
      <View style={styles.calendarOverlay}>
        <View style={[styles.calendarDialog, {
          backgroundColor: theme.card
        }]}>
          <Text style={[styles.dialogTitle, {
            color: theme.text
          }]}>
            {tr('Оберіть дату подорожі')}
          </Text>

          <View style={styles.calendarHeader}>
            <Pressable accessibilityRole="button" accessibilityLabel={tr('Попередній місяць')} onPress={() => setCalendarMonth(current => new Date(current.getFullYear(), current.getMonth() - 1, 1))} style={styles.monthButton}>
              <Icon name="chevron-left" size={24} color={theme.text} />
            </Pressable>

            <Text style={[styles.monthTitle, {
              color: theme.text
            }]}>
              {tr(MONTHS[calendarMonth.getMonth()])} {calendarMonth.getFullYear()}
            </Text>

            <Pressable accessibilityRole="button" accessibilityLabel={tr('Наступний місяць')} onPress={() => setCalendarMonth(current => new Date(current.getFullYear(), current.getMonth() + 1, 1))} style={styles.monthButton}>
              <Icon name="chevron-right" size={24} color={theme.text} />
            </Pressable>
          </View>

          <View style={styles.weekdayRow}>
            {WEEK_DAYS.map(day => <View key={day} style={styles.weekdayCell}>
              <Text style={[styles.weekdayText, {
                color: theme.text2
              }]}>
                {tr(day)}
              </Text>
            </View>)}
          </View>

          <View style={styles.calendarGrid}>
            {calendarDays.map((day, index) => {
              if (day === null) {
                return <View key={`empty-${index}`} style={styles.calendarDayCell} />;
              }
              const selectedDate = formatDateKey(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day));
              const isSelected = date === selectedDate;
              return <Pressable key={selectedDate} style={[styles.calendarDayCell, isSelected && {
                backgroundColor: theme.accent,
                borderRadius: 0
              }]} onPress={() => selectCalendarDate(day)} accessibilityRole="button" accessibilityLabel={`${tr('Обрати')} ${day} ${tr(MONTHS[calendarMonth.getMonth()])} ${calendarMonth.getFullYear()}`} accessibilityState={{
                selected: isSelected
              }}>
                <Text style={[styles.calendarDayText, {
                  color: isSelected ? theme.onAccent : theme.text
                }]}>
                  {day}
                </Text>
              </Pressable>;
            })}
          </View>

          <View style={styles.calendarFooter}>
            <Pressable onPress={() => setIsDatePickerVisible(false)} style={styles.calendarFooterButton}>
              <Text style={[styles.footerText, {
                color: theme.text2
              }]}>
                {tr('Скасувати')}
              </Text>
            </Pressable>

            <Pressable onPress={() => {
              setDate('');
              setIsDatePickerVisible(false);
            }} style={styles.calendarFooterButton}>
              <Text style={[styles.footerText, {
                color: theme.text2
              }]}>
                {tr('Очистити дату')}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>

    <Modal transparent animationType="fade" visible={Boolean(planToDelete)} onRequestClose={() => setPlanToDelete(null)}>
      <View style={styles.modalOverlay}>
        <View style={[styles.confirmDialog, {
          backgroundColor: theme.card
        }]}>
          <Text style={[styles.dialogTitle, {
            color: theme.text
          }]}>
            {tr('Видалити план?')}
          </Text>

          <Text style={[styles.dialogMessage, {
            color: theme.text2
          }]}>
            {tr('Ви впевнені, що хочете видалити')}
            {' '}
            "{displayPlanTitle(planToDelete, tr)}"?
            {'\n'}
            {tr('Усі місця цього плану також будуть видалені з нього.')}
          </Text>

          <View style={styles.dialogActions}>
            <RaisedPressable theme={theme} style={[styles.modalButton, styles.cancelButton]} onPress={() => setPlanToDelete(null)} accessibilityRole="button">
              <Text style={[styles.cancelButtonText, {
                color: theme.text
              }]}>
                {tr('Скасувати')}
              </Text>
            </RaisedPressable>

            <RaisedPressable theme={theme} style={[styles.modalButton, styles.deleteConfirmButton]} onPress={confirmDeletePlan} accessibilityRole="button">
              <Text style={styles.deleteConfirmText}>
                {tr('Видалити')}
              </Text>
            </RaisedPressable>
          </View>
        </View>
      </View>
    </Modal>
  </SafeAreaView>;
}

const createStyles = (theme) => StyleSheet.create({
  container: {
    flex: 1
  },
  content: {
    paddingBottom: 35
  },
  card: {
    padding: 14,
    marginLeft: 20,
    marginRight: 24,
    borderRadius: 0,
    borderWidth: 2,
    borderColor: theme.border,
    boxShadow: `4px 4px 0px ${theme.border}`
  },
  sectionTitle: {
    fontSize: 24,
    fontFamily: theme.fonts.heading,
    marginBottom: 16
  },
  input: {
    borderWidth: 2,
    borderRadius: 0,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 48,
    marginBottom: 12,
    fontSize: 15,
    fontFamily: theme.fonts.body
  },
  createButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 13,
    minHeight: 48,
    marginRight: 3,
    marginBottom: 3,
    marginTop: 4
  },
  createButtonText: {
    fontSize: 18,
    fontFamily: theme.fonts.heading,
    marginLeft: 8
  },
  createError: {
    color: theme.text,
    fontFamily: theme.fonts.body,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 12,
  },
  listTitle: {
    marginHorizontal: 20,
    marginTop: 26,
    marginBottom: 12
  },
  planCard: {
    marginLeft: 20,
    marginRight: 24,
    marginBottom: 20,
    padding: 14,
    borderRadius: 0,
    borderWidth: 2,
    borderColor: theme.border,
    boxShadow: `4px 4px 0px ${theme.border}`
  },
  planMain: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  planIcon: {
    width: 45,
    height: 45,
    borderRadius: 0,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12
  },
  planInfo: {
    flex: 1
  },
  planTitle: {
    fontSize: 23,
    lineHeight: 26,
    fontFamily: theme.fonts.heading
  },
  planSubtitle: {
    fontSize: 13,
    marginTop: 4,
    fontFamily: theme.fonts.body
  },
  planActions: {
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 12,
    paddingTop: 10,
    alignItems: 'flex-end'
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 5
  },
  deleteText: {
    color: theme.red,
    fontSize: 13,
    fontFamily: theme.fonts.heading,
    marginLeft: 6
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24
  },
  confirmDialog: {
    width: '100%',
    maxWidth: 380,
    padding: 22,
    borderRadius: 0,
    borderWidth: 2,
    borderColor: theme.border,
    boxShadow: `4px 4px 0px ${theme.border}`
  },
  dialogTitle: {
    fontSize: 20,
    fontFamily: theme.fonts.heading,
    marginBottom: 12
  },
  dialogMessage: {
    fontSize: 15,
    lineHeight: 23,
    marginBottom: 24,
    fontFamily: theme.fonts.body
  },
  dialogActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10
  },
  modalButton: {
    paddingVertical: 11,
    paddingHorizontal: 17,
    borderRadius: 0,
    alignItems: 'center',
    justifyContent: 'center'
  },
  cancelButton: {
    backgroundColor: theme.card
  },
  deleteConfirmButton: {
    backgroundColor: theme.red
  },
  cancelButtonText: {
    fontFamily: theme.fonts.heading,
    fontSize: 18
  },
  deleteConfirmText: {
    color: theme.onRed,
    fontFamily: theme.fonts.heading,
    fontSize: 18
  },
  dateField: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderRadius: 0,
    marginBottom: 12,
    minHeight: 48,
    paddingHorizontal: 12
  },
  datePickerButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    minHeight: 44,
    gap: 8
  },
  datePickerText: {
    flex: 1,
    fontSize: 15,
    fontFamily: theme.fonts.body
  },
  clearDateButton: {
    padding: 8
  },
  calendarOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  calendarDialog: {
    width: '100%',
    maxWidth: 380,
    padding: 14,
    borderRadius: 0,
    borderWidth: 2,
    borderColor: theme.border,
    boxShadow: `4px 4px 0px ${theme.border}`
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18
  },
  monthButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center'
  },
  monthTitle: {
    fontSize: 17,
    fontFamily: theme.fonts.heading
  },
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: 8
  },
  weekdayCell: {
    width: '14.2857%',
    alignItems: 'center',
    paddingVertical: 8
  },
  weekdayText: {
    fontSize: 12,
    fontFamily: theme.fonts.heading
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap'
  },
  calendarDayCell: {
    width: '14.2857%',
    height: 42,
    justifyContent: 'center',
    alignItems: 'center'
  },
  calendarDayText: {
    fontSize: 15,
    fontFamily: theme.fonts.heading
  },
  calendarFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 15,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.border,
    flexWrap: 'wrap',
    paddingTop: 12
  },
  calendarFooterButton: {
    minHeight: 44,
    justifyContent: 'center',
    padding: 6
  },
  footerText: {
    fontSize: 17,
    fontFamily: theme.fonts.heading
  },
  intro: {
    marginHorizontal: 20,
    marginBottom: 18
  }
});
