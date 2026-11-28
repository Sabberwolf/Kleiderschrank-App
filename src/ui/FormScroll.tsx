import type { ReactNode } from 'react';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../theme';
import { ui } from './styles';

/**
 * Scrollbarer Formular-Container: Tipps auf Buttons funktionieren auch bei offener Tastatur,
 * Eingabefelder werden nicht von der Tastatur verdeckt, und der Inhalt endet nicht unter der
 * System-Navigationsleiste.
 */
export function FormScroll({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={ui.screen}
      contentContainerStyle={[
        ui.formContent,
        { paddingBottom: insets.bottom + theme.spacing.xl * 2 },
      ]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      automaticallyAdjustKeyboardInsets
    >
      {children}
    </ScrollView>
  );
}
