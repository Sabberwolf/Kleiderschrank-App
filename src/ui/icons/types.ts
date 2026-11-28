/** Eine SVG-Grundform eines Icons auf einem 512er-Raster. */
export interface IconShape {
  /** Elementtyp */
  t: 'path' | 'circle' | 'ellipse' | 'rect' | 'line' | 'polyline' | 'polygon';
  /** Geometrie-Attribute des Elements */
  a: Record<string, string | number>;
  /** gefüllt */
  f?: 1;
  /** mit Kontur */
  s?: 1;
  /** Konturstärke, falls abweichend von 32 */
  w?: number;
  /** Linienende */
  c?: string;
  /** Linienverbindung */
  j?: string;
}
