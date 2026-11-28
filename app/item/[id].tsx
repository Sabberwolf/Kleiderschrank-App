import { useMemo, useState } from 'react';
import { Alert, Switch, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useCloset } from '../../src/context/ClosetContext';
import { ItemAttributeFields } from '../../src/components/ItemAttributeFields';
import { useAddToTrip } from '../../src/hooks/useAddToTrip';
import { useCommitOnUnmount } from '../../src/hooks/useCommitOnUnmount';
import { useWearDayPicker } from '../../src/hooks/useWearDayPicker';
import { deleteImage, saveImagePermanently } from '../../src/storage/imageStorage';
import { makeStyles, useTheme } from '../../src/theme';
import { Button } from '../../src/ui/Button';
import { EmptyState } from '../../src/ui/EmptyState';
import { FormScroll } from '../../src/ui/FormScroll';
import { Icon } from '../../src/ui/Icon';
import { PhotoPicker } from '../../src/ui/PhotoPicker';
import { useUi } from '../../src/ui/styles';
import { TextField } from '../../src/ui/TextField';
import { hapticSelect, hapticSuccess } from '../../src/utils/haptics';
import { promptForImage } from '../../src/utils/imagePicker';
import { buildPackingList } from '../../src/utils/packing';
import { daysBetween, getTripStatus, toISODate } from '../../src/utils/tripUtils';
import { LIMITS } from '../../src/utils/validation';
import {
  getWashUrgencyForWears,
  WASH_URGENCY_COLOR_KEYS,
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
  const ui = useUi();
  const item = typeof id === 'string' ? itemsById.get(id) : undefined;

  if (isLoading) return null;

  if (!item) {
    return (
      <View style={ui.screen}>
        <EmptyState
          icon="help"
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
  const {
    updateItem,
    deleteItem,
    toggleLaundry,
    toggleWornToday,
    wearLog,
    wearIndex,
    trips,
    outfitsById,
    itemsById,
  } = useCloset();
  const addToTrip = useAddToTrip();
  const pickWearDay = useWearDayPicker();
  const theme = useTheme();
  const styles = useStyles();
  const ui = useUi();
  const [name, setName] = useState(item.name);
  const [size, setSize] = useState(item.size ?? '');
  const [isChangingPhoto, setIsChangingPhoto] = useState(false);

  const wearInfo = getWearInfo(wearIndex, item.id);
  const urgency = getWashUrgencyForWears(item.category, wearInfo.wearsSinceWash, item.subcategory);
  const wornToday =
    findWearEntryForDay(wearLog, toISODate(new Date()), [item.id]) !== undefined;

  /** Laufende/anstehende Reisen, auf deren Packliste dieses Teil steht. */
  const packingLists = useMemo(
    () =>
      trips
        .filter((trip) => getTripStatus(trip) !== 'past')
        .map((trip) => ({
          trip,
          entry: buildPackingList(trip, outfitsById, itemsById).find(
            (candidate) => candidate.item.id === item.id
          ),
        }))
        .filter((row) => row.entry !== undefined),
    [trips, outfitsById, itemsById, item.id]
  );

  function commitTextFields() {
    if (name.trim() !== item.name || size.trim() !== (item.size ?? '')) {
      updateItem(item.id, { name, size });
    }
  }
  useCommitOnUnmount(commitTextFields);

  async function handleChangePhoto() {
    const picked = await promptForImage('Foto ändern');
    if (!picked) return;
    setIsChangingPhoto(true);
    try {
      const newUri = await saveImagePermanently(picked);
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
      'Möchtest du dieses Kleidungsstück wirklich dauerhaft löschen? Es wird auch aus Outfits, Packlisten und der Statistik entfernt.',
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
          <Icon name="water" size={15} color={theme.colors[WASH_URGENCY_COLOR_KEYS[urgency]]} />
          <Text style={styles.urgencyText}>{WASH_URGENCY_LABELS[urgency]}</Text>
        </View>
      )}

      <Button
        label={wornToday ? 'Heute getragen' : 'Heute getragen?'}
        icon={wornToday ? 'checkDone' : 'shirtOutline'}
        variant={wornToday ? 'success' : 'primary'}
        onPress={handleToggleWorn}
        selected={wornToday}
        accessibilityHint={wornToday ? 'Antippen, um den Eintrag zu entfernen' : undefined}
        style={styles.wornButton}
      />
      <View style={styles.wearLinks}>
        <Button
          label="Anderen Tag eintragen"
          icon="calendar"
          variant="ghost"
          size="sm"
          onPress={() => pickWearDay([item.id])}
        />
        <Button
          label="Verlauf"
          icon="time"
          variant="ghost"
          size="sm"
          onPress={() => router.push('/history')}
          accessibilityLabel="Trage-Verlauf ansehen"
        />
      </View>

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

      <View style={[styles.card, ui.spacerTop]}>
        <View style={styles.switchRow}>
          <Icon name="basketOutline" size={20} />
          <Text style={styles.rowLabel}>In der Wäsche</Text>
          <Switch
            value={item.inLaundry}
            onValueChange={() => toggleLaundry(item.id)}
            trackColor={{ true: theme.colors.danger, false: theme.colors.border }}
            accessibilityLabel="In der Wäsche"
          />
        </View>
      </View>

      <Text style={ui.label}>Reisen</Text>
      <View style={styles.card}>
        {packingLists.length === 0 ? (
          <Text style={[ui.muted, styles.cardText]}>Steht auf keiner Packliste.</Text>
        ) : (
          packingLists.map(({ trip, entry }, index) => (
            <View key={trip.id} style={[styles.tripRow, index > 0 && styles.divider]}>
              <Icon
                name={entry?.packed ? 'checkCircle' : 'airplane'}
                size={20}
                color={entry?.packed ? theme.colors.successText : theme.colors.travelText}
              />
              <View style={styles.tripText}>
                <Text style={styles.rowLabel} numberOfLines={1}>
                  {trip.name}
                </Text>
                <Text style={ui.hint}>
                  {entry?.packed ? 'bereits im Koffer' : 'auf der Packliste'}
                </Text>
              </View>
              <Button
                label="Ansehen"
                variant="ghost"
                size="sm"
                onPress={() => router.push({ pathname: '/trip/[id]', params: { id: trip.id } })}
                accessibilityLabel={`Reise ${trip.name} ansehen`}
              />
            </View>
          ))
        )}
      </View>
      <Button
        label="Auf eine Packliste setzen"
        icon="airplaneOutline"
        variant="secondary"
        size="sm"
        onPress={() => addToTrip([item.id])}
        style={styles.inlineButton}
      />

      <Button
        label="Kleidungsstück löschen"
        icon="trash"
        variant="dangerOutline"
        onPress={handleDelete}
        style={styles.deleteButton}
      />
    </FormScroll>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  const styles = useStyles();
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

const useStyles = makeStyles((theme) => ({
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
    color: theme.colors.primaryText,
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
    gap: 6,
    marginTop: theme.spacing.sm + 4,
  },
  urgencyText: {
    fontSize: theme.font.small,
    fontWeight: '600',
    color: theme.colors.text,
  },
  wornButton: {
    marginTop: theme.spacing.md,
  },
  wearLinks: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    marginTop: theme.spacing.xs,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
  },
  cardText: {
    paddingVertical: theme.spacing.md,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm + 4,
    minHeight: 56,
  },
  tripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm + 4,
    minHeight: 60,
  },
  tripText: {
    flex: 1,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  rowLabel: {
    flex: 1,
    fontSize: theme.font.body,
    fontWeight: '600',
    color: theme.colors.text,
  },
  inlineButton: {
    alignSelf: 'flex-start',
    marginTop: theme.spacing.sm + 4,
  },
  deleteButton: {
    marginTop: theme.spacing.xl,
  },
}));
