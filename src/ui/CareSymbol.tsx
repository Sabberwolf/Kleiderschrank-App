import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { useTheme } from '../theme';

export type CareSymbolKind =
  | 'wash'
  | 'washHand'
  | 'washNo'
  | 'bleach'
  | 'bleachNo'
  | 'tumble'
  | 'tumbleNo'
  | 'iron1'
  | 'iron2'
  | 'iron3'
  | 'ironNo'
  | 'dryClean'
  | 'dryCleanNo';

const TUB = 'M72 184l44 232h280l44-232';
const WATER = 'M56 184c32-28 64-28 96 0s64 28 96 0 64-28 96 0 64 28 96 0 64-28 96 0';
const HAND = 'M196 120l52 150M258 96l24 170M322 104l-8 164M380 136l-36 140';
const IRON = 'M64 392h384l-32-168H200c-72 0-120 64-136 168z';
const IRON_HANDLE = 'M200 224c0-48 28-72 72-72h128l16 72';

/**
 * Pflegesymbole, wie sie auf Textil-Etiketten stehen (Waschzuber, Dreieck, Quadrat mit
 * Kreis, Bügeleisen, Kreis) – als Zeichnung statt als Emoji-Annäherung.
 */
export function CareSymbol({ kind, size = 44 }: { kind: CareSymbolKind; size?: number }) {
  const theme = useTheme();
  const color = theme.colors.text;
  const stroke = {
    stroke: color,
    strokeWidth: 26,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };
  const crossed = kind.endsWith('No');
  const ironDots = kind === 'iron1' ? 1 : kind === 'iron2' ? 2 : kind === 'iron3' ? 3 : 0;

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {kind.startsWith('wash') && (
        <>
          <Path d={TUB} {...stroke} />
          <Path d={WATER} {...stroke} />
          {kind === 'wash' && (
            <SvgText
              x="256"
              y="372"
              fontSize="150"
              fontWeight="700"
              textAnchor="middle"
              fill={color}
            >
              30
            </SvgText>
          )}
          {kind === 'washHand' && <Path d={HAND} {...stroke} />}
        </>
      )}
      {kind.startsWith('bleach') && <Path d="M256 80l192 344H64z" {...stroke} />}
      {kind.startsWith('tumble') && (
        <>
          <Rect x="76" y="76" width="360" height="360" {...stroke} />
          <Circle cx="256" cy="256" r="148" {...stroke} />
        </>
      )}
      {kind.startsWith('iron') && (
        <>
          <Path d={IRON} {...stroke} />
          <Path d={IRON_HANDLE} {...stroke} />
          {Array.from({ length: ironDots }, (_, index) => (
            <Circle
              key={index}
              cx={256 + (index - (ironDots - 1) / 2) * 62}
              cy="312"
              r="20"
              fill={color}
            />
          ))}
        </>
      )}
      {kind.startsWith('dryClean') && <Circle cx="256" cy="256" r="180" {...stroke} />}
      {crossed && (
        <>
          <Line x1="72" y1="72" x2="440" y2="440" {...stroke} stroke={theme.colors.dangerText} />
          <Line x1="440" y1="72" x2="72" y2="440" {...stroke} stroke={theme.colors.dangerText} />
        </>
      )}
    </Svg>
  );
}
