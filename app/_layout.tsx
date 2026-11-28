import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ClosetProvider } from '../src/context/ClosetContext';
import { configureNotificationHandler } from '../src/services/notifications';
import { theme } from '../src/theme';

configureNotificationHandler();

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ClosetProvider>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: theme.colors.background },
              headerTintColor: theme.colors.text,
              headerShadowVisible: false,
              contentStyle: { backgroundColor: theme.colors.background },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen
              name="add-item"
              options={{ presentation: 'modal', title: 'Kleidungsstück hinzufügen' }}
            />
            <Stack.Screen
              name="item/[id]"
              options={{ presentation: 'modal', title: 'Details' }}
            />
            <Stack.Screen
              name="pick-items"
              options={{ presentation: 'modal', title: 'Kleidung auswählen' }}
            />
            <Stack.Screen
              name="create-outfit"
              options={{ presentation: 'modal', title: 'Outfit erstellen' }}
            />
            <Stack.Screen
              name="create-trip"
              options={{ presentation: 'modal', title: 'Reise hinzufügen' }}
            />
            <Stack.Screen
              name="trip/[id]"
              options={{ presentation: 'modal', title: 'Reise' }}
            />
            <Stack.Screen
              name="statistics"
              options={{ presentation: 'modal', title: 'Statistik' }}
            />
            <Stack.Screen
              name="laundry-symbols"
              options={{ presentation: 'modal', title: 'Wäschesymbole erklärt' }}
            />
            <Stack.Screen
              name="add-wishlist-item"
              options={{ presentation: 'modal', title: 'Wunsch hinzufügen' }}
            />
            <Stack.Screen
              name="wishlist-item/[id]"
              options={{ presentation: 'modal', title: 'Wunsch' }}
            />
          </Stack>
        </ClosetProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
