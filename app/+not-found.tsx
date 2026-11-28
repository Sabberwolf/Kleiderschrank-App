import { View } from 'react-native';
import { router, Stack } from 'expo-router';
import { EmptyState } from '../src/ui/EmptyState';
import { useUi } from '../src/ui/styles';

/** Wird für unbekannte Adressen angezeigt, z. B. bei einem fehlerhaften Deep Link. */
export default function NotFoundScreen() {
  const ui = useUi();
  return (
    <View style={ui.screen}>
      <Stack.Screen options={{ title: 'Nicht gefunden' }} />
      <EmptyState
        icon="navigate"
        title="Diese Seite gibt es nicht"
        description="Der Link führt ins Leere. Zurück zum Kleiderschrank?"
        actionLabel="Zum Kleiderschrank"
        onAction={() => router.replace('/')}
      />
    </View>
  );
}
