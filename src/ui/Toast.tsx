import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { shadows, theme } from '../theme';

interface ToastOptions {
  /** Beschriftung einer optionalen Aktion, z. B. "Rückgängig". */
  actionLabel?: string;
  onAction?: () => void;
}

type ShowToast = (message: string, options?: ToastOptions) => void;

const ToastContext = createContext<ShowToast>(() => {});

/** Kurze Rückmeldung am unteren Bildschirmrand, optional mit einer Aktion. */
export function useToast(): ShowToast {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<({ message: string } & ToastOptions) | null>(null);
  const visibility = useRef(new Animated.Value(0)).current;
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hide = useCallback(() => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = null;
    Animated.timing(visibility, { toValue: 0, duration: 160, useNativeDriver: true }).start(
      ({ finished }) => {
        if (finished) setToast(null);
      }
    );
  }, [visibility]);

  const show = useCallback<ShowToast>(
    (message, options) => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
      setToast({ message, ...options });
      Animated.timing(visibility, { toValue: 1, duration: 180, useNativeDriver: true }).start();
      hideTimer.current = setTimeout(hide, options?.actionLabel ? 5000 : 2400);
      AccessibilityInfo.announceForAccessibility(message);
    },
    [hide, visibility]
  );

  useEffect(
    () => () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    },
    []
  );

  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast && (
        <Animated.View
          pointerEvents="box-none"
          style={[
            styles.toast,
            {
              bottom: insets.bottom + 132,
              opacity: visibility,
              transform: [
                { translateY: visibility.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) },
              ],
            },
          ]}
        >
          <Text style={styles.message} numberOfLines={2}>
            {toast.message}
          </Text>
          {toast.actionLabel && toast.onAction ? (
            <Pressable
              accessibilityRole="button"
              hitSlop={10}
              onPress={() => {
                toast.onAction?.();
                hide();
              }}
            >
              <Text style={styles.action}>{toast.actionLabel}</Text>
            </Pressable>
          ) : null}
        </Animated.View>
      )}
    </ToastContext.Provider>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: theme.spacing.md,
    right: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    backgroundColor: theme.colors.text,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm + 4,
    ...shadows.raised,
  },
  message: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  action: {
    color: '#FFC4D8',
    fontSize: 14,
    fontWeight: '800',
  },
});
