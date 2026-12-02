import React from 'react';
import {
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { Feather as Icon } from '@expo/vector-icons';

const formatPlanDate = (value) => {
    if (!value) return 'Дата не вказана';

    const [year, month, day] = value.split('-');

    if (!year || !month || !day) return value;

    return `${day}.${month}.${year}`;
};

export default function PlanPickerModal({
    visible,
    plans = [],
    city,
    place,
    theme,
    onClose,
    onSelect,
    onCreatePlan,
}) {
    const placeId = place?.id ?? place?.placeId;

    const isPlaceInPlan = (plan) =>
        plan.stops.some(
            (stop) =>
                stop.city === city &&
                String(stop.placeId) === String(placeId)
        );

    const handleSelect = (plan) => {
        if (isPlaceInPlan(plan)) return;

        const added = onSelect(plan.id);

        if (added) {
            onClose();
        }
    };

    return (
        <Modal
            transparent
            animationType="fade"
            visible={visible}
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View style={[styles.container, { backgroundColor: theme.card }]}>
                    <View style={styles.header}>
                        <View style={styles.headerInfo}>
                            <Text style={[styles.title, { color: theme.text }]}>
                                Додати до плану
                            </Text>

                            <Text
                                style={[styles.subtitle, { color: theme.text2 }]}
                                numberOfLines={2}
                            >
                                {place?.name || place?.title || 'Вибране місце'}
                            </Text>
                        </View>

                        <TouchableOpacity
                            onPress={onClose}
                            style={styles.closeButton}
                            accessibilityRole="button"
                            accessibilityLabel="Закрити"
                        >
                            <Icon name="x" size={23} color={theme.text} />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.divider} />

                    {plans.length === 0 ? (
                        <View style={styles.emptyContainer}>
                            <Icon name="calendar" size={38} color={theme.text2} />

                            <Text style={[styles.emptyTitle, { color: theme.text }]}>
                                У вас ще немає планів
                            </Text>

                            <Text style={[styles.emptyText, { color: theme.text2 }]}>
                                Спочатку створіть план подорожі, щоб додати до нього це місце.
                            </Text>

                            {onCreatePlan ? (
                                <TouchableOpacity
                                    onPress={onCreatePlan}
                                    style={[styles.createButton, { backgroundColor: theme.accent }]}
                                    accessibilityRole="button"
                                >
                                    <Text style={[styles.createButtonText, { color: theme.favBtnText }]}>
                                        Створити план
                                    </Text>
                                </TouchableOpacity>
                            ) : null}
                        </View>
                    ) : (
                        <ScrollView
                            style={styles.list}
                            showsVerticalScrollIndicator={false}
                        >
                            {plans.map((plan) => {
                                const alreadyAdded = isPlaceInPlan(plan);

                                return (
                                    <TouchableOpacity
                                        key={plan.id}
                                        onPress={() => handleSelect(plan)}
                                        disabled={alreadyAdded}
                                        activeOpacity={0.7}
                                        accessibilityRole="button"
                                        accessibilityState={{ disabled: alreadyAdded }}
                                        style={[
                                            styles.planItem,
                                            {
                                                backgroundColor: theme.bg,
                                                borderColor: theme.text2,
                                                opacity: alreadyAdded ? 0.6 : 1,
                                            },
                                        ]}
                                    >
                                        <View style={styles.planIcon}>
                                            <Icon
                                                name={alreadyAdded ? 'check-circle' : 'map'}
                                                size={23}
                                                color={alreadyAdded ? '#16a34a' : theme.accent}
                                            />
                                        </View>

                                        <View style={styles.planInfo}>
                                            <Text
                                                style={[styles.planTitle, { color: theme.text }]}
                                                numberOfLines={2}
                                            >
                                                {plan.title}
                                            </Text>

                                            <Text style={[styles.planMeta, { color: theme.text2 }]}>
                                                {formatPlanDate(plan.date)} · {plan.stops.length}{' '}
                                                {plan.stops.length === 1 ? 'місце' : 'місць'}
                                            </Text>

                                            {alreadyAdded ? (
                                                <Text style={styles.addedText}>
                                                    Уже додано до цього плану
                                                </Text>
                                            ) : null}
                                        </View>

                                        {!alreadyAdded ? (
                                            <Icon name="plus-circle" size={23} color={theme.accent} />
                                        ) : null}
                                    </TouchableOpacity>
                                );
                            })}
                        </ScrollView>
                    )}

                    <TouchableOpacity
                        onPress={onClose}
                        style={styles.cancelButton}
                        accessibilityRole="button"
                    >
                        <Text style={[styles.cancelText, { color: theme.text2 }]}>
                            Скасувати
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.65)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    container: {
        width: '100%',
        maxWidth: 420,
        maxHeight: '80%',
        borderRadius: 18,
        padding: 18,
        elevation: 10,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    headerInfo: {
        flex: 1,
    },
    title: {
        fontSize: 20,
        fontWeight: '700',
    },
    subtitle: {
        fontSize: 13,
        marginTop: 5,
    },
    closeButton: {
        padding: 7,
    },
    divider: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: '#888888',
        marginVertical: 15,
    },
    list: {
        flexGrow: 0,
    },
    planItem: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: StyleSheet.hairlineWidth,
        borderRadius: 12,
        padding: 13,
        marginBottom: 10,
    },
    planIcon: {
        marginRight: 12,
    },
    planInfo: {
        flex: 1,
        marginRight: 8,
    },
    planTitle: {
        fontSize: 15,
        fontWeight: '700',
    },
    planMeta: {
        fontSize: 12,
        marginTop: 5,
    },
    addedText: {
        color: '#16a34a',
        fontSize: 11,
        fontWeight: '600',
        marginTop: 4,
    },
    emptyContainer: {
        alignItems: 'center',
        paddingVertical: 25,
    },
    emptyTitle: {
        fontSize: 17,
        fontWeight: '700',
        marginTop: 15,
    },
    emptyText: {
        fontSize: 13,
        textAlign: 'center',
        lineHeight: 20,
        marginTop: 8,
        marginBottom: 17,
    },
    createButton: {
        paddingVertical: 11,
        paddingHorizontal: 22,
        borderRadius: 10,
    },
    createButtonText: {
        fontWeight: '700',
    },
    cancelButton: {
        alignItems: 'center',
        paddingVertical: 12,
        marginTop: 7,
    },
    cancelText: {
        fontSize: 14,
        fontWeight: '600',
    },
});