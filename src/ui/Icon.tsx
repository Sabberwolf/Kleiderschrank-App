import { createElement } from 'react';
import Svg, { Circle, Ellipse, Line, Path, Polygon, Polyline, Rect } from 'react-native-svg';
import { useTheme } from '../theme';
import { CUSTOM_ICONS } from './icons/custom';
import { IONICONS } from './icons/ionicons.generated';
import type { IconShape } from './icons/types';

const ICON_SETS = { ...IONICONS, ...CUSTOM_ICONS };

export type IconName = keyof typeof ICON_SETS;

const ICONS = ICON_SETS as unknown as Record<IconName, IconShape[]>;

const ELEMENTS = {
  path: Path,
  circle: Circle,
  ellipse: Ellipse,
  rect: Rect,
  line: Line,
  polyline: Polyline,
  polygon: Polygon,
};

interface Props {
  name: IconName;
  size?: number;
  /** Standard: normale Textfarbe des aktiven Farbschemas. */
  color?: string;
}

/**
 * Einfarbiges Vektor-Icon. Anders als Emojis sieht es auf jedem Gerät gleich aus und lässt
 * sich passend zum Farbschema einfärben. Rein dekorativ – die Beschriftung für Screenreader
 * trägt immer das umgebende Element.
 */
export function Icon({ name, size = 20, color }: Props) {
  const theme = useTheme();
  const tint = color ?? theme.colors.text;
  const shapes = ICONS[name];

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {shapes.map((shape, index) =>
        createElement(ELEMENTS[shape.t] as React.ComponentType<Record<string, unknown>>, {
          key: index,
          ...shape.a,
          fill: shape.f ? tint : 'none',
          ...(shape.s
            ? {
                stroke: tint,
                strokeWidth: shape.w ?? 32,
                strokeLinecap: shape.c,
                strokeLinejoin: shape.j,
                strokeMiterlimit: 10,
              }
            : null),
        })
      )}
    </Svg>
  );
}
