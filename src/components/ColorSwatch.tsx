import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ColorDef } from '../data/colors';
import { theme } from '../theme';

interface Props {
  color: ColorDef;
  selected: boolean;
  onPress: () => void;
  size?: number;
}

const LIGHT_COLOR_IDS = new Set(['white', 'beige', 'yellow']);

export function ColorSwatch({ color, selected, onPress, size = 34 }: Props) {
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
            borderColor: selected ? theme.colors.primary : 'transparent',
          },
        ]}
      >
        <View
          style={[
            styles.inner,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: color.hex,
              borderColor: isLight ? theme.colors.border : 'transparent',
            },
          ]}
        >
          {selected && (
            <Text style={[styles.check, isLight && styles.checkOnLight]}>✓</Text>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  outer: {
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inner: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  check: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  checkOnLight: {
    color: theme.colors.text,
  },
});
