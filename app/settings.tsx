import { useEffect, useState } from 'react';
import { Alert, Linking, Platform, Switch, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { File } from 'expo-file-system';
import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useCloset } from '../src/context/ClosetContext';
import {
  loadAppearancePreference,
  resetAppearancePreference,
  setAppearancePreference,
  type AppearancePreference,
} from '../src/services/appearance';
import {
  applyRestore,
  BackupError,
  createBackupFile,
  discardRestore,
  prepareRestore,
  type BackupSummary,
} from '../src/services/backup';
import {
  clearRemoveBgApiKey,
  getRemoveBgApiKey,
  isValidRemoveBgApiKey,
  maskApiKey,
  setRemoveBgApiKey,
} from '../src/services/settings';
import { makeStyles, useTheme } from '../src/theme';
import { Button } from '../src/ui/Button';
import { FormScroll } from '../src/ui/FormScroll';
import { Icon, type IconName } from '../src/ui/Icon';
import { SegmentedControl } from '../src/ui/SegmentedControl';
import { useUi } from '../src/ui/styles';
import { TextField } from '../src/ui/TextField';
import { useToast } from '../src/ui/Toast';
import { hapticSuccess, hapticWarning } from '../src/utils/haptics';
import { LIMITS } from '../src/utils/validation';

const REMOVE_BG_URL = 'https://www.remove.bg/api';
const BACKUP_MIME_TYPES = ['application/zip', 'application/x-zip-compressed', 'application/octet-stream'];

function describeBackup(summary: BackupSummary): string {
  const date = summary.exportedAt
    ? new Date(summary.exportedAt).toLocaleDateString('de-DE', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    : null;
  return (
    `${date ? `Backup vom ${date}: ` : ''}${summary.items} Kleidungsstücke, ` +
    `${summary.outfits} Outfits, ${summary.trips} Reisen, ${summary.wishlist} Wünsche, ` +
    `${summary.photos} Fotos` +
    (summary.missingPhotos > 0 ? ` (${summary.missingPhotos} Fotos fehlen im Backup)` : '') +
    '.'
  );
}

export default function SettingsScreen() {
  const {
    items,
    outfits,
    trips,
    wishlist,
    wearLog,
    homeCity,
    setHomeCity,
    notificationPrefs,
    setNotificationPrefs,
    replaceAllData,
    clearAllData,
  } = useCloset();
  const showToast = useToast();
  const theme = useTheme();
  const styles = useStyles();
  const ui = useUi();
  const [appearance, setAppearance] = useState<AppearancePreference>('system');
  const [storedKey, setStoredKey] = useState<string | null>(null);
  const [keyInput, setKeyInput] = useState('');
  const [keyError, setKeyError] = useState<string | null>(null);
  const [cityInput, setCityInput] = useState(homeCity);
  const [isClearing, setIsClearing] = useState(false);
  const [backupStatus, setBackupStatus] = useState<string | null>(null);
  const [restoreBusy, setRestoreBusy] = useState(false);

  useEffect(() => {
    let active = true;
    getRemoveBgApiKey().then((key) => {
      if (active) setStoredKey(key);
    });
    loadAppearancePreference().then((preference) => {
      if (active) setAppearance(preference);
    });
    return () => {
      active = false;
    };
  }, []);

  function handleAppearanceChange(preference: AppearancePreference) {
    setAppearance(preference);
    setAppearancePreference(preference);
  }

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

  async function handleCreateBackup() {
    if (backupStatus || restoreBusy) return;
    setBackupStatus('Backup wird erstellt…');
    try {
      const { file, summary } = await createBackupFile(
        { items, outfits, trips, wearLog, wishlist, homeCity },
        (done, total) => setBackupStatus(`Foto ${Math.min(done + 1, total)} von ${total}…`)
      );
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert('Teilen nicht möglich', 'Auf diesem Gerät lässt sich die Datei nicht weitergeben.');
        return;
      }
      await Sharing.shareAsync(file.uri, {
        mimeType: 'application/zip',
        UTI: 'public.zip-archive',
        dialogTitle: 'Backup sichern',
      });
      showToast(`Backup mit ${summary.items} Teilen und ${summary.photos} Fotos erstellt`);
    } catch (error) {
      Alert.alert(
        'Backup fehlgeschlagen',
        error instanceof BackupError ? error.message : 'Das Backup konnte nicht erstellt werden.'
      );
    } finally {
      setBackupStatus(null);
    }
  }

  async function handleRestoreBackup() {
    if (backupStatus || restoreBusy) return;
    let picked: File | null = null;
    try {
      const result = await File.pickFileAsync({ mimeTypes: BACKUP_MIME_TYPES });
      picked = result.canceled ? null : result.result;
    } catch {
      Alert.alert('Fehler', 'Die Datei konnte nicht geöffnet werden.');
      return;
    }
    if (!picked) return;

    setRestoreBusy(true);
    try {
      const prepared = await prepareRestore(picked);
      setRestoreBusy(false);
      Alert.alert(
        'Backup wiederherstellen?',
        `${describeBackup(prepared.summary)}\n\nAlle aktuellen Daten und Fotos auf diesem Gerät werden dadurch ersetzt.`,
        [
          { text: 'Abbrechen', style: 'cancel', onPress: () => discardRestore(prepared) },
          {
            text: 'Ersetzen',
            style: 'destructive',
            onPress: async () => {
              setRestoreBusy(true);
              try {
                await replaceAllData(applyRestore(prepared));
                setCityInput(prepared.content.homeCity);
                hapticSuccess();
                showToast('Backup wiederhergestellt');
              } catch {
                Alert.alert('Fehler', 'Das Backup konnte nicht vollständig eingespielt werden.');
              } finally {
                setRestoreBusy(false);
              }
            },
          },
        ],
        { cancelable: true, onDismiss: () => discardRestore(prepared) }
      );
    } catch (error) {
      setRestoreBusy(false);
      Alert.alert(
        'Wiederherstellen nicht möglich',
        error instanceof BackupError ? error.message : 'Die Backup-Datei konnte nicht gelesen werden.'
      );
    }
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
                    await resetAppearancePreference();
                    showToast('Alle Daten wurden gelöscht', { root: true });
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
      <Section title="Darstellung" icon="contrast">
        <SegmentedControl<AppearancePreference>
          accessibilityLabel="Darstellung"
          value={appearance}
          onChange={handleAppearanceChange}
          options={[
            { value: 'system', label: 'Automatisch' },
            { value: 'light', label: 'Hell' },
            { value: 'dark', label: 'Dunkel' },
          ]}
        />
        <Text style={[ui.hint, styles.hintBelow]}>
          „Automatisch“ folgt der Einstellung deines Geräts.
        </Text>
      </Section>

      <Section title="Wetter-Ort" icon="location">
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

      <Section title="Fotos freistellen" icon="cut">
        <Text style={ui.muted}>
          Optional kann der Hintergrund neuer Kleidungsfotos automatisch entfernt werden. Dafür
          wird jedes neue Foto an den Dienst remove.bg hochgeladen. Ohne Key verlassen deine
          Fotos das Gerät nie.
        </Text>
        {storedKey ? (
          <>
            <View style={styles.keyStatus}>
              <Icon name="checkCircle" size={16} color={theme.colors.successText} />
              <Text style={styles.keyStatusText}>Aktiv · Key {maskApiKey(storedKey)}</Text>
            </View>
            <Button
              label="API-Key entfernen"
              icon="trash"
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
                icon="open"
                variant="secondary"
                size="sm"
                onPress={() => Linking.openURL(REMOVE_BG_URL).catch(() => {})}
                accessibilityHint="Öffnet remove.bg im Browser"
              />
            </View>
          </>
        )}
      </Section>

      <Section title="Benachrichtigungen" icon="notifications">
        <SwitchRow
          label="Reise-Erinnerung"
          detail="Am Vorabend einer Reise ans Packen erinnern"
          value={notificationPrefs.tripReminders}
          onChange={(tripReminders) => setNotificationPrefs({ tripReminders })}
        />
        <View style={styles.divider} />
        <SwitchRow
          label="Wäschekorb voll"
          detail="Hinweis, sobald sich viele Teile angesammelt haben"
          value={notificationPrefs.laundryFull}
          onChange={(laundryFull) => setNotificationPrefs({ laundryFull })}
        />
      </Section>

      <Section title="Backup" icon="archive">
        <Text style={ui.muted}>
          Deine Daten liegen nur auf diesem Gerät. Ein Backup sichert alles samt Fotos in einer
          Datei, die du z. B. in deiner Cloud oder per AirDrop ablegen kannst. Der remove.bg-Key
          ist nicht enthalten.
        </Text>
        {Platform.OS === 'web' ? (
          <Text style={[ui.hint, styles.hintBelow]}>Im Browser nicht verfügbar.</Text>
        ) : (
          <View style={styles.buttonRow}>
            <Button
              label={backupStatus ?? 'Backup erstellen'}
              icon="share"
              size="sm"
              loading={backupStatus !== null}
              disabled={restoreBusy || items.length + wishlist.length + outfits.length === 0}
              onPress={handleCreateBackup}
            />
            <Button
              label={restoreBusy ? 'Wird gelesen…' : 'Wiederherstellen'}
              icon="folderOpen"
              variant="secondary"
              size="sm"
              loading={restoreBusy}
              disabled={backupStatus !== null}
              onPress={handleRestoreBackup}
            />
          </View>
        )}
      </Section>

      <Section title="Datenschutz" icon="shield">
        <Bullet text="Alle Daten und Fotos liegen ausschließlich auf diesem Gerät – es gibt kein Konto und keine Cloud." />
        <Bullet text="Für Wettervorhersagen werden nur Ortsnamen und Reisedaten an Open-Meteo gesendet." />
        <Bullet text="Fotos werden nur dann an remove.bg übertragen, wenn du oben einen API-Key hinterlegt hast." />
      </Section>

      <Section title="Deine Daten" icon="server">
        <Text style={ui.muted}>
          {items.length} Kleidungsstücke · {outfits.length} Outfits · {trips.length} Reisen ·{' '}
          {wishlist.length} Wünsche · {wearLog.length} Trage-Einträge
        </Text>
        <Button
          label={isClearing ? 'Wird gelöscht…' : 'Alle Daten löschen'}
          icon="trash"
          variant="dangerOutline"
          size="sm"
          loading={isClearing}
          onPress={handleClearAll}
          style={styles.inlineButton}
        />
      </Section>

      <Text style={styles.version}>Smardrobes {Constants.expoConfig?.version ?? ''}</Text>
      <Text style={styles.credits}>Symbole: Ionicons (MIT-Lizenz)</Text>
    </FormScroll>
  );
}

function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon: IconName;
  children: React.ReactNode;
}) {
  const theme = useTheme();
  const styles = useStyles();
  const ui = useUi();
  return (
    <View style={styles.section}>
      <View style={[ui.iconRow, styles.sectionTitle]}>
        <Icon name={icon} size={18} color={theme.colors.primaryText} />
        <Text style={ui.sectionTitle} accessibilityRole="header">
          {title}
        </Text>
      </View>
      {children}
    </View>
  );
}

function SwitchRow({
  label,
  detail,
  value,
  onChange,
}: {
  label: string;
  detail: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const theme = useTheme();
  const styles = useStyles();
  const ui = useUi();
  return (
    <View style={styles.switchRow}>
      <View style={styles.switchText}>
        <Text style={styles.switchLabel}>{label}</Text>
        <Text style={ui.hint}>{detail}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ true: theme.colors.primary, false: theme.colors.border }}
        accessibilityLabel={label}
      />
    </View>
  );
}

function Bullet({ text }: { text: string }) {
  const theme = useTheme();
  const styles = useStyles();
  const ui = useUi();
  return (
    <View style={styles.bullet}>
      <View style={styles.bulletIcon}>
        <Icon name="check" size={15} color={theme.colors.successText} />
      </View>
      <Text style={[ui.muted, styles.bulletText]}>{text}</Text>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  section: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  sectionTitle: {
    marginBottom: theme.spacing.sm + 2,
  },
  hintBelow: {
    marginTop: theme.spacing.sm,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    minHeight: 56,
  },
  switchText: {
    flex: 1,
  },
  switchLabel: {
    fontSize: theme.font.body,
    fontWeight: '600',
    color: theme.colors.text,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.successSoft,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 6,
    marginTop: theme.spacing.md,
  },
  keyStatusText: {
    color: theme.colors.successText,
    fontSize: theme.font.small,
    fontWeight: '700',
  },
  bullet: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xs + 2,
  },
  bulletIcon: {
    paddingTop: 2,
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
  credits: {
    textAlign: 'center',
    fontSize: theme.font.caption,
    color: theme.colors.textMuted,
    marginTop: 2,
  },
}));
