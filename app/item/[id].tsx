import { useState } from 'react';
import { Alert, StyleSheet, Switch, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useCloset } from '../../src/context/ClosetContext';
import { ItemAttributeFields } from '../../src/components/ItemAttributeFields';
import { useCommitOnUnmount } from '../../src/hooks/useCommitOnUnmount';
import { deleteImage, saveImagePermanently } from '../../src/storage/imageStorage';
import { theme } from '../../src/theme';
import { Button } from '../../src/ui/Button';
import { EmptyState } from '../../src/ui/EmptyState';
import { FormScroll } from '../../src/ui/FormScroll';
import { PhotoPicker } from '../../src/ui/PhotoPicker';
import { ui } from '../../src/ui/styles';
import { TextField } from '../../src/ui/TextField';
import { hapticSelect, hapticSuccess } from '../../src/utils/haptics';
import { promptForImage } from '../../src/utils/imagePicker';
import { daysBetween, toISODate } from '../../src/utils/tripUtils';
import { LIMITS } from '../../src/utils/validation';
import {
  getWashUrgencyForWears,
  WASH_URGENCY_COLORS,
  WASH_URGENCY_LABELS,
} from '../../src/utils/washUrgency';
import { findWearEntryForDay, getWearInfo } from '../../src/utils/wearStats';
import type { ClothingItem } from '../../src/types';

function describeLastWorn(lastWornAt: number | null): string {
  if (lastWornAt === null) return 'noch nie';
  const days = daysBetween(toISODate(new Date(lastWornAt)), toISODate(new Date()));
  if (days <= 0) return 'heute';
  if (days === 1) return 'gestern';
  return `vor ${days} Tagen`;
}

export default function ItemDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { itemsById, isLoading } = useCloset();
  const item = typeof id === 'string' ? itemsById.get(id) : undefined;

  if (isLoading) return null;

  if (!item) {
    return (
      <View style={ui.screen}>
        <EmptyState
          icon="🫥"
          title="Nicht mehr vorhanden"
          description="Dieses Kleidungsstück existiert nicht mehr."
          actionLabel="Zurück"
          onAction={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        />
      </View>
    );
  }

  return <ItemDetailContent key={item.id} item={item} />;
}

function ItemDetailContent({ item }: { item: ClothingItem }) {
  const { updateItem, deleteItem, toggleLaundry, togglePacked, toggleWornToday, wearLog, wearIndex } =
    useCloset();
  const [name, setName] = useState(item.name);
  const [size, setSize] = useState(item.size ?? '');
  const [isChangingPhoto, setIsChangingPhoto] = useState(false);

  const wearInfo = getWearInfo(wearIndex, item.id);
  const urgency = getWashUrgencyForWears(item.category, wearInfo.wearsSinceWash);
  const wornToday =
    findWearEntryForDay(wearLog, toISODate(new Date()), [item.id]) !== undefined;

  function commitTextFields() {
    if (name.trim() !== item.name || size.trim() !== (item.size ?? '')) {
      updateItem(item.id, { name, size });
    }
  }
  useCommitOnUnmount(commitTextFields);

  async function handleChangePhoto() {
    const pickedUri = await promptForImage('Foto ändern');
    if (!pickedUri) return;
    setIsChangingPhoto(true);
    try {
      const newUri = await saveImagePermanently(pickedUri);
      const oldUri = item.imageUri;
      updateItem(item.id, { imageUri: newUri });
      deleteImage(oldUri);
    } catch {
      Alert.alert('Fehler', 'Das Foto konnte nicht gespeichert werden.');
    } finally {
      setIsChangingPhoto(false);
    }
  }

  function handleToggleWorn() {
    if (toggleWornToday([item.id])) {
      hapticSuccess();
    } else {
      hapticSelect();
    }
  }

  function handleDelete() {
    Alert.alert(
      'Kleidungsstück löschen',
      'Möchtest du dieses Kleidungsstück wirklich dauerhaft löschen? Es wird auch aus Outfits und der Statistik entfernt.',
      [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: 'Löschen',
          style: 'destructive',
          onPress: () => {
            router.back();
            deleteItem(item.id);
          },
        },
      ]
    );
  }

  return (
    <FormScroll>
      <PhotoPicker imageUri={item.imageUri} onPress={handleChangePhoto} busy={isChangingPhoto} />

      <View style={styles.statsRow}>
        <Stat value={`${wearInfo.count}×`} label="getragen" />
        <Stat value={describeLastWorn(wearInfo.lastWornAt)} label="zuletzt getragen" />
        <Stat value={`${wearInfo.wearsSinceWash}×`} label="seit der Wäsche" />
      </View>

      {!item.inLaundry && urgency && (
        <View style={styles.urgencyRow}>
          <View style={[styles.urgencyDot, { backgroundColor: WASH_URGENCY_COLORS[urgency] }]} />
          <Text style={styles.urgencyText}>{WASH_URGENCY_LABELS[urgency]}</Text>
        </View>
      )}

      <Button
        label={wornToday ? 'Heute getragen' : 'Heute getragen?'}
        icon={wornToday ? '✓' : '👕'}
        variant={wornToday ? 'success' : 'primary'}
        onPress={handleToggleWorn}
        selected={wornToday}
        accessibilityHint={wornToday ? 'Antippen, um den Eintrag zu entfernen' : undefined}
        style={styles.wornButton}
      />

      <TextField
        label="Name"
        value={name}
        onChangeText={setName}
        onBlur={commitTextFields}
        placeholder="Name des Kleidungsstücks"
        maxLength={LIMITS.name}
        returnKeyType="done"
      />

      <ItemAttributeFields
        category={item.category}
        subcategory={item.subcategory}
        colorIds={item.colorIds}
        styles={item.styles}
        onChangeCategory={(category) => updateItem(item.id, { category, subcategory: undefined })}
        onChangeSubcategory={(subcategory) => updateItem(item.id, { subcategory })}
        onChangeColors={(colorIds) => updateItem(item.id, { colorIds })}
        onChangeStyles={(nextStyles) => updateItem(item.id, { styles: nextStyles })}
      />

      <TextField
        label="Kleidergröße"
        value={size}
        onChangeText={setSize}
        onBlur={commitTextFields}
        placeholder="z. B. 38, M"
        maxLength={LIMITS.size}
        autoCapitalize="characters"
        returnKeyType="done"
      />

      <View style={[styles.switchCard, ui.spacerTop]}>
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>🧺 In der Wäsche</Text>
          <Switch
            value={item.inLaundry}
            onValueChange={() => toggleLaundry(item.id)}
            trackColor={{ true: theme.colors.danger, false: theme.colors.border }}
            accessibilityLabel="In der Wäsche"
          />
        </View>
        <View style={styles.divider} />
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>🧳 Im Urlaubskoffer</Text>
          <Switch
            value={item.packedForTrip}
            onValueChange={() => togglePacked(item.id)}
            trackColor={{ true: theme.colors.travel, false: theme.colors.border }}
            accessibilityLabel="Im Urlaubskoffer"
          />
        </View>
      </View>

      <Button
        label="Kleidungsstück löschen"
        variant="dangerOutline"
        onPress={handleDelete}
        style={styles.deleteButton}
      />
    </FormScroll>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={styles.statLabel} numberOfLines={1} adjustsFontSizeToFit>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  statsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: theme.spacing.sm + 2,
    paddingHorizontal: theme.spacing.xs,
  },
  statValue: {
    fontSize: theme.font.body,
    fontWeight: '800',
    color: theme.colors.primaryDark,
  },
  statLabel: {
    marginTop: 2,
    fontSize: 11,
    color: theme.colors.textMuted,
  },
  urgencyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm + 4,
  },
  urgencyDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  urgencyText: {
    fontSize: theme.font.small,
    fontWeight: '600',
    color: theme.colors.text,
  },
  wornButton: {
    marginTop: theme.spacing.md,
  },
  switchCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 56,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
  },
  switchLabel: {
    fontSize: theme.font.body,
    fontWeight: '600',
    color: theme.colors.text,
  },
  deleteButton: {
    marginTop: theme.spacing.xl,
  },
});
