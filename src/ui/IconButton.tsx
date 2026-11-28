import { Pressable, type StyleProp, type ViewStyle } from 'react-native';
import { makeStyles, useTheme } from '../theme';
import { Icon, type IconName } from './Icon';

interface Props {
  icon: IconName;
  /** Pflicht: Ein reiner Icon-Button braucht eine Beschriftung für Screenreader. */
  accessibilityLabel: string;
  onPress: () => void;
  color?: string;
  /** Runde Fläche hinter dem Icon. */
  filled?: boolean;
  size?: number;
  style?: StyleProp<ViewStyle>;
}

/** Runder Button, der nur aus einem Icon besteht – mit ausreichend großer Tippfläche. */
export function IconButton({
  icon,
  accessibilityLabel,
  onPress,
  color,
  filled = false,
  size = 22,
  style,
}: Props) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.button,
        filled && styles.filled,
        pressed && styles.pressed,
        style,
      ]}
    >
      <Icon name={icon} size={size} color={color ?? theme.colors.text} />
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  button: {
    width: theme.touchTarget,
    height: theme.touchTarget,
    borderRadius: theme.touchTarget / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filled: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  pressed: {
    backgroundColor: theme.colors.primarySoft,
  },
}));
