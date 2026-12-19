import 'react-native-gesture-handler';

import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import AppProvider from './src/core/providers/AppProvider';
import LanguageProvider from './src/core/i18n/LanguageProvider';
import RootNavigator from './src/core/navigation/RootNavigator';

export default function App() {
  return (
    <SafeAreaProvider>
      <LanguageProvider>
        <AppProvider>
          <RootNavigator />
        </AppProvider>
      </LanguageProvider>
    </SafeAreaProvider>
  );
}
