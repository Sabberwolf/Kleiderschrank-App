import { Text, View } from 'react-native';
import { CATEGORIES } from '../data/categories';
import { COLOR_PALETTE } from '../data/colors';
import { STYLES } from '../data/styles';
import { getSubcategories } from '../data/subcategories';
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
  styles,
  onChangeCategory,
  onChangeSubcategory,
  onChangeColors,
  onChangeStyles,
}: Props) {
  const ui = useUi();
  const subcategories = getSubcategories(category);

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
              if (cat.id !== category) onChangeCategory(cat.id);
            }}
          />
        ))}
      </View>

      {subcategories.length > 0 && (
        <>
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
          </View>
        </>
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
            selected={styles.includes(style.id)}
            onPress={() => onChangeStyles(toggle(styles, style.id))}
          />
        ))}
      </View>
    </>
  );
}
