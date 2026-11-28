import { Pressable, View } from 'react-native';
import type { ColorDef } from '../data/colors';
import { makeStyles, useTheme } from '../theme';
import { Icon } from '../ui/Icon';

interface Props {
  color: ColorDef;
  selected: boolean;
  onPress: () => void;
  size?: number;
}

const LIGHT_COLOR_IDS = new Set(['white', 'beige', 'yellow']);

export function ColorSwatch({ color, selected, onPress, size = 34 }: Props) {
  const theme = useTheme();
  const styles = useStyles();
  const isLight = LIGHT_COLOR_IDS.has(color.id);
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={color.label}
      accessibilityState={{ selected }}
    >
      <View
        style={[
          styles.outer,
          {
            width: size + 8,
            height: size + 8,
            borderRadius: (size + 8) / 2,
            borderColor: selected ? theme.colors.primaryText : 'transparent',
          },
        ]}
      >
        <View
          style={[
            styles.inner,
            { width: size, height: size, borderRadius: size / 2, backgroundColor: color.hex },
          ]}
        >
          {selected && <Icon name="check" size={18} color={isLight ? '#33262C' : '#FFFFFF'} />}
        </View>
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  outer: {
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inner: {
    // Dünner Rand, damit Weiß auf hellem und Schwarz auf dunklem Grund sichtbar bleiben.
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
