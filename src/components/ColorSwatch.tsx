import { Pressable, StyleSheet, View } from 'react-native';
import type { ColorDef } from '../data/colors';
import { theme } from '../theme';

interface Props {
  color: ColorDef;
  selected: boolean;
  onPress: () => void;
  size?: number;
}

export function ColorSwatch({ color, selected, onPress, size = 32 }: Props) {
  return (
    <Pressable onPress={onPress} hitSlop={6}>
      <View
        style={[
          styles.outer,
          {
            width: size + 6,
            height: size + 6,
            borderRadius: (size + 6) / 2,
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
              borderColor:
                color.id === 'white' ? theme.colors.border : 'transparent',
            },
          ]}
        />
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
  },
});
