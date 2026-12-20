import React, { createContext, useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, AppState, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import request from '../../shared/api/request';
import RaisedPressable from '../../shared/components/RaisedPressable';

const READ_KEY = '@ITStepUserApp:announcements:' + (process.env.EXPO_PUBLIC_CITY_API_URL || '');
const REFRESH_INTERVAL = 60_000;

export const AnnouncementsContext = createContext(null);

export default function AnnouncementsProvider({ children, theme }) {
  const [items, setItems] = useState(null);
  const [readIds, setReadIds] = useState(null);
  const [failed, setFailed] = useState(false);
  const [visible, setVisible] = useState(false);
  const opacity = useRef(new Animated.Value(0)).current;
  const active = useRef(false);
  const inFlight = useRef(false);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setFailed(false);
    try {
      const data = await request('announcements/');
      if (active.current) setItems(data.announcements);
    } catch {
      if (active.current) setFailed(true);
    } finally {
      inFlight.current = false;
    }
  }, []);

  useEffect(() => {
    active.current = true;
    AsyncStorage.getItem(READ_KEY).then(raw => {
      const ids = JSON.parse(raw || '[]');
      if (active.current) setReadIds(Array.isArray(ids) ? ids : []);
    }).catch(() => { if (active.current) setReadIds([]); });

    refresh();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') refresh();
    });
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') refresh();
    }, REFRESH_INTERVAL);
    return () => {
      active.current = false;
      subscription.remove();
      clearInterval(timer);
    };
  }, [refresh]);

  const hasUnread = Boolean(items && readIds && items.some(item => !readIds.includes(item.id)));

  useEffect(() => {
    if (!visible || !hasUnread) return;
    const ids = items.map(item => item.id);
    setReadIds(ids);
    AsyncStorage.setItem(READ_KEY, JSON.stringify(ids)).catch(() => {});
  }, [visible, hasUnread, items]);

  const fadeTo = (toValue, duration) => Animated.timing(opacity, {
    toValue, duration, useNativeDriver: Platform.OS !== 'web',
  });
  const open = () => {
    setVisible(true);
    refresh();
  };
  const close = () => fadeTo(0, 115).start(({ finished }) => {
    if (finished) setVisible(false);
  });
  const heading = { color: theme.text, fontFamily: theme.fonts.heading };
  const body = { color: theme.text2, fontFamily: theme.fonts.body };

  return (
    <AnnouncementsContext.Provider value={{ hasUnread, open }}>
      {children}
      <Modal transparent animationType="none" visible={visible} onShow={() => fadeTo(1, 145).start()} onRequestClose={close}>
        <Animated.View style={[styles.overlay, { opacity }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={close} accessible={false} />
          <View accessibilityViewIsModal style={[styles.panel, { backgroundColor: theme.card, borderColor: theme.border, boxShadow: `4px 4px 0px ${theme.border}` }]}>
            <View style={styles.header}>
              <Text accessibilityRole="header" style={[styles.title, heading]}>Оголошення</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Закрити оголошення" onPress={close} style={styles.close}>
                <MaterialCommunityIcons name="close" size={24} color={theme.text} />
              </Pressable>
            </View>
            {items?.length ? (
              <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
                {items.map(item => (
                  <View key={item.id} style={[styles.item, { borderColor: theme.border }]}>
                    <Text style={[styles.itemTitle, heading]}>{item.title}</Text>
                    <Text style={[styles.message, body]}>{item.message}</Text>
                  </View>
                ))}
              </ScrollView>
            ) : failed ? (
              <View style={styles.state}>
                <Text style={[styles.message, body]}>Не вдалося завантажити оголошення.</Text>
                <RaisedPressable theme={theme} onPress={refresh} accessibilityRole="button" style={styles.retry}>
                  <Text style={[styles.itemTitle, heading]}>Повторити</Text>
                </RaisedPressable>
              </View>
            ) : items === null ? (
              <ActivityIndicator style={styles.state} color={theme.text} accessibilityLabel="Завантаження оголошень" />
            ) : (
              <Text style={[styles.state, styles.message, body]}>Поки немає оголошень.</Text>
            )}
          </View>
        </Animated.View>
      </Modal>
    </AnnouncementsContext.Provider>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: 'rgba(0,0,0,0.34)' },
  panel: { width: '100%', maxWidth: 440, maxHeight: '75%', borderWidth: 2, padding: 16 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { flexShrink: 1, fontSize: 26, lineHeight: 30 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  list: { flexGrow: 0, flexShrink: 1 },
  listContent: { paddingBottom: 4 },
  item: { borderTopWidth: 1, paddingVertical: 12, gap: 4 },
  itemTitle: { fontSize: 19, lineHeight: 24 },
  message: { fontSize: 15, lineHeight: 22 },
  state: { paddingVertical: 12, gap: 12 },
  retry: { alignSelf: 'flex-start', paddingHorizontal: 14 },
});
