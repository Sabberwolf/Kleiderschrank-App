import { useEffect, useRef } from 'react';

/**
 * Führt `commit` aus, wenn der Screen verlassen wird. Textfelder speichern normalerweise
 * beim Verlassen des Feldes – wird ein Modal aber direkt weggewischt, feuert kein `onBlur`
 * und die letzte Eingabe ginge verloren.
 */
export function useCommitOnUnmount(commit: () => void): void {
  const latest = useRef(commit);
  latest.current = commit;
  useEffect(() => () => latest.current(), []);
}
