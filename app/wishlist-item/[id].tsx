import { useState } from 'react';
import { Alert, Linking, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useCloset } from '../../src/context/ClosetContext';
import { CATEGORIES } from '../../src/data/categories';
import { CategoryChip } from '../../src/components/CategoryChip';
import { useCommitOnUnmount } from '../../src/hooks/useCommitOnUnmount';
import { copyImagePermanently, deleteImage } from '../../src/storage/imageStorage';
import { makeStyles } from '../../src/theme';
import { Button } from '../../src/ui/Button';
import { EmptyState } from '../../src/ui/EmptyState';
import { FormScroll } from '../../src/ui/FormScroll';
import { PhotoPicker } from '../../src/ui/PhotoPicker';
import { useUi } from '../../src/ui/styles';
import { TextField } from '../../src/ui/TextField';
import { hapticSuccess } from '../../src/utils/haptics';
import { promptForImage } from '../../src/utils/imagePicker';
import {
  formatPriceInput,
  getUrlHost,
  LIMITS,
  LINK_ERROR,
  normalizeShopUrl,
  parsePrice,
  PRICE_ERROR,
} from '../../src/utils/validation';
import type { WishlistItem } from '../../src/types';

export default function WishlistItemDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { wishlist, isLoading } = useCloset();
  const ui = useUi();
  const item = wishlist.find((it) => it.id === id);

  if (isLoading) return null;

  if (!item) {
    return (
      <View style={ui.screen}>
        <EmptyState
          icon="help"
          title="Nicht mehr vorhanden"
          description="Dieser Wunsch existiert nicht mehr."
          actionLabel="Zurück"
          onAction={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        />
      </View>
    );
  }

  return <WishlistItemDetailContent key={item.id} item={item} />;
}

function WishlistItemDetailContent({ item }: { item: WishlistItem }) {
  const { updateWishlistItem, deleteWishlistItem, buyWishlistItem } = useCloset();
  const styles = useStyles();
  const ui = useUi();
  const [name, setName] = useState(item.name);
  const [price, setPrice] = useState(formatPriceInput(item.price));
  const [link, setLink] = useState(item.link ?? '');
  const [isChangingPhoto, setIsChangingPhoto] = useState(false);

  const parsedPrice = parsePrice(price);
  const normalizedLink = normalizeShopUrl(link);

  /** Speichert alle gültigen Eingaben; ungültige bleiben mit Fehlermeldung im Feld stehen. */
  function commitFields() {
    const changes: Partial<WishlistItem> = {};
    if (name.trim() && name.trim() !== item.name) changes.name = name;
    if (parsedPrice !== null && parsedPrice !== item.price) changes.price = parsedPrice;
    if (normalizedLink !== null && normalizedLink !== item.link) changes.link = normalizedLink;
    if (Object.keys(changes).length > 0) updateWishlistItem(item.id, changes);
  }
  useCommitOnUnmount(commitFields);

  async function handleChangePhoto() {
    const pickedUri = await promptForImage('Foto ändern');
    if (!pickedUri) return;
    setIsChangingPhoto(true);
    try {
      const newUri = await copyImagePermanently(pickedUri);
      const oldUri = item.imageUri;
      updateWishlistItem(item.id, { imageUri: newUri });
      deleteImage(oldUri);
    } catch {
      Alert.alert('Fehler', 'Das Foto konnte nicht gespeichert werden.');
    } finally {
      setIsChangingPhoto(false);
    }
  }

  function handleOpenLink() {
    // Nur geprüfte http(s)-Adressen öffnen - niemals ungeprüfte Zeichenketten aus dem Speicher.
    const url = item.link ? normalizeShopUrl(item.link) : null;
    if (!url) {
      Alert.alert('Ungültiger Link', 'Dieser Link kann nicht geöffnet werden.');
      return;
    }
    Linking.openURL(url).catch(() =>
      Alert.alert('Fehler', 'Der Link konnte nicht geöffnet werden.')
    );
  }

  function handleBuy() {
    Alert.alert(
      'Als gekauft markieren',
      `„${item.name}“ wird von der Wunschliste in deinen Kleiderschrank verschoben.`,
      [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: 'Gekauft',
          onPress: () => {
            const newItemId = buyWishlistItem(item.id);
            if (!newItemId) return;
            hapticSuccess();
            // Direkt zum neuen Kleidungsstück, damit Farbe, Art und Größe ergänzt werden können.
            router.replace({ pathname: '/item/[id]', params: { id: newItemId } });
          },
        },
      ]
    );
  }

  function handleDelete() {
    Alert.alert('Von Wunschliste entfernen', `„${item.name}“ wirklich entfernen?`, [
      { text: 'Abbrechen', style: 'cancel' },
      {
        text: 'Entfernen',
        style: 'destructive',
        onPress: () => {
          router.back();
          deleteWishlistItem(item.id);
        },
      },
    ]);
  }

  return (
    <FormScroll>
      <PhotoPicker imageUri={item.imageUri} onPress={handleChangePhoto} busy={isChangingPhoto} />

      <Button
        label="Als gekauft markieren"
        icon="cart"
        variant="success"
        onPress={handleBuy}
        style={styles.buyButton}
      />

      <TextField
        label="Name"
        value={name}
        onChangeText={setName}
        onBlur={commitFields}
        placeholder="Name des Kleidungsstücks"
        maxLength={LIMITS.name}
        error={name.trim() ? null : 'Der Name darf nicht leer sein.'}
        returnKeyType="done"
      />

      <TextField
        label="Preis"
        value={price}
        onChangeText={setPrice}
        onBlur={commitFields}
        placeholder="z. B. 49,99"
        keyboardType="decimal-pad"
        maxLength={12}
        error={parsedPrice === null ? PRICE_ERROR : null}
      />

      <TextField
        label="Link zum Shop"
        value={link}
        onChangeText={setLink}
        onBlur={commitFields}
        placeholder="https://…"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        maxLength={LIMITS.link}
        error={normalizedLink === null ? LINK_ERROR : null}
      />
      {item.link ? (
        <Button
          label={`${getUrlHost(item.link)} öffnen`}
          icon="open"
          variant="secondary"
          size="sm"
          onPress={handleOpenLink}
          accessibilityHint="Öffnet den Shop-Link im Browser"
          style={styles.linkButton}
        />
      ) : null}

      <Text style={ui.label}>Kategorie</Text>
      <View style={ui.chipRow}>
        {CATEGORIES.map((cat) => (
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

      <Button
        label="Von Wunschliste entfernen"
        icon="trash"
        variant="dangerOutline"
        onPress={handleDelete}
        style={styles.deleteButton}
      />
    </FormScroll>
  );
}

const useStyles = makeStyles((theme) => ({
  buyButton: {
    marginTop: theme.spacing.md,
  },
  linkButton: {
    alignSelf: 'flex-start',
    marginTop: theme.spacing.sm,
  },
  deleteButton: {
    marginTop: theme.spacing.xl,
  },
}));
