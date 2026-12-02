import React, { useContext, useState } from 'react';
import {
    Modal,
    SafeAreaView,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { Feather as Icon } from '@expo/vector-icons';

import AppContext from '../AppContext';
import { EmptyState } from './components/StateViews';

const MONTHS = [
    'Січень',
    'Лютий',
    'Березень',
    'Квітень',
    'Травень',
    'Червень',
    'Липень',
    'Серпень',
    'Вересень',
    'Жовтень',
    'Листопад',
    'Грудень',
];

const WEEK_DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];

const formatDateKey = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
};

const parseDateKey = (value) => {
    if (!value) return null;

    const [year, month, day] = value.split('-').map(Number);

    if (!year || !month || !day) return null;

    const date = new Date(year, month - 1, day);

    if (
        date.getFullYear() !== year ||
        date.getMonth() !== month - 1 ||
        date.getDate() !== day
    ) {
        return null;
    }

    return date;
};

const formatDateDisplay = (value) => {
    const date = parseDateKey(value);

    if (!date) return 'Дата не вказана';

    return [
        String(date.getDate()).padStart(2, '0'),
        String(date.getMonth() + 1).padStart(2, '0'),
        date.getFullYear(),
    ].join('.');
};

const getCalendarDays = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();

    const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    return [
        ...Array(firstWeekday).fill(null),
        ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
    ];
};

export default function DayPlans({ navigation }) {
    const {
        dayPlans = [],
        createDayPlan,
        deleteDayPlan,
        dayPlanStorageError,
        isDarkMode,
        theme,
    } = useContext(AppContext);

    const [title, setTitle] = useState('');
    const [date, setDate] = useState('');

    const [isDatePickerVisible, setIsDatePickerVisible] = useState(false);
    const [calendarMonth, setCalendarMonth] = useState(() => new Date());
    const [planToDelete, setPlanToDelete] = useState(null);

    const handleCreatePlan = () => {
        if (!title.trim() && !date.trim()) {
            Alert.alert(
                'Порожній план',
                'Вкажіть назву плану або дату подорожі.'
            );
            return;
        }

        const newPlan = createDayPlan({
            title,
            date,
        });

        if (!newPlan) {
            Alert.alert('Помилка', 'Не вдалося створити план.');
            return;
        }

        setTitle('');
        setDate('');
    };

    const handleDeletePlan = (plan) => {
        setPlanToDelete(plan);
    };

    const confirmDeletePlan = () => {
        if (!planToDelete) return;

        deleteDayPlan(planToDelete.id);

        setPlanToDelete(null);
    };

    const openDatePicker = () => {
        const selectedDate = parseDateKey(date);

        setCalendarMonth(
            selectedDate || new Date()
        );

        setIsDatePickerVisible(true);
    };

    const selectCalendarDate = (day) => {
        const selectedDate = new Date(
            calendarMonth.getFullYear(),
            calendarMonth.getMonth(),
            day
        );

        setDate(formatDateKey(selectedDate));
        setIsDatePickerVisible(false);
    };

    const calendarDays = getCalendarDays(calendarMonth);

    return (
        <SafeAreaView
            style={[styles.container, { backgroundColor: theme.bg }]}
        >
            <StatusBar
                barStyle={isDarkMode ? 'light-content' : 'dark-content'}
            />

            <View style={[styles.header, { backgroundColor: theme.banner }]}>
                <TouchableOpacity
                    onPress={() => navigation.goBack()}
                    style={styles.backButton}
                    accessibilityRole="button"
                    accessibilityLabel="Назад"
                >
                    <Icon name="chevron-left" size={25} color={theme.bannerText} />
                </TouchableOpacity>

                <Text style={[styles.headerTitle, { color: theme.bannerText }]}>
                    Мої плани
                </Text>

                <View style={{ width: 36 }} />
            </View>

            <ScrollView
                contentContainerStyle={styles.content}
                keyboardShouldPersistTaps="handled"
            >
                <View style={[styles.card, { backgroundColor: theme.card }]}>
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>
                        Створити новий план
                    </Text>

                    <TextInput
                        style={[
                            styles.input,
                            {
                                backgroundColor: theme.bg,
                                color: theme.text,
                                borderColor: theme.text2,
                            },
                        ]}
                        placeholder="Назва подорожі..."
                        placeholderTextColor={theme.text2}
                        value={title}
                        onChangeText={setTitle}
                        maxLength={60}
                    />

                    <View
                        style={[
                            styles.dateField,
                            {
                                backgroundColor: theme.bg,
                                borderColor: theme.text2,
                            },
                        ]}
                    >
                        <TouchableOpacity
                            style={styles.datePickerButton}
                            onPress={openDatePicker}
                            activeOpacity={0.7}
                            accessibilityRole="button"
                            accessibilityLabel="Вибрати дату подорожі"
                        >
                            <Icon name="calendar" size={19} color={theme.accent} />

                            <Text
                                style={[
                                    styles.datePickerText,
                                    { color: date ? theme.text : theme.text2 },
                                ]}
                            >
                                {date
                                    ? formatDateDisplay(date)
                                    : 'Оберіть дату подорожі (необов’язково)'}
                            </Text>

                            <Icon name="chevron-down" size={19} color={theme.text2} />
                        </TouchableOpacity>

                        {date ? (
                            <TouchableOpacity
                                onPress={() => setDate('')}
                                style={styles.clearDateButton}
                                accessibilityRole="button"
                                accessibilityLabel="Очистити дату"
                            >
                                <Icon name="x-circle" size={19} color={theme.text2} />
                            </TouchableOpacity>
                        ) : null}
                    </View>

                    <TouchableOpacity
                        onPress={handleCreatePlan}
                        style={[styles.createButton, { backgroundColor: theme.accent }]}
                        accessibilityRole="button"
                    >
                        <Icon name="plus" size={19} color={theme.favBtnText} />

                        <Text style={[styles.createButtonText, { color: theme.favBtnText }]}>
                            Створити план
                        </Text>
                    </TouchableOpacity>
                </View>

                {dayPlanStorageError ? (
                    <View style={[styles.warning, { backgroundColor: theme.card }]}>
                        <Icon name="alert-circle" size={20} color="#ef4444" />
                        <Text style={[styles.warningText, { color: theme.text }]}>
                            Не вдалося зберегти або завантажити плани.
                            Перевірте доступність локального сховища.
                        </Text>
                    </View>
                ) : null}

                <Text style={[styles.sectionTitle, styles.listTitle, { color: theme.text }]}>
                    Ваші подорожі ({dayPlans.length})
                </Text>

                {dayPlans.length === 0 ? (
                    <EmptyState
                        message="У вас поки немає планів. Створіть свій перший план подорожі!"
                        theme={theme}
                        framed={false}
                    />
                ) : (
                    dayPlans.map((plan) => (
                        <View
                            key={plan.id}
                            style={[styles.planCard, { backgroundColor: theme.card }]}
                        >
                            <TouchableOpacity
                                style={styles.planMain}
                                onPress={() =>
                                    navigation.navigate('DayPlan', { planId: plan.id })
                                }
                                activeOpacity={0.75}
                                accessibilityRole="button"
                                accessibilityLabel={`Відкрити план ${plan.title}`}
                            >
                                <View
                                    style={[
                                        styles.planIcon,
                                        { backgroundColor: theme.bg },
                                    ]}
                                >
                                    <Icon name="map" size={23} color={theme.accent} />
                                </View>

                                <View style={styles.planInfo}>
                                    <Text
                                        style={[styles.planTitle, { color: theme.text }]}
                                        numberOfLines={2}
                                    >
                                        {plan.title}
                                    </Text>

                                    <Text style={[styles.planSubtitle, { color: theme.text2 }]}>
                                        {formatDateDisplay(plan.date)}
                                    </Text>

                                    <Text style={[styles.planSubtitle, { color: theme.text2 }]}>
                                        {plan.stops.length}{' '}
                                        {plan.stops.length === 1
                                            ? 'місце'
                                            : 'місць'}
                                    </Text>
                                </View>

                                <Icon name="chevron-right" size={22} color={theme.text2} />
                            </TouchableOpacity>

                            <View style={[styles.planActions, { borderTopColor: theme.text2 }]}>
                                <TouchableOpacity
                                    onPress={() => handleDeletePlan(plan)}
                                    style={styles.deleteButton}
                                    accessibilityRole="button"
                                    accessibilityLabel={`Видалити план ${plan.title}`}
                                >
                                    <Icon name="trash-2" size={17} color="#ef4444" />
                                    <Text style={styles.deleteText}>Видалити план</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    ))
                )}
            </ScrollView>
            <Modal
                transparent
                animationType="fade"
                visible={isDatePickerVisible}
                onRequestClose={() => setIsDatePickerVisible(false)}
            >
                <View style={styles.calendarOverlay}>
                    <View
                        style={[
                            styles.calendarDialog,
                            { backgroundColor: theme.card },
                        ]}
                    >
                        <Text style={[styles.dialogTitle, { color: theme.text }]}>
                            Оберіть дату подорожі
                        </Text>

                        <View style={styles.calendarHeader}>
                            <TouchableOpacity
                                onPress={() =>
                                    setCalendarMonth((current) =>
                                        new Date(
                                            current.getFullYear(),
                                            current.getMonth() - 1,
                                            1
                                        )
                                    )
                                }
                                style={styles.monthButton}
                            >
                                <Icon name="chevron-left" size={24} color={theme.text} />
                            </TouchableOpacity>

                            <Text style={[styles.monthTitle, { color: theme.text }]}>
                                {MONTHS[calendarMonth.getMonth()]} {calendarMonth.getFullYear()}
                            </Text>

                            <TouchableOpacity
                                onPress={() =>
                                    setCalendarMonth((current) =>
                                        new Date(
                                            current.getFullYear(),
                                            current.getMonth() + 1,
                                            1
                                        )
                                    )
                                }
                                style={styles.monthButton}
                            >
                                <Icon name="chevron-right" size={24} color={theme.text} />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.weekdayRow}>
                            {WEEK_DAYS.map((day) => (
                                <View key={day} style={styles.weekdayCell}>
                                    <Text style={[styles.weekdayText, { color: theme.text2 }]}>
                                        {day}
                                    </Text>
                                </View>
                            ))}
                        </View>

                        <View style={styles.calendarGrid}>
                            {calendarDays.map((day, index) => {
                                if (day === null) {
                                    return (
                                        <View
                                            key={`empty-${index}`}
                                            style={styles.calendarDayCell}
                                        />
                                    );
                                }

                                const selectedDate = formatDateKey(
                                    new Date(
                                        calendarMonth.getFullYear(),
                                        calendarMonth.getMonth(),
                                        day
                                    )
                                );

                                const isSelected = date === selectedDate;

                                return (
                                    <TouchableOpacity
                                        key={selectedDate}
                                        style={[
                                            styles.calendarDayCell,
                                            isSelected && {
                                                backgroundColor: theme.accent,
                                                borderRadius: 22,
                                            },
                                        ]}
                                        onPress={() => selectCalendarDate(day)}
                                        accessibilityRole="button"
                                        accessibilityLabel={`Обрати ${day} ${MONTHS[calendarMonth.getMonth()]} ${calendarMonth.getFullYear()}`}
                                        accessibilityState={{ selected: isSelected }}
                                    >
                                        <Text
                                            style={[
                                                styles.calendarDayText,
                                                {
                                                    color: isSelected
                                                        ? theme.favBtnText
                                                        : theme.text,
                                                },
                                            ]}
                                        >
                                            {day}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>

                        <View style={styles.calendarFooter}>
                            <TouchableOpacity
                                onPress={() => setIsDatePickerVisible(false)}
                                style={styles.calendarFooterButton}
                            >
                                <Text style={[styles.footerText, { color: theme.text2 }]}>
                                    Скасувати
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={() => {
                                    setDate('');
                                    setIsDatePickerVisible(false);
                                }}
                                style={styles.calendarFooterButton}
                            >
                                <Text style={[styles.footerText, { color: theme.text2 }]}>
                                    Очистити дату
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            <Modal
                transparent
                animationType="fade"
                visible={Boolean(planToDelete)}
                onRequestClose={() => setPlanToDelete(null)}
            >
                <View style={styles.modalOverlay}>
                    <View style={[styles.confirmDialog, { backgroundColor: theme.card }]}>
                        <Text style={[styles.dialogTitle, { color: theme.text }]}>
                            Видалити план?
                        </Text>

                        <Text style={[styles.dialogMessage, { color: theme.text2 }]}>
                            Ви впевнені, що хочете видалити
                            {' '}
                            "{planToDelete?.title}"?
                            {'\n'}
                            Усі місця цього плану також будуть видалені з нього.
                        </Text>

                        <View style={styles.dialogActions}>
                            <TouchableOpacity
                                style={[styles.modalButton, styles.cancelButton]}
                                onPress={() => setPlanToDelete(null)}
                                accessibilityRole="button"
                            >
                                <Text style={[styles.cancelButtonText, { color: theme.text }]}>
                                    Скасувати
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.modalButton, styles.deleteConfirmButton]}
                                onPress={confirmDeletePlan}
                                accessibilityRole="button"
                            >
                                <Text style={styles.deleteConfirmText}>
                                    Видалити
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 14,
        paddingHorizontal: 14,
        margin: 12,
        borderRadius: 13,
        elevation: 5,
    },
    backButton: {
        padding: 5,
        width: 36,
    },
    headerTitle: {
        fontSize: 21,
        fontWeight: '700',
    },
    content: {
        paddingBottom: 35,
    },
    card: {
        padding: 17,
        marginHorizontal: 16,
        marginVertical: 10,
        borderRadius: 14,
        elevation: 3,
    },
    sectionTitle: {
        fontSize: 19,
        fontWeight: '700',
        marginBottom: 13,
    },
    input: {
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 13,
        paddingVertical: 12,
        marginBottom: 12,
        fontSize: 15,
    },
    createButton: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 13,
        borderRadius: 10,
        marginTop: 3,
    },
    createButtonText: {
        fontSize: 15,
        fontWeight: '700',
        marginLeft: 8,
    },
    listTitle: {
        marginHorizontal: 18,
        marginTop: 20,
    },
    planCard: {
        marginHorizontal: 16,
        marginVertical: 7,
        padding: 14,
        borderRadius: 13,
        elevation: 3,
    },
    planMain: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    planIcon: {
        width: 45,
        height: 45,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    planInfo: {
        flex: 1,
    },
    planTitle: {
        fontSize: 17,
        fontWeight: '700',
    },
    planSubtitle: {
        fontSize: 13,
        marginTop: 4,
    },
    planActions: {
        borderTopWidth: StyleSheet.hairlineWidth,
        marginTop: 12,
        paddingTop: 10,
        alignItems: 'flex-end',
    },
    deleteButton: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 5,
    },
    deleteText: {
        color: '#ef4444',
        fontSize: 13,
        fontWeight: '600',
        marginLeft: 6,
    },
    warning: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        marginHorizontal: 16,
        borderRadius: 10,
    },
    warningText: {
        flex: 1,
        color: '#ef4444',
        marginLeft: 8,
        fontSize: 13,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },

    confirmDialog: {
        width: '100%',
        maxWidth: 380,
        padding: 22,
        borderRadius: 16,
        elevation: 10,
    },

    dialogTitle: {
        fontSize: 20,
        fontWeight: '700',
        marginBottom: 12,
    },

    dialogMessage: {
        fontSize: 15,
        lineHeight: 23,
        marginBottom: 24,
    },

    dialogActions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 10,
    },

    modalButton: {
        paddingVertical: 11,
        paddingHorizontal: 17,
        borderRadius: 9,
        alignItems: 'center',
        justifyContent: 'center',
    },

    cancelButton: {
        backgroundColor: 'rgba(128, 128, 128, 0.15)',
    },

    deleteConfirmButton: {
        backgroundColor: '#ef4444',
    },

    cancelButtonText: {
        fontWeight: '600',
        fontSize: 14,
    },

    deleteConfirmText: {
        color: '#ffffff',
        fontWeight: '700',
        fontSize: 14,
    },
    dateField: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 10,
        marginBottom: 12,
        minHeight: 48,
        paddingHorizontal: 12,
    },

    datePickerButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 13,
        gap: 10,
    },

    datePickerText: {
        flex: 1,
        fontSize: 15,
    },

    clearDateButton: {
        padding: 8,
    },

    calendarOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },

    calendarDialog: {
        width: '100%',
        maxWidth: 380,
        padding: 18,
        borderRadius: 16,
        elevation: 10,
    },

    calendarHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 18,
    },

    monthButton: {
        padding: 8,
    },

    monthTitle: {
        fontSize: 17,
        fontWeight: '700',
    },

    weekdayRow: {
        flexDirection: 'row',
        marginBottom: 8,
    },

    weekdayCell: {
        width: '14.2857%',
        alignItems: 'center',
        paddingVertical: 8,
    },

    weekdayText: {
        fontSize: 12,
        fontWeight: '600',
    },

    calendarGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },

    calendarDayCell: {
        width: '14.2857%',
        height: 42,
        justifyContent: 'center',
        alignItems: 'center',
    },

    calendarDayText: {
        fontSize: 15,
        fontWeight: '500',
    },

    calendarFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 15,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: 'rgba(128,128,128,0.3)',
        paddingTop: 12,
    },

    calendarFooterButton: {
        padding: 8,
    },

    footerText: {
        fontSize: 13,
        fontWeight: '600',
    },
});