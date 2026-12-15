import { useCallback } from 'react';
import { BackHandler, Platform } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

export default function MainScreenBackHandler({ navigation }) {
  useFocusEffect(useCallback(() => {
    if (Platform.OS !== 'android') return undefined;

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      navigation.replace('CitySelect');
      return true;
    });

    return () => subscription.remove();
  }, [navigation]));

  return null;
}
