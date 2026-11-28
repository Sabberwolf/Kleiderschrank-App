import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { makeStyles, shadows, useTheme } from '../theme';
import { Icon, type IconName } from './Icon';

export interface ActionSheetOption {
  label: string;
  icon?: IconName;
  /** Zusatzzeile unter der Beschriftung. */
  detail?: string;
  /** Rot hervorheben (z. B. Löschen). */
  destructive?: boolean;
  /** Mit Haken als aktuell gewählt markieren. */
  selected?: boolean;
  onPress: () => void;
}

export interface ActionSheetConfig {
  title?: string;
  message?: string;
  options: ActionSheetOption[];
  /** Wird aufgerufen, wenn das Menü ohne Auswahl geschlossen wird. */
  onCancel?: () => void;
}

type Presenter = (config: ActionSheetConfig) => void;

// Der zuletzt eingehängte Host gewinnt: Ein geöffnetes Modal bringt seinen eigenen Host mit
// und liegt damit über dem des Root-Layouts.
const hosts: Presenter[] = [];

/**
 * Öffnet ein Aktionsmenü am unteren Bildschirmrand. Funktioniert von überall, auch
 * außerhalb von Komponenten.
 */
export function showActionSheet(config: ActionSheetConfig): void {
  hosts[hosts.length - 1]?.(config);
}

/**
 * Zeichnet das Aktionsmenü als Überlagerung im normalen Ansichtsbaum. Bewusst kein natives
 * `Modal`: Von dort aus lassen sich Kamera, Fotoauswahl und weitere Screens nicht zuverlässig
 * öffnen, solange das Modal noch geschlossen wird.
 */
export function ActionSheetHost() {
  const [config, setConfig] = useState<ActionSheetConfig | null>(null);
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const theme = useTheme();
  const appear = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const presenter: Presenter = (next) => {
      Keyboard.dismiss();
      setConfig(next);
    };
    hosts.push(presenter);
    return () => {
      const index = hosts.indexOf(presenter);
      if (index !== -1) hosts.splice(index, 1);
    };
  }, []);

  useEffect(() => {
    if (!config) return;
    appear.setValue(0);
    Animated.timing(appear, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      config.onCancel?.();
      setConfig(null);
      return true;
    });
    return () => subscription.remove();
  }, [config, appear]);

  if (!config) return null;

  function cancel() {
    config?.onCancel?.();
    setConfig(null);
  }

  function choose(option: ActionSheetOption) {
    setConfig(null);
    option.onPress();
  }

  return (
    <View style={styles.host}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: appear }]}>
        <Pressable
          style={styles.backdrop}
          onPress={cancel}
          accessibilityRole="button"
          accessibilityLabel="Menü schließen"
        />
      </Animated.View>
      <Animated.View
        accessibilityViewIsModal
        style={[
          styles.sheet,
          {
            paddingBottom: insets.bottom + theme.spacing.sm,
            opacity: appear,
            transform: [
              { translateY: appear.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) },
            ],
          },
        ]}
      >
        <View style={styles.grabber} />
        {config.title ? (
          <Text style={styles.title} numberOfLines={2} accessibilityRole="header">
            {config.title}
          </Text>
        ) : null}
        {config.message ? <Text style={styles.message}>{config.message}</Text> : null}
        <ScrollView bounces={false} style={styles.options}>
          {config.options.map((option) => {
            const color = option.destructive ? theme.colors.dangerText : theme.colors.text;
            return (
              <Pressable
                key={option.label}
                onPress={() => choose(option)}
                accessibilityRole="button"
                accessibilityLabel={option.label}
                accessibilityState={{ selected: option.selected }}
                style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}
              >
                {option.icon ? <Icon name={option.icon} size={22} color={color} /> : null}
                <View style={styles.optionText}>
                  <Text style={[styles.optionLabel, { color }]}>{option.label}</Text>
                  {option.detail ? <Text style={styles.optionDetail}>{option.detail}</Text> : null}
                </View>
                {option.selected ? (
                  <Icon name="check" size={20} color={theme.colors.primaryText} />
                ) : null}
              </Pressable>
            );
          })}
        </ScrollView>
        <Pressable
          onPress={cancel}
          accessibilityRole="button"
          style={({ pressed }) => [styles.cancel, pressed && styles.optionPressed]}
        >
          <Text style={styles.cancelLabel}>Abbrechen</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  host: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'flex-end',
    // Über schwebenden Buttons mit eigener Elevation (Android) liegen.
    zIndex: 100,
    elevation: 24,
  },
  backdrop: {
    flex: 1,
    backgroundColor: theme.colors.overlay,
  },
  sheet: {
    maxHeight: '80%',
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.radius.lg,
    borderTopRightRadius: theme.radius.lg,
    paddingHorizontal: theme.spacing.sm,
    paddingTop: theme.spacing.sm,
    ...shadows.raised,
  },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.border,
    marginBottom: theme.spacing.sm,
  },
  title: {
    fontSize: theme.font.title,
    fontWeight: '700',
    color: theme.colors.text,
    paddingHorizontal: theme.spacing.sm + 4,
    paddingTop: theme.spacing.xs,
  },
  message: {
    fontSize: theme.font.small,
    lineHeight: 18,
    color: theme.colors.textMuted,
    paddingHorizontal: theme.spacing.sm + 4,
    paddingTop: 2,
  },
  options: {
    marginTop: theme.spacing.sm,
    flexGrow: 0,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    minHeight: 54,
    paddingHorizontal: theme.spacing.sm + 4,
    borderRadius: theme.radius.sm,
  },
  optionPressed: {
    backgroundColor: theme.colors.surfaceMuted,
  },
  optionText: {
    flex: 1,
  },
  optionLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  optionDetail: {
    fontSize: theme.font.caption,
    color: theme.colors.textMuted,
    marginTop: 1,
  },
  cancel: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    marginTop: theme.spacing.xs,
    borderRadius: theme.radius.sm,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  cancelLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.primaryText,
  },
}));
