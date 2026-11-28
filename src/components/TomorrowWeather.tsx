import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { useCloset } from '../context/ClosetContext';
import type { TomorrowWeatherState } from '../hooks/useTomorrowWeather';
import { makeStyles, shadows, useTheme } from '../theme';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { LIMITS } from '../utils/validation';

/**
 * Wetterkarte für morgen. Der Wetter-Zustand kommt vom Screen, damit Karte und
 * Outfit-Vorschläge dieselbe Abfrage teilen.
 */
export function TomorrowWeather({ state }: { state: TomorrowWeatherState }) {
  const theme = useTheme();
  const styles = useStyles();
  const { homeCity, setHomeCity } = useCloset();
  const [editing, setEditing] = useState(false);
  const [cityInput, setCityInput] = useState('');
  const { weather, loading, error, retry } = state;

  function startEditing() {
    setCityInput(homeCity);
    setEditing(true);
  }

  function handleSaveCity() {
    setHomeCity(cityInput);
    setEditing(false);
  }

  if (editing) {
    return (
      <View style={styles.editCard}>
        <Text style={styles.editLabel}>Für welchen Ort möchtest du das Wetter sehen?</Text>
        <TextInput
          style={styles.input}
          value={cityInput}
          onChangeText={setCityInput}
          placeholder="z. B. Köln"
          placeholderTextColor={theme.colors.textMuted}
          keyboardAppearance={theme.dark ? 'dark' : 'light'}
          accessibilityLabel="Ort"
          maxLength={LIMITS.city}
          autoFocus
          autoCorrect={false}
          returnKeyType="done"
          onSubmitEditing={handleSaveCity}
        />
        <Text style={styles.privacyHint}>
          Der Ortsname wird zur Abfrage an den Wetterdienst Open-Meteo gesendet.
        </Text>
        <View style={styles.editActions}>
          <Button label="Abbrechen" variant="secondary" size="sm" onPress={() => setEditing(false)} />
          <Button label="Speichern" size="sm" onPress={handleSaveCity} />
        </View>
      </View>
    );
  }

  if (!homeCity.trim()) {
    return (
      <Pressable
        style={({ pressed }) => [styles.setupCard, pressed && styles.pressed]}
        onPress={startEditing}
        accessibilityRole="button"
      >
        <Icon name="location" size={26} color={theme.colors.travelText} />
        <View style={styles.cardLeft}>
          <Text style={styles.setupTitle}>Ort festlegen</Text>
          <Text style={styles.setupText}>
            Dann berücksichtigen die Vorschläge das Wetter von morgen.
          </Text>
        </View>
        <Icon name="chevronForward" size={18} color={theme.colors.textMuted} />
      </Pressable>
    );
  }

  const subtitle = loading
    ? 'Wetter wird geladen…'
    : error === 'notfound'
      ? 'Ort nicht gefunden – antippen zum Ändern'
      : error === 'error'
        ? 'Wetter gerade nicht verfügbar'
        : (weather?.label ?? '');

  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      onPress={startEditing}
      accessibilityRole="button"
      accessibilityLabel={`Wetter morgen in ${homeCity}: ${subtitle}${
        weather ? `, ${weather.maxTemp} bis ${weather.minTemp} Grad` : ''
      }`}
      accessibilityHint="Antippen, um den Ort zu ändern"
    >
      <View style={styles.cardLeft}>
        <Text style={styles.title} numberOfLines={1}>
          Morgen in {homeCity}
        </Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        {!loading && error === 'error' && (
          <Pressable onPress={retry} hitSlop={10} accessibilityRole="button">
            <Text style={styles.retry}>Erneut versuchen</Text>
          </Pressable>
        )}
      </View>
      {loading ? (
        <ActivityIndicator color="#FFFFFF" />
      ) : weather ? (
        <View style={styles.cardRight}>
          <Icon name={weather.icon} size={32} color="#FFFFFF" />
          <Text style={styles.temp}>
            {weather.maxTemp}° / {weather.minTemp}°
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
    backgroundColor: theme.colors.travel,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    ...shadows.card,
  },
  pressed: {
    opacity: 0.85,
  },
  cardLeft: {
    flex: 1,
  },
  cardRight: {
    alignItems: 'flex-end',
  },
  title: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: theme.font.body,
  },
  subtitle: {
    color: '#FFFFFF',
    fontSize: theme.font.small,
    marginTop: 2,
  },
  retry: {
    color: '#FFFFFF',
    fontSize: theme.font.small,
    fontWeight: '700',
    textDecorationLine: 'underline',
    marginTop: theme.spacing.xs,
  },
  temp: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: theme.font.body,
    marginTop: 2,
  },
  setupCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    backgroundColor: theme.colors.travelSoft,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  setupTitle: {
    color: theme.colors.text,
    fontSize: theme.font.body,
    fontWeight: '700',
  },
  setupText: {
    color: theme.colors.textMuted,
    fontSize: theme.font.small,
    marginTop: 2,
  },
  editCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  editLabel: {
    fontSize: theme.font.small,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  input: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    minHeight: 48,
    fontSize: theme.font.body,
    color: theme.colors.text,
  },
  privacyHint: {
    marginTop: theme.spacing.xs + 2,
    fontSize: theme.font.caption,
    color: theme.colors.textMuted,
  },
  editActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },
}));
