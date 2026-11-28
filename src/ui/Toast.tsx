import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { makeStyles, shadows } from '../theme';

interface ToastOptions {
  /** Beschriftung einer optionalen Aktion, z. B. "Rückgängig". */
  actionLabel?: string;
  onAction?: () => void;
  /**
   * Im Hauptfenster statt im gerade geöffneten Modal anzeigen – für Hinweise, nach denen
   * das Modal sofort geschlossen wird.
   */
  root?: boolean;
}

type ToastState = { message: string } & ToastOptions;
type Presenter = (toast: ToastState) => void;

// Wie beim Aktionsmenü gewinnt der zuletzt eingehängte Host: Ein geöffnetes Modal zeigt
// Hinweise selbst an, sonst lägen sie unsichtbar dahinter.
const hosts: Presenter[] = [];

/** Kurze Rückmeldung am unteren Bildschirmrand, optional mit einer Aktion. */
export function showToast(message: string, options?: ToastOptions): void {
  AccessibilityInfo.announceForAccessibility(message);
  const host = options?.root ? hosts[0] : hosts[hosts.length - 1];
  host?.({ message, ...options });
}

export function useToast(): typeof showToast {
  return showToast;
}

export function ToastHost({ bottomOffset = 24 }: { bottomOffset?: number }) {
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const [toast, setToast] = useState<ToastState | null>(null);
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

  useEffect(() => {
    const presenter: Presenter = (next) => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
      setToast(next);
      Animated.timing(visibility, { toValue: 1, duration: 180, useNativeDriver: true }).start();
      hideTimer.current = setTimeout(hide, next.actionLabel ? 5000 : 2400);
    };
    hosts.push(presenter);
    return () => {
      const index = hosts.indexOf(presenter);
      if (index !== -1) hosts.splice(index, 1);
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, [hide, visibility]);

  if (!toast) return null;

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.toast,
        {
          bottom: insets.bottom + bottomOffset,
          opacity: visibility,
          transform: [
            { translateY: visibility.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) },
          ],
        },
      ]}
    >
      <Text style={styles.message} numberOfLines={3}>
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
  );
}

/** Host für das Hauptfenster – sitzt über Tab-Leiste und schwebendem Button. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <ToastHost bottomOffset={132} />
    </>
  );
}

const useStyles = makeStyles((theme) => ({
  toast: {
    position: 'absolute',
    left: theme.spacing.md,
    right: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    backgroundColor: theme.colors.inverseSurface,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm + 4,
    zIndex: 90,
    ...shadows.raised,
  },
  message: {
    flex: 1,
    color: theme.colors.inverseText,
    fontSize: 14,
    fontWeight: '600',
  },
  action: {
    color: theme.colors.inverseAction,
    fontSize: 14,
    fontWeight: '800',
  },
}));
