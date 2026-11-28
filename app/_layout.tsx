import { useEffect, useMemo } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import {
  DarkTheme,
  DefaultTheme,
  router,
  Stack,
  ThemeProvider as NavigationThemeProvider,
} from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ClosetProvider, useCloset } from '../src/context/ClosetContext';
import { loadAppearancePreference } from '../src/services/appearance';
import { configureNotificationHandler } from '../src/services/notifications';
import { makeStyles, ThemeProvider, useTheme } from '../src/theme';
import { ActionSheetHost } from '../src/ui/ActionSheet';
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
  const styles = useStyles();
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
  const theme = useTheme();
  const styles = useStyles();

  if (status === 'error') {
    // Bewusst kein Zugriff auf die App: Mit leeren Daten weiterzuarbeiten würde beim
    // nächsten Speichern den vorhandenen Kleiderschrank überschreiben.
    return (
      <View style={styles.errorScreen}>
        <EmptyState
          icon="warning"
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
      <Stack.Screen name="quick-add" options={modal('Mehrere Teile hinzufügen')} />
      <Stack.Screen name="item/[id]" options={modal('Details')} />
      <Stack.Screen name="pick-items" options={modal('Kleidung auswählen')} />
      <Stack.Screen name="create-outfit" options={modal('Outfit erstellen')} />
      <Stack.Screen name="create-trip" options={modal('Reise hinzufügen')} />
      <Stack.Screen name="trip/[id]" options={modal('Reise')} />
      <Stack.Screen name="statistics" options={modal('Statistik')} />
      <Stack.Screen name="history" options={modal('Trage-Verlauf')} />
      <Stack.Screen name="laundry-symbols" options={modal('Pflegesymbole')} />
      <Stack.Screen name="add-wishlist-item" options={modal('Wunsch hinzufügen')} />
      <Stack.Screen name="wishlist-item/[id]" options={modal('Wunsch')} />
      <Stack.Screen name="settings" options={modal('Einstellungen')} />
    </Stack>
  );
}

/** Alles, was das aktive Farbschema kennen muss: Navigation, Statusleiste, Systemhintergrund. */
function ThemedApp() {
  const theme = useTheme();

  useEffect(() => {
    // Verhindert weißes Aufblitzen hinter den Screens (z. B. beim Drehen oder bei Übergängen).
    SystemUI.setBackgroundColorAsync(theme.colors.background).catch(() => {});
  }, [theme]);

  const navigationTheme = useMemo(() => {
    const base = theme.dark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: theme.colors.primaryText,
        background: theme.colors.background,
        card: theme.colors.surface,
        text: theme.colors.text,
        border: theme.colors.border,
        notification: theme.colors.danger,
      },
    };
  }, [theme]);

  return (
    <NavigationThemeProvider value={navigationTheme}>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      <AppNavigator />
      <ActionSheetHost />
    </NavigationThemeProvider>
  );
}

export default function RootLayout() {
  useEffect(() => {
    loadAppearancePreference();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <ClosetProvider>
            <ToastProvider>
              <ThemedApp />
            </ToastProvider>
          </ClosetProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const useStyles = makeStyles((theme) => ({
  errorScreen: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  closeText: {
    color: theme.colors.primaryText,
    fontSize: theme.font.title,
    fontWeight: '600',
  },
}));
