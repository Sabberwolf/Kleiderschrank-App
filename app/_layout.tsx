import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ClosetProvider, useCloset } from '../src/context/ClosetContext';
import { configureNotificationHandler } from '../src/services/notifications';
import { theme } from '../src/theme';
import { EmptyState } from '../src/ui/EmptyState';
import { ToastProvider } from '../src/ui/Toast';

configureNotificationHandler();

function closeModal() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/');
  }
}

/** iOS-Modals haben von sich aus keinen sichtbaren Schließen-Button. */
function CloseButton() {
  return (
    <Pressable onPress={closeModal} hitSlop={12} accessibilityRole="button">
      <Text style={styles.closeText}>Fertig</Text>
    </Pressable>
  );
}

function modal(title: string) {
  return {
    presentation: 'modal' as const,
    title,
    headerRight: Platform.OS === 'ios' ? () => <CloseButton /> : undefined,
  };
}

function AppNavigator() {
  const { status, reload } = useCloset();

  if (status === 'error') {
    // Bewusst kein Zugriff auf die App: Mit leeren Daten weiterzuarbeiten würde beim
    // nächsten Speichern den vorhandenen Kleiderschrank überschreiben.
    return (
      <View style={styles.errorScreen}>
        <EmptyState
          icon="⚠️"
          title="Daten konnten nicht geladen werden"
          description="Dein Kleiderschrank ist weiterhin gespeichert, konnte aber gerade nicht gelesen werden."
          actionLabel="Erneut versuchen"
          onAction={reload}
        />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.background },
        headerTintColor: theme.colors.text,
        headerTitleStyle: { fontWeight: '700' },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="add-item" options={modal('Kleidungsstück hinzufügen')} />
      <Stack.Screen name="item/[id]" options={modal('Details')} />
      <Stack.Screen name="pick-items" options={modal('Kleidung auswählen')} />
      <Stack.Screen name="create-outfit" options={modal('Outfit erstellen')} />
      <Stack.Screen name="create-trip" options={modal('Reise hinzufügen')} />
      <Stack.Screen name="trip/[id]" options={modal('Reise')} />
      <Stack.Screen name="statistics" options={modal('Statistik')} />
      <Stack.Screen name="laundry-symbols" options={modal('Wäschesymbole erklärt')} />
      <Stack.Screen name="add-wishlist-item" options={modal('Wunsch hinzufügen')} />
      <Stack.Screen name="wishlist-item/[id]" options={modal('Wunsch')} />
      <Stack.Screen name="settings" options={modal('Einstellungen')} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ClosetProvider>
          <ToastProvider>
            <StatusBar style="dark" />
            <AppNavigator />
          </ToastProvider>
        </ClosetProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  errorScreen: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  closeText: {
    color: theme.colors.primary,
    fontSize: theme.font.title,
    fontWeight: '600',
  },
});
