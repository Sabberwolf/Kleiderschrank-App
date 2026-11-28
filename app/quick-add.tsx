import { useEffect, useRef, useState } from 'react';
import { Alert, FlatList, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useCloset } from '../src/context/ClosetContext';
import { CATEGORIES } from '../src/data/categories';
import { CategoryChip } from '../src/components/CategoryChip';
import { getRemoveBgApiKey } from '../src/services/settings';
import { saveImagePermanently } from '../src/storage/imageStorage';
import { makeStyles, useTheme } from '../src/theme';
import { BottomBar } from '../src/ui/BottomBar';
import { Button } from '../src/ui/Button';
import { EmptyState } from '../src/ui/EmptyState';
import { Icon } from '../src/ui/Icon';
import { IconButton } from '../src/ui/IconButton';
import { useUi } from '../src/ui/styles';
import { useToast } from '../src/ui/Toast';
import { hapticSelect, hapticSuccess } from '../src/utils/haptics';
import { takePendingPhotos } from '../src/utils/pendingPhotos';
import {
  MAX_BULK_PHOTOS,
  pickMultipleFromLibrary,
  type PickedImage,
} from '../src/utils/imagePicker';
import type { ClothingCategory, NewClothingItem } from '../src/types';

interface Draft {
  key: string;
  image: PickedImage;
  category: ClothingCategory;
}

/**
 * Schnell-Erfassung: mehrere Fotos auf einmal auswählen, je Foto nur die Kategorie antippen
 * und speichern. Name, Farben und alles Weitere lassen sich später in Ruhe ergänzen.
 */
export default function QuickAddScreen() {
  const { addItems } = useCloset();
  const showToast = useToast();
  const theme = useTheme();
  const styles = useStyles();
  const ui = useUi();
  const nextKey = useRef(0);
  const [drafts, setDrafts] = useState<Draft[]>(() =>
    // Die Fotos wurden schon vor dem Öffnen dieses Screens ausgewählt.
    takePendingPhotos()
      .slice(0, MAX_BULK_PHOTOS)
      .map((image) => ({ key: String(nextKey.current++), image, category: 'oberteil' }))
  );
  const [isPicking, setIsPicking] = useState(false);
  const [saving, setSaving] = useState<{ done: number; total: number } | null>(null);
  const [hasApiKey, setHasApiKey] = useState(false);
  const [removeBackground, setRemoveBackground] = useState(false);

  async function pickPhotos() {
    if (isPicking) return;
    setIsPicking(true);
    try {
      const picked = await pickMultipleFromLibrary();
      setDrafts((current) => {
        const room = MAX_BULK_PHOTOS - current.length;
        const lastCategory = current[current.length - 1]?.category ?? 'oberteil';
        return [
          ...current,
          ...picked.slice(0, Math.max(room, 0)).map((image) => ({
            key: String(nextKey.current++),
            image,
            category: lastCategory,
          })),
        ];
      });
    } finally {
      setIsPicking(false);
    }
  }

  useEffect(() => {
    let active = true;
    getRemoveBgApiKey().then((key) => {
      if (active) setHasApiKey(key !== null);
    });
    return () => {
      active = false;
    };
  }, []);

  function setCategory(key: string, category: ClothingCategory) {
    hapticSelect();
    setDrafts((current) =>
      current.map((draft) => (draft.key === key ? { ...draft, category } : draft))
    );
  }

  function setCategoryForAll(category: ClothingCategory) {
    hapticSelect();
    setDrafts((current) => current.map((draft) => ({ ...draft, category })));
  }

  async function handleSave() {
    if (saving || drafts.length === 0) return;
    setSaving({ done: 0, total: drafts.length });
    const newItems: NewClothingItem[] = [];
    let failed = 0;
    for (let index = 0; index < drafts.length; index++) {
      const draft = drafts[index];
      try {
        const imageUri = await saveImagePermanently(draft.image, { removeBackground });
        newItems.push({
          name: '',
          imageUri,
          category: draft.category,
          colorIds: [],
          styles: [],
          inLaundry: false,
        });
      } catch {
        failed += 1;
      }
      setSaving({ done: index + 1, total: drafts.length });
    }
    addItems(newItems);
    setSaving(null);

    if (newItems.length === 0) {
      Alert.alert('Speichern fehlgeschlagen', 'Die Fotos konnten nicht gespeichert werden.');
      return;
    }
    hapticSuccess();
    showToast(
      `${newItems.length} Teil${newItems.length === 1 ? '' : 'e'} hinzugefügt${
        failed > 0 ? ` (${failed} fehlgeschlagen)` : ''
      } – Details kannst du jederzeit ergänzen`
    );
    router.back();
  }

  if (drafts.length === 0) {
    return (
      <View style={ui.screen}>
        <EmptyState
          icon="images"
          title="Mehrere Teile auf einmal"
          description={`Wähle bis zu ${MAX_BULK_PHOTOS} Fotos aus deiner Bibliothek. Danach tippst du je Foto nur die Kategorie an – den Rest kannst du später ergänzen.`}
          actionLabel={isPicking ? 'Fotoauswahl ist geöffnet…' : 'Fotos auswählen'}
          onAction={pickPhotos}
        />
      </View>
    );
  }

  const commonCategory = drafts.every((draft) => draft.category === drafts[0].category)
    ? drafts[0].category
    : null;

  return (
    <View style={ui.screen}>
      <FlatList
        data={drafts}
        keyExtractor={(draft) => draft.key}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={ui.label}>Kategorie für alle</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {CATEGORIES.map((cat) => (
                <CategoryChip
                  key={cat.id}
                  label={cat.label}
                  icon={cat.icon}
                  selected={commonCategory === cat.id}
                  onPress={() => setCategoryForAll(cat.id)}
                />
              ))}
            </ScrollView>
            {hasApiKey && (
              <View style={styles.switchRow}>
                <Icon name="cut" size={18} color={theme.colors.textMuted} />
                <View style={styles.switchText}>
                  <Text style={styles.switchLabel}>Hintergrund entfernen</Text>
                  <Text style={ui.hint}>
                    Lädt jedes Foto zu remove.bg hoch und verbraucht je ein Bild deines Kontingents.
                  </Text>
                </View>
                <Switch
                  value={removeBackground}
                  onValueChange={setRemoveBackground}
                  trackColor={{ true: theme.colors.primary, false: theme.colors.border }}
                  accessibilityLabel="Hintergrund entfernen"
                />
              </View>
            )}
            <Text style={ui.label}>
              {drafts.length} Foto{drafts.length === 1 ? '' : 's'} – Kategorie je Teil
            </Text>
          </View>
        }
        renderItem={({ item: draft, index }) => (
          <View style={styles.row}>
            <Image
              source={{ uri: draft.image.uri }}
              style={styles.thumbnail}
              contentFit="cover"
              accessibilityLabel={`Foto ${index + 1}`}
            />
            <View style={styles.categoryGrid}>
              {CATEGORIES.map((cat) => {
                const selected = draft.category === cat.id;
                return (
                  <Pressable
                    key={cat.id}
                    onPress={() => setCategory(draft.key, cat.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`Foto ${index + 1}: ${cat.label}`}
                    accessibilityState={{ selected }}
                    style={[styles.categoryButton, selected && styles.categoryButtonSelected]}
                  >
                    <Icon
                      name={cat.icon}
                      size={20}
                      color={selected ? theme.colors.onPrimary : theme.colors.text}
                    />
                  </Pressable>
                );
              })}
            </View>
            <IconButton
              icon="close"
              color={theme.colors.textMuted}
              accessibilityLabel={`Foto ${index + 1} entfernen`}
              onPress={() =>
                setDrafts((current) => current.filter((entry) => entry.key !== draft.key))
              }
            />
          </View>
        )}
        ListFooterComponent={
          drafts.length < MAX_BULK_PHOTOS ? (
            <Button
              label="Weitere Fotos auswählen"
              icon="add"
              variant="secondary"
              size="sm"
              onPress={pickPhotos}
              style={styles.moreButton}
            />
          ) : (
            <Text style={[ui.hint, styles.limitHint]}>
              Maximal {MAX_BULK_PHOTOS} Fotos pro Durchgang.
            </Text>
          )
        }
      />

      <BottomBar>
        <Button
          label={
            saving
              ? `Speichert ${saving.done} von ${saving.total}…`
              : `${drafts.length} Teil${drafts.length === 1 ? '' : 'e'} speichern`
          }
          onPress={handleSave}
          loading={saving !== null}
        />
      </BottomBar>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  list: {
    padding: theme.spacing.md,
    paddingTop: 0,
    paddingBottom: theme.spacing.lg,
  },
  header: {
    marginBottom: theme.spacing.xs,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm + 4,
    marginTop: theme.spacing.sm,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.sm + 4,
  },
  switchText: {
    flex: 1,
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm + 2,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  thumbnail: {
    width: 66,
    height: 88,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surfaceMuted,
  },
  categoryGrid: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  categoryButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryButtonSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  moreButton: {
    alignSelf: 'center',
    marginTop: theme.spacing.sm,
  },
  limitHint: {
    textAlign: 'center',
    marginTop: theme.spacing.sm,
  },
}));
