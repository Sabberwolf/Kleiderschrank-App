import { useRef, useState } from 'react';
import type { GestureResponderEvent } from 'react-native';

const TAP_MAX_DISTANCE = 10;
const TAP_MAX_DURATION = 500;

export function useManualTap(onPress?: () => void) {
  const start = useRef<{ x: number; y: number; t: number } | null>(null);
  const [pressed, setPressed] = useState(false);

  function onTouchStart(event: GestureResponderEvent) {
    if (!onPress) return;
    const { pageX, pageY } = event.nativeEvent;
    start.current = { x: pageX, y: pageY, t: Date.now() };
    setPressed(true);
  }

  function onTouchEnd(event: GestureResponderEvent) {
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
    setPressed(false);
    start.current = null;
  }

  return { pressed, touchHandlers: { onTouchStart, onTouchEnd, onTouchCancel } };
}
