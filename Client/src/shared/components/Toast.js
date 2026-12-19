import { useLanguage } from '../../core/i18n/LanguageProvider';
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function Toast({ notice, onDismiss, theme }) {
  const { tr } = useLanguage();
  const progress = useRef(new Animated.Value(0)).current;
  const close = useRef(() => {});
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => { if (active) setReduceMotion(enabled); });
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => { active = false; listener.remove(); };
  }, []);

  useEffect(() => {
    if (!notice) return undefined;
    progress.setValue(0);
    const hide = () => Animated.timing(progress, { toValue: 0, duration: reduceMotion ? 0 : 160, useNativeDriver: Platform.OS !== 'web' }).start(({ finished }) => { if (finished) onDismiss(notice.id); });
    close.current = hide;
    Animated.timing(progress, { toValue: 1, duration: reduceMotion ? 0 : 200, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start();
    AccessibilityInfo.announceForAccessibility(tr(notice.message));
    const timer = setTimeout(hide, notice.kind === 'success' ? 4500 : 6500);
    return () => { clearTimeout(timer); progress.stopAnimation(); };
  }, [notice, onDismiss, progress, reduceMotion, tr]);

  if (!notice) return null;
  const error = notice.kind === 'error';
  return (
    <View style={styles.overlay}>
      <Animated.View accessibilityRole={error ? 'alert' : undefined} accessibilityLiveRegion="polite" style={[styles.toast, {
        backgroundColor: theme.dark ? theme.card : theme.text, borderColor: theme.border, boxShadow: `3px 3px 0px ${error ? theme.red : theme.accent}`,
        opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) }],
      }]}>
        <MaterialCommunityIcons name={error ? 'alert-circle-outline' : 'check-circle-outline'} size={23} color={error ? theme.red : theme.accent} />
        <Text style={[styles.message, { color: theme.dark ? theme.text : theme.card, fontFamily: theme.fonts.body }]}>{tr(notice.message)}</Text>
        <Pressable onPress={() => close.current()} accessibilityRole="button" accessibilityLabel={tr('Закрити повідомлення')} style={styles.close}>
          <MaterialCommunityIcons name="close" size={20} color={theme.dark ? theme.text : theme.card} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { pointerEvents: 'box-none', position: 'absolute', top: 8, left: 0, right: 0, paddingHorizontal: 20, zIndex: 20 },
  toast: { width: '100%', maxWidth: 520, alignSelf: 'center', borderWidth: 2, paddingLeft: 12, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 10 },
  message: { flex: 1, minWidth: 0, fontSize: 14, lineHeight: 20 },
  close: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
