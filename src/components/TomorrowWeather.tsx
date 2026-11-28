import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useCloset } from '../context/ClosetContext';
import { useTomorrowWeather } from '../hooks/useTomorrowWeather';
import { theme } from '../theme';

export function TomorrowWeather() {
  const { homeCity, setHomeCity } = useCloset();
  const [editing, setEditing] = useState(false);
  const [cityInput, setCityInput] = useState(homeCity);
  const { weather, loading, error } = useTomorrowWeather(homeCity);

  async function handleSaveCity() {
    await setHomeCity(cityInput.trim());
    setEditing(false);
  }

  if (editing) {
    return (
      <View style={styles.editCard}>
        <TextInput
          style={styles.input}
          value={cityInput}
          onChangeText={setCityInput}
          placeholder="z. B. Bornheim"
          placeholderTextColor={theme.colors.textMuted}
          autoFocus
          onSubmitEditing={handleSaveCity}
        />
        <Pressable style={styles.saveButton} onPress={handleSaveCity}>
          <Text style={styles.saveButtonText}>Speichern</Text>
        </Pressable>
      </View>
    );
  }

  if (!homeCity.trim()) {
    return (
      <Pressable style={styles.setupCard} onPress={() => setEditing(true)}>
        <Text style={styles.setupText}>📍 Ort festlegen, um das Wetter für morgen zu sehen</Text>
      </Pressable>
    );
  }

  return (
    <Pressable style={styles.card} onPress={() => setEditing(true)}>
      <View style={styles.cardLeft}>
        <Text style={styles.title}>Morgen in {homeCity}</Text>
        {loading && <Text style={styles.subtitle}>Lädt…</Text>}
        {!loading && error === 'notfound' && (
          <Text style={styles.subtitle}>Ort nicht gefunden – antippen zum Ändern</Text>
        )}
        {!loading && error === 'error' && (
          <Text style={styles.subtitle}>Wetter nicht verfügbar</Text>
        )}
        {!loading && !error && weather && <Text style={styles.subtitle}>{weather.label}</Text>}
      </View>
      {!loading && !error && weather && (
        <View style={styles.cardRight}>
          <Text style={styles.icon}>{weather.icon}</Text>
          <Text style={styles.temp}>
            {weather.maxTemp}° / {weather.minTemp}°
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.travel,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  cardLeft: {
    flexShrink: 1,
  },
  cardRight: {
    alignItems: 'flex-end',
  },
  title: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  subtitle: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12,
    marginTop: 2,
  },
  icon: {
    fontSize: 26,
  },
  temp: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
    marginTop: 2,
  },
  setupCard: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  setupText: {
    color: theme.colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  editCard: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
  input: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    fontSize: 15,
    color: theme.colors.text,
  },
  saveButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing.md,
    justifyContent: 'center',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
