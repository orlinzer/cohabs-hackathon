import * as React from 'react';

export interface PixelArtProps extends Omit<React.ComponentProps<'svg'>, 'children'> {
  /** Rows of '#' (filled) and '.' (empty). Rows may differ in length; short rows are padded. */
  rows: readonly string[];
  /** Pixels per block. Whole numbers stay perfectly crisp. */
  cell?: number;
  /** Accessible name. Leave empty for decorative art, which is hidden from assistive tech. */
  title?: string;
}

/** Draws ASCII-authored art as SVG squares in the current text colour. Same pixels on every device and font. */
export function PixelArt({ rows, cell = 4, title, ...props }: PixelArtProps) {
  const cols = Math.max(...rows.map((r) => r.length));
  const d = React.useMemo(() => {
    let path = '';
    rows.forEach((row, y) => {
      // One rectangle per horizontal run keeps the path small.
      for (const run of row.matchAll(/#+/g)) path += `M${run.index} ${y}h${run[0].length}v1h-${run[0].length}z`;
    });
    return path;
  }, [rows]);
  return (
    <svg
      viewBox={`0 0 ${cols} ${rows.length}`}
      width={cols * cell}
      height={rows.length * cell}
      shapeRendering="crispEdges"
      role={title ? 'img' : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
      {...props}
    >
      <path d={d} fill="currentColor" />
    </svg>
  );
}
