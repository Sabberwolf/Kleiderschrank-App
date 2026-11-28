import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { ActionSheetHost } from './ActionSheet';
import { useUi } from './styles';

/**
 * Scrollbarer Formular-Container: Tipps auf Buttons funktionieren auch bei offener Tastatur,
 * Eingabefelder werden nicht von der Tastatur verdeckt, und der Inhalt endet nicht unter der
 * System-Navigationsleiste. Bringt außerdem einen eigenen Host für Aktionsmenüs mit, damit
 * diese auch innerhalb eines Modals sichtbar sind.
 */
export function FormScroll({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const ui = useUi();
  return (
    <View style={ui.screen}>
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
      <ActionSheetHost />
    </View>
  );
}
