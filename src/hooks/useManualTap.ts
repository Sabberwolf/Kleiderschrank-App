import { useEffect, useRef, useState } from 'react';
import { Platform, type AccessibilityActionEvent, type GestureResponderEvent } from 'react-native';

const TAP_MAX_DISTANCE = 10;
const TAP_MAX_DURATION = 500;
const LONG_PRESS_DURATION = 450;

/**
 * Erkennt Tipps über rohe Touch-Events. Anders als `Pressable` beansprucht das keinen
 * Gesture-Responder und kollidiert deshalb nicht mit den Wischgesten der umgebenden Zeile.
 * Die zurückgegebenen `accessibilityProps` machen das Element trotzdem für Screenreader
 * als Button bedienbar.
 */
export function useManualTap(onPress?: () => void, onLongPress?: () => void) {
  const start = useRef<{ x: number; y: number; t: number } | null>(null);
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [pressed, setPressed] = useState(false);

  function clearLongPressTimer() {
    if (longPressTimer.current) clearTimeout(longPressTimer.current);
    longPressTimer.current = null;
  }

  useEffect(() => clearLongPressTimer, []);

  function onTouchStart(event: GestureResponderEvent) {
    if (!onPress) return;
    const { pageX, pageY } = event.nativeEvent;
    start.current = { x: pageX, y: pageY, t: Date.now() };
    setPressed(true);
    if (onLongPress) {
      clearLongPressTimer();
      longPressTimer.current = setTimeout(() => {
        // Der Finger liegt noch auf: als langes Drücken werten und den Tipp verwerfen.
        start.current = null;
        setPressed(false);
        onLongPress();
      }, LONG_PRESS_DURATION);
    }
  }

  function onTouchMove(event: GestureResponderEvent) {
    if (!start.current) return;
    const { pageX, pageY } = event.nativeEvent;
    const moved =
      Math.abs(pageX - start.current.x) >= TAP_MAX_DISTANCE ||
      Math.abs(pageY - start.current.y) >= TAP_MAX_DISTANCE;
    if (moved) {
      // Aus dem Tipp ist ein Scrollen/Wischen geworden - Hervorhebung sofort zurücknehmen.
      start.current = null;
      setPressed(false);
      clearLongPressTimer();
    }
  }

  function onTouchEnd(event: GestureResponderEvent) {
    clearLongPressTimer();
    setPressed(false);
    if (!start.current || !onPress) {
      start.current = null;
      return;
    }
    const { pageX, pageY } = event.nativeEvent;
    const dx = Math.abs(pageX - start.current.x);
    const dy = Math.abs(pageY - start.current.y);
    const dt = Date.now() - start.current.t;
    start.current = null;
    if (dx < TAP_MAX_DISTANCE && dy < TAP_MAX_DISTANCE && dt < TAP_MAX_DURATION) {
      onPress();
    }
  }

  function onTouchCancel() {
    clearLongPressTimer();
    setPressed(false);
    start.current = null;
  }

  const accessibilityProps = onPress
    ? {
        accessible: true,
        accessibilityRole: 'button' as const,
        accessibilityActions: [
          { name: 'activate' as const },
          ...(onLongPress ? [{ name: 'longpress' as const }] : []),
        ],
        onAccessibilityAction: (event: AccessibilityActionEvent) => {
          if (event.nativeEvent.actionName === 'activate') onPress();
          if (event.nativeEvent.actionName === 'longpress') onLongPress?.();
        },
      }
    : {};

  // Im Browser gibt es mit der Maus keine Touch-Events - dort übernimmt der normale Klick.
  const touchHandlers =
    Platform.OS === 'web'
      ? ({ onClick: onPress } as object)
      : { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel };

  return { pressed, touchHandlers, accessibilityProps };
}
