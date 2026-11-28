import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useCloset } from '../src/context/ClosetContext';
import { CATEGORIES } from '../src/data/categories';
import { CategoryChip } from '../src/components/CategoryChip';
import { copyImagePermanently } from '../src/storage/imageStorage';
import { makeStyles } from '../src/theme';
import { Button } from '../src/ui/Button';
import { FormScroll } from '../src/ui/FormScroll';
import { PhotoPicker } from '../src/ui/PhotoPicker';
import { useUi } from '../src/ui/styles';
import { TextField } from '../src/ui/TextField';
import { hapticSuccess, hapticWarning } from '../src/utils/haptics';
import { promptForImage, type PickedImage } from '../src/utils/imagePicker';
import {
  LIMITS,
  LINK_ERROR,
  normalizeShopUrl,
  parsePrice,
  PRICE_ERROR,
} from '../src/utils/validation';
import type { ClothingCategory } from '../src/types';

export default function AddWishlistItemScreen() {
  const { addWishlistItem } = useCloset();
  const styles = useStyles();
  const ui = useUi();
  const [image, setImage] = useState<PickedImage | null>(null);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [link, setLink] = useState('');
  const [category, setCategory] = useState<ClothingCategory | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  const parsedPrice = parsePrice(price);
  const normalizedLink = normalizeShopUrl(link);
  const nameError = name.trim() ? null : 'Bitte gib einen Namen ein.';
  const priceError = parsedPrice === null ? PRICE_ERROR : null;
  const linkError = normalizedLink === null ? LINK_ERROR : null;

  async function choosePhoto() {
    const picked = await promptForImage();
    if (picked) setImage(picked);
  }

  async function handleSave() {
    if (isSaving) return;
    if (!image) {
      Alert.alert('Foto fehlt', 'Bitte füge zuerst ein Foto deines Wunschs hinzu.', [
        { text: 'Abbrechen', style: 'cancel' },
        { text: 'Foto hinzufügen', onPress: choosePhoto },
      ]);
      return;
    }
    if (nameError || priceError || linkError) {
      setShowErrors(true);
      hapticWarning();
      return;
    }
    setIsSaving(true);
    try {
      const permanentUri = await copyImagePermanently(image);
      addWishlistItem({
        name,
        imageUri: permanentUri,
        price: parsedPrice ?? undefined,
        link: normalizedLink ?? undefined,
        category: category ?? undefined,
      });
      hapticSuccess();
      router.back();
    } catch {
      Alert.alert(
        'Speichern fehlgeschlagen',
        'Der Wunsch konnte nicht gespeichert werden. Bitte versuche es erneut.'
      );
      setIsSaving(false);
    }
  }

  return (
    <FormScroll>
      <PhotoPicker imageUri={image?.uri ?? null} onPress={choosePhoto} busy={isSaving} />

      <TextField
        label="Name"
        value={name}
        onChangeText={setName}
        placeholder="z. B. Beige Wolljacke"
        maxLength={LIMITS.name}
        error={showErrors ? nameError : null}
        returnKeyType="done"
      />

      <TextField
        label="Preis (optional)"
        value={price}
        onChangeText={setPrice}
        placeholder="z. B. 49,99"
        keyboardType="decimal-pad"
        maxLength={12}
        error={showErrors || price.length > 0 ? priceError : null}
      />

      <TextField
        label="Link zum Shop (optional)"
        value={link}
        onChangeText={setLink}
        placeholder="https://…"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        maxLength={LIMITS.link}
        error={showErrors ? linkError : null}
      />

      <Text style={ui.label}>Kategorie (optional)</Text>
      <View style={ui.chipRow}>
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

      <Button
        label={isSaving ? 'Wird gespeichert…' : 'Zur Wunschliste hinzufügen'}
        onPress={handleSave}
        loading={isSaving}
        style={styles.saveButton}
      />
    </FormScroll>
  );
}

const useStyles = makeStyles((theme) => ({
  saveButton: {
    marginTop: theme.spacing.xl,
  },
}));
