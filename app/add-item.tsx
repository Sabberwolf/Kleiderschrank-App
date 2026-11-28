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
import { COLOR_PALETTE } from '../src/data/colors';
import { getSubcategories } from '../src/data/subcategories';
import { STYLES } from '../src/data/styles';
import { CategoryChip } from '../src/components/CategoryChip';
import { ColorSwatch } from '../src/components/ColorSwatch';
import { saveImagePermanently } from '../src/storage/imageStorage';
import { theme } from '../src/theme';
import type { ClothingCategory, ClothingStyle } from '../src/types';

export default function AddItemScreen() {
  const { addItem } = useCloset();
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ClothingCategory>('oberteil');
  const [subcategory, setSubcategory] = useState<string | undefined>(undefined);
  const [colorIds, setColorIds] = useState<string[]>([]);
  const [styleTags, setStyleTags] = useState<ClothingStyle[]>([]);
  const [size, setSize] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  function selectCategory(cat: ClothingCategory) {
    setCategory(cat);
    setSubcategory(undefined);
  }

  function toggleColor(id: string) {
    setColorIds((current) =>
      current.includes(id) ? current.filter((c) => c !== id) : [...current, id]
    );
  }

  function toggleStyle(id: ClothingStyle) {
    setStyleTags((current) =>
      current.includes(id) ? current.filter((s) => s !== id) : [...current, id]
    );
  }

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
    setIsSaving(true);
    try {
      const permanentUri = await saveImagePermanently(imageUri);
      await addItem({
        name: name.trim(),
        imageUri: permanentUri,
        category,
        subcategory,
        colorIds,
        styles: styleTags,
        size: size.trim() || undefined,
        inLaundry: false,
        packedForTrip: false,
      });
      router.back();
    } catch (error) {
      Alert.alert('Fehler', 'Das Kleidungsstück konnte nicht gespeichert werden.');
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

      <Text style={styles.label}>Name (optional)</Text>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder="z. B. Blaue Lieblingsjeans"
        placeholderTextColor={theme.colors.textMuted}
      />

      <Text style={styles.label}>Kategorie</Text>
      <View style={styles.chipRow}>
        {CATEGORIES.map((cat) => (
          <CategoryChip
            key={cat.id}
            label={cat.label}
            icon={cat.icon}
            selected={category === cat.id}
            onPress={() => selectCategory(cat.id)}
          />
        ))}
      </View>

      {getSubcategories(category).length > 0 && (
        <>
          <Text style={styles.label}>Art</Text>
          <View style={styles.chipRow}>
            {getSubcategories(category).map((sub) => (
              <CategoryChip
                key={sub.id}
                label={sub.label}
                selected={subcategory === sub.id}
                onPress={() =>
                  setSubcategory((current) => (current === sub.id ? undefined : sub.id))
                }
              />
            ))}
          </View>
        </>
      )}

      <Text style={styles.label}>Farbe(n)</Text>
      <View style={styles.colorRow}>
        {COLOR_PALETTE.map((color) => (
          <ColorSwatch
            key={color.id}
            color={color}
            selected={colorIds.includes(color.id)}
            onPress={() => toggleColor(color.id)}
          />
        ))}
      </View>

      <Text style={styles.label}>Stil (optional)</Text>
      <View style={styles.chipRow}>
        {STYLES.map((style) => (
          <CategoryChip
            key={style.id}
            label={style.label}
            icon={style.icon}
            selected={styleTags.includes(style.id)}
            onPress={() => toggleStyle(style.id)}
          />
        ))}
      </View>

      <Text style={styles.label}>Kleidergröße (optional)</Text>
      <TextInput
        style={styles.input}
        value={size}
        onChangeText={setSize}
        placeholder="z. B. 38, M"
        placeholderTextColor={theme.colors.textMuted}
      />

      <Pressable
        style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
        onPress={handleSave}
        disabled={isSaving}
      >
        <Text style={styles.saveButtonText}>
          {isSaving ? 'Speichert…' : 'Speichern'}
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
  colorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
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
