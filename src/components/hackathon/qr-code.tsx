import qrcode from 'qrcode-generator';
import * as React from 'react';
import { cn } from '@/lib/utils';

export interface QrCodeProps extends Omit<React.ComponentProps<'svg'>, 'children'> {
  /** What the code opens, e.g. the check-in URL. */
  value: string;
  /** Pixel size of the whole square, quiet zone included. */
  size?: number;
  /** Error correction: L 7%, M 15%, Q 25%, H 30%. Higher survives glare on a TV but needs more modules. */
  level?: 'L' | 'M' | 'Q' | 'H';
  /** Accessible name, e.g. "Check-in QR code". */
  title?: string;
}

/** A QR code as one SVG path (crisp at any size), black on white with the 4-module quiet zone scanners need. */
export function QrCode({ value, size = 192, level = 'M', title = 'QR code', className, ...props }: QrCodeProps) {
  const { path, count } = React.useMemo(() => {
    const qr = qrcode(0, level);
    qr.addData(value);
    qr.make();
    const n = qr.getModuleCount();
    let d = '';
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`;
    }
    return { path: d, count: n };
  }, [value, level]);
  const box = count + 8;
  return (
    <svg
      role="img"
      aria-label={title}
      viewBox={`0 0 ${box} ${box}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      className={cn('bg-white', className)}
      {...props}
    >
      <path d={path} fill="#000" />
    </svg>
  );
}
