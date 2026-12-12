import type * as React from 'react';
import { cn } from '@/lib/utils';
import { WORDMARK_ROWS } from './ascii';
import { PixelArt } from './pixel-art';

/** Pixels per block. The wordmark is 53 blocks wide and 7 tall. */
const CELLS = {
  sm: 2,
  md: 3,
  lg: 5,
  xl: 8,
  /** Fits the 600px-wide hackathon card beside the logo. */
  card: 7,
  /** The header bar of the 1920x1080 TV screen. */
  tvbar: 6,
  /** For the 1920x1080 TV stage. */
  tv: 16
} as const;

export interface WordmarkProps extends Omit<React.ComponentProps<'span'>, 'children'> {
  size?: keyof typeof CELLS;
  /** Wipes the letters in from the left once. Stops under reduced motion. */
  animate?: boolean;
  /** Sits the letters on a brand-yellow block. */
  highlight?: boolean;
}

/** The block-letter "HACKATHON", drawn as SVG squares so it looks the same everywhere. */
export function Wordmark({ size = 'md', animate = false, highlight = false, className, ...props }: WordmarkProps) {
  const cell = CELLS[size];
  return (
    <span
      role="img"
      aria-label="Hackathon"
      className={cn('inline-block leading-none text-foreground', highlight && 'bg-[#DCEEE1] p-[0.4em]', className)}
      style={highlight ? { fontSize: cell * 4 } : undefined}
      {...props}
    >
      <PixelArt
        rows={WORDMARK_ROWS}
        cell={cell}
        className={cn('block', animate && 'animate-[wordmark-reveal_900ms_steps(24,end)_both]')}
      />
    </span>
  );
}
