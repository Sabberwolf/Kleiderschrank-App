import { useEffect, useState } from 'react';
import { Alert, Linking, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useCloset } from '../src/context/ClosetContext';
import {
  clearRemoveBgApiKey,
  getRemoveBgApiKey,
  isValidRemoveBgApiKey,
  maskApiKey,
  setRemoveBgApiKey,
} from '../src/services/settings';
import { theme } from '../src/theme';
import { Button } from '../src/ui/Button';
import { FormScroll } from '../src/ui/FormScroll';
import { ui } from '../src/ui/styles';
import { TextField } from '../src/ui/TextField';
import { useToast } from '../src/ui/Toast';
import { hapticSuccess, hapticWarning } from '../src/utils/haptics';
import { LIMITS } from '../src/utils/validation';

const REMOVE_BG_URL = 'https://www.remove.bg/api';

export default function SettingsScreen() {
  const { items, outfits, trips, wishlist, wearLog, homeCity, setHomeCity, clearAllData } =
    useCloset();
  const showToast = useToast();
  const [storedKey, setStoredKey] = useState<string | null>(null);
  const [keyInput, setKeyInput] = useState('');
  const [keyError, setKeyError] = useState<string | null>(null);
  const [cityInput, setCityInput] = useState(homeCity);
  const [isClearing, setIsClearing] = useState(false);

  useEffect(() => {
    let active = true;
    getRemoveBgApiKey().then((key) => {
      if (active) setStoredKey(key);
    });
    return () => {
      active = false;
    };
  }, []);

  async function handleSaveKey() {
    const key = keyInput.trim();
    if (!isValidRemoveBgApiKey(key)) {
      setKeyError('Das sieht nicht nach einem gültigen API-Key aus.');
      hapticWarning();
      return;
    }
    try {
      await setRemoveBgApiKey(key);
      setStoredKey(key);
      setKeyInput('');
      setKeyError(null);
      hapticSuccess();
      showToast('API-Key sicher gespeichert');
    } catch {
      setKeyError('Der Key konnte auf diesem Gerät nicht sicher gespeichert werden.');
    }
  }

  function handleRemoveKey() {
    Alert.alert(
      'API-Key entfernen?',
      'Neue Fotos werden danach wieder unverändert und nur auf deinem Gerät gespeichert.',
      [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: 'Entfernen',
          style: 'destructive',
          onPress: async () => {
            await clearRemoveBgApiKey();
            setStoredKey(null);
            showToast('API-Key entfernt');
          },
        },
      ]
    );
  }

  function handleSaveCity() {
    setHomeCity(cityInput);
    showToast(cityInput.trim() ? 'Ort gespeichert' : 'Ort entfernt');
  }

  function handleClearAll() {
    Alert.alert(
      'Alle Daten löschen?',
      'Kleidungsstücke, Fotos, Outfits, Reisen, Wunschliste, Statistik und der API-Key werden unwiderruflich von diesem Gerät gelöscht.',
      [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: 'Weiter',
          style: 'destructive',
          onPress: () =>
            Alert.alert('Wirklich alles löschen?', 'Das kann nicht rückgängig gemacht werden.', [
              { text: 'Abbrechen', style: 'cancel' },
              {
                text: 'Endgültig löschen',
                style: 'destructive',
                onPress: async () => {
                  setIsClearing(true);
                  try {
                    await clearAllData();
                    showToast('Alle Daten wurden gelöscht');
                    if (router.canGoBack()) router.back();
                  } catch {
                    Alert.alert('Fehler', 'Die Daten konnten nicht vollständig gelöscht werden.');
                  } finally {
                    setIsClearing(false);
                  }
                },
              },
            ]),
        },
      ]
    );
  }

  const cityChanged = cityInput.trim() !== homeCity;

  return (
    <FormScroll>
      <Section title="📍 Wetter-Ort">
        <Text style={ui.muted}>
          Für diesen Ort wird das Wetter von morgen geladen und in den Outfit-Vorschlägen
          berücksichtigt.
        </Text>
        <TextField
          label="Ort"
          value={cityInput}
          onChangeText={setCityInput}
          placeholder="z. B. Köln"
          maxLength={LIMITS.city}
          autoCorrect={false}
          returnKeyType="done"
          onSubmitEditing={handleSaveCity}
        />
        {cityChanged && (
          <Button label="Ort speichern" size="sm" onPress={handleSaveCity} style={styles.inlineButton} />
        )}
      </Section>

      <Section title="✂️ Fotos freistellen">
        <Text style={ui.muted}>
          Optional kann der Hintergrund neuer Kleidungsfotos automatisch entfernt werden. Dafür
          wird jedes neue Foto an den Dienst remove.bg hochgeladen. Ohne Key verlassen deine
          Fotos das Gerät nie.
        </Text>
        {storedKey ? (
          <>
            <View style={styles.keyStatus}>
              <Text style={styles.keyStatusText}>Aktiv · Key {maskApiKey(storedKey)}</Text>
            </View>
            <Button
              label="API-Key entfernen"
              variant="dangerOutline"
              size="sm"
              onPress={handleRemoveKey}
              style={styles.inlineButton}
            />
          </>
        ) : (
          <>
            <TextField
              label="remove.bg API-Key"
              value={keyInput}
              onChangeText={(text) => {
                setKeyInput(text);
                setKeyError(null);
              }}
              placeholder="Key einfügen"
              maxLength={LIMITS.apiKey}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="off"
              spellCheck={false}
              secureTextEntry
              error={keyError}
              hint="Der Key wird verschlüsselt im Schlüsselbund dieses Geräts abgelegt."
            />
            <View style={styles.buttonRow}>
              <Button
                label="Key speichern"
                size="sm"
                onPress={handleSaveKey}
                disabled={keyInput.trim().length === 0}
              />
              <Button
                label="Key erstellen"
                icon="🔗"
                variant="secondary"
                size="sm"
                onPress={() => Linking.openURL(REMOVE_BG_URL).catch(() => {})}
                accessibilityHint="Öffnet remove.bg im Browser"
              />
            </View>
          </>
        )}
      </Section>

      <Section title="🔒 Datenschutz">
        <Bullet text="Alle Daten und Fotos liegen ausschließlich auf diesem Gerät – es gibt kein Konto und keine Cloud." />
        <Bullet text="Für Wettervorhersagen werden nur Ortsnamen und Reisedaten an Open-Meteo gesendet." />
        <Bullet text="Fotos werden nur dann an remove.bg übertragen, wenn du oben einen API-Key hinterlegt hast." />
      </Section>

      <Section title="🗂️ Deine Daten">
        <Text style={ui.muted}>
          {items.length} Kleidungsstücke · {outfits.length} Outfits · {trips.length} Reisen ·{' '}
          {wishlist.length} Wünsche · {wearLog.length} Trage-Einträge
        </Text>
        <Button
          label={isClearing ? 'Wird gelöscht…' : 'Alle Daten löschen'}
          variant="dangerOutline"
          size="sm"
          loading={isClearing}
          onPress={handleClearAll}
          style={styles.inlineButton}
        />
      </Section>

      <Text style={styles.version}>
        Smardrobes {Constants.expoConfig?.version ?? ''}
      </Text>
    </FormScroll>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={[ui.sectionTitle, styles.sectionTitle]} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

function Bullet({ text }: { text: string }) {
  return (
    <View style={styles.bullet}>
      <Text style={styles.bulletDot}>•</Text>
      <Text style={[ui.muted, styles.bulletText]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  sectionTitle: {
    marginBottom: theme.spacing.sm,
  },
  inlineButton: {
    alignSelf: 'flex-start',
    marginTop: theme.spacing.md,
  },
  buttonRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },
  keyStatus: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.successSoft,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 6,
    marginTop: theme.spacing.md,
  },
  keyStatusText: {
    color: theme.colors.success,
    fontSize: theme.font.small,
    fontWeight: '700',
  },
  bullet: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xs + 2,
  },
  bulletDot: {
    color: theme.colors.primary,
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 20,
  },
  bulletText: {
    flex: 1,
  },
  version: {
    textAlign: 'center',
    fontSize: theme.font.caption,
    color: theme.colors.textMuted,
    marginTop: theme.spacing.sm,
  },
});
