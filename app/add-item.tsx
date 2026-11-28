import { useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useCloset } from '../src/context/ClosetContext';
import { ItemAttributeFields } from '../src/components/ItemAttributeFields';
import { getRemoveBgApiKey } from '../src/services/settings';
import { saveImagePermanently } from '../src/storage/imageStorage';
import { makeStyles, useTheme } from '../src/theme';
import { Button } from '../src/ui/Button';
import { FormScroll } from '../src/ui/FormScroll';
import { Icon } from '../src/ui/Icon';
import { PhotoPicker } from '../src/ui/PhotoPicker';
import { TextField } from '../src/ui/TextField';
import { hapticSuccess } from '../src/utils/haptics';
import { promptForImage, type PickedImage } from '../src/utils/imagePicker';
import { LIMITS } from '../src/utils/validation';
import type { ClothingCategory, ClothingStyle } from '../src/types';

export default function AddItemScreen() {
  const { addItem } = useCloset();
  const theme = useTheme();
  const styles = useStyles();
  const [image, setImage] = useState<PickedImage | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ClothingCategory>('oberteil');
  const [subcategory, setSubcategory] = useState<string | undefined>(undefined);
  const [colorIds, setColorIds] = useState<string[]>([]);
  const [styleTags, setStyleTags] = useState<ClothingStyle[]>([]);
  const [size, setSize] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [removesBackground, setRemovesBackground] = useState(false);

  useEffect(() => {
    let active = true;
    getRemoveBgApiKey().then((key) => {
      if (active) setRemovesBackground(key !== null);
    });
    return () => {
      active = false;
    };
  }, []);

  async function choosePhoto() {
    const picked = await promptForImage();
    if (picked) setImage(picked);
  }

  async function handleSave() {
    if (isSaving) return;
    if (!image) {
      Alert.alert('Foto fehlt', 'Bitte füge zuerst ein Foto des Kleidungsstücks hinzu.', [
        { text: 'Abbrechen', style: 'cancel' },
        { text: 'Foto hinzufügen', onPress: choosePhoto },
      ]);
      return;
    }
    setIsSaving(true);
    try {
      const permanentUri = await saveImagePermanently(image);
      addItem({
        name,
        imageUri: permanentUri,
        category,
        subcategory,
        colorIds,
        styles: styleTags,
        size,
        inLaundry: false,
      });
      hapticSuccess();
      router.back();
    } catch {
      Alert.alert(
        'Speichern fehlgeschlagen',
        'Das Kleidungsstück konnte nicht gespeichert werden. Bitte versuche es erneut.'
      );
      setIsSaving(false);
    }
  }

  return (
    <FormScroll>
      <PhotoPicker imageUri={image?.uri ?? null} onPress={choosePhoto} busy={isSaving} />
      {removesBackground && (
        <View style={styles.notice}>
          <Icon name="cut" size={16} color={theme.colors.textMuted} />
          <Text style={styles.noticeText}>
            Der Hintergrund wird beim Speichern über remove.bg entfernt – das Foto wird dafür
            hochgeladen.
          </Text>
        </View>
      )}

      <TextField
        label="Name (optional)"
        value={name}
        onChangeText={setName}
        placeholder="z. B. Blaue Lieblingsjeans"
        maxLength={LIMITS.name}
        returnKeyType="done"
      />

      <ItemAttributeFields
        category={category}
        subcategory={subcategory}
        colorIds={colorIds}
        styles={styleTags}
        onChangeCategory={(next) => {
          setCategory(next);
          setSubcategory(undefined);
        }}
        onChangeSubcategory={setSubcategory}
        onChangeColors={setColorIds}
        onChangeStyles={setStyleTags}
      />

      <TextField
        label="Kleidergröße (optional)"
        value={size}
        onChangeText={setSize}
        placeholder="z. B. 38, M"
        maxLength={LIMITS.size}
        autoCapitalize="characters"
        returnKeyType="done"
      />

      <Button
        label={isSaving ? 'Wird gespeichert…' : 'Speichern'}
        onPress={handleSave}
        loading={isSaving}
        style={styles.saveButton}
      />
    </FormScroll>
  );
}

const useStyles = makeStyles((theme) => ({
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm + 4,
  },
  noticeText: {
    flex: 1,
    fontSize: theme.font.caption,
    lineHeight: 17,
    color: theme.colors.textMuted,
  },
  saveButton: {
    marginTop: theme.spacing.xl,
  },
}));
