import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, TextInput, View, Pressable } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useCloset } from '../../src/context/ClosetContext';
import { CATEGORIES } from '../../src/data/categories';
import { COLOR_PALETTE } from '../../src/data/colors';
import { getSubcategories } from '../../src/data/subcategories';
import { STYLES } from '../../src/data/styles';
import { CategoryChip } from '../../src/components/CategoryChip';
import { ColorSwatch } from '../../src/components/ColorSwatch';
import { deleteImage, saveImagePermanently } from '../../src/storage/imageStorage';
import { hapticSuccess } from '../../src/utils/haptics';
import { theme } from '../../src/theme';
import {
  getWashUrgency,
  getWearsSinceWash,
  WASH_URGENCY_COLORS,
  WASH_URGENCY_LABELS,
} from '../../src/utils/washUrgency';
import type { ClothingItem } from '../../src/types';

export default function ItemDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { items } = useCloset();
  const item = items.find((it) => it.id === id);

  if (!item) {
    return (
      <View style={styles.centered}>
        <Text style={styles.mutedText}>Dieses Kleidungsstück existiert nicht mehr.</Text>
      </View>
    );
  }

  return <ItemDetailContent item={item} />;
}

function ItemDetailContent({ item }: { item: ClothingItem }) {
  const { updateItem, deleteItem, toggleLaundry, togglePacked, logWear, wearLog } = useCloset();
  const [name, setName] = useState(item.name);
  const [size, setSize] = useState(item.size ?? '');
  const [isChangingPhoto, setIsChangingPhoto] = useState(false);
  const wearCount = wearLog.filter((entry) => entry.itemIds.includes(item.id)).length;
  const wearsSinceWash = getWearsSinceWash(item, wearLog);
  const urgency = getWashUrgency(item, wearLog);

  async function replaceImage(pickerResult: ImagePicker.ImagePickerResult) {
    if (pickerResult.canceled) return;
    setIsChangingPhoto(true);
    try {
      const newUri = await saveImagePermanently(pickerResult.assets[0].uri);
      const oldUri = item.imageUri;
      await updateItem(item.id, { imageUri: newUri });
      deleteImage(oldUri);
    } catch {
      Alert.alert('Fehler', 'Das Foto konnte nicht gespeichert werden.');
    } finally {
      setIsChangingPhoto(false);
    }
  }

  async function pickPhotoFromLibrary() {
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
    await replaceImage(result);
  }

  async function pickPhotoFromCamera() {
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
    await replaceImage(result);
  }

  function handleChangePhoto() {
    Alert.alert('Foto ändern', 'Woher soll das neue Foto kommen?', [
      { text: 'Kamera', onPress: pickPhotoFromCamera },
      { text: 'Fotobibliothek', onPress: pickPhotoFromLibrary },
      { text: 'Abbrechen', style: 'cancel' },
    ]);
  }

  function handleDelete() {
    Alert.alert(
      'Kleidungsstück löschen',
      'Möchtest du dieses Kleidungsstück wirklich dauerhaft löschen?',
      [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: 'Löschen',
          style: 'destructive',
          onPress: async () => {
            await deleteItem(item.id);
            router.back();
          },
        },
      ]
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.imageWrap}>
        <Image source={{ uri: item.imageUri }} style={styles.image} contentFit="cover" />
        <Pressable
          style={styles.changePhotoButton}
          onPress={handleChangePhoto}
          disabled={isChangingPhoto}
        >
          <Text style={styles.changePhotoButtonText}>
            {isChangingPhoto ? 'Speichert…' : '📷 Foto ändern'}
          </Text>
        </Pressable>
      </View>

      <Pressable
        style={styles.wornButton}
        onPress={() => {
          hapticSuccess();
          logWear([item.id]);
        }}
      >
        <Text style={styles.wornButtonText}>
          👕 Heute getragen{wearCount > 0 ? ` · ${wearCount}× getragen` : ''}
        </Text>
      </Pressable>

      <Text style={styles.label}>Name</Text>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        onBlur={() => updateItem(item.id, { name: name.trim() })}
        placeholder="Name des Kleidungsstücks"
        placeholderTextColor={theme.colors.textMuted}
      />

      <Text style={styles.label}>Kategorie</Text>
      <View style={styles.chipRow}>
        {CATEGORIES.map((cat) => (
          <CategoryChip
            key={cat.id}
            label={cat.label}
            icon={cat.icon}
            selected={item.category === cat.id}
            onPress={() => updateItem(item.id, { category: cat.id, subcategory: undefined })}
          />
        ))}
      </View>

      {getSubcategories(item.category).length > 0 && (
        <>
          <Text style={styles.label}>Art</Text>
          <View style={styles.chipRow}>
            {getSubcategories(item.category).map((sub) => (
              <CategoryChip
                key={sub.id}
                label={sub.label}
                selected={item.subcategory === sub.id}
                onPress={() =>
                  updateItem(item.id, {
                    subcategory: item.subcategory === sub.id ? undefined : sub.id,
                  })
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
            selected={item.colorIds.includes(color.id)}
            onPress={() =>
              updateItem(item.id, {
                colorIds: item.colorIds.includes(color.id)
                  ? item.colorIds.filter((c) => c !== color.id)
                  : [...item.colorIds, color.id],
              })
            }
          />
        ))}
      </View>

      <Text style={styles.label}>Stil</Text>
      <View style={styles.chipRow}>
        {STYLES.map((style) => (
          <CategoryChip
            key={style.id}
            label={style.label}
            icon={style.icon}
            selected={item.styles.includes(style.id)}
            onPress={() =>
              updateItem(item.id, {
                styles: item.styles.includes(style.id)
                  ? item.styles.filter((s) => s !== style.id)
                  : [...item.styles, style.id],
              })
            }
          />
        ))}
      </View>

      <Text style={styles.label}>Kleidergröße</Text>
      <TextInput
        style={styles.input}
        value={size}
        onChangeText={setSize}
        onBlur={() => updateItem(item.id, { size: size.trim() || undefined })}
        placeholder="z. B. 38, M"
        placeholderTextColor={theme.colors.textMuted}
      />

      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>🧺 In der Wäsche</Text>
        <Switch
          value={item.inLaundry}
          onValueChange={() => toggleLaundry(item.id)}
          trackColor={{ true: theme.colors.danger }}
        />
      </View>

      {!item.inLaundry && urgency && (
        <View style={styles.urgencyRow}>
          <View style={[styles.urgencyDot, { backgroundColor: WASH_URGENCY_COLORS[urgency] }]} />
          <Text style={styles.urgencyText}>
            {WASH_URGENCY_LABELS[urgency]} · {wearsSinceWash}× getragen seit letzter Wäsche
          </Text>
        </View>
      )}

      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>🧳 Im Urlaubskoffer</Text>
        <Switch
          value={item.packedForTrip}
          onValueChange={() => togglePacked(item.id)}
          trackColor={{ true: theme.colors.travel }}
        />
      </View>

      <Pressable style={styles.deleteButton} onPress={handleDelete}>
        <Text style={styles.deleteButtonText}>Kleidungsstück löschen</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xl,
  },
  mutedText: {
    color: theme.colors.textMuted,
  },
  content: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.xl,
  },
  imageWrap: {
    marginBottom: theme.spacing.md,
  },
  image: {
    width: '100%',
    aspectRatio: 3 / 4,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
  },
  changePhotoButton: {
    position: 'absolute',
    right: theme.spacing.sm,
    bottom: theme.spacing.sm,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  changePhotoButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 13,
  },
  wornButton: {
    alignSelf: 'center',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
  wornButtonText: {
    color: theme.colors.text,
    fontWeight: '600',
    fontSize: 13,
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
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    marginTop: theme.spacing.sm,
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: theme.colors.text,
  },
  urgencyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
    paddingHorizontal: theme.spacing.xs,
  },
  urgencyDot: {
    width: 12,
    height: 12,
    borderRadius: theme.radius.pill,
  },
  urgencyText: {
    fontSize: 12,
    color: theme.colors.textMuted,
  },
  deleteButton: {
    marginTop: theme.spacing.xl,
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
  },
  deleteButtonText: {
    color: theme.colors.danger,
    fontWeight: '600',
    fontSize: 15,
  },
});
