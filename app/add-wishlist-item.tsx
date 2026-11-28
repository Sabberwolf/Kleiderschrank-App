import { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useCloset } from '../src/context/ClosetContext';
import { CATEGORIES } from '../src/data/categories';
import { CategoryChip } from '../src/components/CategoryChip';
import { copyImagePermanently } from '../src/storage/imageStorage';
import { theme } from '../src/theme';
import type { ClothingCategory } from '../src/types';

export default function AddWishlistItemScreen() {
  const { addWishlistItem } = useCloset();
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [link, setLink] = useState('');
  const [category, setCategory] = useState<ClothingCategory | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function pickFromLibrary() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Berechtigung nötig', 'Zugriff auf die Fotobibliothek wird benötigt.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.8,
    });
    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
    }
  }

  async function pickFromCamera() {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Berechtigung nötig', 'Zugriff auf die Kamera wird benötigt.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.8,
    });
    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
    }
  }

  function chooseImageSource() {
    Alert.alert('Foto hinzufügen', 'Woher soll das Foto kommen?', [
      { text: 'Kamera', onPress: pickFromCamera },
      { text: 'Fotobibliothek', onPress: pickFromLibrary },
      { text: 'Abbrechen', style: 'cancel' },
    ]);
  }

  async function handleSave() {
    if (!imageUri) {
      Alert.alert('Foto fehlt', 'Bitte füge zuerst ein Foto des Kleidungsstücks hinzu.');
      return;
    }
    if (!name.trim()) {
      Alert.alert('Name fehlt', 'Bitte gib einen Namen für das Kleidungsstück ein.');
      return;
    }
    setIsSaving(true);
    try {
      const permanentUri = await copyImagePermanently(imageUri);
      const parsedPrice = price.trim() ? Number(price.trim().replace(',', '.')) : undefined;
      await addWishlistItem({
        name: name.trim(),
        imageUri: permanentUri,
        price: parsedPrice !== undefined && !Number.isNaN(parsedPrice) ? parsedPrice : undefined,
        link: link.trim() || undefined,
        category: category ?? undefined,
      });
      router.back();
    } catch (error) {
      Alert.alert('Fehler', 'Der Wunsch konnte nicht gespeichert werden.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Pressable style={styles.imagePicker} onPress={chooseImageSource}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.image} contentFit="cover" />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Text style={styles.imagePlaceholderText}>📷{'\n'}Foto hinzufügen</Text>
          </View>
        )}
      </Pressable>

      <Text style={styles.label}>Name</Text>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder="z. B. Beige Wolljacke von Zara"
        placeholderTextColor={theme.colors.textMuted}
      />

      <Text style={styles.label}>Preis (optional)</Text>
      <TextInput
        style={styles.input}
        value={price}
        onChangeText={setPrice}
        placeholder="z. B. 49,99"
        placeholderTextColor={theme.colors.textMuted}
        keyboardType="decimal-pad"
      />

      <Text style={styles.label}>Link zum Shop (optional)</Text>
      <TextInput
        style={styles.input}
        value={link}
        onChangeText={setLink}
        placeholder="https://…"
        placeholderTextColor={theme.colors.textMuted}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
      />

      <Text style={styles.label}>Kategorie (optional)</Text>
      <View style={styles.chipRow}>
        {CATEGORIES.map((cat) => (
          <CategoryChip
            key={cat.id}
            label={cat.label}
            icon={cat.icon}
            selected={category === cat.id}
            onPress={() => setCategory((current) => (current === cat.id ? null : cat.id))}
          />
        ))}
      </View>

      <Pressable
        style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
        onPress={handleSave}
        disabled={isSaving}
      >
        <Text style={styles.saveButtonText}>
          {isSaving ? 'Speichert…' : 'Zur Wunschliste hinzufügen'}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.xl,
  },
  imagePicker: {
    alignSelf: 'center',
    width: 220,
    height: 280,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.lg,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePlaceholderText: {
    textAlign: 'center',
    color: theme.colors.textMuted,
    fontSize: 15,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  input: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    fontSize: 15,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  saveButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.pill,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    marginTop: theme.spacing.lg,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
});
