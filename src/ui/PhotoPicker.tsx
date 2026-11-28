import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { theme } from '../theme';

interface Props {
  imageUri: string | null;
  onPress: () => void;
  /** Zeigt eine Lade-Überlagerung, solange das Foto gespeichert wird. */
  busy?: boolean;
}

/** Großes Foto-Feld: leer als Einladung zum Hinzufügen, gefüllt mit "Foto ändern". */
export function PhotoPicker({ imageUri, onPress, busy = false }: Props) {
  return (
    <Pressable
      style={({ pressed }) => [styles.frame, !imageUri && styles.frameEmpty, pressed && styles.pressed]}
      onPress={onPress}
      disabled={busy}
      accessibilityRole="button"
      accessibilityLabel={imageUri ? 'Foto ändern' : 'Foto hinzufügen'}
      accessibilityState={{ busy }}
    >
      {imageUri ? (
        <>
          <Image
            source={{ uri: imageUri }}
            style={styles.image}
            contentFit="cover"
            transition={150}
            accessibilityIgnoresInvertColors
          />
          <View style={styles.changeBadge}>
            <Text style={styles.changeBadgeText}>📷 Foto ändern</Text>
          </View>
        </>
      ) : (
        <View style={styles.placeholder}>
          <Text style={styles.placeholderIcon}>📷</Text>
          <Text style={styles.placeholderTitle}>Foto hinzufügen</Text>
          <Text style={styles.placeholderHint}>Kamera oder Fotobibliothek</Text>
        </View>
      )}
      {busy && (
        <View style={styles.busyOverlay}>
          <ActivityIndicator size="large" color="#FFFFFF" />
          <Text style={styles.busyText}>Foto wird gespeichert…</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  frame: {
    alignSelf: 'center',
    width: '62%',
    aspectRatio: 3 / 4,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    backgroundColor: theme.colors.surface,
  },
  frameEmpty: {
    borderWidth: 2,
    borderColor: theme.colors.primary,
    borderStyle: 'dashed',
    backgroundColor: theme.colors.primarySoft,
  },
  pressed: {
    opacity: 0.85,
  },
  image: {
    width: '100%',
    height: '100%',
    backgroundColor: theme.colors.surfaceMuted,
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.md,
  },
  placeholderIcon: {
    fontSize: 40,
    marginBottom: theme.spacing.sm,
  },
  placeholderTitle: {
    fontSize: theme.font.body,
    fontWeight: '700',
    color: theme.colors.primaryDark,
  },
  placeholderHint: {
    marginTop: 2,
    fontSize: theme.font.caption,
    color: theme.colors.textMuted,
    textAlign: 'center',
  },
  changeBadge: {
    position: 'absolute',
    bottom: theme.spacing.sm,
    alignSelf: 'center',
    backgroundColor: theme.colors.overlay,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 6,
  },
  changeBadgeText: {
    color: '#FFFFFF',
    fontSize: theme.font.caption,
    fontWeight: '700',
  },
  busyOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: theme.colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
  },
  busyText: {
    color: '#FFFFFF',
    fontSize: theme.font.small,
    fontWeight: '600',
  },
});
