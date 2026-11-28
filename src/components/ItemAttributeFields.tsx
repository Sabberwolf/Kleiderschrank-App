import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { useCloset } from '../context/ClosetContext';
import { CATEGORIES } from '../data/categories';
import { COLOR_PALETTE } from '../data/colors';
import { STYLES } from '../data/styles';
import {
  CUSTOM_SUBCATEGORY_MAX_LENGTH,
  getSubcategoriesInUse,
  toSubcategoryId,
} from '../data/subcategories';
import { makeStyles, useTheme } from '../theme';
import { Button } from '../ui/Button';
import { useUi } from '../ui/styles';
import type { ClothingCategory, ClothingStyle } from '../types';
import { CategoryChip } from './CategoryChip';
import { ColorSwatch } from './ColorSwatch';

interface Props {
  category: ClothingCategory;
  subcategory: string | undefined;
  colorIds: string[];
  styles: ClothingStyle[];
  onChangeCategory: (category: ClothingCategory) => void;
  onChangeSubcategory: (subcategory: string | undefined) => void;
  onChangeColors: (colorIds: string[]) => void;
  onChangeStyles: (styles: ClothingStyle[]) => void;
}

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((entry) => entry !== value) : [...list, value];
}

/** Kategorie, Art, Farben und Stil – gemeinsam genutzt beim Anlegen und Bearbeiten. */
export function ItemAttributeFields({
  category,
  subcategory,
  colorIds,
  styles: styleTags,
  onChangeCategory,
  onChangeSubcategory,
  onChangeColors,
  onChangeStyles,
}: Props) {
  const { items } = useCloset();
  const theme = useTheme();
  const styles = useStyles();
  const ui = useUi();
  const [addingCustom, setAddingCustom] = useState(false);
  const [customLabel, setCustomLabel] = useState('');
  // Vorgegebene Arten plus eigene, die schon bei anderen Teilen dieser Kategorie vorkommen.
  const subcategories = getSubcategoriesInUse(category, items, subcategory);

  function confirmCustom() {
    const id = toSubcategoryId(category, customLabel);
    if (id) onChangeSubcategory(id);
    setCustomLabel('');
    setAddingCustom(false);
  }

  return (
    <>
      <Text style={ui.label}>Kategorie</Text>
      <View style={ui.chipRow}>
        {CATEGORIES.map((cat) => (
          <CategoryChip
            key={cat.id}
            label={cat.label}
            icon={cat.icon}
            selected={category === cat.id}
            onPress={() => {
              if (cat.id !== category) {
                setAddingCustom(false);
                onChangeCategory(cat.id);
              }
            }}
          />
        ))}
      </View>

      <Text style={ui.label}>Art (optional)</Text>
      <View style={ui.chipRow}>
        {subcategories.map((sub) => (
          <CategoryChip
            key={sub.id}
            label={sub.label}
            selected={subcategory === sub.id}
            onPress={() => onChangeSubcategory(subcategory === sub.id ? undefined : sub.id)}
          />
        ))}
        {!addingCustom && (
          <CategoryChip
            label="Eigene Art"
            icon="add"
            selected={false}
            onPress={() => setAddingCustom(true)}
          />
        )}
      </View>
      {addingCustom && (
        <View style={styles.customRow}>
          <TextInput
            style={styles.customInput}
            value={customLabel}
            onChangeText={setCustomLabel}
            placeholder="z. B. Sport-Top"
            placeholderTextColor={theme.colors.textMuted}
            keyboardAppearance={theme.dark ? 'dark' : 'light'}
            accessibilityLabel="Eigene Art"
            maxLength={CUSTOM_SUBCATEGORY_MAX_LENGTH}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={confirmCustom}
          />
          <Button
            label="Übernehmen"
            size="sm"
            onPress={confirmCustom}
            disabled={customLabel.trim().length === 0}
          />
          <Button
            label="Abbrechen"
            variant="ghost"
            size="sm"
            onPress={() => {
              setCustomLabel('');
              setAddingCustom(false);
            }}
          />
        </View>
      )}

      <Text style={ui.label}>Farbe(n)</Text>
      <View style={ui.colorRow}>
        {COLOR_PALETTE.map((color) => (
          <ColorSwatch
            key={color.id}
            color={color}
            selected={colorIds.includes(color.id)}
            onPress={() => onChangeColors(toggle(colorIds, color.id))}
          />
        ))}
      </View>

      <Text style={ui.label}>Stil (optional)</Text>
      <View style={ui.chipRow}>
        {STYLES.map((style) => (
          <CategoryChip
            key={style.id}
            label={style.label}
            icon={style.icon}
            selected={styleTags.includes(style.id)}
            onPress={() => onChangeStyles(toggle(styleTags, style.id))}
          />
        ))}
      </View>
    </>
  );
}

const useStyles = makeStyles((theme) => ({
  customRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xs,
  },
  customInput: {
    flexGrow: 1,
    flexBasis: 140,
    minHeight: 44,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    fontSize: theme.font.body,
    color: theme.colors.text,
  },
}));
