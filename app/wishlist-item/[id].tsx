import { useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useCloset } from '../../src/context/ClosetContext';
import { CATEGORIES } from '../../src/data/categories';
import { CategoryChip } from '../../src/components/CategoryChip';
import { copyImagePermanently, deleteImage } from '../../src/storage/imageStorage';
import { hapticSuccess } from '../../src/utils/haptics';
import { theme } from '../../src/theme';
import type { ClothingCategory, WishlistItem } from '../../src/types';

export default function WishlistItemDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { wishlist } = useCloset();
  const item = wishlist.find((it) => it.id === id);

  if (!item) {
    return (
      <View style={styles.centered}>
        <Text style={styles.mutedText}>Dieser Wunsch existiert nicht mehr.</Text>
      </View>
    );
  }

  return <WishlistItemDetailContent item={item} />;
}

function WishlistItemDetailContent({ item }: { item: WishlistItem }) {
  const { updateWishlistItem, deleteWishlistItem, buyWishlistItem } = useCloset();
  const [name, setName] = useState(item.name);
  const [price, setPrice] = useState(item.price !== undefined ? String(item.price) : '');
  const [link, setLink] = useState(item.link ?? '');
  const [isChangingPhoto, setIsChangingPhoto] = useState(false);

  async function replaceImage(pickerResult: ImagePicker.ImagePickerResult) {
    if (pickerResult.canceled) return;
    setIsChangingPhoto(true);
    try {
      const newUri = await copyImagePermanently(pickerResult.assets[0].uri);
      const oldUri = item.imageUri;
      await updateWishlistItem(item.id, { imageUri: newUri });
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

  function handleOpenLink() {
    if (!item.link) return;
    const url = /^https?:\/\//i.test(item.link) ? item.link : `https://${item.link}`;
    Linking.openURL(url).catch(() =>
      Alert.alert('Fehler', 'Der Link konnte nicht geöffnet werden.')
    );
  }

  function handleBuy() {
    Alert.alert(
      'Als gekauft markieren',
      `"${item.name}" wird von der Wunschliste in deinen Kleiderschrank verschoben.`,
      [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: 'Gekauft',
          onPress: async () => {
            hapticSuccess();
            await buyWishlistItem(item.id);
            router.back();
          },
        },
      ]
    );
  }

  function handleDelete() {
    Alert.alert('Von Wunschliste entfernen', `"${item.name}" wirklich entfernen?`, [
      { text: 'Abbrechen', style: 'cancel' },
      {
        text: 'Entfernen',
        style: 'destructive',
        onPress: async () => {
          await deleteWishlistItem(item.id);
          router.back();
        },
      },
    ]);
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

      <Pressable style={styles.buyButton} onPress={handleBuy}>
        <Text style={styles.buyButtonText}>🛒 Als gekauft markieren</Text>
      </Pressable>

      <Text style={styles.label}>Name</Text>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        onBlur={() => updateWishlistItem(item.id, { name: name.trim() || item.name })}
        placeholder="Name des Kleidungsstücks"
        placeholderTextColor={theme.colors.textMuted}
      />

      <Text style={styles.label}>Preis</Text>
      <TextInput
        style={styles.input}
        value={price}
        onChangeText={setPrice}
        onBlur={() => {
          const parsed = price.trim() ? Number(price.trim().replace(',', '.')) : undefined;
          updateWishlistItem(item.id, {
            price: parsed !== undefined && !Number.isNaN(parsed) ? parsed : undefined,
          });
        }}
        placeholder="z. B. 49,99"
        placeholderTextColor={theme.colors.textMuted}
        keyboardType="decimal-pad"
      />

      <Text style={styles.label}>Link zum Shop</Text>
      <TextInput
        style={styles.input}
        value={link}
        onChangeText={setLink}
        onBlur={() => updateWishlistItem(item.id, { link: link.trim() || undefined })}
        placeholder="https://…"
        placeholderTextColor={theme.colors.textMuted}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
      />
      {item.link ? (
        <Pressable onPress={handleOpenLink}>
          <Text style={styles.linkText} numberOfLines={1}>
            🔗 {item.link}
          </Text>
        </Pressable>
      ) : null}

      <Text style={styles.label}>Kategorie</Text>
      <View style={styles.chipRow}>
        {CATEGORIES.map((cat: { id: ClothingCategory; label: string; icon: string }) => (
          <CategoryChip
            key={cat.id}
            label={cat.label}
            icon={cat.icon}
            selected={item.category === cat.id}
            onPress={() =>
              updateWishlistItem(item.id, {
                category: item.category === cat.id ? undefined : cat.id,
              })
            }
          />
        ))}
      </View>

      <Pressable style={styles.deleteButton} onPress={handleDelete}>
        <Text style={styles.deleteButtonText}>Von Wunschliste entfernen</Text>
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
  buyButton: {
    backgroundColor: theme.colors.success,
    borderRadius: theme.radius.pill,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  buyButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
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
  linkText: {
    color: theme.colors.primary,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: theme.spacing.sm,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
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
